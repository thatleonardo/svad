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

/**
 * DEF-06: `quit()` espera o Redis responder; com o Redis fora do ar (reconectando) a promessa nunca
 * resolve e a API não encerrava. Fecha educadamente só se a conexão estiver pronta; senão, desconecta.
 */
export async function fecharRedis(r: Redis | null | undefined) {
  if (!r) return;
  if (r.status === 'ready') await Promise.race([r.quit(), new Promise((ok) => setTimeout(ok, 2000).unref())]).catch(() => undefined);
  r.disconnect();
}
