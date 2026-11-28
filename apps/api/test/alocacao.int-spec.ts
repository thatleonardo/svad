import { INestApplication } from '@nestjs/common';
import { api, criarApp, docente, EMAILS, login, oferta, prisma, resetarBanco } from './apoio';

/** CT-05 a CT-12 — alocação, conflitos, unificação, homologação, concorrência e IA. */
describe('Alocação e conflitos (integração)', () => {
  let app: INestApplication;
  let marina: ReturnType<typeof api>;
  let joao: ReturnType<typeof api>;

  beforeAll(async () => {
    app = await criarApp();
  });
  beforeEach(async () => {
    await resetarBanco();
    marina = api(app, await login(app, EMAILS.marina));
    joao = api(app, await login(app, EMAILS.joao));
  });
  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('CT-05 alocação sem choque fica em Rascunho e pode ser homologada', async () => {
    const o = await oferta('ESW', 'ESW106', 'A');
    const ana = await docente('Ana Lima');
    const r = await marina.patch(`/alocacoes/${o.alocacoes[0].id}`, { docenteId: ana.id, diaSemana: 4, horaInicio: '20:50', horaFim: '22:30' });
    expect(r.status).toBe(200);
    expect(r.body.oferta.status).toBe('RASCUNHO');
    expect(r.body.conflitoId).toBeNull();
    const h = await marina.post(`/ofertas/${o.id}/homologacao`);
    expect(h.status).toBe(201);
    expect((await prisma.oferta.findUniqueOrThrow({ where: { id: o.id } })).status).toBe('HOMOLOGADO');
  });

  it('CT-06 choque entre cursos registra conflito, marca as ofertas e notifica os envolvidos (RN-002, RN-012)', async () => {
    const o = await oferta('ESW', 'ESW106', 'A');
    const renataOuAna = await docente('Ana Lima');
    const r = await marina.patch(`/alocacoes/${o.alocacoes[0].id}`, { docenteId: renataOuAna.id, diaSemana: 1, horaInicio: '20:50', horaFim: '22:30' });
    // segunda 20:50 da Ana está em SIN202 (homologada) → recusa (ver CT-07); aqui usa quarta 19:00, livre
    expect(r.body.codigo).toBe('CONFLITO_HOMOLOGADO');

    const cco = await oferta('CCO', 'CCO103', 'A');
    await joao.patch(`/alocacoes/${cco.alocacoes[0].id}`, { docenteId: renataOuAna.id, diaSemana: 3, horaInicio: '19:00', horaFim: '20:40' }).expect(200);
    const c = await marina.patch(`/alocacoes/${o.alocacoes[0].id}`, { docenteId: renataOuAna.id, diaSemana: 3, horaInicio: '19:00', horaFim: '20:40' });
    expect(c.status).toBe(200);
    expect(c.body.oferta.status).toBe('EM_CONFLITO');
    expect(c.body.conflitoId).toBeTruthy();
    expect((await prisma.oferta.findUniqueOrThrow({ where: { id: cco.id } })).status).toBe('EM_CONFLITO');

    await new Promise((r) => setTimeout(r, 200)); // notificações são gravadas após o commit
    const joaoUser = await prisma.usuario.findUniqueOrThrow({ where: { email: EMAILS.joao } });
    const anaUser = await prisma.usuario.findUniqueOrThrow({ where: { email: EMAILS.ana } });
    expect(await prisma.notificacao.count({ where: { usuarioId: joaoUser.id, tipo: 'CONFLITO' } })).toBeGreaterThan(0);
    expect(await prisma.notificacao.count({ where: { usuarioId: anaUser.id, tipo: 'CONFLITO' } })).toBeGreaterThan(0);
  });

  it('CT-07 choque com oferta homologada é recusado e orienta chamado (RN-002)', async () => {
    const o = await oferta('ESW', 'ESW104', 'A');
    const rafael = await docente('Rafael Costa');
    const r = await marina.patch(`/alocacoes/${o.alocacoes[0].id}`, { docenteId: rafael.id, diaSemana: 1, horaInicio: '19:00', horaFim: '20:40' });
    expect(r.status).toBe(409);
    expect(r.body.codigo).toBe('CONFLITO_HOMOLOGADO');
    expect(r.body.mensagem).toMatch(/chamado/);
    expect((await prisma.alocacao.findUniqueOrThrow({ where: { id: o.alocacoes[0].id } })).docenteId).toBeNull();
  });

  it('CT-08 mesmo curso e disciplina pede confirmação; "Sim" registra a unificação sem conflito (RN-003)', async () => {
    const b = await oferta('ESW', 'ESW101', 'B');
    const pede = await marina.patch(`/alocacoes/${b.alocacoes[0].id}`, { diaSemana: 2, horaInicio: '19:00', horaFim: '20:40' });
    expect(pede.status).toBe(409);
    expect(pede.body.codigo).toBe('UNIFICACAO_NECESSARIA');
    expect(pede.body.detalhes.turmas[0].turma).toBe('A');

    const sim = await marina.post(`/alocacoes/${b.alocacoes[0].id}/unificacao`, { diaSemana: 2, horaInicio: '19:00', horaFim: '20:40' });
    expect(sim.status).toBe(201);
    const aulas = await prisma.alocacao.findMany({ where: { oferta: { disciplinaCodigo: 'ESW101' } } });
    expect(new Set(aulas.map((a) => a.unificacaoId)).size).toBe(1);
    expect(aulas[0].unificacaoId).toBeTruthy();
    const unif = await prisma.unificacaoTurma.findUniqueOrThrow({ where: { id: aulas[0].unificacaoId! } });
    expect(unif.confirmadaPor).toBeTruthy();
  });

  it('CT-09 fora da disponibilidade pede confirmação (RN-015)', async () => {
    const o = await oferta('ESW', 'ESW104', 'A');
    const paula = await docente('Paula Nunes');
    const corpo = { docenteId: paula.id, diaSemana: 1, horaInicio: '19:00', horaFim: '20:40' };
    const r = await marina.patch(`/alocacoes/${o.alocacoes[0].id}`, corpo);
    expect(r.body.codigo).toBe('FORA_DISPONIBILIDADE');
    expect(r.body.detalhes.disponibilidade.length).toBeGreaterThan(0);
    const ok = await marina.patch(`/alocacoes/${o.alocacoes[0].id}`, { ...corpo, confirmarForaDisponibilidade: true });
    expect(ok.status).toBe(200);
    expect(ok.body.oferta.aulas.find((a: { id: string }) => a.id === o.alocacoes[0].id).foraDisponibilidade).toBe(true);
  });

  it('CT-10 homologação bloqueada com conflito; oferta homologada fica travada (RN-006, RN-014)', async () => {
    const a = await oferta('ESW', 'ESW101', 'A');
    const r = await marina.post(`/ofertas/${a.id}/homologacao`);
    expect(r.status).toBe(422);
    expect(r.body.codigo).toBe('HOMOLOGACAO_BLOQUEADA');
    const bd = await oferta('ESW', 'ESW102', 'A');
    const t = await marina.patch(`/alocacoes/${bd.alocacoes[0].id}`, { horaInicio: '19:10' });
    expect(t.body.codigo).toBe('OFERTA_HOMOLOGADA');
  });

  it('CT-11 duas gravações simultâneas do mesmo docente são serializadas e o choque é registrado (RN-004)', async () => {
    const esw = await oferta('ESW', 'ESW106', 'A');
    const cco = await oferta('CCO', 'CCO103', 'A');
    const ana = await docente('Ana Lima');
    const corpo = { docenteId: ana.id, diaSemana: 5, horaInicio: '19:00', horaFim: '20:40' };
    const [r1, r2] = await Promise.all([
      marina.patch(`/alocacoes/${esw.alocacoes[0].id}`, corpo),
      joao.patch(`/alocacoes/${cco.alocacoes[0].id}`, corpo),
    ]);
    expect([r1.status, r2.status]).toEqual([200, 200]);
    const conflitos = await prisma.conflito.findMany({ where: { docenteId: ana.id, diaSemana: 5, status: 'ABERTO' }, include: { alocacoes: true } });
    expect(conflitos).toHaveLength(1);
    expect(conflitos[0].alocacoes).toHaveLength(2);
  });

  it('CT-12 IA sugere horários viáveis e aplicar a sugestão resolve o conflito (RF-019)', async () => {
    const conflito = await prisma.conflito.findFirstOrThrow({ where: { status: 'ABERTO' } });
    const s = await marina.get(`/conflitos/${conflito.id}/sugestoes`);
    expect(s.status).toBe(200);
    expect(s.body.candidatos.length).toBeGreaterThanOrEqual(2);
    expect(s.body.candidatos.length).toBeLessThanOrEqual(3);
    const ap = await marina.post(`/sugestoes/${s.body.sugestaoId}/aplicar/0`);
    expect(ap.status).toBe(201);
    expect(ap.body.conflitoId).toBeNull();
    expect((await prisma.conflito.findUniqueOrThrow({ where: { id: conflito.id } })).status).toBe('RESOLVIDO');
    expect((await prisma.sugestaoIa.findUniqueOrThrow({ where: { id: s.body.sugestaoId } })).indiceAceito).toBe(0);
  });

  it('CT-12 professor não pode pedir sugestões (RBAC)', async () => {
    const ana = api(app, await login(app, EMAILS.ana));
    const conflito = await prisma.conflito.findFirstOrThrow({ where: { status: 'ABERTO' } });
    expect((await ana.get(`/conflitos/${conflito.id}/sugestoes`)).status).toBe(403);
  });

  it('CT-19 RNF-001: validação de conflito responde em até 1,5 s (p95 de 20 gravações)', async () => {
    const o = await oferta('ESW', 'ESW106', 'A');
    const ana = await docente('Ana Lima');
    const tempos: number[] = [];
    for (let i = 0; i < 20; i++) {
      const ini = Date.now();
      await marina.patch(`/alocacoes/${o.alocacoes[0].id}`, { docenteId: ana.id, diaSemana: i % 2 ? 4 : 3, horaInicio: '19:00', horaFim: '20:40' });
      tempos.push(Date.now() - ini);
    }
    tempos.sort((a, b) => a - b);
    const p95 = tempos[Math.ceil(0.95 * tempos.length) - 1];
    console.warn(`RNF-001 p95 = ${p95} ms (máx ${tempos.at(-1)} ms)`);
    expect(p95).toBeLessThan(1500);
  });
});
