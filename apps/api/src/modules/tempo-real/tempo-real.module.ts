import { Module } from '@nestjs/common';
import { NotificacoesGateway } from './notificacoes.gateway';
import { VerificacaoConcorrencia } from './verificacao-concorrencia';

/** Tempo real (WebSocket) e agendamento da verificação assíncrona de concorrência. */
@Module({ providers: [NotificacoesGateway, VerificacaoConcorrencia], exports: [VerificacaoConcorrencia] })
export class TempoRealModule {}
