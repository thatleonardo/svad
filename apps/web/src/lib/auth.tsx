import { useQueryClient } from '@tanstack/react-query';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { api, renovarSessao, sessao } from './api';
import type { Usuario } from './tipos';

interface ContextoAuth {
  usuario: Usuario | null;
  carregando: boolean;
  entrar: (email: string, senha: string) => Promise<Usuario>;
  sair: () => Promise<void>;
}

const Ctx = createContext<ContextoAuth>(null!);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const qc = useQueryClient();

  const carregarPerfil = useCallback(async () => {
    const u = await api<Usuario>('/auth/me');
    setUsuario(u);
    return u;
  }, []);

  // restaura a sessão a partir do refresh token (cookie HttpOnly)
  useEffect(() => {
    sessao.aoExpirar(() => {
      sessao.definirToken(null);
      setUsuario(null);
    });
    renovarSessao()
      .then((ok) => (ok ? carregarPerfil() : null))
      .catch(() => null)
      .finally(() => setCarregando(false));
  }, [carregarPerfil]);

  const entrar = async (email: string, senha: string) => {
    const r = await api<{ accessToken: string }>('/auth/login', { method: 'POST', corpo: { email, senha } });
    sessao.definirToken(r.accessToken);
    return carregarPerfil();
  };

  const sair = async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    sessao.definirToken(null);
    setUsuario(null);
    qc.clear();
  };

  return <Ctx.Provider value={{ usuario, carregando, entrar, sair }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

/** Página inicial de cada perfil. */
export const inicioDoPapel = (papel: string) =>
  ({ COORDENADOR: '/coordenacao', PROFESSOR: '/professor', SECRETARIA: '/secretaria', GESTAO: '/gestao' })[papel] ?? '/';
