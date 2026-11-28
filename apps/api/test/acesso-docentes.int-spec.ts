import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { api, criarApp, EMAILS, login, prisma, resetarBanco } from './apoio';

/** CT-01, CT-02, CT-03, CT-04 — autenticação, RBAC, docentes por CPF. */
describe('Acesso e docentes (integração)', () => {
  let app: INestApplication;
  beforeAll(async () => {
    app = await criarApp();
    await resetarBanco();
  });
  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('CT-01 login com credenciais válidas devolve token; senha errada devolve 401', async () => {
    const ok = await request(app.getHttpServer()).post('/api/v1/auth/login').send({ email: EMAILS.marina, senha: 'svad123' });
    expect(ok.status).toBe(200);
    expect(ok.body.accessToken).toBeTruthy();
    expect(ok.headers['set-cookie'][0]).toMatch(/svad_refresh=.*HttpOnly/);
    const erro = await request(app.getHttpServer()).post('/api/v1/auth/login').send({ email: EMAILS.marina, senha: 'errada1' });
    expect(erro.status).toBe(401);
    expect(erro.body.codigo).toBe('CREDENCIAIS_INVALIDAS');
  });

  it('CT-01 rota protegida sem token devolve 401', async () => {
    await request(app.getHttpServer()).get('/api/v1/cursos').expect(401);
  });

  it('CT-02 RBAC: professor não acessa ofertas; coordenador não acessa curso de outro', async () => {
    const ana = api(app, await login(app, EMAILS.ana));
    const marina = api(app, await login(app, EMAILS.marina));
    const cco = await prisma.curso.findUniqueOrThrow({ where: { codigo: 'CCO' } });
    expect((await ana.get(`/ofertas?cursoId=${cco.id}`)).status).toBe(403);
    const r = await marina.get(`/ofertas?cursoId=${cco.id}`);
    expect(r.status).toBe(403);
    expect(r.body.codigo).toBe('FORA_DO_ESCOPO');
  });

  it('CT-03 cadastro de CPF novo gera matrícula DOC-nnnnnn e vincula ao curso (RN-008/009)', async () => {
    const marina = api(app, await login(app, EMAILS.marina));
    const esw = await prisma.curso.findUniqueOrThrow({ where: { codigo: 'ESW' } });
    const r = await marina.post('/docentes', { nome: 'Lia Teste', cpf: '390.533.447-05', email: 'lia@teste.edu.br', cursoId: esw.id });
    expect(r.status).toBe(201);
    expect(r.body.codigo).toMatch(/^DOC-\d{6}$/);
    expect(r.body.cpf).toBe('***.533.447-**');
    expect(r.body.cursos.map((c: { codigo: string }) => c.codigo)).toEqual(['ESW']);
  });

  it('CT-03 CPF inválido é recusado; CPF existente abre vínculo rápido sem duplicar — regressão DEF-01 (CPF mascarado no erro)', async () => {
    const joao = api(app, await login(app, EMAILS.joao));
    const cco = await prisma.curso.findUniqueOrThrow({ where: { codigo: 'CCO' } });
    const invalido = await joao.post('/docentes', { nome: 'X', cpf: '123.456.789-00', email: 'x@x.com', cursoId: cco.id });
    expect(invalido.body.codigo).toMatch(/CPF_INVALIDO|DADOS_INVALIDOS/);

    const antes = await prisma.docente.count();
    const dup = await joao.post('/docentes', { nome: 'Lia Outra', cpf: '39053344705', email: 'lia2@teste.edu.br', cursoId: cco.id });
    expect(dup.status).toBe(409);
    expect(dup.body.codigo).toBe('CPF_JA_CADASTRADO');
    expect(dup.body.detalhes.docente.cpf).toBe('***.533.447-**');
    expect(await prisma.docente.count()).toBe(antes);

    // CT-04 vínculo rápido
    const v = await joao.post(`/docentes/${dup.body.detalhes.docente.id}/vinculos`, { cursoId: cco.id });
    expect(v.status).toBe(201);
    expect(v.body.cursos.map((c: { codigo: string }) => c.codigo).sort()).toEqual(['CCO', 'ESW']);
  });

  it('CT-03 Secretaria vê CPF completo (RNF-006)', async () => {
    const carlos = api(app, await login(app, EMAILS.carlos));
    const r = await carlos.get('/docentes?busca=Lia');
    expect(r.body[0].cpf).toBe('390.533.447-05');
  });
});
