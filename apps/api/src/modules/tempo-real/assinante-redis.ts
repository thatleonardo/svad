import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type Redis from 'ioredis';
import { CANAL, criarConexaoRedis, fecharRedis } from './canal-redis';

export const NOTIFICACAO_REMOTA = 'notificacao.remota';

/**
 * Recebe pelo Redis as notificações criadas no worker e as repassa ao gateway WebSocket.
 * Separado do gateway: o gateway só entrega; a conexão com o Redis tem ciclo de vida próprio.
 */
@Injectable()
export class AssinanteRedis implements OnModuleInit, OnModuleDestroy {
  private conexao: Redis | null = null;

  constructor(private readonly eventos: EventEmitter2) {}

  onModuleInit() {
    this.conexao = criarConexaoRedis('assinante');
    if (!this.conexao) return;
    void this.conexao.subscribe(CANAL);
    this.conexao.on('message', (_canal, msg) => this.eventos.emit(NOTIFICACAO_REMOTA, JSON.parse(msg)));
  }

  async onModuleDestroy() {
    await fecharRedis(this.conexao);
  }
}
