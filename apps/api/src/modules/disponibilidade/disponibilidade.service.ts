import { HttpStatus, Injectable } from '@nestjs/common';
import { PapelUsuario, StatusConflito, StatusSolicitacao } from '@prisma/client';
import { Horario } from '@svad/shared';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { EscopoService } from '../../common/auth/escopo.service';
import { NegocioException } from '../../common/erros/negocio.exception';
import { PrismaService, Tx } from '../../common/prisma/prisma.service';
import { SemestreAtivoService } from '../../common/semestre-ativo.service';
import { deTime, minutosDe, minutosParaHHMM, paraTime } from '../../common/util/tempo';
import { NotificacoesService } from '../notificacoes/notificacoes.service';
import { DecisaoDto, JanelaDto, SolicitacaoDto } from './disponibilidade.dto';
import { Janela, mesclar, subtrair } from './janelas';

const paraJanela = (j: JanelaDto): Janela => {
  const h = Horario.de(j.diaSemana as 1, j.inicio, j.fim); // valida fim > início
  return { diaSemana: j.diaSemana, inicioMin: h.inicioMin, fimMin: h.fimMin };
};
const paraDto = (j: Janela) => ({ diaSemana: j.diaSemana, inicio: minutosParaHHMM(j.inicioMin), fim: minutosParaHHMM(j.fimMin) });

/** Módulo do Professor: disponibilidade (RF-008), solicitações fora do prazo (RF-009/021) e agenda (RF-010). */
@Injectable()
export class DisponibilidadeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly escopo: EscopoService,
    private readonly semestres: SemestreAtivoService,
    private readonly notificacoes: NotificacoesService,
  ) {}

  async janelas(docenteId: string, semestreId: string, tx: Tx = this.prisma): Promise<Janela[]> {
    const linhas = await tx.disponibilidade.findMany({ where: { docenteId, semestreId } });
    return mesclar(linhas.map((l) => ({ diaSemana: l.diaSemana, inicioMin: minutosDe(l.horaInicio), fimMin: minutosDe(l.horaFim) })));
  }

  private async gravar(tx: Tx, docenteId: string, semestreId: string, janelas: Janela[]) {
    await tx.disponibilidade.deleteMany({ where: { docenteId, semestreId } });
    await tx.disponibilidade.createMany({
      data: mesclar(janelas).map((j) => ({
        docenteId,
        semestreId,
        diaSemana: j.diaSemana,
        horaInicio: paraTime(minutosParaHHMM(j.inicioMin)),
        horaFim: paraTime(minutosParaHHMM(j.fimMin)),
      })),
    });
  }

  /** Disponibilidade + aulas já alocadas (para a matriz do professor e a tela de alocação). */
  async daDocente(docenteId: string) {
    const semestre = await this.semestres.obter();
    const [janelas, aulas] = await Promise.all([
      this.janelas(docenteId, semestre.id),
      this.prisma.alocacao.findMany({
        where: { docenteId, semestreId: semestre.id, diaSemana: { not: null }, horaInicio: { not: null } },
        include: { oferta: { include: { curso: { select: { codigo: true, nome: true } }, disciplina: { select: { nome: true } } } } },
      }),
    ]);
    return {
      prazo: semestre.prazoDisponibilidade,
      prazoAberto: SemestreAtivoService.dentroDoPrazo(semestre.prazoDisponibilidade),
      janelas: janelas.map(paraDto),
      ocupados: aulas.map((a) => ({
        diaSemana: a.diaSemana,
        inicio: deTime(a.horaInicio),
        fim: deTime(a.horaFim),
        curso: a.oferta.curso.codigo,
        disciplina: a.oferta.disciplina.nome,
      })),
    };
  }

  async minha(usuario: UsuarioAutenticado) {
    return this.daDocente(await this.escopo.docenteDoUsuario(usuario.id));
  }

  /** RN-005: dentro do prazo o professor altera livremente; depois, só por solicitação. */
  async salvar(usuario: UsuarioAutenticado, janelas: JanelaDto[]) {
    const docenteId = await this.escopo.docenteDoUsuario(usuario.id);
    const semestre = await this.semestres.obter();
    if (!SemestreAtivoService.dentroDoPrazo(semestre.prazoDisponibilidade)) {
      throw new NegocioException('PRAZO_ENCERRADO', 'O prazo de disponibilidade terminou. Envie uma solicitação de alteração com justificativa.');
    }
    await this.prisma.$transaction((tx) => this.gravar(tx, docenteId, semestre.id, janelas.map(paraJanela)));
    return this.daDocente(docenteId);
  }

  async solicitar(usuario: UsuarioAutenticado, dto: SolicitacaoDto) {
    const docenteId = await this.escopo.docenteDoUsuario(usuario.id);
    const semestre = await this.semestres.obter();
    if (!dto.incluir.length && !dto.remover.length) {
      throw new NegocioException('PRAZO_ENCERRADO', 'Informe ao menos um horário para incluir ou remover.', {}, HttpStatus.BAD_REQUEST);
    }
    [...dto.incluir, ...dto.remover].forEach(paraJanela);
    const s = await this.prisma.solicitacaoAlteracao.create({
      data: { docenteId, semestreId: semestre.id, justificativa: dto.justificativa, alteracao: { incluir: dto.incluir, remover: dto.remover } as object },
      include: { docente: { include: { cursos: true } } },
    });
    await this.notificacoes.notificar(await this.notificacoes.coordenadoresDosCursos(s.docente.cursos.map((c) => c.cursoId)), {
      tipo: 'SOLICITACAO',
      titulo: 'Solicitação fora do prazo',
      mensagem: `${s.docente.nome} pediu alteração de disponibilidade.`,
      link: '/coordenacao/solicitacoes',
    });
    return { id: s.id, status: s.status };
  }

  async minhasSolicitacoes(usuario: UsuarioAutenticado) {
    const docenteId = await this.escopo.docenteDoUsuario(usuario.id);
    return this.prisma.solicitacaoAlteracao.findMany({ where: { docenteId }, orderBy: { criadaEm: 'desc' } });
  }

  /** RF-021: solicitações dos docentes vinculados aos cursos do coordenador. */
  async paraCoordenador(usuario: UsuarioAutenticado, status?: StatusSolicitacao) {
    const cursos = await this.escopo.cursosDoCoordenador(usuario.id);
    return this.prisma.solicitacaoAlteracao.findMany({
      where: { ...(status ? { status } : {}), docente: { cursos: { some: { cursoId: { in: cursos } } } } },
      include: { docente: { select: { id: true, nome: true, codigo: true } } },
      orderBy: { criadaEm: 'desc' },
    });
  }

  async decidir(usuario: UsuarioAutenticado, id: string, dto: DecisaoDto) {
    const cursos = await this.escopo.cursosDoCoordenador(usuario.id);
    const s = await this.prisma.solicitacaoAlteracao.findUniqueOrThrow({ where: { id }, include: { docente: { include: { cursos: true } } } });
    if (!s.docente.cursos.some((c) => cursos.includes(c.cursoId))) {
      throw new NegocioException('FORA_DO_ESCOPO', 'Esta solicitação é de um docente que não está nos seus cursos.', {}, HttpStatus.FORBIDDEN);
    }
    if (s.status !== StatusSolicitacao.PENDENTE) throw new NegocioException('PRAZO_ENCERRADO', 'Solicitação já decidida.');

    await this.prisma.$transaction(async (tx) => {
      if (dto.decisao === 'APROVADA') {
        const alt = s.alteracao as { incluir?: JanelaDto[]; remover?: JanelaDto[] };
        let janelas = await this.janelas(s.docenteId, s.semestreId, tx);
        janelas = [...janelas, ...(alt.incluir ?? []).map(paraJanela)];
        for (const r of alt.remover ?? []) janelas = subtrair(janelas, paraJanela(r));
        await this.gravar(tx, s.docenteId, s.semestreId, janelas);
      }
      await tx.solicitacaoAlteracao.update({
        where: { id },
        data: { status: dto.decisao, decididaPor: usuario.id, decididaEm: new Date(), motivoDecisao: dto.motivo },
      });
    });
    if (s.docente.usuarioId) {
      await this.notificacoes.notificar([s.docente.usuarioId], {
        tipo: 'SOLICITACAO_DECIDIDA',
        titulo: dto.decisao === 'APROVADA' ? 'Solicitação aprovada' : 'Solicitação recusada',
        mensagem: dto.motivo || 'Sua solicitação de alteração de disponibilidade foi analisada.',
        link: '/professor/disponibilidade',
      });
    }
    return { id, status: dto.decisao };
  }

  /** RF-010 / US-04: onde e em quais cursos a disponibilidade do professor foi usada. */
  async agenda(usuario: UsuarioAutenticado) {
    const docenteId = await this.escopo.docenteDoUsuario(usuario.id);
    const semestre = await this.semestres.obter();
    const aulas = await this.prisma.alocacao.findMany({
      where: { docenteId, semestreId: semestre.id },
      include: {
        oferta: { include: { curso: { select: { nome: true, codigo: true } }, disciplina: { select: { nome: true, codigo: true } } } },
        conflitos: { where: { conflito: { status: StatusConflito.ABERTO } }, select: { conflitoId: true } },
      },
      orderBy: [{ diaSemana: 'asc' }, { horaInicio: 'asc' }],
    });
    return aulas.map((a) => ({
      alocacaoId: a.id,
      diaSemana: a.diaSemana,
      horaInicio: deTime(a.horaInicio),
      horaFim: deTime(a.horaFim),
      curso: a.oferta.curso,
      disciplina: a.oferta.disciplina,
      turma: a.oferta.turma,
      status: a.oferta.status,
      emConflito: a.conflitos.length > 0,
    }));
  }

  /** Disponibilidade de um docente para a tela de alocação (coordenador do curso ou Gestão). */
  async paraAlocacao(usuario: UsuarioAutenticado, docenteId: string) {
    if (usuario.papel === PapelUsuario.COORDENADOR) {
      const cursos = await this.escopo.cursosDoCoordenador(usuario.id);
      const vinculo = await this.prisma.docenteCurso.findFirst({ where: { docenteId, cursoId: { in: cursos } } });
      if (!vinculo) throw new NegocioException('DOCENTE_NAO_VINCULADO', 'Docente não vinculado aos seus cursos.', {}, HttpStatus.FORBIDDEN);
    }
    return this.daDocente(docenteId);
  }
}
