import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { OrigemDeteccao } from '@prisma/client';
import { Queue } from 'bullmq';
import { EVENTOS, EventoAlocacaoGravada } from '../../common/eventos';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ConflitosService } from '../conflitos/conflitos.service';
import type Redis from 'ioredis';
import { criarConexaoRedis, fecharRedis } from './canal-redis';

export const FILA = 'verificacao-concorrencia';
/** RNF-003: a verificação roda 2 s depois da gravação e precisa terminar em até 5 s. */
export const ATRASO_MS = 2000;

/**
 * RN-004 / PB-15: segunda camada contra condição de corrida (ADR-04).
 * Cada gravação agenda uma reverificação de todas as aulas do docente. Com Redis, o job vai para a
 * fila BullMQ e é processado pelo worker; sem Redis (desenvolvimento), roda no próprio processo.
 */
@Injectable()
export class VerificacaoConcorrencia implements OnModuleDestroy {
  private readonly log = new Logger('Concorrencia');
  private readonly fila: Queue | null;
  private readonly conexao: Redis | null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly conflitos: ConflitosService,
  ) {
    this.conexao = criarConexaoRedis('fila');
    this.fila = this.conexao ? new Queue(FILA, { connection: this.conexao }) : null;
  }

  @OnEvent(EVENTOS.alocacaoGravada)
  async agendar(e: EventoAlocacaoGravada) {
    if (this.fila) {
      // jobId com janela de tempo: várias gravações seguidas do mesmo docente viram uma verificação
      const janela = Math.floor(Date.now() / ATRASO_MS);
      await this.fila.add('verificar', e, {
        delay: ATRASO_MS,
        jobId: `${e.docenteId}-${janela}`,
        removeOnComplete: 1000,
        removeOnFail: 1000,
        attempts: 3,
      });
    } else {
      setTimeout(() => void this.executar(e).catch((err) => this.log.error(err)), ATRASO_MS).unref();
    }
  }

  /** Reverifica o docente; se achar choque não registrado, abre o conflito (origem: rotina assíncrona). */
  async executar(e: EventoAlocacaoGravada) {
    const r = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM docente WHERE id = ${e.docenteId}::uuid FOR UPDATE`;
      return this.conflitos.reconciliar(tx, e.docenteId, e.semestreId, OrigemDeteccao.ROTINA_ASSINCRONA, null);
    });
    if (r.abertos.length || r.atualizados.length || r.resolvidos.length) {
      this.log.warn(`Docente ${e.docenteId}: ${r.abertos.length} conflito(s) aberto(s) pela rotina assíncrona`);
      await this.conflitos.notificarMudancas(r);
    }
    return r;
  }

  async onModuleDestroy() {
    // DEF-06: não esperar indefinidamente pelo Redis ao encerrar
    if (this.fila) await Promise.race([this.fila.close(), new Promise((ok) => setTimeout(ok, 2000).unref())]).catch(() => undefined);
    await fecharRedis(this.conexao);
  }
}
