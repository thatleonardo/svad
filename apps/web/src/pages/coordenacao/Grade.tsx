import { StatusOferta } from '@svad/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { AlertTriangle, CheckCheck, Lock, PencilLine, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { STATUS, StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../components/Toast';
import { Botao, CabecalhoPagina, Cartao, Carregando, Entrada, Selecao, Tabela, td, th, Vazio } from '../../components/ui';
import { api, ErroApi } from '../../lib/api';
import { horario } from '../../lib/formato';
import { useCursoAtual, useOfertas } from '../../lib/hooks';

const ORDEM: StatusOferta[] = [StatusOferta.NAO_INICIADO, StatusOferta.RASCUNHO, StatusOferta.EM_CONFLITO, StatusOferta.HOMOLOGADO];

/** Grade do curso (tela principal do coordenador — artefato 04, seção 5.2). */
export default function Grade() {
  const { cursos, cursoId, setCursoId, curso } = useCursoAtual();
  const ofertas = useOfertas(cursoId);
  const [filtro, setFiltro] = useState<StatusOferta | ''>('');
  const [busca, setBusca] = useState('');
  const qc = useQueryClient();
  const toast = useToast();

  const contagem = useMemo(() => {
    const c = Object.fromEntries(ORDEM.map((s) => [s, 0])) as Record<StatusOferta, number>;
    ofertas.data?.forEach((o) => c[o.status]++);
    return c;
  }, [ofertas.data]);

  const prontas = ofertas.data?.filter((o) => o.status !== StatusOferta.HOMOLOGADO && o.bloqueiosHomologacao.length === 0).length ?? 0;
  const homologarCurso = useMutation({
    mutationFn: () => api<{ homologadas: number; pendentes: number }>(`/cursos/${cursoId}/homologacao`, { method: 'POST' }),
    onSuccess: (r) => {
      toast.mostrar({ tipo: 'sucesso', titulo: `${r.homologadas} oferta(s) homologada(s)`, texto: r.pendentes ? `${r.pendentes} ainda com pendências.` : undefined });
      void qc.invalidateQueries({ queryKey: ['ofertas'] });
      void qc.invalidateQueries({ queryKey: ['pendencias'] });
    },
    onError: (e) => toast.mostrar({ tipo: 'erro', titulo: 'Não foi possível homologar', texto: (e as ErroApi).message }),
  });

  const lista = (ofertas.data ?? [])
    .filter((o) => !filtro || o.status === filtro)
    .filter((o) => !busca || `${o.disciplina.codigo} ${o.disciplina.nome} ${o.aulas.map((a) => a.docente?.nome).join(' ')}`.toLowerCase().includes(busca.toLowerCase()));

  return (
    <>
      <CabecalhoPagina
        titulo={`Grade · ${curso?.nome ?? ''}`}
        subtitulo={`${ofertas.data?.length ?? 0} ofertas no semestre · alterações salvas automaticamente`}
        acoes={
          <>
            {cursos.length > 1 && (
              <Selecao value={cursoId} onChange={(e) => setCursoId(e.target.value)} className="w-56" aria-label="Curso">
                {cursos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </Selecao>
            )}
            <Botao
              variante="sucesso"
              icone={<CheckCheck className="h-4 w-4" />}
              disabled={!prontas}
              carregando={homologarCurso.isPending}
              onClick={() => homologarCurso.mutate()}
              title={prontas ? `Homologar ${prontas} oferta(s) pronta(s)` : 'Nenhuma oferta pronta: complete as aulas e resolva os conflitos'}
            >
              Homologar prontas{prontas ? ` (${prontas})` : ''}
            </Botao>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {ORDEM.map((s) => (
          <button
            key={s}
            onClick={() => setFiltro(filtro === s ? '' : s)}
            className={clsx(
              'rounded-xl border bg-white p-4 text-left shadow-cartao transition hover:border-slate-300',
              filtro === s ? 'border-marca-500 ring-2 ring-marca-100' : 'border-slate-200',
            )}
            aria-pressed={filtro === s}
          >
            <p className="text-2xl font-bold text-slate-900">{contagem[s]}</p>
            <StatusBadge status={s} className="mt-1" />
          </button>
        ))}
      </div>

      <Cartao
        titulo={filtro ? `Ofertas · ${STATUS[filtro].texto}` : 'Ofertas'}
        acoes={
          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Entrada value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar disciplina ou docente" className="pl-9" />
          </div>
        }
      >
        {ofertas.isLoading ? (
          <Carregando />
        ) : !lista.length ? (
          <Vazio titulo="Nenhuma oferta encontrada" texto="Ajuste o filtro ou a busca." />
        ) : (
          <Tabela>
            <thead>
              <tr>
                <th className={th}>Disciplina</th>
                <th className={th}>Turma</th>
                <th className={th}>Aulas</th>
                <th className={th}>Status</th>
                <th className={clsx(th, 'text-right')}>Ação</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((o) => (
                <tr key={o.id} className={clsx(o.status === StatusOferta.EM_CONFLITO && 'bg-orange-50/40')}>
                  <td className={td}>
                    <p className="font-semibold text-slate-800">{o.disciplina.nome}</p>
                    <p className="text-xs text-slate-500">{o.disciplina.codigo} · {o.disciplina.cargaHoraria} h</p>
                  </td>
                  <td className={td}>{o.turma}</td>
                  <td className={td}>
                    <ul className="space-y-0.5 text-xs">
                      {o.aulas.map((a) => (
                        <li key={a.id} className={clsx(a.conflitoId && 'font-medium text-orange-700')}>
                          {a.docente?.nome ?? <span className="text-slate-400">Sem docente</span>} · {horario(a.diaSemana, a.horaInicio, a.horaFim)}
                          {a.unificacaoId && <span className="ml-1 rounded bg-marca-50 px-1 text-marca-700">unificada</span>}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className={td}>
                    <StatusBadge status={o.status} />
                  </td>
                  <td className={clsx(td, 'text-right')}>
                    {o.status === StatusOferta.HOMOLOGADO ? (
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Lock className="h-3.5 w-3.5" /> travada
                      </span>
                    ) : o.status === StatusOferta.EM_CONFLITO ? (
                      <Link to={`/coordenacao/conflitos/${o.aulas.find((a) => a.conflitoId)?.conflitoId}`}>
                        <Botao tamanho="sm" variante="alerta" icone={<AlertTriangle className="h-3.5 w-3.5" />}>
                          Resolver
                        </Botao>
                      </Link>
                    ) : (
                      <Link to={`/coordenacao/ofertas/${o.id}`}>
                        <Botao tamanho="sm" icone={<PencilLine className="h-3.5 w-3.5" />}>
                          Editar
                        </Botao>
                      </Link>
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
