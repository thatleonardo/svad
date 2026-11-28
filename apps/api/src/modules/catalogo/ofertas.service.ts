import { HttpStatus, Injectable } from '@nestjs/common';
import { PapelUsuario, Prisma, StatusConflito, StatusDocente, StatusOferta } from '@prisma/client';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { EscopoService } from '../../common/auth/escopo.service';
import { NegocioException } from '../../common/erros/negocio.exception';
import { PrismaService, Tx } from '../../common/prisma/prisma.service';
import { SemestreAtivoService } from '../../common/semestre-ativo.service';
import { deTime } from '../../common/util/tempo';
import { AulaResumo, calcularStatus, motivosBloqueioHomologacao } from './status-oferta';

export const incluirOferta = {
  disciplina: true,
  curso: { select: { id: true, codigo: true, nome: true } },
  alocacoes: {
    // DEF-07: aulas criadas juntas têm o mesmo criadoEm; o id desempata e a ordem fica estável
    orderBy: [{ criadoEm: 'asc' }, { id: 'asc' }],
    include: {
      docente: { select: { id: true, codigo: true, nome: true, status: true } },
      conflitos: { where: { conflito: { status: StatusConflito.ABERTO } }, select: { conflitoId: true } },
    },
  },
} satisfies Prisma.OfertaInclude;

export type OfertaCompleta = Prisma.OfertaGetPayload<{ include: typeof incluirOferta }>;

/** Catálogo de ofertas e máquina de estados (RN-001, RN-006, RN-014; RF-006, RF-023). */
@Injectable()
export class OfertasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly escopo: EscopoService,
    private readonly semestres: SemestreAtivoService,
  ) {}

  async cursos(usuario: UsuarioAutenticado) {
    if (usuario.papel === PapelUsuario.COORDENADOR) {
      const ids = await this.escopo.cursosDoCoordenador(usuario.id);
      return this.prisma.curso.findMany({ where: { id: { in: ids } }, orderBy: { nome: 'asc' } });
    }
    return this.prisma.curso.findMany({ where: { ativo: true }, orderBy: { nome: 'asc' } });
  }

  async listar(usuario: UsuarioAutenticado, cursoId: string, status?: StatusOferta) {
    await this.escopo.garantirCurso(usuario, cursoId);
    const semestre = await this.semestres.obter();
    const ofertas = await this.prisma.oferta.findMany({
      where: { cursoId, semestreId: semestre.id, ...(status ? { status } : {}) },
      include: incluirOferta,
      orderBy: [{ disciplinaCodigo: 'asc' }, { turma: 'asc' }],
    });
    return ofertas.map((o) => this.apresentar(o));
  }

  async detalhar(usuario: UsuarioAutenticado, id: string) {
    const o = await this.prisma.oferta.findUniqueOrThrow({ where: { id }, include: incluirOferta });
    await this.escopo.garantirCurso(usuario, o.cursoId);
    return this.apresentar(o);
  }

  /** Formato da API: horários "HH:MM", conflito por aula e motivos que bloqueiam a homologação. */
  apresentar(o: OfertaCompleta) {
    const aulas = o.alocacoes.map((a) => ({
      id: a.id,
      docente: a.docente,
      diaSemana: a.diaSemana,
      horaInicio: deTime(a.horaInicio),
      horaFim: deTime(a.horaFim),
      unificacaoId: a.unificacaoId,
      foraDisponibilidade: a.foraDisponibilidade,
      conflitoId: a.conflitos[0]?.conflitoId ?? null,
    }));
    const inativos = o.alocacoes.filter((a) => a.docente?.status === StatusDocente.INATIVO).map((a) => a.docenteId!);
    return {
      id: o.id,
      turma: o.turma,
      status: o.status,
      versao: o.versao,
      homologadaEm: o.homologadaEm,
      curso: o.curso,
      disciplina: o.disciplina,
      aulas,
      bloqueiosHomologacao: motivosBloqueioHomologacao(o.status, o.alocacoes.map(resumoAula), inativos),
    };
  }

  /** Recalcula o status de ofertas não homologadas e grava o histórico quando muda (RN-001). */
  async recalcular(tx: Tx, ofertaIds: string[], motivo: string, usuarioId: string | null) {
    const ofertas = await tx.oferta.findMany({ where: { id: { in: [...new Set(ofertaIds)] } }, include: incluirOferta });
    const mudancas: { ofertaId: string; de: StatusOferta; para: StatusOferta }[] = [];
    for (const o of ofertas) {
      if (o.status === StatusOferta.HOMOLOGADO) continue;
      const novo = calcularStatus(o.alocacoes.map(resumoAula));
      if (novo !== o.status) {
        await this.mudarStatus(tx, o.id, o.status, novo, motivo, usuarioId);
        mudancas.push({ ofertaId: o.id, de: o.status, para: novo });
      }
    }
    return mudancas;
  }

  /** Única porta de mudança de status: sempre grava o histórico (RF-018). */
  async mudarStatus(
    tx: Tx,
    ofertaId: string,
    de: StatusOferta | null,
    para: StatusOferta,
    motivo: string,
    usuarioId: string | null,
    extra: Prisma.OfertaUpdateInput = {},
    numeroChamado?: string,
  ) {
    await tx.oferta.update({ where: { id: ofertaId }, data: { status: para, versao: { increment: 1 }, ...extra } });
    await tx.historicoStatus.create({
      data: { ofertaId, statusAnterior: de, statusNovo: para, motivo: motivo.slice(0, 200), usuarioId, numeroChamado },
    });
  }

  /** RF-006 / RN-014 */
  async homologar(usuario: UsuarioAutenticado, ofertaId: string) {
    return this.prisma.$transaction(async (tx) => {
      const o = await tx.oferta.findUniqueOrThrow({ where: { id: ofertaId }, include: incluirOferta });
      await this.escopo.garantirCurso(usuario, o.cursoId, tx);
      const motivos = this.apresentar(o).bloqueiosHomologacao;
      if (motivos.length) {
        throw new NegocioException('HOMOLOGACAO_BLOQUEADA', motivos.join(' '), { motivos }, HttpStatus.UNPROCESSABLE_ENTITY);
      }
      await this.mudarStatus(tx, o.id, o.status, StatusOferta.HOMOLOGADO, 'Homologação', usuario.id, {
        homologadaEm: new Date(),
        homologadaPor: usuario.id,
      });
      // apontamentos da Secretaria sobre esta oferta ficam resolvidos com a nova homologação
      await tx.apontamentoCadastral.updateMany({
        where: { ofertaId: o.id, status: 'ABERTO' },
        data: { status: 'RESOLVIDO', resolvidoEm: new Date() },
      });
      return { id: o.id, status: StatusOferta.HOMOLOGADO };
    });
  }

  /** Homologa de uma vez todas as ofertas do curso que estão prontas. */
  async homologarCurso(usuario: UsuarioAutenticado, cursoId: string) {
    await this.escopo.garantirCurso(usuario, cursoId);
    const semestre = await this.semestres.obter();
    const ofertas = await this.prisma.oferta.findMany({
      where: { cursoId, semestreId: semestre.id, status: { not: StatusOferta.HOMOLOGADO } },
      include: incluirOferta,
    });
    const prontas = ofertas.filter((o) => this.apresentar(o).bloqueiosHomologacao.length === 0);
    for (const o of prontas) await this.homologar(usuario, o.id);
    return { homologadas: prontas.length, pendentes: ofertas.length - prontas.length };
  }

  /** RF-023 / RN-006: reabertura de oferta homologada mediante número de chamado (Gestão). */
  async reabrir(usuario: UsuarioAutenticado, ofertaId: string, numeroChamado: string) {
    return this.prisma.$transaction(async (tx) => {
      const o = await tx.oferta.findUniqueOrThrow({ where: { id: ofertaId } });
      if (o.status !== StatusOferta.HOMOLOGADO) {
        throw new NegocioException('OFERTA_HOMOLOGADA', 'Só ofertas homologadas podem ser reabertas.', {}, HttpStatus.UNPROCESSABLE_ENTITY);
      }
      await this.mudarStatus(
        tx,
        o.id,
        o.status,
        StatusOferta.RASCUNHO,
        `Reabertura pelo chamado ${numeroChamado}`,
        usuario.id,
        { homologadaEm: null, homologadaPor: null },
        numeroChamado,
      );
      await this.recalcular(tx, [o.id], 'Reavaliação após reabertura', usuario.id);
      return { id: o.id };
    });
  }

  /** RN-006: oferta homologada não aceita alteração direta. */
  static garantirEditavel(o: { status: StatusOferta }) {
    if (o.status === StatusOferta.HOMOLOGADO) {
      throw new NegocioException(
        'OFERTA_HOMOLOGADA',
        'Oferta homologada não aceita alterações diretas. Abra um chamado para reabertura.',
      );
    }
  }
}

export function resumoAula(a: OfertaCompleta['alocacoes'][number]): AulaResumo {
  return {
    docenteId: a.docenteId,
    diaSemana: a.diaSemana,
    horaInicio: a.horaInicio,
    horaFim: a.horaFim,
    emConflito: a.conflitos.length > 0,
  };
}
