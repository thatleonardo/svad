/** Operações sobre janelas de disponibilidade, em minutos desde 00:00, por dia da semana. */
export interface Janela {
  diaSemana: number;
  inicioMin: number;
  fimMin: number;
}

/** Intervalo máximo entre duas janelas para considerá-las contínuas (troca de aula). */
export const TOLERANCIA_MIN = 10;

/** Junta janelas sobrepostas ou separadas por até 10 min (ex.: 19:00–20:40 + 20:50–22:30). */
export function mesclar(janelas: Janela[]): Janela[] {
  const ordenadas = [...janelas].sort((a, b) => a.diaSemana - b.diaSemana || a.inicioMin - b.inicioMin);
  const saida: Janela[] = [];
  for (const j of ordenadas) {
    const ultima = saida[saida.length - 1];
    if (ultima && ultima.diaSemana === j.diaSemana && j.inicioMin <= ultima.fimMin + TOLERANCIA_MIN) {
      ultima.fimMin = Math.max(ultima.fimMin, j.fimMin);
    } else {
      saida.push({ ...j });
    }
  }
  return saida;
}

/** Remove um intervalo das janelas (usado ao aprovar solicitações de remoção — RF-009). */
export function subtrair(janelas: Janela[], r: Janela): Janela[] {
  return janelas.flatMap((j) => {
    if (j.diaSemana !== r.diaSemana || r.fimMin <= j.inicioMin || r.inicioMin >= j.fimMin) return [j];
    const partes: Janela[] = [];
    if (r.inicioMin > j.inicioMin) partes.push({ ...j, fimMin: r.inicioMin });
    if (r.fimMin < j.fimMin) partes.push({ ...j, inicioMin: r.fimMin });
    return partes;
  });
}

/** RN-015: a aula cabe inteira em alguma janela de disponibilidade? */
export function contem(janelas: Janela[], aula: Janela): boolean {
  return mesclar(janelas).some((j) => j.diaSemana === aula.diaSemana && aula.inicioMin >= j.inicioMin && aula.fimMin <= j.fimMin);
}
