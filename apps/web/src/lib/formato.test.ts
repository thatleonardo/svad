import { dataBr, dataLocal, horario, iniciais, minutos, SLOTS } from './formato';

/** CT-W02 — utilitários de exibição. */
describe('formato', () => {
  it('converte HH:MM em minutos', () => {
    expect(minutos('19:00')).toBe(1140);
    expect(minutos('20:40')).toBe(1240);
  });

  it('horários usuais têm 100 minutos', () => {
    for (const s of SLOTS) expect(minutos(s.fim) - minutos(s.inicio)).toBe(100);
  });

  it('descreve o horário da aula, inclusive incompleto (Rascunho)', () => {
    expect(horario(2, '19:00', '20:40')).toBe('Terça · 19:00–20:40');
    expect(horario(5, null, null)).toBe('Sexta · sem horário');
    expect(horario(null, null, null)).toBe('Sem horário');
  });

  it('datas puras não mudam de dia pelo fuso; instantes usam o fuso local (regressão DEF-12)', () => {
    expect(dataBr('2026-12-20T00:00:00.000Z')).toBe('20/12/2026');
    const instante = new Date(2026, 10, 28, 23, 30); // 28/11 23:30 no horário local
    expect(dataLocal(instante.toISOString())).toBe('28/11/2026');
  });

  it('gera iniciais do nome', () => {
    expect(iniciais('Marina Souza')).toBe('MS');
    expect(iniciais('Ana')).toBe('A');
  });
});
