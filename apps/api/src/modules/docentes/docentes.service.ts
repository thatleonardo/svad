import { HttpStatus, Injectable } from '@nestjs/common';
import { PapelUsuario, Prisma, StatusDocente, StatusOferta } from '@prisma/client';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { EscopoService } from '../../common/auth/escopo.service';
import { NegocioException } from '../../common/erros/negocio.exception';
import { PrismaService } from '../../common/prisma/prisma.service';
import { cpfValido, normalizarCpf } from '../../common/util/cpf';
import { OfertasService } from '../catalogo/ofertas.service';
import { NotificacoesService } from '../notificacoes/notificacoes.service';
import { CriarDocenteDto } from './docentes.dto';

const incluirCursos = {
  cursos: { include: { curso: { select: { id: true, codigo: true, nome: true } } } },
} satisfies Prisma.DocenteInclude;

type DocenteComCursos = Prisma.DocenteGetPayload<{ include: typeof incluirCursos }>;

/** Gestão docente: cadastro único por CPF (RN-008/009), vínculo (RF-007) e inativação (RN-010). */
@Injectable()
export class DocentesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly escopo: EscopoService,
    private readonly ofertas: OfertasService,
    private readonly notificacoes: NotificacoesService,
  ) {}

  /** Lista docentes; o coordenador pode filtrar pelos vinculados a um curso. CPF sai mascarado (interceptor). */
  async listar(usuario: UsuarioAutenticado, filtro: { cursoId?: string; busca?: string }) {
    if (filtro.cursoId) await this.escopo.garantirCurso(usuario, filtro.cursoId);
    const busca = filtro.busca?.trim();
    const docentes = await this.prisma.docente.findMany({
      where: {
        ...(filtro.cursoId ? { cursos: { some: { cursoId: filtro.cursoId } } } : {}),
        ...(busca
          ? {
              OR: [
                { nome: { contains: busca, mode: 'insensitive' } },
                { codigo: { contains: busca, mode: 'insensitive' } },
                ...(normalizarCpf(busca).length >= 3 ? [{ cpf: { contains: normalizarCpf(busca) } }] : []),
              ],
            }
          : {}),
      },
      include: incluirCursos,
      orderBy: { nome: 'asc' },
    });
    return docentes.map(apresentar);
  }

  /** US-01: busca pelo CPF antes de cadastrar (abre o vínculo rápido se já existir). */
  async buscarPorCpf(cpf: string) {
    const c = normalizarCpf(cpf);
    if (!cpfValido(c)) throw new NegocioException('CPF_INVALIDO', 'CPF inválido.', {}, HttpStatus.BAD_REQUEST);
    const d = await this.prisma.docente.findUnique({ where: { cpf: c }, include: incluirCursos });
    return d ? apresentar(d) : null;
  }

  /** RF-002 / RN-008 / RN-009 */
  async criar(usuario: UsuarioAutenticado, dto: CriarDocenteDto) {
    const cpf = normalizarCpf(dto.cpf);
    if (!cpfValido(cpf)) throw new NegocioException('CPF_INVALIDO', 'CPF inválido: confira os dígitos.', {}, HttpStatus.BAD_REQUEST);
    await this.escopo.garantirCurso(usuario, dto.cursoId);

    const existente = await this.prisma.docente.findUnique({ where: { cpf }, include: incluirCursos });
    if (existente) {
      throw new NegocioException('CPF_JA_CADASTRADO', 'Docente já cadastrado no sistema.', { docente: apresentar(existente) });
    }
    const d = await this.prisma.docente.create({
      data: {
        nome: dto.nome.trim(),
        cpf,
        email: dto.email.toLowerCase(),
        criadoPor: usuario.id,
        cursos: { create: { cursoId: dto.cursoId, vinculadoPor: usuario.id } },
      },
      include: incluirCursos,
    });
    return apresentar(d);
  }

  /** RF-007: vínculo rápido de docente já cadastrado ao curso do coordenador. */
  async vincular(usuario: UsuarioAutenticado, docenteId: string, cursoId: string) {
    await this.escopo.garantirCurso(usuario, cursoId);
    const d = await this.prisma.docente.findUniqueOrThrow({ where: { id: docenteId } });
    if (d.status === StatusDocente.INATIVO) {
      throw new NegocioException('DOCENTE_INATIVO', 'Docente inativo não pode ser vinculado.');
    }
    await this.prisma.docenteCurso.upsert({
      where: { docenteId_cursoId: { docenteId, cursoId } },
      create: { docenteId, cursoId, vinculadoPor: usuario.id },
      update: {},
    });
    return apresentar(await this.prisma.docente.findUniqueOrThrow({ where: { id: docenteId }, include: incluirCursos }));
  }

  /**
   * RN-010 / US-06: só a Secretaria inativa. O docente sai das aulas de ofertas não homologadas
   * (que voltam a Rascunho) e os coordenadores são avisados; homologadas são sinalizadas à Gestão.
   */
  async inativar(usuario: UsuarioAutenticado, docenteId: string) {
    const resultado = await this.prisma.$transaction(async (tx) => {
      const d = await tx.docente.findUniqueOrThrow({ where: { id: docenteId } });
      if (d.status === StatusDocente.INATIVO) {
        throw new NegocioException('DOCENTE_INATIVO', 'Docente já está inativo.');
      }
      await tx.docente.update({
        where: { id: docenteId },
        data: { status: StatusDocente.INATIVO, inativadoEm: new Date(), inativadoPor: usuario.id },
      });
      const aulas = await tx.alocacao.findMany({
        where: { docenteId },
        include: { oferta: { select: { id: true, status: true, cursoId: true } } },
      });
      const abertas = aulas.filter((a) => a.oferta.status !== StatusOferta.HOMOLOGADO);
      const homologadas = aulas.filter((a) => a.oferta.status === StatusOferta.HOMOLOGADO);
      if (abertas.length) {
        await tx.alocacao.updateMany({ where: { id: { in: abertas.map((a) => a.id) } }, data: { docenteId: null } });
        await this.ofertas.recalcular(tx, abertas.map((a) => a.ofertaId), `Docente ${d.codigo} inativado`, usuario.id);
      }
      return { docente: d, cursosAfetados: [...new Set(abertas.map((a) => a.oferta.cursoId))], homologadas: homologadas.length };
    });

    const { docente, cursosAfetados, homologadas } = resultado;
    if (cursosAfetados.length) {
      await this.notificacoes.notificar(await this.notificacoes.coordenadoresDosCursos(cursosAfetados), {
        tipo: 'INATIVACAO',
        titulo: 'Docente inativado',
        mensagem: `${docente.nome} foi inativado(a) pela Secretaria. As aulas dele(a) nas ofertas não homologadas precisam de novo docente.`,
        link: '/coordenacao/grade',
      });
    }
    if (homologadas) {
      await this.notificacoes.notificar(await this.notificacoes.usuariosComPapel(PapelUsuario.GESTAO), {
        tipo: 'INATIVACAO',
        titulo: 'Docente inativado com ofertas homologadas',
        mensagem: `${docente.nome} tem ${homologadas} aula(s) em ofertas homologadas. Avalie a reabertura.`,
        link: '/gestao/auditoria',
      });
    }
    return { id: docente.id, status: StatusDocente.INATIVO, aulasLiberadas: cursosAfetados.length > 0, homologadas };
  }
}

function apresentar(d: DocenteComCursos) {
  return {
    id: d.id,
    codigo: d.codigo,
    nome: d.nome,
    cpf: d.cpf,
    email: d.email,
    status: d.status,
    inativadoEm: d.inativadoEm,
    cursos: d.cursos.map((c) => c.curso),
  };
}
