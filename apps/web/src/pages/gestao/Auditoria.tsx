import { StatusOferta } from '@svad/shared';
import { useQuery } from '@tanstack/react-query';
import clsx from 'clsx';
import { ArrowRight, Lock } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../../components/StatusBadge';
import { CabecalhoPagina, Cartao, Carregando, Selecao, Tabela, td, th, Vazio } from '../../components/ui';
import { api } from '../../lib/api';
import { dataHoraBr } from '../../lib/formato';
import type { Curso } from '../../lib/tipos';

type Aba = 'historico' | 'acessos' | 'cadastrais';
const ABAS: [Aba, string][] = [
  ['historico', 'Transições de status'],
  ['acessos', 'Acessos da Secretaria'],
  ['cadastrais', 'Alterações cadastrais'],
];

/** RF-017 / RF-018: auditoria (artefato 04, seção 5.17). Registros somente-inclusão. */
export default function Auditoria() {
  const [aba, setAba] = useState<Aba>('historico');
  const [cursoId, setCursoId] = useState('');
  const [dias, setDias] = useState('30');
  const cursos = useQuery({ queryKey: ['cursos'], queryFn: () => api<Curso[]>('/cursos') });
  const q = `?dias=${dias}${cursoId ? `&cursoId=${cursoId}` : ''}`;
  const dados = useQuery({ queryKey: ['auditoria', aba, cursoId, dias], queryFn: () => api<Record<string, unknown>[]>(`/gestao/auditoria/${aba}${q}`) });

  return (
    <>
      <CabecalhoPagina
        titulo="Auditoria"
        subtitulo={<span className="inline-flex items-center gap-1.5"><Lock className="h-3.5 w-3.5" /> Registros somente-inclusão: não podem ser editados nem excluídos.</span>}
        acoes={
          <>
            <Selecao value={cursoId} onChange={(e) => setCursoId(e.target.value)} className="w-56" aria-label="Curso">
              <option value="">Todos os cursos</option>
              {cursos.data?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </Selecao>
            <Selecao value={dias} onChange={(e) => setDias(e.target.value)} className="w-40" aria-label="Período">
              <option value="7">Últimos 7 dias</option>
              <option value="30">Últimos 30 dias</option>
              <option value="90">Últimos 90 dias</option>
              <option value="365">Último ano</option>
            </Selecao>
          </>
        }
      />
      <Cartao>
        <div className="flex gap-1 border-b border-slate-200 px-4" role="tablist">
          {ABAS.map(([k, t]) => (
            <button
              key={k}
              role="tab"
              aria-selected={aba === k}
              onClick={() => setAba(k)}
              className={clsx('-mb-px border-b-2 px-3 py-3 text-sm font-semibold', aba === k ? 'border-marca-700 text-marca-700' : 'border-transparent text-slate-500 hover:text-slate-700')}
            >
              {t}
            </button>
          ))}
        </div>
        {dados.isLoading ? (
          <Carregando />
        ) : !dados.data?.length ? (
          <Vazio titulo="Nenhum registro no período" />
        ) : aba === 'historico' ? (
          <Tabela>
            <thead>
              <tr>
                <th className={th}>Data/hora</th>
                <th className={th}>Oferta</th>
                <th className={th}>De → Para</th>
                <th className={th}>Motivo</th>
                <th className={th}>Autor</th>
              </tr>
            </thead>
            <tbody>
              {dados.data.map((h) => (
                <tr key={String(h.id)}>
                  <td className={`${td} whitespace-nowrap`}>{dataHoraBr(h.ocorridoEm as string)}</td>
                  <td className={td}>{String(h.oferta)}</td>
                  <td className={td}>
                    <span className="inline-flex items-center gap-1.5">
                      {h.de ? <StatusBadge status={h.de as StatusOferta} /> : <span className="text-slate-400">—</span>}
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                      <StatusBadge status={h.para as StatusOferta} />
                    </span>
                  </td>
                  <td className={td}>
                    {String(h.motivo)}
                    {h.numeroChamado && !String(h.motivo).includes(String(h.numeroChamado)) ? <span className="ml-1 text-xs text-slate-500">(chamado {String(h.numeroChamado)})</span> : null}
                  </td>
                  <td className={td}>{String(h.autor)}</td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        ) : aba === 'acessos' ? (
          <Tabela>
            <thead>
              <tr>
                <th className={th}>Data/hora</th>
                <th className={th}>Usuário</th>
                <th className={th}>Ação</th>
                <th className={th}>Curso</th>
              </tr>
            </thead>
            <tbody>
              {dados.data.map((a) => (
                <tr key={String(a.id)}>
                  <td className={`${td} whitespace-nowrap`}>{dataHoraBr(a.ocorridoEm as string)}</td>
                  <td className={td}>{String(a.usuario)}</td>
                  <td className={td}>{a.acao === 'EXPORTACAO' ? 'Exportação' : 'Visualização'}</td>
                  <td className={td}>{String(a.curso)}</td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        ) : (
          <Tabela>
            <thead>
              <tr>
                <th className={th}>Data/hora</th>
                <th className={th}>Evento</th>
                <th className={th}>Descrição</th>
              </tr>
            </thead>
            <tbody>
              {dados.data.map((c, i) => (
                <tr key={i}>
                  <td className={`${td} whitespace-nowrap`}>{dataHoraBr(c.ocorridoEm as string)}</td>
                  <td className={td}>{String(c.evento)}</td>
                  <td className={td}>{String(c.descricao)}</td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        )}
      </Cartao>
    </>
  );
}
