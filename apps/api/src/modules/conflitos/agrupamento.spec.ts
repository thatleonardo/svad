import { Horario } from '@svad/shared';
import { agruparConflitos, AulaDoDocente } from './agrupamento';

const aula = (id: string, dia: 1 | 2 | 3, ini: string, fim: string, unificacaoId: string | null = null): AulaDoDocente => ({
  id,
  unificacaoId,
  horario: Horario.de(dia, ini, fim),
});

/** CT-U03 — Engine de Conflitos (RN-002, RN-003, RN-012) */
describe('agruparConflitos', () => {
  it('não há conflito quando as aulas não se sobrepõem', () => {
    expect(agruparConflitos([aula('a', 2, '19:00', '20:40'), aula('b', 2, '20:50', '22:30')])).toEqual([]);
  });

  it('detecta choque entre duas aulas no mesmo dia e horário (RN-002)', () => {
    const g = agruparConflitos([aula('a', 2, '19:00', '20:40'), aula('b', 2, '19:00', '20:40')]);
    expect(g).toHaveLength(1);
    expect(g[0]).toMatchObject({ aulaIds: ['a', 'b'], diaSemana: 2, inicioMin: 19 * 60, fimMin: 20 * 60 + 40 });
  });

  it('agrupa N cursos no mesmo conflito por sobreposição transitiva (RN-012)', () => {
    const g = agruparConflitos([aula('a', 2, '19:00', '20:40'), aula('b', 2, '20:00', '21:00'), aula('c', 2, '20:50', '22:30')]);
    expect(g).toHaveLength(1);
    expect(g[0].aulaIds).toEqual(['a', 'b', 'c']);
    expect(g[0].fimMin).toBe(22 * 60 + 30);
  });

  it('aulas da mesma unificação não conflitam entre si (RN-003)', () => {
    expect(agruparConflitos([aula('a', 2, '19:00', '20:40', 'u1'), aula('b', 2, '19:00', '20:40', 'u1')])).toEqual([]);
  });

  it('unificadas ainda conflitam com uma terceira aula de outro curso', () => {
    const g = agruparConflitos([aula('a', 2, '19:00', '20:40', 'u1'), aula('b', 2, '19:00', '20:40', 'u1'), aula('c', 2, '19:00', '20:40')]);
    expect(g).toHaveLength(1);
    expect(g[0].aulaIds).toEqual(['a', 'b', 'c']);
  });

  it('dias diferentes geram conflitos separados', () => {
    const g = agruparConflitos([aula('a', 1, '19:00', '20:40'), aula('b', 1, '19:00', '20:40'), aula('c', 3, '19:00', '20:40'), aula('d', 3, '20:00', '21:00')]);
    expect(g).toHaveLength(2);
  });
});
