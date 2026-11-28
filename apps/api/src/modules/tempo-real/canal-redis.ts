import { Logger } from '@nestjs/common';
import Redis from 'ioredis';

/**
 * Pub/sub no Redis para distribuir notificações entre processos (API ↔ worker, várias instâncias da API).
 * Documento de Arquitetura, seção 2.2. Sem REDIS_URL o canal fica desligado e tudo roda no próprio processo.
 */
export const CANAL = 'svad:notificacoes';

export function criarConexaoRedis(nome: string): Redis | null {
  const url = process.env.REDIS_URL;
  if (!url) return null;
  const r = new Redis(url, { maxRetriesPerRequest: null, lazyConnect: false });
  r.on('error', (e) => new Logger(`Redis:${nome}`).warn(e.message));
  return r;
}
