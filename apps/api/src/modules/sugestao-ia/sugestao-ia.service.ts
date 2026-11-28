import { HttpStatus, Injectable } from '@nestjs/common';
import { PapelUsuario, StatusOferta } from '@prisma/client';
import { Horario } from '@svad/shared';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { EscopoService } from '../../common/auth/escopo.service';
import { NegocioException } from '../../common/erros/negocio.exception';
import { PrismaService } from '../../common/prisma/prisma.service';
import { horarioDe } from '../../common/util/tempo';
import { AlocacaoService } from '../alocacao/alocacao.service';
import { DisponibilidadeService } from '../disponibilidade/disponibilidade.service';
import { Candidato, recalibrarPesos, sugerirHorarios } from './motor';

/** RF-019 / US-07: sugestões de 2–3 horários alternativos quando há conflito. */
@Injectable()
export class SugestaoIaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly escopo: EscopoService,
    private readonly disponibilidade: DisponibilidadeService,
    private readonly alocacao: AlocacaoService,
  ) {}

  async sugerir(usuario: UsuarioAutenticado, conflitoId: string, alocacaoId?: string) {
    const conflito = await this.prisma.conflito.findUniqueOrThrow({
      where: { id: conflitoId },
      include: { alocacoes: { include: { alocacao: { include: { oferta: true } } } } },
    });
    const meusCursos = usuario.papel === PapelUsuario.COORDENADOR ? await this.escopo.cursosDoCoordenador(usuario.id) : null;

    // qual aula mover: a indicada, ou a do curso do coordenador que ainda pode ser editada
    const candidatas = conflito.alocacoes
      .map((c) => c.alocacao)
      .filter((a) => a.oferta.status !== StatusOferta.HOMOLOGADO && (!meusCursos || meusCursos.includes(a.oferta.cursoId)));
    const aula = alocacaoId ? candidatas.find((a) => a.id === alocacaoId) : candidatas[0];
    if (!aula) {
      throw new NegocioException('FORA_DO_ESCOPO', 'Nenhuma aula deste conflito pode ser alterada por você.', {}, HttpStatus.FORBIDDEN);
    }
    const atual = horarioDe(aula.diaSemana, aula.horaInicio, aula.horaFim)!;

    const [janelas, doDocente, daTurma, historico] = await Promise.all([
      this.disponibilidade.janelas(aula.docenteId!, aula.semestreId),
      this.prisma.alocacao.findMany({
        where: { docenteId: aula.docenteId, semestreId: aula.semestreId, id: { not: aula.id }, diaSemana: { not: null } },
      }),
      this.prisma.alocacao.findMany({
        where: {
          semestreId: aula.semestreId,
          id: { not: aula.id },
          diaSemana: { not: null },
          oferta: { cursoId: aula.oferta.cursoId, turma: aula.oferta.turma },
        },
      }),
      this.prisma.sugestaoIa.findMany({ where: { respondidaEm: { not: null } }, orderBy: { criadaEm: 'desc' }, take: 200 }),
    ]);

    const horarios = (lista: typeof doDocente) =>
      lista
        .filter((a) => !(aula.unificacaoId && a.unificacaoId === aula.unificacaoId))
        .map((a) => horarioDe(a.diaSemana, a.horaInicio, a.horaFim))
        .filter((h): h is Horario => !!h);

    const candidatos = sugerirHorarios({
      atual,
      disponibilidade: janelas,
      ocupacoesDocente: horarios(doDocente),
      ocupacoesTurma: horarios(daTurma),
      pesos: recalibrarPesos(historico.map((h) => ({ candidatos: h.candidatos as unknown as Candidato[], indiceAceito: h.indiceAceito }))),
    });

    const registro = await this.prisma.sugestaoIa.create({
      data: { conflitoId, alocacaoId: aula.id, candidatos: candidatos as unknown as object },
    });
    return { sugestaoId: registro.id, alocacaoId: aula.id, ofertaId: aula.ofertaId, candidatos };
  }

  /** Aplica a sugestão escolhida (1 clique) — passa pela mesma validação de qualquer alocação. */
  async aplicar(usuario: UsuarioAutenticado, sugestaoId: string, indice: number) {
    const s = await this.prisma.sugestaoIa.findUniqueOrThrow({ where: { id: sugestaoId } });
    const c = (s.candidatos as unknown as Candidato[])[indice];
    if (!c) throw new NegocioException('FORA_DISPONIBILIDADE', 'Sugestão inexistente.', {}, HttpStatus.BAD_REQUEST);
    const resultado = await this.alocacao.salvar(usuario, s.alocacaoId, { diaSemana: c.diaSemana, horaInicio: c.inicio, horaFim: c.fim });
    await this.prisma.sugestaoIa.update({ where: { id: s.id }, data: { indiceAceito: indice, respondidaEm: new Date() } });
    return resultado;
  }

  /** Registra que o coordenador fechou as sugestões sem aplicar (alimenta a recalibração). */
  async descartar(sugestaoId: string) {
    await this.prisma.sugestaoIa.updateMany({ where: { id: sugestaoId, respondidaEm: null }, data: { respondidaEm: new Date() } });
  }
}
