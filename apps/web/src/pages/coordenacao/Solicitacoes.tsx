import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Inbox } from 'lucide-react';
import { useState } from 'react';
import { Botao, CabecalhoPagina, Cartao, Carregando, Selecao, Tabela, td, th, Vazio } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { api, ErroApi } from '../../lib/api';
import { dataBr, dataHoraBr, DIAS_CURTOS } from '../../lib/formato';
import type { Janela, Semestre } from '../../lib/tipos';

interface Solicitacao {
  id: string;
  status: 'PENDENTE' | 'APROVADA' | 'RECUSADA';
  justificativa: string;
  alteracao: { incluir?: Janela[]; remover?: Janela[] };
  criadaEm: string;
  motivoDecisao: string | null;
  docente: { nome: string; codigo: string };
}

/** Um horário por linha, sem quebrar no meio ("19:00–20:40"). */
const fmt = (l: Janela[] | undefined, sinal: string) =>
  (l ?? []).map((j, i) => (
    <span key={i} className="block whitespace-nowrap">
      {sinal} {DIAS_CURTOS[j.diaSemana]} {j.inicio}–{j.fim}
    </span>
  ));

/** RF-021 / RN-005: solicitações de alteração de disponibilidade fora do prazo. */
export default function Solicitacoes() {
  const [status, setStatus] = useState('PENDENTE');
  const qc = useQueryClient();
  const toast = useToast();
  const semestre = useQuery({ queryKey: ['semestre'], queryFn: () => api<Semestre>('/semestres/ativo') });
  const lista = useQuery({ queryKey: ['solicitacoes', status], queryFn: () => api<Solicitacao[]>(`/solicitacoes${status ? `?status=${status}` : ''}`) });
  const decidir = useMutation({
    mutationFn: ({ id, decisao }: { id: string; decisao: 'APROVADA' | 'RECUSADA' }) => api(`/solicitacoes/${id}`, { method: 'PATCH', corpo: { decisao } }),
    onSuccess: (_, v) => {
      toast.mostrar({ tipo: 'sucesso', titulo: v.decisao === 'APROVADA' ? 'Solicitação aprovada' : 'Solicitação recusada', texto: 'O professor foi notificado.' });
      void qc.invalidateQueries({ queryKey: ['solicitacoes'] });
      void qc.invalidateQueries({ queryKey: ['pendencias'] });
    },
    onError: (e) => toast.mostrar({ tipo: 'erro', titulo: 'Erro', texto: (e as ErroApi).message }),
  });

  return (
    <>
      <CabecalhoPagina
        titulo="Solicitações fora do prazo"
        subtitulo={`Prazo de disponibilidade: ${dataBr(semestre.data?.prazoDisponibilidade)}. Depois dele, alterações dependem da sua aprovação (RN-005).`}
        acoes={
          <Selecao value={status} onChange={(e) => setStatus(e.target.value)} className="w-44" aria-label="Filtrar por situação">
            <option value="PENDENTE">Pendentes</option>
            <option value="APROVADA">Aprovadas</option>
            <option value="RECUSADA">Recusadas</option>
            <option value="">Todas</option>
          </Selecao>
        }
      />
      <Cartao>
        {lista.isLoading ? (
          <Carregando />
        ) : !lista.data?.length ? (
          <Vazio icone={<Inbox className="h-10 w-10" />} titulo="Nenhuma solicitação" />
        ) : (
          <Tabela>
            <thead>
              <tr>
                <th className={th}>Professor</th>
                <th className={th}>Alteração pedida</th>
                <th className={th}>Justificativa</th>
                <th className={th}>Enviada</th>
                <th className={th}></th>
              </tr>
            </thead>
            <tbody>
              {lista.data.map((s) => (
                <tr key={s.id}>
                  <td className={td}>
                    <p className="font-semibold">{s.docente.nome}</p>
                    <p className="whitespace-nowrap text-xs text-slate-500">{s.docente.codigo}</p>
                  </td>
                  <td className={td}>
                    {s.alteracao.incluir?.length ? <div className="text-emerald-700">{fmt(s.alteracao.incluir, '+')}</div> : null}
                    {s.alteracao.remover?.length ? <div className="text-red-600">{fmt(s.alteracao.remover, '−')}</div> : null}
                  </td>
                  <td className={`${td} max-w-xs text-slate-600`}>{s.justificativa}</td>
                  <td className={`${td} whitespace-nowrap text-slate-500`}>{dataHoraBr(s.criadaEm)}</td>
                  <td className={`${td} whitespace-nowrap text-right`}>
                    {s.status === 'PENDENTE' ? (
                      <div className="flex justify-end gap-2">
                        <Botao tamanho="sm" onClick={() => decidir.mutate({ id: s.id, decisao: 'RECUSADA' })}>
                          Recusar
                        </Botao>
                        <Botao tamanho="sm" variante="sucesso" onClick={() => decidir.mutate({ id: s.id, decisao: 'APROVADA' })}>
                          Aprovar
                        </Botao>
                      </div>
                    ) : (
                      <span className={s.status === 'APROVADA' ? 'text-xs font-semibold text-emerald-700' : 'text-xs font-semibold text-red-600'}>
                        {s.status === 'APROVADA' ? 'Aprovada' : 'Recusada'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        )}
      </Cartao>
    </>
  );
}
