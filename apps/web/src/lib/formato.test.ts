import { horario, iniciais, minutos, SLOTS } from './formato';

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

  it('gera iniciais do nome', () => {
    expect(iniciais('Marina Souza')).toBe('MS');
    expect(iniciais('Ana')).toBe('A');
  });
});
