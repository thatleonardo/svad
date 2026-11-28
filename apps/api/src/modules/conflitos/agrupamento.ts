import { Horario } from '@svad/shared';

export interface AulaDoDocente {
  id: string;
  unificacaoId: string | null;
  horario: Horario;
}

export interface GrupoConflito {
  /** ids das aulas envolvidas, ordenados (identificam o conflito) */
  aulaIds: string[];
  diaSemana: number;
  inicioMin: number;
  fimMin: number;
}

/**
 * RN-002 / RN-003 / RN-012: agrupa as aulas de um docente que se sobrepõem no mesmo dia.
 * Aulas da mesma unificação (turmas juntas) não conflitam entre si. Um grupo pode envolver
 * N cursos (componente conexo do grafo de sobreposição).
 */
export function agruparConflitos(aulas: AulaDoDocente[]): GrupoConflito[] {
  const pai = new Map(aulas.map((a) => [a.id, a.id]));
  const raiz = (x: string): string => (pai.get(x) === x ? x : raiz(pai.get(x)!));
  const unir = (a: string, b: string) => pai.set(raiz(a), raiz(b));
  const conflitantes = new Set<string>();

  for (let i = 0; i < aulas.length; i++) {
    for (let j = i + 1; j < aulas.length; j++) {
      const a = aulas[i];
      const b = aulas[j];
      const mesmaUnificacao = a.unificacaoId !== null && a.unificacaoId === b.unificacaoId;
      if (!mesmaUnificacao && a.horario.sobrepoe(b.horario)) {
        unir(a.id, b.id);
        conflitantes.add(a.id).add(b.id);
      }
    }
  }

  const grupos = new Map<string, AulaDoDocente[]>();
  for (const a of aulas) {
    if (!conflitantes.has(a.id)) continue;
    const r = raiz(a.id);
    grupos.set(r, [...(grupos.get(r) ?? []), a]);
  }

  return [...grupos.values()].map((g) => ({
    aulaIds: g.map((a) => a.id).sort(),
    diaSemana: g[0].horario.diaSemana,
    inicioMin: Math.min(...g.map((a) => a.horario.inicioMin)),
    fimMin: Math.max(...g.map((a) => a.horario.fimMin)),
  }));
}

/** Chave estável de um conjunto de aulas (para comparar com conflitos já abertos). */
export const chaveGrupo = (ids: string[]) => [...ids].sort().join('|');
