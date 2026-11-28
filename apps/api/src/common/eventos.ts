/** Eventos de domínio (Documento de Arquitetura, seção 3: orientado a eventos internamente). */
export const EVENTOS = {
  notificacaoCriada: 'notificacao.criada',
  alocacaoGravada: 'alocacao.gravada',
  conflitoAberto: 'conflito.aberto',
  conflitoResolvido: 'conflito.resolvido',
  statusAlterado: 'oferta.status',
} as const;

export interface EventoAlocacaoGravada {
  docenteId: string;
  semestreId: string;
}
