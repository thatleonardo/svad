import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { OrigemDeteccao, PapelUsuario, StatusConflito } from '@prisma/client';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { EscopoService } from '../../common/auth/escopo.service';
import { EVENTOS } from '../../common/eventos';
import { PrismaService, Tx } from '../../common/prisma/prisma.service';
import { deTime, horarioDe, minutosParaHHMM, NOMES_DIA, paraTime } from '../../common/util/tempo';
import { OfertasService } from '../catalogo/ofertas.service';
import { NotificacoesService } from '../notificacoes/notificacoes.service';
import { agruparConflitos, AulaDoDocente, chaveGrupo } from './agrupamento';

export interface ResultadoReconciliacao {
  abertos: string[];
  /** conflitos existentes que ganharam novas aulas (ex.: outra turma entrou no choque) */
  atualizados: string[];
  resolvidos: string[];
  ofertasAfetadas: string[];
}

/** Engine de Conflitos (RN-002, RN-004, RN-012). */
@Injectable()
export class ConflitosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ofertas: OfertasService,
    private readonly escopo: EscopoService,
    private readonly notificacoes: NotificacoesService,
    private readonly eventos: EventEmitter2,
  ) {}

  /**
   * Recalcula os conflitos de um docente no semestre: abre os novos, fecha os que deixaram de existir
   * e recalcula o status das ofertas envolvidas. Usado pela validação síncrona e pela rotina assíncrona.
   */
  async reconciliar(tx: Tx, docenteId: string, semestreId: string, origem: OrigemDeteccao, usuarioId: string | null): Promise<ResultadoReconciliacao> {
    const aulas = await tx.alocacao.findMany({
      where: { docenteId, semestreId, diaSemana: { not: null }, horaInicio: { not: null }, horaFim: { not: null } },
      select: { id: true, ofertaId: true, unificacaoId: true, diaSemana: true, horaInicio: true, horaFim: true },
    });
    const doDocente: AulaDoDocente[] = aulas.map((a) => ({
      id: a.id,
      unificacaoId: a.unificacaoId,
      horario: horarioDe(a.diaSemana, a.horaInicio, a.horaFim)!,
    }));
    const grupos = agruparConflitos(doDocente);
    const abertosAtuais = await tx.conflito.findMany({
      where: { docenteId, semestreId, status: StatusConflito.ABERTO },
      include: { alocacoes: { select: { alocacaoId: true, alocacao: { select: { ofertaId: true } } } } },
    });

    const chavesGrupos = new Map(grupos.map((g) => [chaveGrupo(g.aulaIds), g]));
    const ofertasAfetadas = new Set<string>();
    const resolvidos: string[] = [];
    const atualizados: string[] = [];
    const mantidos = new Set<string>();
    abertosAtuais.forEach((c) => c.alocacoes.forEach((a) => ofertasAfetadas.add(a.alocacao.ofertaId)));

    // 1) conflitos que continuam exatamente iguais
    const pendentes = abertosAtuais.filter((c) => {
      const chave = chaveGrupo(c.alocacoes.map((a) => a.alocacaoId));
      if (!chavesGrupos.has(chave)) return true;
      mantidos.add(chave);
      return false;
    });

    // 2) DEF-02: grupo que mudou de composição atualiza o conflito existente (não fecha e reabre)
    for (const [chave, g] of chavesGrupos) {
      if (mantidos.has(chave)) continue;
      const idx = pendentes.findIndex((c) => c.alocacoes.some((a) => g.aulaIds.includes(a.alocacaoId)));
      if (idx < 0) continue;
      const [c] = pendentes.splice(idx, 1);
      await tx.conflitoAlocacao.deleteMany({ where: { conflitoId: c.id } });
      await tx.conflito.update({
        where: { id: c.id },
        data: {
          diaSemana: g.diaSemana,
          horaInicio: paraTime(minutosParaHHMM(g.inicioMin)),
          horaFim: paraTime(minutosParaHHMM(g.fimMin)),
          alocacoes: { create: g.aulaIds.map((alocacaoId) => ({ alocacaoId })) },
        },
      });
      mantidos.add(chave);
      if (g.aulaIds.some((id) => !c.alocacoes.some((a) => a.alocacaoId === id))) atualizados.push(c.id);
    }

    // 3) os que sobraram deixaram de existir
    for (const c of pendentes) {
      await tx.conflito.update({
        where: { id: c.id },
        data: { status: StatusConflito.RESOLVIDO, resolvidoEm: new Date(), resolvidoPor: usuarioId },
      });
      resolvidos.push(c.id);
    }

    const abertos: string[] = [];
    const ofertaDaAula = new Map(aulas.map((a) => [a.id, a.ofertaId]));
    for (const [chave, g] of chavesGrupos) {
      g.aulaIds.forEach((id) => ofertasAfetadas.add(ofertaDaAula.get(id)!));
      if (mantidos.has(chave)) continue;
      const c = await tx.conflito.create({
        data: {
          semestreId,
          docenteId,
          diaSemana: g.diaSemana,
          horaInicio: paraTime(minutosParaHHMM(g.inicioMin)),
          horaFim: paraTime(minutosParaHHMM(g.fimMin)),
          origem,
          alocacoes: { create: g.aulaIds.map((alocacaoId) => ({ alocacaoId })) },
        },
      });
      abertos.push(c.id);
    }

    if (ofertasAfetadas.size) {
      const motivo = abertos.length ? 'Conflito de horário detectado' : 'Conflito de horário resolvido';
      await this.ofertas.recalcular(tx, [...ofertasAfetadas], motivo, usuarioId);
    }
    return { abertos, atualizados, resolvidos, ofertasAfetadas: [...ofertasAfetadas] };
  }

  /** RN-012: avisa todos os coordenadores envolvidos e o docente, depois do commit. */
  async notificarMudancas(r: ResultadoReconciliacao) {
    for (const id of [...r.abertos, ...r.atualizados]) {
      const c = await this.carregar(id);
      const cursos = [...new Set(c.aulas.map((a) => a.curso.id))];
      const docenteUsuario = await this.notificacoes.usuarioDoDocente(c.docente.id);
      const nomesCursos = [...new Set(c.aulas.map((a) => a.curso.nome))];
      const texto = `${c.docente.nome} · ${NOMES_DIA[c.diaSemana]} ${c.horaInicio}–${c.horaFim} · ${nomesCursos.join(' × ')}`;
      await this.notificacoes.notificar(
        [...(await this.notificacoes.coordenadoresDosCursos(cursos)), docenteUsuario ?? ''],
        { tipo: 'CONFLITO', titulo: 'Conflito de horário', mensagem: texto, link: `/coordenacao/conflitos/${c.id}` },
      );
      this.eventos.emit(EVENTOS.conflitoAberto, { conflitoId: c.id, cursos });
    }
    for (const id of r.resolvidos) {
      const c = await this.carregar(id);
      const cursos = [...new Set(c.aulas.map((a) => a.curso.id))];
      await this.notificacoes.notificar(await this.notificacoes.coordenadoresDosCursos(cursos), {
        tipo: 'CONFLITO_RESOLVIDO',
        titulo: 'Conflito resolvido',
        mensagem: `${c.docente.nome} · ${NOMES_DIA[c.diaSemana]} ${c.horaInicio}–${c.horaFim}`,
        link: '/coordenacao/grade',
      });
      this.eventos.emit(EVENTOS.conflitoResolvido, { conflitoId: c.id, cursos });
    }
  }

  async listar(usuario: UsuarioAutenticado) {
    const cursos = usuario.papel === PapelUsuario.COORDENADOR ? await this.escopo.cursosDoCoordenador(usuario.id) : null;
    const lista = await this.prisma.conflito.findMany({
      where: {
        status: StatusConflito.ABERTO,
        ...(cursos ? { alocacoes: { some: { alocacao: { oferta: { cursoId: { in: cursos } } } } } } : {}),
      },
      orderBy: { abertoEm: 'desc' },
      select: { id: true },
    });
    return Promise.all(lista.map((c) => this.carregar(c.id)));
  }

  async detalhar(usuario: UsuarioAutenticado, id: string) {
    const c = await this.carregar(id);
    if (usuario.papel === PapelUsuario.COORDENADOR) {
      const meus = await this.escopo.cursosDoCoordenador(usuario.id);
      if (!c.aulas.some((a) => meus.includes(a.curso.id))) await this.escopo.garantirCurso(usuario, c.aulas[0].curso.id);
    }
    return c;
  }

  async carregar(id: string) {
    const c = await this.prisma.conflito.findUniqueOrThrow({
      where: { id },
      include: {
        docente: { select: { id: true, nome: true, codigo: true } },
        alocacoes: {
          include: {
            alocacao: {
              include: {
                oferta: {
                  include: {
                    disciplina: true,
                    curso: { include: { coordenacoes: { include: { usuario: { select: { nome: true } } } } } },
                  },
                },
              },
            },
          },
        },
      },
    });
    return {
      id: c.id,
      status: c.status,
      origem: c.origem,
      abertoEm: c.abertoEm,
      resolvidoEm: c.resolvidoEm,
      docente: c.docente,
      diaSemana: c.diaSemana,
      horaInicio: deTime(c.horaInicio)!,
      horaFim: deTime(c.horaFim)!,
      aulas: c.alocacoes.map(({ alocacao: a }) => ({
        alocacaoId: a.id,
        ofertaId: a.ofertaId,
        status: a.oferta.status,
        turma: a.oferta.turma,
        disciplina: { codigo: a.oferta.disciplina.codigo, nome: a.oferta.disciplina.nome },
        curso: { id: a.oferta.curso.id, codigo: a.oferta.curso.codigo, nome: a.oferta.curso.nome },
        coordenacao: a.oferta.curso.coordenacoes.map((x) => x.usuario.nome),
        diaSemana: a.diaSemana,
        horaInicio: deTime(a.horaInicio),
        horaFim: deTime(a.horaFim),
      })),
    };
  }
}
