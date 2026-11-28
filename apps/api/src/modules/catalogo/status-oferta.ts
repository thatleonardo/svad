import { StatusOferta } from '@prisma/client';

export interface AulaResumo {
  docenteId: string | null;
  diaSemana: number | null;
  horaInicio: Date | null;
  horaFim: Date | null;
  emConflito: boolean;
}

/** Uma aula está completa quando tem docente, dia e horário (RN-014). */
export const aulaCompleta = (a: AulaResumo) => !!(a.docenteId && a.diaSemana && a.horaInicio && a.horaFim);
const aulaVazia = (a: AulaResumo) => !a.docenteId && !a.diaSemana && !a.horaInicio && !a.horaFim;

/**
 * RN-001: status calculado de uma oferta ainda não homologada.
 * Homologado só é definido pela ação explícita de homologar (RF-006).
 */
export function calcularStatus(aulas: AulaResumo[]): StatusOferta {
  if (aulas.length === 0 || aulas.every(aulaVazia)) return StatusOferta.NAO_INICIADO;
  if (aulas.some((a) => a.emConflito)) return StatusOferta.EM_CONFLITO;
  return StatusOferta.RASCUNHO;
}

/** RN-014: motivos que impedem a homologação (lista vazia = pode homologar). */
export function motivosBloqueioHomologacao(
  status: StatusOferta,
  aulas: AulaResumo[],
  docentesInativos: string[],
): string[] {
  const motivos: string[] = [];
  if (status === StatusOferta.HOMOLOGADO) motivos.push('A oferta já está homologada.');
  if (aulas.length === 0) motivos.push('A oferta não tem aulas cadastradas.');
  if (aulas.some((a) => !aulaCompleta(a))) motivos.push('Há aula sem docente, dia ou horário.');
  if (aulas.some((a) => a.emConflito)) motivos.push('Há conflito de horário em aberto.');
  if (aulas.some((a) => a.docenteId && docentesInativos.includes(a.docenteId))) motivos.push('Há docente inativo alocado.');
  return motivos;
}
