import { HttpStatus, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { OrigemDeteccao, StatusDocente, StatusOferta } from '@prisma/client';
import { DiaSemana, Horario } from '@svad/shared';
import type { UsuarioAutenticado } from '../../common/auth/auth.tipos';
import { EscopoService } from '../../common/auth/escopo.service';
import { NegocioException } from '../../common/erros/negocio.exception';
import { EVENTOS, EventoAlocacaoGravada } from '../../common/eventos';
import { PrismaService, Tx } from '../../common/prisma/prisma.service';
import { SemestreAtivoService } from '../../common/semestre-ativo.service';
import { deTime, horarioDe, NOMES_DIA, paraTime } from '../../common/util/tempo';
import { incluirOferta, OfertasService } from '../catalogo/ofertas.service';
import { ConflitosService, ResultadoReconciliacao } from '../conflitos/conflitos.service';
import { DisponibilidadeService } from '../disponibilidade/disponibilidade.service';
import { contem } from '../disponibilidade/janelas';
import { SalvarAulaDto } from './alocacao.dto';

/**
 * Alocação docente com validação em tempo real (RF-003, RN-002, RN-003, RN-015, RN-011).
 *
 * Fluxo (Documento de Arquitetura, seção 7): a transação bloqueia o docente com SELECT … FOR UPDATE,
 * de modo que duas gravações simultâneas do mesmo docente são serializadas (ADR-04). Choque com oferta
 * homologada é recusado; choque no mesmo curso/disciplina pede unificação; os demais choques são
 * registrados como conflito (ADR-05) e bloqueiam a homologação (RN-014).
 */
@Injectable()
export class AlocacaoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly escopo: EscopoService,
    private readonly semestres: SemestreAtivoService,
    private readonly ofertas: OfertasService,
    private readonly conflitos: ConflitosService,
    private readonly disponibilidade: DisponibilidadeService,
    private readonly eventos: EventEmitter2,
  ) {}

  /** Adiciona uma aula semanal (vazia ou já preenchida) à oferta. */
  async adicionar(usuario: UsuarioAutenticado, ofertaId: string, dto: SalvarAulaDto) {
    const oferta = await this.prisma.oferta.findUniqueOrThrow({ where: { id: ofertaId } });
    await this.escopo.garantirCurso(usuario, oferta.cursoId);
    OfertasService.garantirEditavel(oferta);
    const aula = await this.prisma.alocacao.create({
      data: { ofertaId, semestreId: oferta.semestreId, criadoPor: usuario.id },
    });
    return this.salvar(usuario, aula.id, dto);
  }

  async remover(usuario: UsuarioAutenticado, alocacaoId: string) {
    const r = await this.prisma.$transaction(async (tx) => {
      const aula = await tx.alocacao.findUniqueOrThrow({ where: { id: alocacaoId }, include: { oferta: true } });
      await this.escopo.garantirCurso(usuario, aula.oferta.cursoId, tx);
      OfertasService.garantirEditavel(aula.oferta);
      if (aula.docenteId) await this.travarDocente(tx, aula.docenteId);
      await tx.alocacao.delete({ where: { id: alocacaoId } });
      const rec = aula.docenteId
        ? await this.conflitos.reconciliar(tx, aula.docenteId, aula.semestreId, OrigemDeteccao.SINCRONA, usuario.id)
        : vazio();
      await this.ofertas.recalcular(tx, [aula.ofertaId], 'Aula removida', usuario.id);
      return { rec, ofertaId: aula.ofertaId, docenteId: aula.docenteId, semestreId: aula.semestreId };
    });
    await this.posGravacao(r.rec, r.docenteId, r.semestreId);
    return this.ofertaAtual(r.ofertaId);
  }

  async salvar(usuario: UsuarioAutenticado, alocacaoId: string, dto: SalvarAulaDto) {
    const semestre = await this.semestres.obter();
    if (!SemestreAtivoService.dentroDoPrazo(semestre.prazoAlocacao)) {
      throw new NegocioException('PRAZO_ENCERRADO', 'O prazo de alocação do semestre terminou. Fale com a Gestão Acadêmica.');
    }

    const r = await this.prisma.$transaction(
      async (tx) => {
        const aula = await tx.alocacao.findUniqueOrThrow({ where: { id: alocacaoId }, include: { oferta: true } });
        await this.escopo.garantirCurso(usuario, aula.oferta.cursoId, tx);
        OfertasService.garantirEditavel(aula.oferta);

        // valores finais (undefined = mantém; null = limpa)
        const docenteId = dto.docenteId !== undefined ? dto.docenteId : aula.docenteId;
        const diaSemana = dto.diaSemana !== undefined ? dto.diaSemana : aula.diaSemana;
        const horaInicio = dto.horaInicio !== undefined ? dto.horaInicio : deTime(aula.horaInicio);
        const horaFim = dto.horaFim !== undefined ? dto.horaFim : deTime(aula.horaFim);
        if (horaInicio && horaFim && horaFim <= horaInicio) {
          throw new NegocioException('FORA_DISPONIBILIDADE', 'O horário de fim deve ser depois do início.', {}, HttpStatus.BAD_REQUEST);
        }

        // ADR-04: trava os docentes envolvidos (novo e anterior) na ordem dos ids, evitando deadlock
        const travar = [...new Set([docenteId, aula.docenteId].filter(Boolean) as string[])].sort();
        for (const id of travar) await this.travarDocente(tx, id);

        let foraDisponibilidade = false;
        let unificacaoId: string | null = null;
        const horario = docenteId && diaSemana && horaInicio && horaFim ? Horario.de(diaSemana as DiaSemana, horaInicio, horaFim) : null;

        if (docenteId) {
          const docente = await tx.docente.findUniqueOrThrow({ where: { id: docenteId }, include: { cursos: true } });
          if (docente.status === StatusDocente.INATIVO) {
            throw new NegocioException('DOCENTE_INATIVO', `${docente.nome} está inativo(a) e não pode receber novas alocações (RN-010).`);
          }
          if (!docente.cursos.some((c) => c.cursoId === aula.oferta.cursoId)) {
            throw new NegocioException('DOCENTE_NAO_VINCULADO', 'Vincule o docente ao curso antes de alocá-lo.');
          }
        }

        if (horario && docenteId) {
          // RN-015: disponibilidade declarada
          const janelas = await this.disponibilidade.janelas(docenteId, aula.semestreId, tx);
          const cabe = contem(janelas, { diaSemana: horario.diaSemana, inicioMin: horario.inicioMin, fimMin: horario.fimMin });
          if (!cabe && !dto.confirmarForaDisponibilidade) {
            throw new NegocioException('FORA_DISPONIBILIDADE', 'O horário está fora da disponibilidade declarada pelo docente. Deseja alocar mesmo assim?', {
              disponibilidade: janelas.map((j) => ({ diaSemana: j.diaSemana, inicio: hhmm(j.inicioMin), fim: hhmm(j.fimMin) })),
            });
          }
          foraDisponibilidade = !cabe;

          // choques com as demais aulas do docente no semestre
          const outras = await tx.alocacao.findMany({
            where: { docenteId, semestreId: aula.semestreId, diaSemana: horario.diaSemana, id: { not: aula.id } },
            include: { oferta: { include: { curso: true, disciplina: true } } },
          });
          const choques = outras.filter((o) => horarioDe(o.diaSemana, o.horaInicio, o.horaFim)?.sobrepoe(horario));

          // RN-002: choque com oferta homologada é recusado
          const homologada = choques.find((c) => c.oferta.status === StatusOferta.HOMOLOGADO);
          if (homologada) {
            throw new NegocioException(
              'CONFLITO_HOMOLOGADO',
              `O docente já está alocado em ${homologada.oferta.curso.nome} · ${homologada.oferta.disciplina.nome} (turma ${homologada.oferta.turma}), ${NOMES_DIA[homologada.diaSemana!]} ${deTime(homologada.horaInicio)}–${deTime(homologada.horaFim)}, oferta homologada. Escolha outro horário ou abra um chamado.`,
              { curso: homologada.oferta.curso.nome, disciplina: homologada.oferta.disciplina.nome, turma: homologada.oferta.turma },
            );
          }

          // RN-003: mesmo curso + mesma disciplina + mesmo horário = turmas juntas (pede confirmação)
          const unificaveis = choques.filter(
            (c) =>
              c.oferta.cursoId === aula.oferta.cursoId &&
              c.oferta.disciplinaCodigo === aula.oferta.disciplinaCodigo &&
              c.ofertaId !== aula.ofertaId &&
              deTime(c.horaInicio) === horaInicio &&
              deTime(c.horaFim) === horaFim,
          );
          if (unificaveis.length) {
            if (!dto.confirmarUnificacao) {
              throw new NegocioException('UNIFICACAO_NECESSARIA', 'As turmas estarão juntas nessa aula?', {
                turmas: unificaveis.map((u) => ({ turma: u.oferta.turma, disciplina: u.oferta.disciplina.nome })),
                horario: `${NOMES_DIA[horario.diaSemana]} ${horaInicio}–${horaFim}`,
              });
            }
            unificacaoId =
              unificaveis.find((u) => u.unificacaoId)?.unificacaoId ??
              (await tx.unificacaoTurma.create({ data: { confirmadaPor: usuario.id, observacao: dto.observacaoUnificacao } })).id;
            await tx.alocacao.updateMany({ where: { id: { in: unificaveis.map((u) => u.id) } }, data: { unificacaoId } });
          }
        }

        await tx.alocacao.update({
          where: { id: aula.id },
          data: {
            docenteId,
            diaSemana,
            horaInicio: horaInicio ? paraTime(horaInicio) : null,
            horaFim: horaFim ? paraTime(horaFim) : null,
            foraDisponibilidade,
            unificacaoId,
          },
        });

        // reconcilia conflitos do docente atual e do anterior (se trocou)
        const rec = vazio();
        for (const id of travar) {
          const parcial = await this.conflitos.reconciliar(tx, id, aula.semestreId, OrigemDeteccao.SINCRONA, usuario.id);
          rec.abertos.push(...parcial.abertos);
          rec.atualizados.push(...parcial.atualizados);
          rec.resolvidos.push(...parcial.resolvidos);
        }
        await this.ofertas.recalcular(tx, [aula.ofertaId], 'Alocação de docente', usuario.id);
        return { rec, ofertaId: aula.ofertaId, docentes: travar, semestreId: aula.semestreId };
      },
      { timeout: 15_000 },
    );

    for (const d of r.docentes) await this.posGravacao(d === r.docentes[0] ? r.rec : vazio(), d, r.semestreId);
    const oferta = await this.ofertaAtual(r.ofertaId);
    // conflito em que a aula gravada ficou (o front abre o painel do conflito com as sugestões da IA)
    const conflitoId = oferta.aulas.find((a) => a.id === alocacaoId)?.conflitoId ?? null;
    return { oferta, conflitoId };
  }

  /** SELECT … FOR UPDATE na linha do docente (ADR-04). */
  private async travarDocente(tx: Tx, docenteId: string) {
    await tx.$queryRaw`SELECT id FROM docente WHERE id = ${docenteId}::uuid FOR UPDATE`;
  }

  /** Depois do commit: notifica conflitos e agenda a verificação assíncrona (RN-004 / PB-15). */
  private async posGravacao(rec: ResultadoReconciliacao, docenteId: string | null, semestreId: string) {
    await this.conflitos.notificarMudancas(rec);
    if (docenteId) this.eventos.emit(EVENTOS.alocacaoGravada, { docenteId, semestreId } satisfies EventoAlocacaoGravada);
  }

  private async ofertaAtual(ofertaId: string) {
    return this.ofertas.apresentar(await this.prisma.oferta.findUniqueOrThrow({ where: { id: ofertaId }, include: incluirOferta }));
  }

  /** Central flutuante de pendências do coordenador (RF-004, US-03). */
  async pendencias(usuario: UsuarioAutenticado) {
    const cursos = await this.escopo.cursosDoCoordenador(usuario.id);
    const semestre = await this.semestres.obter();
    const [conflitos, ofertas, solicitacoes] = await Promise.all([
      this.conflitos.listar(usuario),
      this.prisma.oferta.findMany({
        where: { cursoId: { in: cursos }, semestreId: semestre.id, status: { in: [StatusOferta.NAO_INICIADO, StatusOferta.RASCUNHO] } },
        include: { disciplina: { select: { nome: true } }, alocacoes: true },
        orderBy: { disciplinaCodigo: 'asc' },
      }),
      this.prisma.solicitacaoAlteracao.count({
        where: { status: 'PENDENTE', docente: { cursos: { some: { cursoId: { in: cursos } } } } },
      }),
    ]);
    const incompletas = ofertas.filter(
      (o) => o.status === StatusOferta.RASCUNHO && o.alocacoes.some((a) => !a.docenteId || !a.diaSemana || !a.horaInicio || !a.horaFim),
    );
    const naoIniciadas = ofertas.filter((o) => o.status === StatusOferta.NAO_INICIADO);
    const prontas = ofertas.filter((o) => o.status === StatusOferta.RASCUNHO && !incompletas.includes(o));
    const nome = (o: (typeof ofertas)[number]) => `${o.disciplina.nome} · ${o.turma}`;
    const itens = [
      ...conflitos.map((c) => ({
        tipo: 'CONFLITO' as const,
        titulo: `${[...new Set(c.aulas.map((a) => a.curso.codigo))].join(' × ')} · ${c.docente.nome}`,
        detalhe: `${NOMES_DIA[c.diaSemana]} ${c.horaInicio}–${c.horaFim}`,
        link: `/coordenacao/conflitos/${c.id}`,
      })),
      ...incompletas.map((o) => ({ tipo: 'RASCUNHO' as const, titulo: nome(o), detalhe: 'Aula sem docente, dia ou horário', link: `/coordenacao/ofertas/${o.id}` })),
      ...naoIniciadas.map((o) => ({ tipo: 'NAO_INICIADO' as const, titulo: nome(o), detalhe: 'Nenhuma aula preenchida', link: `/coordenacao/ofertas/${o.id}` })),
      ...prontas.map((o) => ({ tipo: 'PRONTA' as const, titulo: nome(o), detalhe: 'Pronta para homologar', link: `/coordenacao/ofertas/${o.id}` })),
      ...(solicitacoes
        ? [{ tipo: 'SOLICITACAO' as const, titulo: `${solicitacoes} solicitação(ões) fora do prazo`, detalhe: 'Aguardando sua decisão', link: '/coordenacao/solicitacoes' }]
        : []),
    ];
    return { total: itens.filter((i) => i.tipo !== 'PRONTA').length, itens };
  }
}

const vazio = (): ResultadoReconciliacao => ({ abertos: [], atualizados: [], resolvidos: [], ofertasAfetadas: [] });
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
