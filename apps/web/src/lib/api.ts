/**
 * Cliente da API REST (/api/v1). O token de acesso fica só em memória; o refresh token fica em
 * cookie HttpOnly (Documento de Arquitetura, seção 8). Em 401 tenta renovar uma vez.
 */
export class ErroApi extends Error {
  constructor(
    readonly status: number,
    readonly codigo: string,
    mensagem: string,
    readonly detalhes: Record<string, unknown> = {},
  ) {
    super(mensagem);
  }
}

let token: string | null = null;
let renovando: Promise<boolean> | null = null;
let aoExpirar: (() => void) | null = null;

export const sessao = {
  definirToken: (t: string | null) => (token = t),
  obterToken: () => token,
  aoExpirar: (fn: () => void) => (aoExpirar = fn),
};

async function renovar(): Promise<boolean> {
  renovando ??= fetch('/api/v1/auth/refresh', { method: 'POST', credentials: 'include' })
    .then(async (r) => {
      if (!r.ok) return false;
      token = (await r.json()).accessToken;
      return true;
    })
    .catch(() => false)
    .finally(() => setTimeout(() => (renovando = null), 0));
  return renovando;
}

export async function api<T = unknown>(caminho: string, opcoes: RequestInit & { corpo?: unknown } = {}, tentouRenovar = false): Promise<T> {
  const { corpo, headers, ...resto } = opcoes;
  const r = await fetch(`/api/v1${caminho}`, {
    credentials: 'include',
    ...resto,
    headers: {
      ...(corpo !== undefined && !(corpo instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: corpo instanceof FormData ? corpo : corpo !== undefined ? JSON.stringify(corpo) : undefined,
  });

  if (r.status === 401 && !tentouRenovar && !caminho.startsWith('/auth/')) {
    if (await renovar()) return api<T>(caminho, opcoes, true);
    aoExpirar?.();
  }
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    throw new ErroApi(r.status, e.codigo ?? 'ERRO', e.mensagem ?? 'Não foi possível concluir a operação.', e.detalhes ?? {});
  }
  if (r.status === 204) return undefined as T;
  const tipo = r.headers.get('content-type') ?? '';
  return (tipo.includes('application/json') ? r.json() : r.blob()) as Promise<T>;
}

export const renovarSessao = renovar;

/** Baixa um arquivo devolvido pela API (exportações). */
export async function baixar(caminho: string, nome: string) {
  const blob = await api<Blob>(caminho);
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: nome });
  a.click();
  URL.revokeObjectURL(url);
}
