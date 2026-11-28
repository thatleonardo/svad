import { StatusOferta } from '@prisma/client';
import { AulaResumo, calcularStatus, motivosBloqueioHomologacao } from './status-oferta';

const t = new Date(Date.UTC(1970, 0, 1, 19, 0));
const completa = (emConflito = false, docenteId = 'd1'): AulaResumo => ({ docenteId, diaSemana: 2, horaInicio: t, horaFim: t, emConflito });
const vazia: AulaResumo = { docenteId: null, diaSemana: null, horaInicio: null, horaFim: null, emConflito: false };

/** CT-U02 — Máquina de estados (RN-001, RN-011, RN-014) */
describe('status da oferta', () => {
  it('sem aula preenchida = Não Iniciado', () => {
    expect(calcularStatus([])).toBe(StatusOferta.NAO_INICIADO);
    expect(calcularStatus([vazia, vazia])).toBe(StatusOferta.NAO_INICIADO);
  });

  it('preenchimento parcial ou completo sem conflito = Rascunho (RN-011)', () => {
    expect(calcularStatus([{ ...vazia, docenteId: 'd1' }])).toBe(StatusOferta.RASCUNHO);
    expect(calcularStatus([completa()])).toBe(StatusOferta.RASCUNHO);
  });

  it('qualquer aula em conflito = Em Conflito', () => {
    expect(calcularStatus([completa(), completa(true)])).toBe(StatusOferta.EM_CONFLITO);
  });

  it('RN-014: só homologa oferta completa, sem conflito e com docente ativo', () => {
    expect(motivosBloqueioHomologacao(StatusOferta.RASCUNHO, [completa()], [])).toEqual([]);
    expect(motivosBloqueioHomologacao(StatusOferta.RASCUNHO, [completa(), vazia], [])).toContain('Há aula sem docente, dia ou horário.');
    expect(motivosBloqueioHomologacao(StatusOferta.EM_CONFLITO, [completa(true)], [])).toContain('Há conflito de horário em aberto.');
    expect(motivosBloqueioHomologacao(StatusOferta.RASCUNHO, [completa()], ['d1'])).toContain('Há docente inativo alocado.');
    expect(motivosBloqueioHomologacao(StatusOferta.HOMOLOGADO, [completa()], [])).toContain('A oferta já está homologada.');
  });
});
