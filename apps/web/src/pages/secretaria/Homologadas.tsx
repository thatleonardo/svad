import { StatusOferta } from '@svad/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardList, Download, FileWarning, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { IconeModal, Modal } from '../../components/Modal';
import { StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../components/Toast';
import { AreaTexto, Aviso, Botao, CabecalhoPagina, Campo, Cartao, Carregando, Selecao, Tabela, td, th, Vazio } from '../../components/ui';
import { api, baixar, ErroApi } from '../../lib/api';
import { dataHoraBr, horario } from '../../lib/formato';
import type { Curso } from '../../lib/tipos';

interface OfertaHomologada {
  id: string;
  turma: string;
  disciplina: { codigo: string; nome: string; cargaHoraria: number };
  homologadaEm: string;
  homologadaPor: string | null;
  aulas: {
    docente: { id: string; codigo: string; nome: string; cpf: string } | null;
    diaSemana: number | null;
    horaInicio: string | null;
    horaFim: string | null;
    unificada: boolean;
  }[];
}

/** Painel da Secretaria: homologadas por curso, com log de acesso (artefato 04, seções 5.12–5.13). */
export default function Homologadas() {
  const cursos = useQuery({ queryKey: ['cursos'], queryFn: () => api<Curso[]>('/cursos') });
  const [cursoId, setCursoId] = useState('');
  const [apontar, setApontar] = useState<OfertaHomologada | null>(null);
  const toast = useToast();
  useEffect(() => {
    if (!cursoId && cursos.data?.length) setCursoId(cursos.data[0].id);
  }, [cursos.data, cursoId]);

  // cada abertura do curso registra um acesso (RN-007): sem cache entre visitas
  const dados = useQuery({
    queryKey: ['secretaria', cursoId],
    queryFn: () => api<{ curso: Curso; acessoRegistradoEm: string; ofertas: OfertaHomologada[] }>(`/secretaria/cursos/${cursoId}/homologadas`),
    enabled: !!cursoId,
    staleTime: Infinity,
    gcTime: 0,
  });

  const exportar = async (formato: 'xlsx' | 'csv') => {
    try {
      await baixar(`/secretaria/cursos/${cursoId}/exportacao?formato=${formato}`, `ofertas-homologadas-${dados.data?.curso.codigo.toLowerCase()}.${formato}`);
      toast.mostrar({ tipo: 'sucesso', titulo: 'Exportação concluída', texto: 'A exportação também foi registrada no log.' });
    } catch (e) {
      toast.mostrar({ tipo: 'erro', titulo: 'Falha na exportação', texto: (e as ErroApi).message });
    }
  };

  return (
    <>
      <CabecalhoPagina
        titulo="Ofertas homologadas"
        subtitulo={<span className="inline-flex items-center gap-2">Somente ofertas <StatusBadge status={StatusOferta.HOMOLOGADO} /> aparecem aqui.</span>}
        acoes={
          <>
            <Selecao value={cursoId} onChange={(e) => setCursoId(e.target.value)} className="w-60" aria-label="Curso">
              {cursos.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </Selecao>
            <Botao icone={<Download className="h-4 w-4" />} onClick={() => void exportar('csv')} disabled={!dados.data?.ofertas.length}>
              CSV
            </Botao>
            <Botao variante="primario" icone={<Download className="h-4 w-4" />} onClick={() => void exportar('xlsx')} disabled={!dados.data?.ofertas.length}>
              Exportar XLSX
            </Botao>
          </>
        }
      />
      {dados.data && (
        <Aviso tipo="info" className="mb-4">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4" /> Seu acesso a este curso foi registrado em <strong>{dataHoraBr(dados.data.acessoRegistradoEm)}</strong> (RN-007). Exportações também são registradas.
          </span>
        </Aviso>
      )}
      <Cartao>
        {dados.isLoading ? (
          <Carregando />
        ) : !dados.data?.ofertas.length ? (
          <Vazio icone={<ClipboardList className="h-10 w-10" />} titulo="Nenhuma oferta homologada neste curso" texto="Elas aparecem aqui assim que o coordenador homologar." />
        ) : (
          <Tabela>
            <thead>
              <tr>
                <th className={th}>Disciplina</th>
                <th className={th}>Turma</th>
                <th className={th}>Docente</th>
                <th className={th}>Matrícula</th>
                <th className={th}>Dia / horário</th>
                <th className={th}>Homologada</th>
                <th className={th}></th>
              </tr>
            </thead>
            <tbody>
              {dados.data.ofertas.map((o) => (
                <tr key={o.id}>
                  <td className={td}>
                    <p className="font-semibold">{o.disciplina.nome}</p>
                    <p className="text-xs text-slate-500">{o.disciplina.codigo}</p>
                  </td>
                  <td className={td}>{o.turma}</td>
                  <td className={td}>
                    {o.aulas.map((a, i) => (
                      <p key={i}>
                        {a.docente?.nome}
                        <span className="block text-xs text-slate-500">CPF {a.docente?.cpf}</span>
                      </p>
                    ))}
                  </td>
                  <td className={td}>{[...new Set(o.aulas.map((a) => a.docente?.codigo))].join(', ')}</td>
                  <td className={td}>
                    {o.aulas.map((a, i) => (
                      <p key={i} className="whitespace-nowrap">
                        {horario(a.diaSemana, a.horaInicio, a.horaFim)}
                        {a.unificada && <span className="ml-1 text-xs text-marca-600">(unificada)</span>}
                      </p>
                    ))}
                  </td>
                  <td className={`${td} whitespace-nowrap text-xs text-slate-500`}>
                    {dataHoraBr(o.homologadaEm)}
                    <span className="block">{o.homologadaPor}</span>
                  </td>
                  <td className={`${td} text-right`}>
                    <Botao tamanho="sm" icone={<FileWarning className="h-3.5 w-3.5" />} onClick={() => setApontar(o)}>
                      Apontar divergência
                    </Botao>
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        )}
      </Cartao>
      {apontar && <ModalApontamento oferta={apontar} aoFechar={() => setApontar(null)} />}
    </>
  );
}

function ModalApontamento({ oferta, aoFechar }: { oferta: OfertaHomologada; aoFechar: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const docentes = [...new Map(oferta.aulas.filter((a) => a.docente).map((a) => [a.docente!.id, a.docente!])).values()];
  const [tipo, setTipo] = useState('DOCENTE_NAO_LOCALIZADO');
  const [docenteId, setDocenteId] = useState(docentes[0]?.id ?? '');
  const [descricao, setDescricao] = useState('');
  const enviar = useMutation({
    mutationFn: () => api(`/ofertas/${oferta.id}/apontamentos`, { method: 'POST', corpo: { tipo, descricao, docenteId } }),
    onSuccess: () => {
      toast.mostrar({ tipo: 'sucesso', titulo: 'Apontamento registrado', texto: 'A oferta voltou para Rascunho e a coordenação foi notificada.' });
      void qc.invalidateQueries({ queryKey: ['secretaria'] });
      aoFechar();
    },
    onError: (e) => toast.mostrar({ tipo: 'erro', titulo: 'Não foi possível registrar', texto: (e as ErroApi).message }),
  });
  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      icone={<IconeModal tom="alerta"><FileWarning className="h-5 w-5" /></IconeModal>}
      titulo="Registrar apontamento cadastral"
      subtitulo={`${oferta.disciplina.nome} · Turma ${oferta.turma}`}
      rodape={
        <>
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao variante="primario" disabled={descricao.trim().length < 5} carregando={enviar.isPending} onClick={() => enviar.mutate()}>
            Registrar e devolver
          </Botao>
        </>
      }
    >
      <div className="space-y-4">
        <Campo rotulo="Tipo de divergência" id="ap-tipo">
          <Selecao id="ap-tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="DOCENTE_NAO_LOCALIZADO">Docente não localizado no sistema oficial</option>
            <option value="MATRICULA_DUPLICADA">Matrícula duplicada</option>
            <option value="OUTRO">Outro</option>
          </Selecao>
        </Campo>
        {docentes.length > 1 && (
          <Campo rotulo="Docente" id="ap-doc">
            <Selecao id="ap-doc" value={docenteId} onChange={(e) => setDocenteId(e.target.value)}>
              {docentes.map((d) => <option key={d.id} value={d.id}>{d.nome} · {d.codigo}</option>)}
            </Selecao>
          </Campo>
        )}
        <Campo rotulo="Descrição" id="ap-desc">
          <AreaTexto id="ap-desc" value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder={`Ex.: matrícula ${docentes[0]?.codigo ?? ''} não encontrada no cadastro do RH.`} />
        </Campo>
        <Aviso tipo="alerta">
          A oferta voltará para <StatusBadge status={StatusOferta.RASCUNHO} />, a coordenação será notificada e um alerta aparecerá no painel da Gestão (RN-013).
        </Aviso>
      </div>
    </Modal>
  );
}
