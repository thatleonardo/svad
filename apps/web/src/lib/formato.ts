export const DIAS = ['', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
export const DIAS_CURTOS = ['', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

/** Horários usuais da grade (aulas de 100 min). */
export const SLOTS = [
  { inicio: '08:00', fim: '09:40' },
  { inicio: '09:50', fim: '11:30' },
  { inicio: '13:30', fim: '15:10' },
  { inicio: '15:20', fim: '17:00' },
  { inicio: '19:00', fim: '20:40' },
  { inicio: '20:50', fim: '22:30' },
];

export const minutos = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Datas puras (colunas DATE: prazos do semestre) — exibidas sem conversão de fuso. */
export const dataBr = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '—';

/** Instantes (colunas TIMESTAMPTZ) — exibidos no fuso do usuário. */
export const dataLocal = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString('pt-BR') : '—');

export const dataHoraBr = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—';

export const horario = (dia: number | null, ini: string | null, fim: string | null) =>
  dia && ini && fim ? `${DIAS[dia]} · ${ini}–${fim}` : dia ? `${DIAS[dia]} · sem horário` : 'Sem horário';

export const iniciais = (nome: string) =>
  nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
