import { OnEvent } from '@nestjs/event-emitter';
import { JwtService } from '@nestjs/jwt';
import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Notificacao } from '@prisma/client';
import type { Server, Socket } from 'socket.io';
import { EVENTOS } from '../../common/eventos';
import { origensPermitidas } from '../../common/origens';
import { NOTIFICACAO_REMOTA } from './assinante-redis';

/**
 * RF-025 / RNF-013: notificações em tempo real via WebSocket (Socket.IO).
 * Cada usuário entra na sala `usuario:{id}` ao conectar com o token de acesso.
 */
@WebSocketGateway({ cors: { origin: origensPermitidas(), credentials: true } })
export class NotificacoesGateway implements OnGatewayConnection {
  @WebSocketServer() server!: Server;

  constructor(private readonly jwt: JwtService) {}

  async handleConnection(cliente: Socket) {
    try {
      const token = (cliente.handshake.auth?.token as string) ?? '';
      const p = await this.jwt.verifyAsync<{ id: string; tipo: string }>(token);
      if (p.tipo !== 'acesso') throw new Error();
      await cliente.join(`usuario:${p.id}`);
    } catch {
      cliente.disconnect(true);
    }
  }

  /** Notificações criadas neste processo (API) ou recebidas do worker via Redis. */
  @OnEvent(EVENTOS.notificacaoCriada)
  @OnEvent(NOTIFICACAO_REMOTA)
  entregar(n: Pick<Notificacao, 'usuarioId'>) {
    this.server?.to(`usuario:${n.usuarioId}`).emit('notificacao.nova', n);
  }
}
