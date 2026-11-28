import { HttpStatus, Injectable } from '@nestjs/common';
import { AcaoSecretaria, PapelUsuario, StatusApontamento, StatusOferta, TipoApontamento } from '@prisma/client';
import ExcelJS from 'exceljs';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { NegocioException } from '../../common/erros/negocio.exception';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SemestreAtivoService } from '../../common/semestre-ativo.service';
import { formatarCpf } from '../../common/util/cpf';
import { deTime, NOMES_DIA } from '../../common/util/tempo';
import { OfertasService } from '../catalogo/ofertas.service';
import { NotificacoesService } from '../notificacoes/notificacoes.service';

/** Painel da Secretaria Acadêmica (RF-011 a RF-013, RF-022; RN-007, RN-013). */
@Injectable()
export class SecretariaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly semestres: SemestreAtivoService,
    private readonly ofertas: OfertasService,
    private readonly notificacoes: NotificacoesService,
  ) {}

  /** RN-007: toda visualização/exportação gera registro imutável de auditoria. */
  private registrar(usuarioId: string, acao: AcaoSecretaria, cursoId: string, ip?: string) {
    return this.prisma.logAcessoSecretaria.create({
      data: { usuarioId, acao, cursoId, ip: ip && /^[\d.:a-f]+$/i.test(ip) ? ip.replace(/^::ffff:/, '') : null },
    });
  }

  private async carregarHomologadas(cursoId: string) {
    const semestre = await this.semestres.obter();
    const ofertas = await this.prisma.oferta.findMany({
      where: { cursoId, semestreId: semestre.id, status: StatusOferta.HOMOLOGADO },
      include: {
        disciplina: true,
        alocacoes: { include: { docente: { select: { id: true, codigo: true, nome: true, cpf: true, status: true } } }, orderBy: { diaSemana: 'asc' } },
        apontamentos: { where: { status: StatusApontamento.ABERTO }, select: { id: true } },
      },
      orderBy: [{ disciplinaCodigo: 'asc' }, { turma: 'asc' }],
    });
    const homologadores = await this.prisma.usuario.findMany({
      where: { id: { in: ofertas.map((o) => o.homologadaPor).filter(Boolean) as string[] } },
      select: { id: true, nome: true },
    });
    return ofertas.map((o) => ({
      id: o.id,
      turma: o.turma,
      disciplina: { codigo: o.disciplina.codigo, nome: o.disciplina.nome, cargaHoraria: o.disciplina.cargaHoraria },
      homologadaEm: o.homologadaEm,
      homologadaPor: homologadores.find((h) => h.id === o.homologadaPor)?.nome ?? null,
      aulas: o.alocacoes.map((a) => ({
        docente: a.docente,
        diaSemana: a.diaSemana,
        horaInicio: deTime(a.horaInicio),
        horaFim: deTime(a.horaFim),
        unificada: !!a.unificacaoId,
      })),
    }));
  }

  /** RF-011 / RF-012 */
  async homologadas(usuario: UsuarioAutenticado, cursoId: string, ip?: string) {
    const curso = await this.prisma.curso.findUniqueOrThrow({ where: { id: cursoId } });
    const [ofertas, log] = await Promise.all([this.carregarHomologadas(cursoId), this.registrar(usuario.id, AcaoSecretaria.VISUALIZACAO, cursoId, ip)]);
    return { curso, acessoRegistradoEm: log.ocorridoEm, ofertas };
  }

  /** RF-022: exportação em XLSX ou CSV (também registrada no log). */
  async exportar(usuario: UsuarioAutenticado, cursoId: string, formato: 'xlsx' | 'csv', ip?: string) {
    const curso = await this.prisma.curso.findUniqueOrThrow({ where: { id: cursoId } });
    const ofertas = await this.carregarHomologadas(cursoId);
    await this.registrar(usuario.id, AcaoSecretaria.EXPORTACAO, cursoId, ip);

    const cab = ['Curso', 'Código', 'Disciplina', 'Turma', 'Matrícula docente', 'Docente', 'CPF', 'Dia', 'Início', 'Fim', 'Turmas unificadas'];
    const linhas = ofertas.flatMap((o) =>
      o.aulas.map((a) => [
        curso.nome,
        o.disciplina.codigo,
        o.disciplina.nome,
        o.turma,
        a.docente?.codigo ?? '',
        a.docente?.nome ?? '',
        a.docente ? formatarCpf(a.docente.cpf) : '',
        a.diaSemana ? NOMES_DIA[a.diaSemana] : '',
        a.horaInicio ?? '',
        a.horaFim ?? '',
        a.unificada ? 'Sim' : 'Não',
      ]),
    );
    const nome = `ofertas-homologadas-${curso.codigo.toLowerCase()}`;
    if (formato === 'csv') {
      const esc = (v: string) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
      const csv = '﻿' + [cab, ...linhas].map((l) => l.map((v) => esc(String(v))).join(';')).join('\r\n');
      return { nome: `${nome}.csv`, tipo: 'text/csv; charset=utf-8', conteudo: Buffer.from(csv, 'utf-8') };
    }
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Homologadas');
    ws.addRow(cab).font = { bold: true };
    linhas.forEach((l) => ws.addRow(l));
    ws.columns.forEach((c) => (c.width = 18));
    return {
      nome: `${nome}.xlsx`,
      tipo: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      conteudo: Buffer.from(await wb.xlsx.writeBuffer()),
    };
  }

  /** RF-013 / RN-013 / US-05: devolve a oferta para Rascunho e alerta coordenação e Gestão. */
  async apontar(usuario: UsuarioAutenticado, ofertaId: string, dto: { tipo: TipoApontamento; descricao: string; docenteId?: string }) {
    const r = await this.prisma.$transaction(async (tx) => {
      const o = await tx.oferta.findUniqueOrThrow({
        where: { id: ofertaId },
        include: { disciplina: true, curso: true, alocacoes: { select: { docenteId: true } } },
      });
      if (o.status !== StatusOferta.HOMOLOGADO) {
        throw new NegocioException('OFERTA_HOMOLOGADA', 'Só é possível apontar divergência em ofertas homologadas.', {}, HttpStatus.UNPROCESSABLE_ENTITY);
      }
      const docenteId = dto.docenteId ?? o.alocacoes.find((a) => a.docenteId)?.docenteId;
      if (!docenteId || !o.alocacoes.some((a) => a.docenteId === docenteId)) {
        throw new NegocioException('DOCENTE_NAO_VINCULADO', 'Informe um docente alocado nesta oferta.', {}, HttpStatus.BAD_REQUEST);
      }
      const ap = await tx.apontamentoCadastral.create({
        data: { ofertaId, docenteId, tipo: dto.tipo, descricao: dto.descricao, criadoPor: usuario.id },
      });
      await this.ofertas.mudarStatus(tx, o.id, o.status, StatusOferta.RASCUNHO, `Divergência cadastral: ${dto.descricao}`, usuario.id, {
        homologadaEm: null,
        homologadaPor: null,
      });
      await this.ofertas.recalcular(tx, [o.id], 'Reavaliação após devolução', usuario.id);
      return { ap, o };
    });

    const titulo = `${r.o.disciplina.nome} · ${r.o.turma} voltou para Rascunho`;
    const mensagem = `Divergência apontada pela Secretaria: ${dto.descricao}`;
    await this.notificacoes.notificar(await this.notificacoes.coordenadoresDosCursos([r.o.cursoId]), {
      tipo: 'DEVOLUCAO', titulo, mensagem, link: `/coordenacao/ofertas/${r.o.id}`,
    });
    await this.notificacoes.notificar(await this.notificacoes.usuariosComPapel(PapelUsuario.GESTAO), {
      tipo: 'DEVOLUCAO', titulo: `Devolução: ${r.o.curso.nome}`, mensagem: `${titulo}. ${mensagem}`, link: '/gestao',
    });
    return r.ap;
  }

  apontamentos(status?: StatusApontamento) {
    return this.prisma.apontamentoCadastral.findMany({
      where: status ? { status } : {},
      include: {
        oferta: { include: { disciplina: { select: { nome: true } }, curso: { select: { nome: true, codigo: true } } } },
        docente: { select: { nome: true, codigo: true } },
      },
      orderBy: { criadoEm: 'desc' },
      take: 100,
    });
  }
}
