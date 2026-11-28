import { DiaSemana, Horario } from '@svad/shared';

/**
 * O PostgreSQL guarda horários como TIME; o Prisma os entrega como Date em 1970-01-01 (UTC).
 * Estas funções convertem entre "HH:MM", minutos e Date.
 */
export function paraTime(hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(1970, 0, 1, h, m));
}

export function deTime(d: Date | null | undefined): string | null {
  if (!d) return null;
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

export function minutosDe(d: Date): number {
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

export function minutosParaHHMM(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
}

/** Monta o objeto de valor Horario a partir das colunas do banco (null se incompleto). */
export function horarioDe(dia: number | null, inicio: Date | null, fim: Date | null): Horario | null {
  if (!dia || !inicio || !fim) return null;
  return Horario.de(dia as DiaSemana, deTime(inicio)!, deTime(fim)!);
}

export const NOMES_DIA = ['', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
