import { Injectable } from '@nestjs/common';
import { Prisma, StatusApontamento, StatusConflito, StatusOferta } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SemestreAtivoService } from '../../common/semestre-ativo.service';

export interface FiltroAuditoria {
  cursoId?: string;
  dias?: number;
}

const desde = (dias = 30) => new Date(Date.now() - dias * 24 * 60 * 60 * 1000);

/** Painel da Gestão Acadêmica: dashboard (RF-015) e auditoria (RF-017, RF-018). */
@Injectable()
export class AuditoriaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly semestres: SemestreAtivoService,
  ) {}

  /** RF-015: cursos priorizados por 1º Não Iniciado, 2º Rascunho, 3º Em Conflito. */
  async dashboard() {
    const semestre = await this.semestres.obter();
    const [cursos, porStatus, conflitos, devolucoes] = await Promise.all([
      this.prisma.curso.findMany({
        where: { ativo: true },
        include: { coordenacoes: { include: { usuario: { select: { nome: true } } } } },
      }),
      this.prisma.oferta.groupBy({ by: ['cursoId', 'status'], where: { semestreId: semestre.id }, _count: true }),
      this.prisma.conflito.count({ where: { semestreId: semestre.id, status: StatusConflito.ABERTO } }),
      this.prisma.apontamentoCadastral.findMany({
        where: { status: StatusApontamento.ABERTO },
        include: { oferta: { include: { disciplina: { select: { nome: true } }, curso: { select: { nome: true } } } } },
        orderBy: { criadoEm: 'desc' },
      }),
    ]);

    const contagem = (cursoId: string, status: StatusOferta) =>
      porStatus.find((p) => p.cursoId === cursoId && p.status === status)?._count ?? 0;
    const linhas = cursos
      .map((c) => {
        const n = {
          NAO_INICIADO: contagem(c.id, StatusOferta.NAO_INICIADO),
          RASCUNHO: contagem(c.id, StatusOferta.RASCUNHO),
          EM_CONFLITO: contagem(c.id, StatusOferta.EM_CONFLITO),
          HOMOLOGADO: contagem(c.id, StatusOferta.HOMOLOGADO),
        };
        const total = n.NAO_INICIADO + n.RASCUNHO + n.EM_CONFLITO + n.HOMOLOGADO;
        return {
          curso: { id: c.id, codigo: c.codigo, nome: c.nome },
          coordenacao: c.coordenacoes.map((x) => x.usuario.nome),
          ...n,
          total,
          percentualHomologado: total ? Math.round((n.HOMOLOGADO / total) * 100) : 0,
        };
      })
      .filter((l) => l.total > 0)
      .sort((a, b) => b.NAO_INICIADO - a.NAO_INICIADO || b.RASCUNHO - a.RASCUNHO || b.EM_CONFLITO - a.EM_CONFLITO);

    const total = linhas.reduce((s, l) => s + l.total, 0);
    const homologadas = linhas.reduce((s, l) => s + l.HOMOLOGADO, 0);
    const msDia = 24 * 60 * 60 * 1000;
    return {
      semestre: { id: semestre.id, codigo: semestre.codigo, prazoAlocacao: semestre.prazoAlocacao },
      diasParaPrazo: Math.ceil((semestre.prazoAlocacao.getTime() + msDia - Date.now()) / msDia),
      totais: { ofertas: total, percentualHomologado: total ? Math.round((homologadas / total) * 100) : 0, conflitosAbertos: conflitos, devolucoes: devolucoes.length },
      cursos: linhas,
      devolucoes: devolucoes.map((d) => ({
        id: d.id,
        curso: d.oferta.curso.nome,
        disciplina: d.oferta.disciplina.nome,
        turma: d.oferta.turma,
        descricao: d.descricao,
        criadoEm: d.criadoEm,
      })),
    };
  }

  /** RF-018: transições de status (histórico imutável). */
  async historico(f: FiltroAuditoria) {
    const where: Prisma.HistoricoStatusWhereInput = {
      ocorridoEm: { gte: desde(f.dias) },
      ...(f.cursoId ? { oferta: { cursoId: f.cursoId } } : {}),
    };
    const linhas = await this.prisma.historicoStatus.findMany({
      where,
      include: {
        usuario: { select: { nome: true, papel: true } },
        oferta: { include: { disciplina: { select: { nome: true } }, curso: { select: { codigo: true } } } },
      },
      orderBy: { ocorridoEm: 'desc' },
      take: 300,
    });
    return linhas.map((h) => ({
      id: h.id,
      ocorridoEm: h.ocorridoEm,
      oferta: `${h.oferta.disciplina.nome} · ${h.oferta.turma} (${h.oferta.curso.codigo})`,
      de: h.statusAnterior,
      para: h.statusNovo,
      motivo: h.motivo,
      numeroChamado: h.numeroChamado,
      autor: h.usuario ? `${h.usuario.nome}` : 'Sistema',
      papel: h.usuario?.papel ?? null,
    }));
  }

  /** RF-017: o que a Secretaria visualizou ou exportou. */
  async acessos(f: FiltroAuditoria) {
    const linhas = await this.prisma.logAcessoSecretaria.findMany({
      where: { ocorridoEm: { gte: desde(f.dias) }, ...(f.cursoId ? { cursoId: f.cursoId } : {}) },
      include: { usuario: { select: { nome: true } }, curso: { select: { nome: true } } },
      orderBy: { ocorridoEm: 'desc' },
      take: 300,
    });
    return linhas.map((l) => ({ id: l.id, ocorridoEm: l.ocorridoEm, usuario: l.usuario.nome, acao: l.acao, curso: l.curso.nome, ip: l.ip }));
  }

  /** RF-018: alterações cadastrais de docentes (cadastro, vínculo, inativação). */
  async cadastrais(f: FiltroAuditoria) {
    const inicio = desde(f.dias);
    const [novos, vinculos, inativados] = await Promise.all([
      this.prisma.docente.findMany({ where: { criadoEm: { gte: inicio } }, select: { nome: true, codigo: true, criadoEm: true } }),
      this.prisma.docenteCurso.findMany({
        where: { vinculadoEm: { gte: inicio }, ...(f.cursoId ? { cursoId: f.cursoId } : {}) },
        include: { docente: { select: { nome: true, codigo: true } }, curso: { select: { nome: true } } },
      }),
      this.prisma.docente.findMany({ where: { inativadoEm: { gte: inicio } }, select: { nome: true, codigo: true, inativadoEm: true } }),
    ]);
    return [
      ...novos.map((d) => ({ ocorridoEm: d.criadoEm, evento: 'Cadastro', descricao: `${d.nome} (${d.codigo})` })),
      ...vinculos.map((v) => ({ ocorridoEm: v.vinculadoEm, evento: 'Vínculo', descricao: `${v.docente.nome} → ${v.curso.nome}` })),
      ...inativados.map((d) => ({ ocorridoEm: d.inativadoEm!, evento: 'Inativação', descricao: `${d.nome} (${d.codigo})` })),
    ].sort((a, b) => b.ocorridoEm.getTime() - a.ocorridoEm.getTime());
  }
}
