/**
 * Capturas de tela do sistema em execução para o Manual do Usuário (Macro Entrega 4).
 *
 * Uso (com o SVAD rodando, front e API na mesma origem, e o banco recém-populado pelo seed):
 *   node tools/capturar_telas.mjs http://localhost:8080      (docker compose)
 * Saída: docs/fase-4/telas/<nome>.png
 *
 * Abre o Edge (ou Chrome) headless e o controla pelo Chrome DevTools Protocol, usando o WebSocket
 * nativo do Node (sem dependências). Entra com as contas fictícias de demonstração.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = (process.argv[2] ?? 'http://localhost:10000').replace(/\/$/, '');
const SAIDA = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'fase-4', 'telas');
const NAVEGADORES = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
];
const LARGURA = 1366;
const ALTURA = 768;
const ESCALA = 1.5;
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function api(caminho, token, init = {}) {
  const r = await fetch(`${BASE}/api/v1${caminho}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
  });
  if (!r.ok) throw new Error(`${caminho} → ${r.status}`);
  return r.json();
}
const token = async (email) =>
  (await api('/auth/login', null, { method: 'POST', body: JSON.stringify({ email, senha: 'svad123' }) })).accessToken;

// ---------- CDP mínimo ----------
async function abrirNavegador() {
  const exe = NAVEGADORES.find((p) => existsSync(p));
  if (!exe) throw new Error('Edge/Chrome não encontrado');
  const perfil = mkdtempSync(join(tmpdir(), 'svad-capturas-'));
  const proc = spawn(exe, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${perfil}`, '--no-first-run', 'about:blank'], {
    stdio: 'ignore',
  });
  for (let i = 0; i < 50; i++) {
    try {
      const alvos = await (await fetch('http://127.0.0.1:9333/json')).json();
      const pagina = alvos.find((a) => a.type === 'page');
      if (pagina) return { proc, url: pagina.webSocketDebuggerUrl };
    } catch {
      /* ainda subindo */
    }
    await espera(200);
  }
  throw new Error('navegador não respondeu');
}

function conectar(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const pendentes = new Map();
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pendentes.has(msg.id)) {
      const { ok, erro } = pendentes.get(msg.id);
      pendentes.delete(msg.id);
      msg.error ? erro(new Error(msg.error.message)) : ok(msg.result);
    }
  };
  const enviar = (method, params = {}) =>
    new Promise((ok, erro) => {
      pendentes.set(++id, { ok, erro });
      ws.send(JSON.stringify({ id, method, params }));
    });
  return new Promise((ok) => (ws.onopen = () => ok({ enviar, fechar: () => ws.close() })));
}

async function main() {
  mkdirSync(SAIDA, { recursive: true });
  // identificadores do cenário de demonstração
  const tMarina = await token('marina.souza@svad.edu.br');
  const tHelena = await token('helena.prado@svad.edu.br');
  const cursoEsw = (await api('/cursos', tMarina))[0];
  const ofertas = await api(`/ofertas?cursoId=${cursoEsw.id}`, tMarina);
  const oferta = ofertas.find((o) => o.status === 'RASCUNHO') ?? ofertas[0];
  const conflito = (await api('/conflitos', tMarina))[0];
  const cursoGestao = (await api('/gestao/dashboard', tHelena)).cursos[0].curso;

  const { proc, url } = await abrirNavegador();
  const cdp = await conectar(url);
  await cdp.enviar('Page.enable');
  await cdp.enviar('Emulation.setDeviceMetricsOverride', { width: LARGURA, height: ALTURA, deviceScaleFactor: ESCALA, mobile: false });

  const avaliar = (expr) => cdp.enviar('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  const ir = async (caminho, ms = 2500) => {
    await cdp.enviar('Page.navigate', { url: BASE + caminho });
    await espera(ms);
  };
  const entrar = async (email) => {
    // a sessão anterior vive no cookie de renovação: sem limpá-lo, /login redireciona para o perfil antigo
    await cdp.enviar('Network.clearBrowserCookies');
    await ir('/login', 2000);
    await avaliar(`(() => {
      const definir = (el, v) => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      definir(document.querySelector('input[type=email]'), ${JSON.stringify(email)});
      definir(document.querySelector('input[type=password]'), 'svad123');
      document.querySelector('form button[type=submit]').click();
    })()`);
    await espera(2500);
  };
  const clicarTexto = (texto) =>
    avaliar(`[...document.querySelectorAll('button, a')].find((b) => b.textContent.includes(${JSON.stringify(texto)}))?.click()`);
  const capturar = async (nome) => {
    const { result } = await avaliar('Math.max(document.documentElement.scrollHeight, innerHeight)');
    const altura = Math.min(result.value, 1300);
    const img = await cdp.enviar('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: LARGURA, height: altura, scale: 1 },
    });
    writeFileSync(join(SAIDA, `${nome}.png`), Buffer.from(img.data, 'base64'));
    console.log(`[ok] ${nome}.png`);
  };

  await ir('/login');
  await capturar('01-login');

  await entrar('marina.souza@svad.edu.br');
  await ir('/coordenacao');
  await capturar('02-coord-grade');
  await clicarTexto('Pendências');
  await espera(800);
  await capturar('03-coord-pendencias');
  await ir(`/coordenacao/ofertas/${oferta.id}`);
  await capturar('04-coord-oferta');
  await ir('/coordenacao/conflitos');
  await capturar('05-coord-conflitos');
  if (conflito) {
    await ir(`/coordenacao/conflitos/${conflito.id}`, 3500);
    await capturar('06-coord-conflito-ia');
  }
  await ir('/coordenacao/docentes');
  await capturar('07-coord-docentes');
  await ir('/coordenacao/solicitacoes');
  await capturar('08-coord-solicitacoes');

  await entrar('ana.lima@svad.edu.br');
  await ir('/professor');
  await capturar('09-prof-disponibilidade');
  await ir('/professor/agenda');
  await capturar('10-prof-agenda');

  await entrar('carlos.mendes@svad.edu.br');
  await ir('/secretaria');
  await capturar('11-sec-homologadas');
  await ir('/secretaria/docentes');
  await capturar('12-sec-docentes');

  await entrar('helena.prado@svad.edu.br');
  await ir('/gestao');
  await capturar('13-gest-dashboard');
  await ir(`/gestao/cursos/${cursoGestao.id}`);
  await capturar('14-gest-ofertas-curso');
  await ir('/gestao/semestre');
  await capturar('15-gest-semestre');
  await ir('/gestao/auditoria');
  await capturar('16-gest-auditoria');
  await ir('/gestao/importacao');
  await capturar('17-gest-importacao');

  cdp.fechar();
  proc.kill();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
