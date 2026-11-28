import { StatusOferta } from '@svad/shared';
import { useQuery } from '@tanstack/react-query';
import clsx from 'clsx';
import { CalendarDays } from 'lucide-react';
import { StatusBadge } from '../../components/StatusBadge';
import { Aviso, CabecalhoPagina, Cartao, Carregando, Tabela, td, th, Vazio } from '../../components/ui';
import { api } from '../../lib/api';
import { DIAS } from '../../lib/formato';

interface ItemAgenda {
  alocacaoId: string;
  diaSemana: number | null;
  horaInicio: string | null;
  horaFim: string | null;
  curso: { nome: string; codigo: string };
  disciplina: { nome: string; codigo: string };
  turma: string;
  status: StatusOferta;
  emConflito: boolean;
}

/** RF-010 / US-04: onde e em quais cursos a disponibilidade do professor foi usada. */
export default function Agenda() {
  const agenda = useQuery({ queryKey: ['agenda'], queryFn: () => api<ItemAgenda[]>('/me/agenda') });
  const conflitos = agenda.data?.filter((a) => a.emConflito) ?? [];
  return (
    <>
      <CabecalhoPagina titulo="Minha agenda" subtitulo="Disciplinas e cursos em que você foi alocado(a) neste semestre." />
      {conflitos.length > 0 && (
        <Aviso tipo="alerta" titulo="Uma alocação sua está em conflito" className="mb-4">
          As coordenações envolvidas já foram avisadas e estão resolvendo. Você não precisa fazer nada.
        </Aviso>
      )}
      <Cartao>
        {agenda.isLoading ? (
          <Carregando />
        ) : !agenda.data?.length ? (
          <Vazio icone={<CalendarDays className="h-10 w-10" />} titulo="Nenhuma alocação ainda" texto="Quando um coordenador alocar você em uma disciplina, ela aparece aqui." />
        ) : (
          <Tabela>
            <thead>
              <tr>
                <th className={th}>Dia</th>
                <th className={th}>Horário</th>
                <th className={th}>Curso</th>
                <th className={th}>Disciplina</th>
                <th className={th}>Turma</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {agenda.data.map((a) => (
                <tr key={a.alocacaoId} className={clsx(a.emConflito && 'bg-orange-50/50')}>
                  <td className={td}>{a.diaSemana ? DIAS[a.diaSemana] : '—'}</td>
                  <td className={td}>{a.horaInicio ? `${a.horaInicio}–${a.horaFim}` : '—'}</td>
                  <td className={td}>{a.curso.nome}</td>
                  <td className={td}>{a.disciplina.nome}</td>
                  <td className={td}>{a.turma}</td>
                  <td className={td}>
                    <StatusBadge status={a.status} />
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
