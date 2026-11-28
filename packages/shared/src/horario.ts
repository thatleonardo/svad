/**
 * Objeto de valor Horario (ver Diagrama de Classes, artefato 02).
 * Centraliza a regra de sobreposição usada pela Engine de Conflitos (RN-002),
 * pela checagem de disponibilidade (RN-015) e pelo Motor de Sugestão (RF-019).
 */
export type DiaSemana = 1 | 2 | 3 | 4 | 5 | 6 | 7; // 1 = segunda-feira

export class Horario {
  private constructor(
    readonly diaSemana: DiaSemana,
    readonly inicioMin: number, // minutos desde 00:00
    readonly fimMin: number,
  ) {}

  /** Cria a partir de "HH:MM". Lança erro se o intervalo for inválido. */
  static de(diaSemana: DiaSemana, inicio: string, fim: string): Horario {
    const i = Horario.paraMinutos(inicio);
    const f = Horario.paraMinutos(fim);
    if (f <= i) throw new Error(`Horário inválido: ${inicio}–${fim}`);
    return new Horario(diaSemana, i, f);
  }

  /** Dois intervalos se sobrepõem quando um começa antes de o outro terminar (mesmo dia). */
  sobrepoe(outro: Horario): boolean {
    return this.diaSemana === outro.diaSemana && this.inicioMin < outro.fimMin && this.fimMin > outro.inicioMin;
  }

  /** true se este horário cabe inteiro dentro de `janela` (ex.: disponibilidade declarada). */
  contidoEm(janela: Horario): boolean {
    return this.diaSemana === janela.diaSemana && this.inicioMin >= janela.inicioMin && this.fimMin <= janela.fimMin;
  }

  private static paraMinutos(hhmm: string): number {
    const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm);
    if (!m) throw new Error(`Hora inválida: ${hhmm}`);
    return Number(m[1]) * 60 + Number(m[2]);
  }
}
