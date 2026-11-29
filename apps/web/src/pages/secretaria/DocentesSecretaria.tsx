import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, UserX } from 'lucide-react';
import { useState } from 'react';
import { IconeModal, Modal } from '../../components/Modal';
import { useToast } from '../../components/Toast';
import { Aviso, Botao, CabecalhoPagina, Cartao, Carregando, Entrada, Tabela, td, th, Vazio } from '../../components/ui';
import { api, ErroApi } from '../../lib/api';
import { dataLocal } from '../../lib/formato';
import type { Docente } from '../../lib/tipos';

/** RF-014 / RN-010: inativação de docentes desligados (artefato 04, seção 5.14). */
export default function DocentesSecretaria() {
  const [busca, setBusca] = useState('');
  const [confirmar, setConfirmar] = useState<Docente | null>(null);
  const qc = useQueryClient();
  const toast = useToast();
  const docentes = useQuery({ queryKey: ['docentes', 'todos', busca], queryFn: () => api<Docente[]>(`/docentes${busca ? `?busca=${encodeURIComponent(busca)}` : ''}`) });
  const inativar = useMutation({
    mutationFn: (id: string) => api<{ homologadas: number }>(`/docentes/${id}/inativacao`, { method: 'PATCH' }),
    onSuccess: (r) => {
      toast.mostrar({
        tipo: 'sucesso',
        titulo: 'Docente inativado',
        texto: r.homologadas ? `Há ${r.homologadas} aula(s) em ofertas homologadas: a Gestão foi avisada.` : 'Coordenadores dos cursos afetados foram notificados.',
      });
      setConfirmar(null);
      void qc.invalidateQueries({ queryKey: ['docentes'] });
    },
    onError: (e) => toast.mostrar({ tipo: 'erro', titulo: 'Não foi possível inativar', texto: (e as ErroApi).message }),
  });

  return (
    <>
      <CabecalhoPagina
        titulo="Docentes"
        subtitulo="Inative docentes desligados a partir da comunicação do RH (RN-010)."
        acoes={
          <div className="relative w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Entrada value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome, CPF ou matrícula" className="pl-9" />
          </div>
        }
      />
      <Cartao>
        {docentes.isLoading ? (
          <Carregando />
        ) : !docentes.data?.length ? (
          <Vazio titulo="Nenhum docente encontrado" />
        ) : (
          <Tabela>
            <thead>
              <tr>
                <th className={th}>Docente</th>
                <th className={th}>Matrícula</th>
                <th className={th}>CPF</th>
                <th className={th}>Cursos</th>
                <th className={th}>Situação</th>
                <th className={th}></th>
              </tr>
            </thead>
            <tbody>
              {docentes.data.map((d) => (
                <tr key={d.id}>
                  <td className={td}>
                    <p className="font-semibold">{d.nome}</p>
                    <p className="text-xs text-slate-500">{d.email}</p>
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{d.codigo}</td>
                  <td className={`${td} whitespace-nowrap`}>{d.cpf}</td>
                  <td className={td}>{d.cursos.map((c) => c.codigo).join(', ')}</td>
                  <td className={td}>
                    {d.status === 'ATIVO' ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">Ativo</span>
                    ) : (
                      <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">Inativo</span>
                    )}
                  </td>
                  <td className={`${td} text-right`}>
                    {d.status === 'ATIVO' ? (
                      <Botao tamanho="sm" icone={<UserX className="h-3.5 w-3.5" />} onClick={() => setConfirmar(d)}>
                        Inativar
                      </Botao>
                    ) : (
                      <span className="text-xs text-slate-500">desde {dataLocal(d.inativadoEm)}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        )}
      </Cartao>
      <Modal
        aberto={!!confirmar}
        aoFechar={() => setConfirmar(null)}
        icone={<IconeModal tom="perigo"><UserX className="h-5 w-5" /></IconeModal>}
        titulo={`Inativar ${confirmar?.nome}?`}
        subtitulo={`${confirmar?.codigo} · comunicação de desligamento do RH`}
        rodape={
          <>
            <Botao onClick={() => setConfirmar(null)}>Cancelar</Botao>
            <Botao variante="perigo" carregando={inativar.isPending} onClick={() => confirmar && inativar.mutate(confirmar.id)}>
              Inativar docente
            </Botao>
          </>
        }
      >
        <Aviso tipo="alerta">
          O docente não poderá receber novas alocações. Nas ofertas ainda não homologadas, as aulas dele ficam sem docente e voltam para Rascunho; os coordenadores são avisados.
        </Aviso>
      </Modal>
    </>
  );
}
