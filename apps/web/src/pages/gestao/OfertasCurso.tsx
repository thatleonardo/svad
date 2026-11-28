import { StatusOferta } from '@svad/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LockOpen, Search } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { LinkVoltar } from '../../components/Layout';
import { IconeModal, Modal } from '../../components/Modal';
import { StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../components/Toast';
import { Aviso, Botao, CabecalhoPagina, Campo, Cartao, Carregando, Entrada, Tabela, td, th, Vazio } from '../../components/ui';
import { api, ErroApi } from '../../lib/api';
import { dataHoraBr, horario } from '../../lib/formato';
import { useOfertas } from '../../lib/hooks';
import type { Curso, Oferta } from '../../lib/tipos';

/** Ofertas de um curso na visão da Gestão, com reabertura de homologadas por chamado (RF-023, RN-006). */
export default function OfertasCurso() {
  const { id = '' } = useParams();
  const cursos = useQuery({ queryKey: ['cursos'], queryFn: () => api<Curso[]>('/cursos') });
  const ofertas = useOfertas(id);
  const [busca, setBusca] = useState('');
  const [reabrir, setReabrir] = useState<Oferta | null>(null);
  const curso = cursos.data?.find((c) => c.id === id);
  const lista = (ofertas.data ?? []).filter((o) => !busca || `${o.disciplina.codigo} ${o.disciplina.nome}`.toLowerCase().includes(busca.toLowerCase()));

  return (
    <>
      <LinkVoltar para="/gestao">Dashboard</LinkVoltar>
      <CabecalhoPagina
        titulo={`Ofertas · ${curso?.nome ?? ''}`}
        subtitulo="Ofertas homologadas só mudam por reabertura, mediante número de chamado (RN-006)."
        acoes={
          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Entrada value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar disciplina" className="pl-9" />
          </div>
        }
      />
      <Cartao>
        {ofertas.isLoading ? (
          <Carregando />
        ) : !lista.length ? (
          <Vazio titulo="Nenhuma oferta encontrada" />
        ) : (
          <Tabela>
            <thead>
              <tr>
                <th className={th}>Disciplina</th>
                <th className={th}>Turma</th>
                <th className={th}>Aulas</th>
                <th className={th}>Status</th>
                <th className={th}></th>
              </tr>
            </thead>
            <tbody>
              {lista.map((o) => (
                <tr key={o.id}>
                  <td className={td}>
                    <p className="font-semibold">{o.disciplina.nome}</p>
                    <p className="text-xs text-slate-500">{o.disciplina.codigo}</p>
                  </td>
                  <td className={td}>{o.turma}</td>
                  <td className={td}>
                    {o.aulas.map((a) => (
                      <p key={a.id} className="text-xs">
                        {a.docente?.nome ?? <span className="text-slate-400">Sem docente</span>} · {horario(a.diaSemana, a.horaInicio, a.horaFim)}
                      </p>
                    ))}
                  </td>
                  <td className={td}>
                    <StatusBadge status={o.status} />
                    {o.homologadaEm && <p className="mt-1 text-[11px] text-slate-400">{dataHoraBr(o.homologadaEm)}</p>}
                  </td>
                  <td className={`${td} text-right`}>
                    {o.status === StatusOferta.HOMOLOGADO && (
                      <Botao tamanho="sm" icone={<LockOpen className="h-3.5 w-3.5" />} onClick={() => setReabrir(o)}>
                        Reabrir
                      </Botao>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        )}
      </Cartao>
      {reabrir && <ModalReabertura oferta={reabrir} aoFechar={() => setReabrir(null)} />}
    </>
  );
}

function ModalReabertura({ oferta, aoFechar }: { oferta: Oferta; aoFechar: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [chamado, setChamado] = useState('');
  const enviar = useMutation({
    mutationFn: () => api(`/ofertas/${oferta.id}/reabertura`, { method: 'POST', corpo: { numeroChamado: chamado.trim() } }),
    onSuccess: () => {
      toast.mostrar({ tipo: 'sucesso', titulo: 'Oferta reaberta', texto: 'Ela voltou para Rascunho e pode ser editada pela coordenação.' });
      void qc.invalidateQueries({ queryKey: ['ofertas'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
      aoFechar();
    },
    onError: (e) => toast.mostrar({ tipo: 'erro', titulo: 'Não foi possível reabrir', texto: (e as ErroApi).message }),
  });
  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      icone={<IconeModal tom="alerta"><LockOpen className="h-5 w-5" /></IconeModal>}
      titulo="Reabrir oferta homologada"
      subtitulo={`${oferta.disciplina.nome} · Turma ${oferta.turma}`}
      rodape={
        <>
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao variante="alerta" disabled={chamado.trim().length < 3} carregando={enviar.isPending} onClick={() => enviar.mutate()}>
            Reabrir oferta
          </Botao>
        </>
      }
    >
      <div className="space-y-4">
        <Campo rotulo="Número do chamado" id="chamado" dica="Registrado no histórico de status para auditoria.">
          <Entrada id="chamado" value={chamado} onChange={(e) => setChamado(e.target.value)} placeholder="Ex.: CH-2027-0042" autoFocus />
        </Campo>
        <Aviso tipo="alerta">
          A oferta volta para <StatusBadge status={StatusOferta.RASCUNHO} /> e sai do painel da Secretaria até ser homologada de novo.
        </Aviso>
      </div>
    </Modal>
  );
}
