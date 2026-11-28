import { INestApplication } from '@nestjs/common';
import { api, criarApp, docente, EMAILS, login, oferta, prisma, resetarBanco } from './apoio';

/** CT-13 a CT-18 — Secretaria, Gestão, professor e importação. */
describe('Secretaria, Gestão e Professor (integração)', () => {
  let app: INestApplication;
  beforeAll(async () => {
    app = await criarApp();
  });
  beforeEach(() => resetarBanco());
  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('CT-13 consulta e exportação geram log imutável; exportação é arquivo (RN-007, regressão DEF-03)', async () => {
    const carlos = api(app, await login(app, EMAILS.carlos));
    const esw = await prisma.curso.findUniqueOrThrow({ where: { codigo: 'ESW' } });
    const r = await carlos.get(`/secretaria/cursos/${esw.id}/homologadas`);
    expect(r.status).toBe(200);
    expect(r.body.ofertas.every((o: { aulas: unknown[] }) => o.aulas.length > 0)).toBe(true);
    const csv = await carlos.get(`/secretaria/cursos/${esw.id}/exportacao?formato=csv`);
    expect(csv.headers['content-type']).toMatch(/text\/csv/);
    expect(csv.text.replace(String.fromCharCode(0xfeff), '')).toMatch(/^Curso;Código;Disciplina/);
    const xlsx = await carlos.get(`/secretaria/cursos/${esw.id}/exportacao`);
    expect(xlsx.headers['content-type']).toMatch(/spreadsheetml/);

    const logs = await prisma.logAcessoSecretaria.findMany({ where: { cursoId: esw.id } });
    expect(logs.map((l) => l.acao).sort()).toEqual(['EXPORTACAO', 'EXPORTACAO', 'VISUALIZACAO']);
    await expect(prisma.$executeRawUnsafe('UPDATE log_acesso_secretaria SET acao = acao')).rejects.toThrow(/somente-inclusão/);
    await expect(prisma.$executeRawUnsafe('DELETE FROM historico_status')).rejects.toThrow(/somente-inclusão/);
  });

  it('CT-14 apontamento devolve a oferta para Rascunho e alerta coordenação e Gestão (RN-013)', async () => {
    const carlos = api(app, await login(app, EMAILS.carlos));
    const bd = await oferta('ESW', 'ESW102', 'A');
    const r = await carlos.post(`/ofertas/${bd.id}/apontamentos`, { tipo: 'DOCENTE_NAO_LOCALIZADO', descricao: 'Matrícula não encontrada no RH.' });
    expect(r.status).toBe(201);
    expect((await prisma.oferta.findUniqueOrThrow({ where: { id: bd.id } })).status).toBe('RASCUNHO');
    const hist = await prisma.historicoStatus.findFirstOrThrow({ where: { ofertaId: bd.id }, orderBy: { id: 'desc' } });
    expect(hist).toMatchObject({ statusAnterior: 'HOMOLOGADO', statusNovo: 'RASCUNHO' });
    const helena = api(app, await login(app, EMAILS.helena));
    const dash = await helena.get('/gestao/dashboard');
    expect(dash.body.devolucoes[0].disciplina).toBe('Banco de Dados I');
  });

  it('CT-15 só a Secretaria inativa; aulas não homologadas do docente são liberadas (RN-010)', async () => {
    const bruno = await docente('Bruno Alves');
    const marina = api(app, await login(app, EMAILS.marina));
    expect((await marina.patch(`/docentes/${bruno.id}/inativacao`)).status).toBe(403);
    const carlos = api(app, await login(app, EMAILS.carlos));
    expect((await carlos.patch(`/docentes/${bruno.id}/inativacao`)).status).toBe(200);
    const ihc = await oferta('ESW', 'ESW105', 'A');
    expect(ihc.alocacoes[0].docenteId).toBeNull();
    const nova = await marina.patch(`/alocacoes/${ihc.alocacoes[0].id}`, { docenteId: bruno.id });
    expect(nova.body.codigo).toBe('DOCENTE_INATIVO');
  });

  it('CT-16 dashboard prioriza Não Iniciado, Rascunho, Em Conflito; auditoria sem filtro funciona (RF-015, regressão DEF-04)', async () => {
    const helena = api(app, await login(app, EMAILS.helena));
    const d = await helena.get('/gestao/dashboard');
    const cursos = d.body.cursos as { NAO_INICIADO: number; RASCUNHO: number }[];
    for (let i = 1; i < cursos.length; i++) expect(cursos[i - 1].NAO_INICIADO).toBeGreaterThanOrEqual(cursos[i].NAO_INICIADO);
    for (const rota of ['historico', 'acessos', 'cadastrais']) expect((await helena.get(`/gestao/auditoria/${rota}`)).status).toBe(200);
  });

  it('CT-17 professor altera disponibilidade dentro do prazo e consulta a agenda (RF-008, RF-010)', async () => {
    const ana = api(app, await login(app, EMAILS.ana));
    const r = await ana.put('/me/disponibilidade', { janelas: [{ diaSemana: 6, inicio: '08:00', fim: '09:40' }, { diaSemana: 6, inicio: '09:50', fim: '11:30' }] });
    expect(r.status).toBe(200);
    expect(r.body.janelas).toEqual([{ diaSemana: 6, inicio: '08:00', fim: '11:30' }]); // janelas contíguas mescladas
    const agenda = await ana.get('/me/agenda');
    expect(agenda.body.some((a: { emConflito: boolean }) => a.emConflito)).toBe(true);
  });

  it('CT-17 fora do prazo exige solicitação; aprovação do coordenador aplica a mudança (RN-005)', async () => {
    await resetarBanco({ prazoAberto: false });
    const ana = api(app, await login(app, EMAILS.ana));
    const negado = await ana.put('/me/disponibilidade', { janelas: [] });
    expect(negado.body.codigo).toBe('PRAZO_ENCERRADO');
    const s = await ana.post('/me/solicitacoes', { justificativa: 'Nova turma de pós aos sábados.', incluir: [{ diaSemana: 6, inicio: '08:00', fim: '11:30' }] });
    expect(s.status).toBe(201);
    const marina = api(app, await login(app, EMAILS.marina));
    expect((await marina.patch(`/solicitacoes/${s.body.id}`, { decisao: 'APROVADA' })).status).toBe(200);
    const disp = await ana.get('/me/disponibilidade');
    expect(disp.body.janelas).toContainEqual({ diaSemana: 6, inicio: '08:00', fim: '11:30' });
  });

  it('CT-20 Gestão reabre oferta homologada com número de chamado; coordenador não pode (RF-023, RN-006)', async () => {
    const bd = await oferta('ESW', 'ESW102', 'A');
    const marina = api(app, await login(app, EMAILS.marina));
    expect((await marina.post(`/ofertas/${bd.id}/reabertura`, { numeroChamado: 'CH-1' })).status).toBe(403);
    const helena = api(app, await login(app, EMAILS.helena));
    expect((await helena.post(`/ofertas/${bd.id}/reabertura`, { numeroChamado: 'CH' })).status).toBe(400);
    const r = await helena.post(`/ofertas/${bd.id}/reabertura`, { numeroChamado: 'CH-2027-0042' });
    expect(r.status).toBe(201);
    expect((await prisma.oferta.findUniqueOrThrow({ where: { id: bd.id } })).status).toBe('RASCUNHO');
    const hist = await prisma.historicoStatus.findFirstOrThrow({ where: { ofertaId: bd.id }, orderBy: { id: 'desc' } });
    expect(hist).toMatchObject({ statusAnterior: 'HOMOLOGADO', statusNovo: 'RASCUNHO', numeroChamado: 'CH-2027-0042' });
    const novamente = await helena.post(`/ofertas/${bd.id}/reabertura`, { numeroChamado: 'CH-2027-0043' });
    expect(novamente.status).toBe(422);
  });

  it('CT-18 importação cria ofertas novas, rejeita linhas inválidas e não duplica ao reimportar (RF-001)', async () => {
    const helena = api(app, await login(app, EMAILS.helena));
    const csv = 'codigo_disciplina;nome_disciplina;carga_horaria;codigo_curso;nome_curso;turma\nESW201;Programação Web;80;ESW;Engenharia de Software;A\nESW202;Testes;abc;ESW;Engenharia de Software;A\n';
    const enviar = () => helena.post('/importacoes').attach('arquivo', Buffer.from(csv), 'oferta.csv');
    const r1 = await enviar();
    expect(r1.status).toBe(201);
    expect(r1.body).toMatchObject({ linhasOk: 1, linhasErro: 1, ofertasCriadas: 1 });
    const o = await oferta('ESW', 'ESW201', 'A');
    expect(o.status).toBe('NAO_INICIADO');
    expect(o.alocacoes).toHaveLength(2);
    const r2 = await enviar();
    expect(r2.body.ofertasCriadas).toBe(0);
  });
});
