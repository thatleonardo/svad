import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { useToast } from '../components/Toast';
import { sessao } from './api';
import type { Notificacao } from './tipos';

/**
 * RNF-013: notificações em tempo real. Ao receber uma notificação, mostra o aviso e
 * atualiza as telas afetadas (pendências, grade, conflitos, agenda).
 */
export function useTempoReal(ativo: boolean) {
  const qc = useQueryClient();
  const toast = useToast();

  useEffect(() => {
    if (!ativo) return;
    const socket = io({ path: '/socket.io', auth: (cb) => cb({ token: sessao.obterToken() }), transports: ['websocket'] });
    socket.on('notificacao.nova', (n: Notificacao) => {
      toast.mostrar({ titulo: n.titulo, texto: n.mensagem, tipo: n.tipo.startsWith('CONFLITO') && n.tipo !== 'CONFLITO_RESOLVIDO' ? 'alerta' : 'info' });
      for (const chave of ['notificacoes', 'pendencias', 'ofertas', 'oferta', 'conflitos', 'agenda', 'dashboard', 'solicitacoes']) {
        void qc.invalidateQueries({ queryKey: [chave] });
      }
    });
    return () => {
      socket.disconnect();
    };
  }, [ativo, qc, toast]);
}
