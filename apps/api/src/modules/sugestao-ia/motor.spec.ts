import { Horario } from '@svad/shared';
import { Candidato, PESOS_BASE, recalibrarPesos, sugerirHorarios } from './motor';

const h = (dia: 1 | 2 | 3 | 4 | 5, ini: string, fim: string) => Horario.de(dia, ini, fim);
const janela = (dia: number, ini: string, fim: string) => {
  const x = Horario.de(dia as 1, ini, fim);
  return { diaSemana: dia, inicioMin: x.inicioMin, fimMin: x.fimMin };
};

/** CT-U05 — Motor de Sugestão (RF-019, ADR-06) */
describe('sugerirHorarios', () => {
  const base = {
    atual: h(2, '19:00', '20:40'),
    disponibilidade: [janela(2, '19:00', '22:30'), janela(4, '19:00', '22:30'), janela(5, '19:00', '20:40')],
    ocupacoesDocente: [h(2, '19:00', '20:40')], // a outra aula do choque
    ocupacoesTurma: [h(4, '19:00', '20:40')], // turma já tem aula quinta 19:00
  };

  it('devolve no máximo 3 sugestões, ordenadas por pontuação', () => {
    const s = sugerirHorarios(base);
    expect(s.length).toBeGreaterThan(0);
    expect(s.length).toBeLessThanOrEqual(3);
    for (let i = 1; i < s.length; i++) expect(s[i - 1].pontuacao).toBeGreaterThanOrEqual(s[i].pontuacao);
  });

  it('nunca sugere horário que gere novo choque para o docente ou para a turma', () => {
    for (const c of sugerirHorarios(base)) {
      const sug = Horario.de(c.diaSemana as 1, c.inicio, c.fim);
      expect(base.ocupacoesDocente.some((o) => o.sobrepoe(sug))).toBe(false);
      expect(base.ocupacoesTurma.some((o) => o.sobrepoe(sug))).toBe(false);
    }
  });

  it('só sugere dentro da disponibilidade declarada (RN-015)', () => {
    for (const c of sugerirHorarios(base)) {
      const sug = Horario.de(c.diaSemana as 1, c.inicio, c.fim);
      expect(base.disponibilidade.some((j) => j.diaSemana === sug.diaSemana && sug.inicioMin >= j.inicioMin && sug.fimMin <= j.fimMin)).toBe(true);
    }
  });

  it('mantém a duração da aula e não repete o horário em conflito', () => {
    for (const c of sugerirHorarios(base)) {
      const sug = Horario.de(c.diaSemana as 1, c.inicio, c.fim);
      expect(sug.duracao).toBe(100);
      expect(c.diaSemana === 2 && c.inicio === '19:00').toBe(false);
    }
  });

  it('as sugestões não se sobrepõem entre si (diversidade)', () => {
    const s = sugerirHorarios(base).map((c) => Horario.de(c.diaSemana as 1, c.inicio, c.fim));
    for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) expect(s[i].sobrepoe(s[j])).toBe(false);
  });

  it('explica o motivo de cada sugestão (transparência)', () => {
    for (const c of sugerirHorarios(base)) expect(c.motivo).toMatch(/docente disponível · turma livre/i);
  });

  it('retorna lista vazia quando não há horário viável', () => {
    expect(sugerirHorarios({ ...base, disponibilidade: [janela(2, '19:00', '20:40')] })).toEqual([]);
  });
});

describe('recalibrarPesos', () => {
  const cand = (criterios: Candidato['criterios']): Candidato => ({ diaSemana: 1, inicio: '19:00', fim: '20:40', pontuacao: 50, criterios, motivo: '' });

  it('mantém os pesos base com pouco histórico', () => {
    expect(recalibrarPesos([])).toEqual(PESOS_BASE);
  });

  it('aumenta o peso de critérios que os coordenadores costumam aceitar', () => {
    const historico = Array.from({ length: 10 }, () => ({
      candidatos: [cand(['mesmoDia']), cand(['mesmoInicio']), cand(['horarioPadrao'])],
      indiceAceito: 0,
    }));
    const p = recalibrarPesos(historico);
    expect(p.mesmoDia).toBeGreaterThan(PESOS_BASE.mesmoDia);
    expect(p.mesmoInicio).toBeLessThan(PESOS_BASE.mesmoInicio);
    expect(p.mesmoInicio).toBeGreaterThanOrEqual(PESOS_BASE.mesmoInicio * 0.5);
  });
});
