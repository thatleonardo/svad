import { DiaSemana, Horario, NOMES_DIA } from '@svad/shared';

/**
 * Motor de Sugestão de Horários (IA 1 — RF-019, ADR-06).
 *
 * Etapa 1 (determinística): gera todos os horários candidatos que cabem na disponibilidade do docente
 * e não criam NENHUM novo choque (docente e turma). Uma sugestão nunca gera conflito.
 * Etapa 2 (ranqueamento preditivo): pontua os candidatos por critérios ponderados; os pesos são
 * recalibrados com o histórico de sugestões aceitas pelos coordenadores.
 *
 * LGPD: o motor recebe apenas horários e identificadores — nenhum dado pessoal.
 */

export type Criterio = 'mesmoInicio' | 'mesmoDia' | 'mesmoTurno' | 'semJanela' | 'horarioPadrao';

export const PESOS_BASE: Record<Criterio, number> = {
  mesmoInicio: 30,
  mesmoDia: 20,
  mesmoTurno: 15,
  semJanela: 15,
  horarioPadrao: 10,
};
const PONTUACAO_BASE = 10;
const PASSO_MIN = 10;

export interface JanelaMin {
  diaSemana: number;
  inicioMin: number;
  fimMin: number;
}

export interface EntradaMotor {
  /** horário atual da aula em conflito */
  atual: Horario;
  /** disponibilidade declarada pelo docente */
  disponibilidade: JanelaMin[];
  /** outras aulas do docente no semestre (exceto esta e as unificadas com ela) */
  ocupacoesDocente: Horario[];
  /** outras aulas da mesma turma no curso (agenda dos alunos) */
  ocupacoesTurma: Horario[];
  /** pesos ajustados pelo histórico (padrão: PESOS_BASE) */
  pesos?: Record<Criterio, number>;
  limite?: number;
}

export interface Candidato {
  diaSemana: number;
  inicio: string;
  fim: string;
  pontuacao: number;
  criterios: Criterio[];
  motivo: string;
}

const turno = (min: number) => (min < 12 * 60 ? 'manhã' : min < 18 * 60 ? 'tarde' : 'noite');

export function sugerirHorarios(e: EntradaMotor): Candidato[] {
  const pesos = e.pesos ?? PESOS_BASE;
  const duracao = e.atual.duracao;
  const inicioPadrao = new Set([...e.disponibilidade.map((j) => j.inicioMin), ...e.ocupacoesTurma.map((h) => h.inicioMin), e.atual.inicioMin]);

  // Etapa 1 — candidatos viáveis (restrições obrigatórias)
  const viaveis: Horario[] = [];
  for (const j of e.disponibilidade) {
    for (let ini = j.inicioMin; ini + duracao <= j.fimMin; ini += PASSO_MIN) {
      const h = Horario.deMinutos(j.diaSemana as DiaSemana, ini, ini + duracao);
      if (h.diaSemana === e.atual.diaSemana && h.inicioMin === e.atual.inicioMin) continue; // é o horário em conflito
      if (e.ocupacoesDocente.some((o) => o.sobrepoe(h))) continue;
      if (e.ocupacoesTurma.some((o) => o.sobrepoe(h))) continue;
      viaveis.push(h);
    }
  }

  // Etapa 2 — ranqueamento
  const pontuados = viaveis.map((h) => {
    const criterios: Criterio[] = [];
    if (h.inicioMin === e.atual.inicioMin && h.diaSemana !== e.atual.diaSemana) criterios.push('mesmoInicio');
    if (h.diaSemana === e.atual.diaSemana) criterios.push('mesmoDia');
    if (turno(h.inicioMin) === turno(e.atual.inicioMin)) criterios.push('mesmoTurno');
    const encostada = e.ocupacoesDocente.some(
      (o) => o.diaSemana === h.diaSemana && (Math.abs(o.fimMin - h.inicioMin) <= PASSO_MIN || Math.abs(h.fimMin - o.inicioMin) <= PASSO_MIN),
    );
    if (encostada) criterios.push('semJanela');
    if (inicioPadrao.has(h.inicioMin)) criterios.push('horarioPadrao');
    const bruto = PONTUACAO_BASE + criterios.reduce((s, c) => s + pesos[c], 0);
    const maximo = PONTUACAO_BASE + Object.values(pesos).reduce((s, p) => s + p, 0) - Math.min(pesos.mesmoInicio, pesos.mesmoDia);
    return { h, criterios, pontuacao: Math.min(99, Math.round((bruto / maximo) * 100)) };
  });

  pontuados.sort((a, b) => b.pontuacao - a.pontuacao || a.h.diaSemana - b.h.diaSemana || a.h.inicioMin - b.h.inicioMin);

  // diversidade: não sugerir dois horários sobrepostos
  const escolhidos: typeof pontuados = [];
  for (const p of pontuados) {
    if (escolhidos.some((x) => x.h.sobrepoe(p.h))) continue;
    escolhidos.push(p);
    if (escolhidos.length === (e.limite ?? 3)) break;
  }

  return escolhidos.map(({ h, criterios, pontuacao }) => ({
    diaSemana: h.diaSemana,
    inicio: h.inicio,
    fim: h.fim,
    pontuacao,
    criterios,
    motivo: explicar(h, criterios),
  }));
}

const TEXTOS: Record<Criterio, string> = {
  mesmoInicio: 'mesmo horário em outro dia',
  mesmoDia: 'mesmo dia',
  mesmoTurno: 'mesmo turno',
  semJanela: 'sem janela na agenda do docente',
  horarioPadrao: 'início em horário usual da grade',
};

/** Transparência (Plano de IA): cada sugestão diz por que foi escolhida. */
function explicar(h: Horario, criterios: Criterio[]): string {
  const partes = criterios.filter((c) => c !== 'horarioPadrao' && c !== 'mesmoTurno').map((c) => TEXTOS[c]);
  return [...partes, 'docente disponível', 'turma livre'].join(' · ').replace(/^./, (c) => c.toUpperCase()) + ` (${NOMES_DIA[h.diaSemana]})`;
}

/**
 * Aprendizado (Plano de IA, 5.2 item 6): critérios presentes nas sugestões aceitas ganham peso;
 * os presentes nas recusadas/ignoradas perdem. Ajuste limitado a ±50% do peso base.
 */
export function recalibrarPesos(historico: { candidatos: Candidato[]; indiceAceito: number | null }[]): Record<Criterio, number> {
  const pesos = { ...PESOS_BASE };
  if (historico.length < 5) return pesos; // pouco histórico: mantém a heurística fixa
  const criterios = Object.keys(PESOS_BASE) as Criterio[];
  for (const c of criterios) {
    let oferecido = 0;
    let aceito = 0;
    for (const s of historico) {
      s.candidatos.forEach((cand, i) => {
        if (!cand.criterios.includes(c)) return;
        oferecido++;
        if (s.indiceAceito === i) aceito++;
      });
    }
    if (oferecido === 0) continue;
    const taxaMedia = 1 / 3; // taxa esperada se a escolha fosse aleatória entre 3 sugestões
    const fator = Math.max(0.5, Math.min(1.5, 1 + (aceito / oferecido - taxaMedia)));
    pesos[c] = Math.round(PESOS_BASE[c] * fator);
  }
  return pesos;
}
