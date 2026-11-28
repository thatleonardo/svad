import { contem, mesclar, subtrair } from './janelas';

const j = (diaSemana: number, ini: number, fim: number) => ({ diaSemana, inicioMin: ini * 60, fimMin: fim * 60 });

/** CT-U04 — Janelas de disponibilidade (RF-008, RF-009, RN-015) */
describe('janelas de disponibilidade', () => {
  it('mescla janelas contíguas (intervalo de até 10 min entre aulas)', () => {
    const r = mesclar([
      { diaSemana: 2, inicioMin: 19 * 60, fimMin: 20 * 60 + 40 },
      { diaSemana: 2, inicioMin: 20 * 60 + 50, fimMin: 22 * 60 + 30 },
    ]);
    expect(r).toEqual([{ diaSemana: 2, inicioMin: 19 * 60, fimMin: 22 * 60 + 30 }]);
  });

  it('não mescla dias diferentes nem janelas distantes', () => {
    expect(mesclar([j(1, 8, 10), j(1, 13, 15), j(2, 8, 10)])).toHaveLength(3);
  });

  it('subtrai um intervalo do meio (divide a janela)', () => {
    expect(subtrair([j(3, 19, 23)], j(3, 20, 21))).toEqual([j(3, 19, 20), j(3, 21, 23)]);
  });

  it('subtrair de outro dia não altera nada', () => {
    expect(subtrair([j(3, 19, 23)], j(4, 19, 23))).toEqual([j(3, 19, 23)]);
  });

  it('RN-015: aula precisa caber inteira em uma janela', () => {
    expect(contem([j(2, 19, 23)], j(2, 19, 21))).toBe(true);
    expect(contem([j(2, 20, 23)], j(2, 19, 21))).toBe(false);
    expect(contem([{ diaSemana: 2, inicioMin: 19 * 60, fimMin: 20 * 60 + 40 }, { diaSemana: 2, inicioMin: 20 * 60 + 50, fimMin: 22 * 60 + 30 }], j(2, 20, 22))).toBe(true);
  });
});
