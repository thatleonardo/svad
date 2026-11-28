import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { AlertTriangle, CheckCircle2, PencilLine, Sparkles } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LinkVoltar } from '../../components/Layout';
import { StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../components/Toast';
import { Aviso, Botao, CabecalhoPagina, Cartao, Carregando, Tabela, td, th, Vazio } from '../../components/ui';
import { api, ErroApi } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { dataHoraBr, DIAS } from '../../lib/formato';
import type { Candidato, Conflito } from '../../lib/tipos';

/** RF-020: lista de conflitos abertos dos cursos do coordenador. */
export function ListaConflitos() {
  const conflitos = useQuery({ queryKey: ['conflitos'], queryFn: () => api<Conflito[]>('/conflitos') });
  return (
    <>
      <CabecalhoPagina titulo="Conflitos de horário" subtitulo="Choques entre ofertas não homologadas. Nenhuma delas pode ser homologada até a resolução." />
      <Cartao>
        {conflitos.isLoading ? (
          <Carregando />
        ) : !conflitos.data?.length ? (
          <Vazio icone={<CheckCircle2 className="h-10 w-10" />} titulo="Nenhum conflito em aberto" texto="Quando um docente for alocado em horários coincidentes, o conflito aparece aqui." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {conflitos.data.map((c) => (
              <li key={c.id}>
                <Link to={`/coordenacao/conflitos/${c.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                    <AlertTriangle className="h-5 w-5" />
                  </span>
                  <span className="flex-1">
                    <span className="block font-semibold text-slate-800">
                      {c.docente.nome} · {DIAS[c.diaSemana]} {c.horaInicio}–{c.horaFim}
                    </span>
                    <span className="block text-sm text-slate-500">
                      {[...new Set(c.aulas.map((a) => a.curso.nome))].join(' × ')} · {c.aulas.length} aulas · desde {dataHoraBr(c.abertoEm)}
                    </span>
                  </span>
                  <Botao tamanho="sm" variante="alerta">Resolver</Botao>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Cartao>
    </>
  );
}

interface Sugestoes {
  sugestaoId: string;
  alocacaoId: string;
  ofertaId: string;
  candidatos: Candidato[];
}

/** Detalhe do conflito + sugestões da IA (artefato 04, seção 5.6; RF-019, RF-020). */
export function DetalheConflito() {
  const { id } = useParams();
  const { usuario } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const navegar = useNavigate();
  const conflito = useQuery({ queryKey: ['conflitos', id], queryFn: () => api<Conflito>(`/conflitos/${id}`) });
  const aberto = conflito.data?.status === 'ABERTO';
  const sugestoes = useQuery({
    queryKey: ['sugestoes', id],
    queryFn: () => api<Sugestoes>(`/conflitos/${id}/sugestoes`),
    enabled: aberto,
    retry: false,
  });

  // registra o descarte quando o coordenador sai sem aplicar (alimenta a recalibração da IA)
  const sugRef = useRef<string | null>(null);
  const aplicou = useRef(false);
  useEffect(() => {
    sugRef.current = sugestoes.data?.sugestaoId ?? null;
  }, [sugestoes.data]);
  useEffect(
    () => () => {
      if (sugRef.current && !aplicou.current) void api(`/sugestoes/${sugRef.current}/descarte`, { method: 'POST' }).catch(() => undefined);
    },
    [],
  );

  const aplicar = useMutation({
    mutationFn: (indice: number) => api<{ conflitoId: string | null }>(`/sugestoes/${sugestoes.data!.sugestaoId}/aplicar/${indice}`, { method: 'POST' }),
    onSuccess: (r) => {
      aplicou.current = true;
      toast.mostrar({ tipo: 'sucesso', titulo: 'Sugestão aplicada', texto: r.conflitoId ? 'Ainda há choque com outra aula.' : 'O conflito foi resolvido.' });
      for (const k of ['conflitos', 'ofertas', 'oferta', 'pendencias']) void qc.invalidateQueries({ queryKey: [k] });
      navegar('/coordenacao');
    },
    onError: (e) => toast.mostrar({ tipo: 'erro', titulo: 'Não foi possível aplicar', texto: (e as ErroApi).message }),
  });

  if (conflito.isLoading || !conflito.data) return <Carregando />;
  const c = conflito.data;
  const meusCursos = usuario?.cursos.map((x) => x.id) ?? [];
  const minhaAula = c.aulas.find((a) => a.alocacaoId === sugestoes.data?.alocacaoId);

  return (
    <>
      <LinkVoltar para="/coordenacao/conflitos">Conflitos</LinkVoltar>
      <CabecalhoPagina
        titulo="Conflito de horário entre cursos"
        subtitulo={`${c.docente.nome} · ${DIAS[c.diaSemana]} · ${c.horaInicio}–${c.horaFim} · detectado em ${dataHoraBr(c.abertoEm)}${c.origem === 'ROTINA_ASSINCRONA' ? ' pela verificação automática' : ''}`}
      />
      {!aberto && (
        <Aviso tipo="sucesso" titulo="Conflito resolvido" className="mb-4">
          Este conflito não está mais em aberto.
        </Aviso>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <Cartao titulo="Aulas envolvidas">
          <Tabela>
            <thead>
              <tr>
                <th className={th}>Curso</th>
                <th className={th}>Oferta</th>
                <th className={th}>Coordenação</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {c.aulas.map((a) => (
                <tr key={a.alocacaoId} className={clsx(meusCursos.includes(a.curso.id) && 'bg-marca-50/40')}>
                  <td className={td}>
                    <span className="font-semibold">{a.curso.nome}</span>
                    {meusCursos.includes(a.curso.id) && <span className="ml-1 text-xs text-slate-500">(seu curso)</span>}
                  </td>
                  <td className={td}>
                    {a.disciplina.nome} · {a.turma}
                  </td>
                  <td className={td}>{a.coordenacao.join(', ')}</td>
                  <td className={td}>
                    <StatusBadge status={a.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabela>
          <p className="px-5 py-3 text-xs text-slate-500">
            Todos os coordenadores envolvidos e o docente foram notificados (RN-012). Nenhuma das ofertas pode ser homologada até a resolução.
          </p>
        </Cartao>

        {aberto && (
          <section className="min-w-0 rounded-xl border border-ia-100 bg-gradient-to-br from-ia-50 to-white p-5 shadow-cartao">
            <h2 className="flex items-center gap-2 font-semibold text-ia-700">
              <Sparkles className="h-4 w-4" /> Sugestões de horário (IA)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Horários em que o docente está disponível e a turma está livre, sem gerar novos choques.
              {minhaAula && (
                <>
                  {' '}
                  Para: <strong>{minhaAula.disciplina.nome} · {minhaAula.turma}</strong>.
                </>
              )}
            </p>
            <div className="mt-4 space-y-2.5">
              {sugestoes.isLoading && <Carregando texto="Calculando sugestões…" />}
              {sugestoes.error && <Aviso tipo="info">{(sugestoes.error as ErroApi).message}</Aviso>}
              {sugestoes.data && !sugestoes.data.candidatos.length && (
                <Aviso tipo="alerta" titulo="Nenhum horário viável">
                  Não há horário livre na disponibilidade do docente. Converse com a outra coordenação ou altere manualmente.
                </Aviso>
              )}
              {sugestoes.data?.candidatos.map((s, i) => (
                <div key={i} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ia-50 text-sm font-bold text-ia-600">{i + 1}</span>
                  <div className="flex-1">
                    <p className="font-semibold text-slate-800">
                      {DIAS[s.diaSemana]} · {s.inicio}–{s.fim}
                    </p>
                    <p className="text-xs text-slate-500">{s.motivo}</p>
                  </div>
                  <span className="text-xs font-semibold text-ia-600" title="Pontuação da sugestão">
                    {s.pontuacao}%
                  </span>
                  <Botao tamanho="sm" variante={i === 0 ? 'ia' : 'secundario'} carregando={aplicar.isPending && aplicar.variables === i} onClick={() => aplicar.mutate(i)}>
                    Aplicar
                  </Botao>
                </div>
              ))}
            </div>
            {sugestoes.data && (
              <div className="mt-4 flex justify-end">
                <Link to={`/coordenacao/ofertas/${sugestoes.data.ofertaId}`}>
                  <Botao variante="fantasma" icone={<PencilLine className="h-4 w-4" />}>
                    Alterar manualmente
                  </Botao>
                </Link>
              </div>
            )}
            <p className="mt-3 text-[11px] text-slate-400">A IA apenas recomenda: a decisão é sempre do coordenador.</p>
          </section>
        )}
      </div>
    </>
  );
}
