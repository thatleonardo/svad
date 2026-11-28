import { Module } from '@nestjs/common';
import { AssinanteRedis } from './assinante-redis';
import { NotificacoesGateway } from './notificacoes.gateway';
import { VerificacaoConcorrencia } from './verificacao-concorrencia';

/** Tempo real (WebSocket) e agendamento da verificação assíncrona de concorrência. */
@Module({ providers: [NotificacoesGateway, AssinanteRedis, VerificacaoConcorrencia], exports: [VerificacaoConcorrencia] })
export class TempoRealModule {}
