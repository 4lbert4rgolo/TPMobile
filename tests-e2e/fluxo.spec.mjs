/*
 * Teste de ponta a ponta: um "robô" (Playwright, com o Chromium) usa o app de verdade, ligado aos
 * emuladores do Firebase (login e banco), e faz o caminho de uma semana:
 *   1. o votante entra pelo link pessoal e vota;
 *   2. o administrador entra com e-mail e senha, gera e publica a escala;
 *   3. o votante pede troca na Minha escala;
 *   4. o administrador autoriza o substituto;
 *   5. o administrador baixa o backup, que precisa trazer o pedido de troca.
 * Depois de cada passo, o teste confere no banco se o que devia ser gravado foi gravado.
 *
 * Como rodar: npm run test:e2e (abre os emuladores, roda este arquivo e fecha tudo).
 * Precisa do Java (emulador do Firestore) e do Chromium do Playwright (npx playwright install chromium).
 */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, getDocs, collection } from 'firebase/firestore';

const PROJETO = 'demo-tpmobile';
const HOST = '127.0.0.1';
const PORTA_SITE = 4321;
const SITE = `http://localhost:${PORTA_SITE}/`;
const PASTA = new URL('../public/', import.meta.url).pathname;
const TELAS = new URL('./telas/', import.meta.url).pathname;

const ADMIN = { email: 'admin@teste.local', senha: 'senha-de-teste-123' };
const TOKEN = 'a1b2c3d4e5f60718293a4b5c6d7e8f90'; // link pessoal do votante (32 letras hexadecimais)
const PONTO = 'Centro';
const TURNOS = ['08:00 às 10:00', '10:00 às 12:00'];

// Data do dia da enquete: daqui a 3 dias (sempre no futuro, para a votação aceitar votos).
const dia = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
const tudo = { [PONTO]: TURNOS.map((t) => `${dia}|${t}`) };

let env; let servidor; let navegador;

/* ---------------------------------------------------------------- site e banco */

const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4' };

/** Servidor simples que entrega a pasta public (como o Firebase Hosting, mas no próprio computador). */
function servirSite() {
  return new Promise((ok) => {
    const s = createServer(async (req, res) => {
      const caminho = decodeURIComponent(new URL(req.url, SITE).pathname);
      const arquivo = normalize(join(PASTA, caminho.endsWith('/') ? `${caminho}index.html` : caminho));
      if (!arquivo.startsWith(PASTA)) { res.writeHead(403).end(); return; }
      try {
        const corpo = await readFile(arquivo);
        res.writeHead(200, { 'Content-Type': TIPOS[extname(arquivo)] || 'application/octet-stream' }).end(corpo);
      } catch {
        res.writeHead(404).end('não encontrado');
      }
    });
    s.listen(PORTA_SITE, () => ok(s));
  });
}

/** Grava direto no banco do emulador, sem passar pelas regras (prepara a semana). */
async function semRegras(fn) {
  let resultado; // withSecurityRulesDisabled não devolve o valor da função, então guardamos aqui
  await env.withSecurityRulesDisabled(async (ctx) => { resultado = await fn(ctx.firestore()); });
  return resultado;
}

/** Cria a conta do administrador no emulador de login e devolve o uid. */
async function criarContaAdmin() {
  const r = await fetch(`http://${HOST}:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=chave-falsa`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN.email, password: ADMIN.senha, returnSecureToken: true }),
  });
  const dados = await r.json();
  assert.ok(dados.localId, `conta do administrador não foi criada: ${JSON.stringify(dados)}`);
  return dados.localId;
}

async function semear() {
  const uidAdmin = await criarContaAdmin();
  const pubs = [
    { id: 'pV', nome: 'Victor Votante', genero: 'M' },
    { id: 'pA', nome: 'André', genero: 'M' },
    { id: 'pD', nome: 'Daniel', genero: 'M' },
    { id: 'pB', nome: 'Beatriz', genero: 'F' },
    { id: 'pC', nome: 'Clara', genero: 'F' },
  ];
  await semRegras(async (db) => {
    await setDoc(doc(db, 'config', 'geral'), { pontos: [PONTO], turnos: TURNOS, bloqueiosPadrao: [] });
    for (const p of pubs) await setDoc(doc(db, 'publicadores', p.id), { nome: p.nome, genero: p.genero, conjuge: '', requerTrio: false, ativo: true });
    await setDoc(doc(db, 'usuarios', uidAdmin), {
      nome: 'Administrador de Teste', email: ADMIN.email, papel: 'admin', publicadorId: null,
      privacidadeAceitaEm: new Date().toISOString(),
    });
    await setDoc(doc(db, 'convites', TOKEN), { nome: 'Victor Votante', publicadorId: 'pV', papel: 'votante', ativo: true });
    await setDoc(doc(db, 'enquetes', 'e1'), {
      titulo: 'Semana de teste', tipo: 'semana', status: 'aberta', inicio: dia, fim: dia,
      dias: [{ data: dia, ativo: true, motivo: '' }], turnos: TURNOS, pontos: [PONTO], bloqueios: [],
      regras: { maxIrmas: 3, parFixo: 'preferencia', umaVezPorDia: true },
    });
    // André, Beatriz e Clara já votaram em tudo. O Victor vota pela tela (passo 1) e o Daniel só depois
    // da escala publicada (assim o Victor com certeza entra na escala, e o Daniel fica livre para substituir).
    for (const p of pubs.filter((x) => !['pV', 'pD'].includes(x.id))) {
      await setDoc(doc(db, 'enquetes', 'e1', 'votos', p.id), { publicadorId: p.id, nome: p.nome, disponibilidade: tudo });
    }
  });
}

/* ---------------------------------------------------------------- navegador */

/** Abre uma "pessoa" nova: navegador limpo, apontado para os emuladores, aceitando as perguntas do app. */
async function novaPessoa() {
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', locale: 'pt-BR' });
  await ctx.addInitScript(({ host, projectId }) => { self.__TP_EMULADOR__ = { host, projectId }; }, { host: HOST, projectId: PROJETO });
  const pg = await ctx.newPage();
  pg.erros = [];
  pg.on('pageerror', (e) => pg.erros.push(e.message));
  // confirm() e prompt() do app: responde "OK" (no prompt da troca, escreve um motivo).
  pg.on('dialog', (d) => d.accept(d.type() === 'prompt' ? 'Viagem' : undefined));
  return pg;
}

async function aceitarPrivacidade(pg) {
  const caixa = pg.locator('#aceite-privacidade');
  if (await caixa.count()) { await caixa.check(); await pg.locator('[data-acao="aceitar-privacidade"]').first().click(); }
}

/** Vai para uma seção (pela barra de baixo ou pelo menu). */
async function ir(pg, aba) {
  const naBarra = pg.locator(`.barra-baixo [data-acao="aba"][data-id="${aba}"]`);
  if (await naBarra.count()) await naBarra.first().click();
  else {
    await pg.locator('[data-acao="menu"]').first().click();
    await pg.locator(`[data-acao="aba"][data-id="${aba}"]`).first().click();
  }
}

/** Espera uma condição no banco (o app grava em segundo plano). */
async function esperarNoBanco(descricao, ler, condicao, prazo = 10000) {
  const fim = Date.now() + prazo;
  let ultimo;
  while (Date.now() < fim) {
    ultimo = await semRegras(ler);
    if (condicao(ultimo)) return ultimo;
    await new Promise((r) => setTimeout(r, 300));
  }
  assert.fail(`${descricao}: não aconteceu a tempo (último valor: ${JSON.stringify(ultimo)})`);
}

/** Guarda uma foto da tela (o GitHub anexa a pasta quando o teste falha). */
async function foto(pg, nome) {
  await mkdir(TELAS, { recursive: true });
  await pg.screenshot({ path: join(TELAS, `${nome}.png`), fullPage: true }).catch(() => {});
}

const lerDoc = (...caminho) => async (db) => { const s = await getDoc(doc(db, ...caminho)); return s.exists() ? s.data() : null; };
const lerTrocas = async (db) => (await getDocs(collection(db, 'enquetes', 'e1', 'trocas'))).docs.map((d) => d.data());

/* ---------------------------------------------------------------- o teste */

before(async () => {
  env = await initializeTestEnvironment({ projectId: PROJETO, firestore: { host: HOST, port: 8080 } });
  await env.clearFirestore();
  servidor = await servirSite();
  navegador = await chromium.launch();
  await semear();
});

after(async () => {
  await navegador?.close();
  servidor?.close();
  await env?.cleanup();
});

test('semana completa: votar, gerar e publicar a escala, pedir e autorizar troca', async (t) => {
  const votante = await novaPessoa();
  const admin = await novaPessoa();

  // Depois de cada passo (dando certo ou não), guarda a tela das duas pessoas.
  t.afterEach(async (sub) => { const n = sub.name.slice(0, 2).replace('.', ''); await foto(votante, `${n}-votante`); await foto(admin, `${n}-admin`); });

  await t.test('1. votante entra pelo link pessoal e vota', async () => {
    await votante.goto(`${SITE}#convite-${TOKEN}`);
    await votante.waitForSelector('#aceite-privacidade, [data-acao="aba"]', { timeout: 20000 });
    await aceitarPrivacidade(votante);
    await ir(votante, 'votar');
    const celulas = votante.locator('[data-acao="alternar-voto"]');
    await celulas.first().waitFor();
    assert.equal(await celulas.count(), TURNOS.length, 'a grade de votar mostra um botão por horário');
    for (let i = 0; i < TURNOS.length; i++) await celulas.nth(i).click();
    // Com mais de um ponto aparece a escolha dos pontos; se vier sem nenhum marcado, marca o primeiro.
    const ponto = votante.locator('[data-acao="alternar-ponto-voto"]');
    if (await ponto.count() && !(await ponto.first().isChecked())) await ponto.first().check();
    await votante.locator('[data-acao="salvar-voto"]').first().click();
    const voto = await esperarNoBanco('voto do Victor gravado', lerDoc('enquetes', 'e1', 'votos', 'pV'),
      (v) => v?.disponibilidade?.[PONTO]?.length === TURNOS.length);
    assert.equal(voto.publicadorId, 'pV');
  });

  await t.test('2. administrador entra com e-mail e senha, gera e publica a escala', async () => {
    await admin.goto(SITE);
    await admin.locator('[data-acao="modo-login"][data-id="email"]').click();
    await admin.fill('#lg-email', ADMIN.email);
    await admin.fill('#lg-senha', ADMIN.senha);
    await admin.locator('#form-login button[type="submit"]').click();
    await admin.waitForSelector('[data-acao="aba"]', { timeout: 20000 });
    await aceitarPrivacidade(admin);
    await ir(admin, 'escala');
    await admin.locator('[data-acao="gerar-escala"]').first().click();
    const escala = await esperarNoBanco('escala gerada', lerDoc('enquetes', 'e1', 'escala', 'atual'), (e) => Boolean(e));
    assert.ok(JSON.stringify(escala).includes('pV'), `o Victor entrou na escala: ${JSON.stringify(escala).slice(0, 800)}`);
    await admin.locator('[data-acao="publicar-escala"]').first().click();
    await esperarNoBanco('escala publicada', lerDoc('enquetes', 'e1'), (e) => e?.status === 'publicada');
    // Agora o Daniel diz que pode nos dois horários (ele vai ser o substituto).
    await semRegras((db) => setDoc(doc(db, 'enquetes', 'e1', 'votos', 'pD'), { publicadorId: 'pD', nome: 'Daniel', disponibilidade: tudo }));
  });

  await t.test('3. votante pede troca na Minha escala', async () => {
    await votante.reload();
    await votante.waitForSelector('[data-acao="aba"]', { timeout: 20000 });
    await ir(votante, 'minha');
    await votante.locator('[data-acao="pedir-troca"]').first().click();
    const [troca] = await esperarNoBanco('pedido de troca gravado', lerTrocas, (l) => l.length === 1);
    assert.equal(troca.status, 'aberta');
    assert.equal(troca.publicadorId, 'pV');
    assert.equal(troca.motivo, 'Viagem');
  });

  await t.test('4. administrador autoriza o substituto', async () => {
    await admin.reload();
    await admin.waitForSelector('[data-acao="aba"]', { timeout: 20000 });
    await ir(admin, 'escala');
    const daniel = admin.locator('[data-acao="resolver-troca"]', { hasText: 'Daniel' });
    await daniel.first().click();
    await admin.waitForSelector('#modal :text("Troca autorizada")');
    const [troca] = await esperarNoBanco('troca resolvida', lerTrocas, (l) => l[0]?.status === 'resolvida');
    assert.ok(troca);
    const escala = await semRegras(lerDoc('enquetes', 'e1', 'escala', 'atual'));
    const texto = JSON.stringify(escala);
    assert.ok(texto.includes('pD'), 'o Daniel entrou na escala');
    assert.ok(!texto.includes('"pV"'), 'o Victor saiu da escala');
  });

  await t.test('5. administrador baixa o backup, com o pedido de troca', async () => {
    await admin.locator('#modal [data-acao="fechar-modal"]').first().click();
    await admin.locator('[data-acao="menu"]').first().click();
    await admin.locator('[data-acao="privacidade"]').first().click();
    const [arquivo] = await Promise.all([admin.waitForEvent('download'), admin.locator('[data-acao="backup"]').first().click()]);
    const backup = JSON.parse(await readFile(await arquivo.path(), 'utf8'));
    assert.equal(backup.app, 'TPMobile');
    assert.equal(backup.publicadores.length, 5);
    const [semana] = backup.enquetes;
    assert.equal(semana.enquete.id, 'e1');
    assert.equal(semana.votos.length, 5, 'os votos dos cinco');
    assert.equal(semana.trocas.length, 1, 'o pedido de troca está no backup');
    assert.equal(semana.trocas[0].status, 'resolvida');
    assert.ok(Array.isArray(backup.novidades), 'o mural de novidades está no backup');
  });

  assert.deepEqual([...votante.erros, ...admin.erros], [], 'nenhum erro de JavaScript nas telas');
});
