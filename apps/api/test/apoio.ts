// Sem Redis nos testes: string vazia impede que o .env (carregado pelo Prisma) ligue a fila e o pub/sub.
process.env.REDIS_URL = '';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { popular } from '../prisma/seed';
import { AppModule } from '../src/app.module';
import { configurar } from '../src/main';

/** Infraestrutura dos testes de integração: API real + PostgreSQL real (banco svad_test). */
export const prisma = new PrismaClient();

export async function criarApp(): Promise<INestApplication> {
  const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = configurar(mod.createNestApplication());
  await app.init();
  return app;
}

/** Zera o banco e recria o cenário de demonstração do seed. TRUNCATE não dispara os triggers de auditoria. */
export async function resetarBanco(opcoes: { prazoAberto?: boolean } = {}) {
  const tabelas = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  await prisma.$executeRawUnsafe(`TRUNCATE ${tabelas.map((t) => `"${t.tablename}"`).join(', ')} RESTART IDENTITY CASCADE`);
  await prisma.$executeRawUnsafe(`ALTER SEQUENCE docente_seq RESTART WITH 1`);
  await popular(prisma, opcoes);
}

export async function login(app: INestApplication, email: string, senha = 'svad123'): Promise<string> {
  const r = await request(app.getHttpServer()).post('/api/v1/auth/login').send({ email, senha }).expect(200);
  return r.body.accessToken;
}

export const EMAILS = {
  marina: 'marina.souza@svad.edu.br', // coordenadora ESW
  joao: 'joao.ferreira@svad.edu.br', // coordenador CCO
  pedro: 'pedro.lins@svad.edu.br', // coordenador SIN
  carlos: 'carlos.mendes@svad.edu.br', // secretaria
  helena: 'helena.prado@svad.edu.br', // gestão
  ana: 'ana.lima@svad.edu.br', // professora
  bruno: 'bruno.alves@svad.edu.br', // professor
};

/** Atalhos para encontrar ofertas, aulas e docentes do seed. */
export async function oferta(curso: string, disciplina: string, turma: string) {
  return prisma.oferta.findFirstOrThrow({
    where: { curso: { codigo: curso }, disciplinaCodigo: disciplina, turma },
    include: { alocacoes: { orderBy: [{ criadoEm: 'asc' }, { id: 'asc' }] } },
  });
}

export const docente = (nome: string) => prisma.docente.findFirstOrThrow({ where: { nome } });

export const api = (app: INestApplication, token: string) => {
  const s = request(app.getHttpServer());
  const auth = { Authorization: `Bearer ${token}` };
  return {
    get: (url: string) => s.get(`/api/v1${url}`).set(auth),
    post: (url: string, corpo?: object) => (corpo ? s.post(`/api/v1${url}`).set(auth).send(corpo) : s.post(`/api/v1${url}`).set(auth)),
    patch: (url: string, corpo?: object) => s.patch(`/api/v1${url}`).set(auth).send(corpo ?? {}),
    put: (url: string, corpo?: object) => s.put(`/api/v1${url}`).set(auth).send(corpo ?? {}),
    delete: (url: string) => s.delete(`/api/v1${url}`).set(auth),
  };
};
