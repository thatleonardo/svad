import { Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { JwtService } from '@nestjs/jwt';
import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Notificacao } from '@prisma/client';
import type Redis from 'ioredis';
import type { Server, Socket } from 'socket.io';
import { EVENTOS } from '../../common/eventos';
import { CANAL, criarConexaoRedis } from './canal-redis';

/**
 * RF-025 / RNF-013: notificações em tempo real via WebSocket (Socket.IO).
 * Cada usuário entra na sala `usuario:{id}` ao conectar com o token de acesso.
 */
@WebSocketGateway({ cors: { origin: process.env.WEB_ORIGIN?.split(',') ?? true, credentials: true } })
export class NotificacoesGateway implements OnGatewayConnection, OnModuleInit, OnModuleDestroy {
  @WebSocketServer() server!: Server;
  private readonly log = new Logger('TempoReal');
  private assinante: Redis | null = null;

  constructor(private readonly jwt: JwtService) {}

  onModuleInit() {
    // notificações criadas pelo worker chegam pelo Redis
    this.assinante = criarConexaoRedis('assinante');
    if (!this.assinante) return;
    void this.assinante.subscribe(CANAL);
    this.assinante.on('message', (_canal, msg) => this.entregar(JSON.parse(msg)));
  }

  async onModuleDestroy() {
    await this.assinante?.quit().catch(() => undefined);
  }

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

  /** Notificações criadas neste processo (API). */
  @OnEvent(EVENTOS.notificacaoCriada)
  local(n: Notificacao) {
    this.entregar(n);
  }

  private entregar(n: Pick<Notificacao, 'usuarioId'> & Record<string, unknown>) {
    this.server?.to(`usuario:${n.usuarioId}`).emit('notificacao.nova', n);
  }
}
