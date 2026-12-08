/**
 * Verificação do SVAD implantado (Macro Entrega 4): teste de fumaça e teste de carga.
 *
 * Uso (na raiz do repositório, depois de `npm install`):
 *   node tools/verificar-implantacao.mjs https://svad-9eix.onrender.com             # fumaça
 *   node tools/verificar-implantacao.mjs https://svad-9eix.onrender.com --carga 200 # fumaça + carga (RNF-011)
 *   node tools/verificar-implantacao.mjs http://localhost:10000 --carga 200 --escrita
 *
 * Fumaça (CT-I01 a CT-I07): saúde da API e do banco, front-end, rota do React, Swagger, login,
 * renovação de sessão pelo cookie, grade do curso e conexão WebSocket.
 * Carga (RNF-011): N usuários virtuais simultâneos repetem o fluxo de um coordenador (cursos, grade,
 * pendências, notificações), com pausa de 1 a 3 s entre as ações, como uma pessoa usando o sistema,
 * e medem p50/p95. Com --escrita, parte dos usuários também grava uma alocação validada (RNF-001).
 * A escrita altera os dados de demonstração: use só em ambiente descartável.
 * Com --sem-pausa vira um teste de ESTRESSE (N requisições simultâneas o tempo todo): mostra o limite
 * do servidor e é apenas informativo, não é critério de aprovação.
 * Os logins são feitos uma vez por conta (Argon2 é caro de propósito) e os tokens, reaproveitados.
 */
import { io } from 'socket.io-client';

const args = process.argv.slice(2);
const BASE = (args.find((a) => !a.startsWith('--')) ?? 'http://localhost:10000').replace(/\/$/, '');
const N = Number(args[args.indexOf('--carga') + 1]) || 0;
const ESCRITA = args.includes('--escrita');
const RODADAS = Number(args[args.indexOf('--rodadas') + 1]) || 5;
const ESTRESSE = args.includes('--sem-pausa');
const API = `${BASE}/api/v1`;
const SENHA = 'svad123'; // contas fictícias do cenário de demonstração (seed)

let falhas = 0;
async function caso(id, descricao, fn) {
  const ini = performance.now();
  try {
    const detalhe = await fn();
    console.log(`✅ ${id} ${descricao} (${Math.round(performance.now() - ini)} ms)${detalhe ? ` — ${detalhe}` : ''}`);
  } catch (e) {
    falhas++;
    console.log(`❌ ${id} ${descricao}: ${e.message}`);
  }
}

function esperar(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function json(caminho, token, init = {}) {
  const r = await fetch(`${API}${caminho}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...init.headers },
  });
  if (!r.ok) throw new Error(`${init.method ?? 'GET'} ${caminho} → ${r.status} ${await r.text()}`);
  return r.status === 204 ? null : r.json();
}

async function entrar(email) {
  const r = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, senha: SENHA }),
  });
  esperar(r.ok, `login de ${email} → ${r.status}`);
  return { ...(await r.json()), cookie: r.headers.get('set-cookie') ?? '' };
}

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
/** tempo de "leitura da tela" entre duas ações de um usuário: 1 a 3 s (nenhum no modo estresse) */
const pausa = () => (ESTRESSE ? Promise.resolve() : espera(1000 + Math.random() * 2000));

function percentil(valores, p) {
  const v = [...valores].sort((a, b) => a - b);
  return v[Math.max(0, Math.ceil((p / 100) * v.length) - 1)] ?? 0;
}

async function fumaca() {
  console.log(`\nTeste de fumaça em ${BASE}\n`);
  let sessao;
  await caso('CT-I01', 'API e banco respondem', async () => {
    const s = await json('/saude');
    esperar(s.status === 'ok' && s.banco === 'ok', JSON.stringify(s));
    return `versão ${s.versao}`;
  });
  await caso('CT-I02', 'front-end publicado (index e rota do React)', async () => {
    const raiz = await (await fetch(`${BASE}/`)).text();
    esperar(raiz.includes('<div id="root">'), 'index.html sem #root');
    const rota = await fetch(`${BASE}/coordenacao/grade`, { headers: { accept: 'text/html' } });
    esperar(rota.ok && (await rota.text()).includes('<div id="root">'), `rota profunda → ${rota.status}`);
  });
  await caso('CT-I03', 'documentação Swagger', async () => {
    const r = await fetch(`${BASE}/api/docs`);
    esperar(r.ok, `status ${r.status}`);
  });
  await caso('CT-I04', 'login e cookie de renovação seguro', async () => {
    sessao = await entrar('marina.souza@svad.edu.br');
    esperar(sessao.accessToken, 'sem token');
    esperar(/HttpOnly/i.test(sessao.cookie) && /SameSite=Strict/i.test(sessao.cookie), `cookie: ${sessao.cookie}`);
    if (BASE.startsWith('https')) esperar(/Secure/i.test(sessao.cookie), 'cookie sem Secure em HTTPS');
    return /Secure/i.test(sessao.cookie) ? 'HttpOnly, Secure, SameSite=Strict' : 'HttpOnly, SameSite=Strict';
  });
  await caso('CT-I05', 'renovação de sessão pelo cookie', async () => {
    const r = await fetch(`${API}/auth/refresh`, { method: 'POST', headers: { cookie: sessao.cookie.split(';')[0] } });
    esperar(r.ok, `status ${r.status}`);
  });
  await caso('CT-I06', 'grade do curso da coordenadora', async () => {
    const cursos = await json('/cursos', sessao.accessToken);
    const ofertas = await json(`/ofertas?cursoId=${cursos[0].id}`, sessao.accessToken);
    esperar(ofertas.length > 0, 'grade vazia');
    return `${cursos[0].codigo ?? cursos[0].nome}: ${ofertas.length} ofertas`;
  });
  await caso('CT-I07', 'notificações em tempo real (WebSocket)', () => {
    return new Promise((ok, erro) => {
      const s = io(BASE, { path: '/socket.io', auth: { token: sessao.accessToken }, transports: ['websocket'] });
      const t = setTimeout(() => (s.close(), erro(new Error('sem conexão em 10 s'))), 10_000);
      s.on('connect', () => {
        // o servidor derruba conexões com token inválido logo após o handshake: espera um instante
        setTimeout(() => {
          clearTimeout(t);
          const conectado = s.connected;
          s.close();
          conectado ? ok('conectado e autenticado') : erro(new Error('servidor recusou o token'));
        }, 500);
      });
      s.on('connect_error', (e) => (clearTimeout(t), s.close(), erro(e)));
    });
  });
  return sessao;
}

async function carga(n) {
  console.log(`\nTeste de carga: ${n} usuários simultâneos × ${RODADAS} rodadas (${ESTRESSE ? 'ESTRESSE, sem pausa' : 'pausa de 1–3 s entre ações'})${ESCRITA ? ', com escrita' : ''}\n`);
  const contas = ['marina.souza@svad.edu.br', 'joao.ferreira@svad.edu.br'];
  const tokens = [];
  for (const c of contas) tokens.push((await entrar(c)).accessToken);
  const cursos = await Promise.all(tokens.map((t) => json('/cursos', t)));

  // escrita (RNF-001): uma aula livre por usuário virtual seria ideal, mas o seed é pequeno;
  // todos gravam a mesma aula, o pior caso para o bloqueio por docente (SELECT … FOR UPDATE)
  let aula, docente;
  if (ESCRITA) {
    const ofertas = await json(`/ofertas?cursoId=${cursos[0][0].id}`, tokens[0]);
    const detalhe = await json(`/ofertas/${ofertas.find((o) => o.status !== 'HOMOLOGADO').id}`, tokens[0]);
    aula = (detalhe.alocacoes ?? detalhe.aulas)[0];
    docente = (await json('/docentes', tokens[0])).find((d) => d.ativo !== false);
  }

  const tempos = { leitura: [], escrita: [] };
  let erros = 0;
  const tiposErro = {};
  const medir = async (tipo, fn) => {
    const ini = performance.now();
    try {
      await fn();
      tempos[tipo].push(performance.now() - ini);
    } catch (e) {
      erros++;
      // agrupa por status HTTP (ex.: 502, 503) ou pela mensagem de rede (timeout, conexão recusada)
      const chave = /→ (\d{3})/.exec(e.message)?.[1] ?? e.cause?.code ?? e.message.slice(0, 40);
      tiposErro[chave] = (tiposErro[chave] ?? 0) + 1;
    }
  };
  const usuario = async (i) => {
    const t = tokens[i % tokens.length];
    const curso = cursos[i % tokens.length][0].id;
    // chegada escalonada nos primeiros 2 s, como pessoas abrindo o sistema
    if (!ESTRESSE) await espera(Math.random() * 2000);
    for (let r = 0; r < RODADAS; r++) {
      await medir('leitura', () => json('/cursos', t));
      await pausa();
      await medir('leitura', () => json(`/ofertas?cursoId=${curso}`, t));
      await pausa();
      await medir('leitura', () => json('/pendencias', t));
      await pausa();
      await medir('leitura', () => json('/notificacoes', t));
      await pausa();
      if (ESCRITA && i % tokens.length === 0) {
        await medir('escrita', () =>
          json(`/alocacoes/${aula.id}`, tokens[0], {
            method: 'PATCH',
            body: JSON.stringify({ docenteId: docente.id, diaSemana: (i + r) % 2 ? 4 : 3, horaInicio: '19:00', horaFim: '20:40' }),
          }).catch((e) => {
            // 409/422 são respostas de negócio da validação (ex.: fora da disponibilidade): contam como validadas
            if (!/→ (409|422)/.test(e.message)) throw e;
          }),
        );
      }
    }
  };
  const ini = performance.now();
  await Promise.all(Array.from({ length: n }, (_, i) => usuario(i)));
  const total = (performance.now() - ini) / 1000;
  const req = tempos.leitura.length + tempos.escrita.length;
  console.log(`Requisições: ${req} em ${total.toFixed(1)} s (${(req / total).toFixed(0)} req/s), erros: ${erros}`);
  if (erros) console.log(`  erros por tipo: ${JSON.stringify(tiposErro)}`);
  for (const [tipo, v] of Object.entries(tempos)) {
    if (!v.length) continue;
    console.log(
      `  ${tipo.padEnd(8)} n=${v.length}  p50=${percentil(v, 50).toFixed(0)} ms  p95=${percentil(v, 95).toFixed(0)} ms  máx=${Math.max(...v).toFixed(0)} ms`,
    );
  }
  const p95 = percentil([...tempos.leitura, ...tempos.escrita], 95);
  const p95Escrita = tempos.escrita.length ? percentil(tempos.escrita, 95) : null;
  const ok = erros === 0 && p95 <= 1500 && (p95Escrita === null || p95Escrita <= 1500);
  if (ESTRESSE) {
    console.log(`ℹ️  Estresse (informativo, sem critério): p95 ${p95.toFixed(0)} ms com ${n} requisições simultâneas contínuas`);
    return;
  }
  console.log(`${ok ? '✅' : '❌'} RNF-011/RNF-001: ${n} usuários simultâneos com p95 ${p95.toFixed(0)} ms (limite 1.500 ms)`);
  if (!ok) falhas++;
}

await fumaca();
if (N > 0 && falhas === 0) await carga(N);
console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : '\nTodas as verificações passaram.');
process.exit(falhas ? 1 : 0);
