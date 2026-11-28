import { Logger, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { EventEmitterModule, OnEvent } from '@nestjs/event-emitter';
import { JwtModule } from '@nestjs/jwt';
import type { Notificacao } from '@prisma/client';
import { Worker } from 'bullmq';
import { CommonModule } from './common/common.module';
import { EVENTOS, EventoAlocacaoGravada } from './common/eventos';
import { PrismaModule } from './common/prisma/prisma.module';
import { CatalogoModule } from './modules/catalogo/catalogo.module';
import { ConflitosModule } from './modules/conflitos/conflitos.module';
import { NotificacoesModule } from './modules/notificacoes/notificacoes.module';
import { CANAL, criarConexaoRedis } from './modules/tempo-real/canal-redis';
import { FILA, VerificacaoConcorrencia } from './modules/tempo-real/verificacao-concorrencia';

/** Repassa ao Redis as notificações criadas no worker, para a API entregar via WebSocket. */
class PonteNotificacoes {
  private readonly pub = criarConexaoRedis('publicador');

  @OnEvent(EVENTOS.notificacaoCriada)
  publicar(n: Notificacao) {
    void this.pub?.publish(CANAL, JSON.stringify(n));
  }
}

@Module({
  imports: [
    EventEmitterModule.forRoot(),
    JwtModule.register({ global: true, secret: process.env.JWT_SECRET ?? 'desenvolvimento-troque-este-segredo' }),
    PrismaModule,
    CommonModule,
    NotificacoesModule,
    CatalogoModule,
    ConflitosModule,
  ],
  providers: [VerificacaoConcorrencia, PonteNotificacoes],
})
class WorkerModule {}

/**
 * Processo worker (Documento de Arquitetura, seção 2.2): consome a fila de verificação de
 * concorrência (RN-004 / PB-15). Mesma base de código da API, sem servidor HTTP.
 */
async function iniciar() {
  const log = new Logger('Worker');
  const conexao = criarConexaoRedis('worker');
  if (!conexao) {
    log.error('REDIS_URL não definida: o worker precisa do Redis.');
    process.exit(1);
  }
  const app = await NestFactory.createApplicationContext(WorkerModule);
  const verificacao = app.get(VerificacaoConcorrencia);
  const worker = new Worker<EventoAlocacaoGravada>(
    FILA,
    async (job) => {
      const inicio = Date.now();
      const r = await verificacao.executar(job.data);
      log.log(`job ${job.id}: ${r.abertos.length} aberto(s), ${r.resolvidos.length} resolvido(s) em ${Date.now() - inicio} ms`);
    },
    { connection: conexao, concurrency: 4 },
  );
  worker.on('failed', (job, err) => log.error(`job ${job?.id} falhou: ${err.message}`));
  log.log(`Worker ouvindo a fila "${FILA}"`);

  const encerrar = async () => {
    await worker.close();
    await app.close();
    process.exit(0);
  };
  process.on('SIGTERM', encerrar);
  process.on('SIGINT', encerrar);
}

void iniciar();
