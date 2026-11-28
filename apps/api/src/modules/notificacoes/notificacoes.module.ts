import { Global, Module } from '@nestjs/common';
import { NotificacoesController } from './notificacoes.controller';
import { NotificacoesService } from './notificacoes.service';

/** RF-025: central de notificações. O gateway WebSocket é registrado no módulo de tempo real. */
@Global()
@Module({ controllers: [NotificacoesController], providers: [NotificacoesService], exports: [NotificacoesService] })
export class NotificacoesModule {}
