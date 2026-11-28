import { StatusOferta } from '@svad/shared';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, FileWarning, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { STATUS } from '../../components/StatusBadge';
import { Aviso, CabecalhoPagina, Cartao, Carregando, Indicador, Tabela, td, th } from '../../components/ui';
import { api } from '../../lib/api';
import { dataBr, dataHoraBr } from '../../lib/formato';

interface Dashboard {
  semestre: { codigo: string; prazoAlocacao: string };
  diasParaPrazo: number;
  totais: { ofertas: number; percentualHomologado: number; conflitosAbertos: number; devolucoes: number };
  cursos: ({ curso: { id: string; nome: string; codigo: string }; coordenacao: string[]; total: number; percentualHomologado: number } & Record<StatusOferta, number>)[];
  devolucoes: { id: string; curso: string; disciplina: string; turma: string; descricao: string; criadoEm: string }[];
}

const ORDEM = [StatusOferta.NAO_INICIADO, StatusOferta.RASCUNHO, StatusOferta.EM_CONFLITO, StatusOferta.HOMOLOGADO];

/** RF-015: dashboard de governança priorizado (artefato 04, seção 5.15). */
export default function DashboardGestao() {
  const d = useQuery({ queryKey: ['dashboard'], queryFn: () => api<Dashboard>('/gestao/dashboard'), refetchInterval: 60_000 });
  if (d.isLoading || !d.data) return <Carregando />;
  const { totais, cursos, devolucoes } = d.data;
  return (
    <>
      <CabecalhoPagina
        titulo={`Andamento da alocação · ${d.data.semestre.codigo}`}
        subtitulo="Cursos ordenados por prioridade: 1º Não Iniciado, 2º Rascunho, 3º Em Conflito."
        acoes={
          <span className="rounded-lg bg-marca-50 px-3 py-1.5 text-sm font-semibold text-marca-800">
            Prazo de alocação: {dataBr(d.data.semestre.prazoAlocacao)} · {d.data.diasParaPrazo >= 0 ? `faltam ${d.data.diasParaPrazo} dias` : 'encerrado'}
          </span>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador valor={totais.ofertas} rotulo="Ofertas no semestre" icone={<Layers className="h-5 w-5" />} />
        <Indicador valor={`${totais.percentualHomologado}%`} rotulo="Homologadas" destaque="text-emerald-700" icone={<CheckCircle2 className="h-5 w-5" />} />
        <Indicador valor={totais.conflitosAbertos} rotulo="Conflitos abertos" destaque="text-orange-600" icone={<AlertTriangle className="h-5 w-5" />} />
        <Indicador valor={totais.devolucoes} rotulo="Devoluções da Secretaria" destaque="text-amber-600" icone={<FileWarning className="h-5 w-5" />} />
      </div>

      {devolucoes.length > 0 && (
        <div className="mb-6 space-y-2">
          {devolucoes.map((x) => (
            <Aviso key={x.id} tipo="alerta" titulo={`Devolução da Secretaria · ${x.curso}`}>
              {x.disciplina} · Turma {x.turma} voltou para Rascunho: {x.descricao} <span className="text-xs">({dataHoraBr(x.criadoEm)})</span>
            </Aviso>
          ))}
        </div>
      )}

      <Cartao titulo="Progresso por curso">
        <Tabela>
          <thead>
            <tr>
              <th className={th}>Curso</th>
              <th className={th}>Coordenação</th>
              <th className={`${th} w-1/3`}>Progresso</th>
              {ORDEM.map((s) => (
                <th key={s} className={`${th} text-center`}>
                  {STATUS[s].texto}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cursos.map((c) => (
              <tr key={c.curso.id}>
                <td className={td}>
                  <Link to={`/gestao/cursos/${c.curso.id}`} className="font-semibold text-marca-700 hover:underline">
                    {c.curso.nome}
                  </Link>
                  <p className="text-xs text-slate-500">{c.total} ofertas · {c.percentualHomologado}% homologadas</p>
                </td>
                <td className={td}>{c.coordenacao.join(', ')}</td>
                <td className={td}>
                  <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={ORDEM.map((s) => `${STATUS[s].texto}: ${c[s]}`).join(', ')}>
                    {ORDEM.map((s) => (
                      <span key={s} className={STATUS[s].barra} style={{ width: `${(c[s] / c.total) * 100}%` }} />
                    ))}
                  </div>
                </td>
                {ORDEM.map((s) => (
                  <td key={s} className={`${td} text-center font-medium`}>
                    {c[s]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </Tabela>
      </Cartao>
    </>
  );
}
