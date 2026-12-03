import { botaoInstalar, pedirArmazenamentoPersistente } from './instalar.js';
import { $, SEM_ACESSO, ehOrganizador, erroAmigavel, estado, lerPref, rotuloFonte, toast, tokenDoLink } from './nucleo.js';
import { renderApp } from './shell.js';
import { renovarAvisos } from './telaNotificacoes.js';
import { conferirVotosPendentes } from './votar.js';
import { firebaseConfig, chaveAppCheck } from './firebase-config.js';
import { criarBackendFirebase, criarBackendDemo, configurado, CONFIG_PADRAO, normalizarPapel } from './data.js';

export async function entrarComLink() {
  const achado = /([a-f0-9]{32})/i.exec($('#colar-link').value);
  if (!achado) return toast('Não achei um link pessoal nesse texto. Cole o link inteiro que você recebeu.', 'erro');

  estado.resgatando = true;
  try {
    await estado.backend.resgatarConvite(achado[1].toLowerCase());
    estado.avisoLink = null;
  } catch (e) {
    console.error(e);
    estado.resgatando = false;
    estado.avisoLink = e.code === 'app/convite-invalido' ? 'invalido' : 'falha';
    return renderLogin();
  }
  estado.resgatando = false;
  await aoAutenticar(estado.backend.usuarioAtual());
}

/**
 * Registra o service worker e cuida da troca de versão.
 * Quando uma versão nova termina de baixar, o novo service worker assume ("controllerchange").
 * Se isso acontecer logo na abertura (até 20 s) e a pessoa não estiver digitando nem com uma janela aberta,
 * recarrega na hora para já mostrar a versão nova. Senão, a versão nova aparece na próxima vez que abrir.
 */
function registrarServiceWorker() {
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
  const jaTinha = Boolean(navigator.serviceWorker.controller); // primeira visita: não precisa recarregar
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!jaTinha || window.__recarregando) return;
    const digitando = document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
    const janelaAberta = Boolean(document.querySelector('#modal')?.innerHTML.trim());
    if (performance.now() < 20000 && !digitando && !janelaAberta) {
      window.__recarregando = true;
      location.reload();
    }
  });
}

export async function iniciar() {
  registrarServiceWorker();
  document.documentElement.classList.toggle('fonte-grande', lerPref('fonte') === 'grande');
  try {
    estado.backend = configurado(firebaseConfig) ? await criarBackendFirebase(firebaseConfig, { chaveAppCheck }) : criarBackendDemo();
  } catch (e) {
    console.error(e);
    // Na maioria das vezes é a internet (as bibliotecas do Firebase não baixaram), não a configuração.
    $('#app').innerHTML = `<div class="max-w-md mx-auto mt-16 p-6 bg-white rounded-2xl shadow text-center">
      <p class="text-4xl" aria-hidden="true">📶</p>
      <h1 class="text-lg font-bold mt-2">Não foi possível conectar</h1>
      <p class="text-slate-600 mt-2">Verifique a internet e toque em Tentar de novo.</p>
      <button class="mt-4 px-5 py-2 rounded-lg bg-blue-600 text-white font-semibold" id="tentar-conectar">Tentar de novo</button>
    </div>`;
    $('#tentar-conectar').addEventListener('click', () => location.reload());
    return;
  }

  const token = tokenDoLink();
  if (token) {
    try {
      await estado.backend.resgatarConvite(token);
    } catch (e) {
      console.error(e);
      estado.avisoLink = e.code === 'app/convite-invalido' ? 'invalido' : 'falha';
    }
    history.replaceState(null, '', location.pathname + location.search);
  }

  estado.backend.onAuth((u) => (estado.resgatando ? undefined : aoAutenticar(u)));
}

export async function aoAutenticar(u) {
  if (!u) {
    estado.perfil = null;
    estado.aba = null;
    return renderLogin();
  }
  const r = estado.backend.rapido; // só existe no Firebase (no modo demonstração tudo é local)
  if (r) { r.ligado = true; r.usouGuardado = false; }
  try {
    let perfil = await estado.backend.getUsuario(u.uid);
    if (!perfil && u.anonimo) {
      // Sessão de um link que foi revogado: não vale mais.
      estado.avisoLink = 'invalido';
      await estado.backend.sair();
      return;
    }
    if (!perfil) {
      await estado.backend.criarUsuarioPendente(u.uid, u.nome || u.email, u.email);
      perfil = await estado.backend.getUsuario(u.uid);
    }
    estado.perfil = { ...perfil, papel: normalizarPapel(perfil.papel), uid: u.uid };
    if (!SEM_ACESSO.includes(estado.perfil.papel)) await carregarBase();
    if (r) r.ligado = false;
    estado.dadosGuardados = Boolean(r?.usouGuardado);
    renderApp();
    pedirArmazenamentoPersistente();
    if (!SEM_ACESSO.includes(estado.perfil.papel)) { renovarAvisos(); conferirVotosPendentes(); }
    if (estado.dadosGuardados) atualizarEmSegundoPlano();
  } catch (e) {
    if (r) r.ligado = false;
    console.error(e);
    // Falta de internet não é motivo para mandar a pessoa de volta ao login (parece que ela saiu da conta).
    if (semConexao(e)) return renderSemConexao(u);
    toast(erroAmigavel(e), 'erro');
    renderLogin();
  }
}

/** true quando o erro é de conexão (sem internet, internet fraca ou servidor sem responder). */
export function semConexao(e) {
  const c = String(e?.code || e?.message || '');
  return navigator.onLine === false || c.includes('unavailable') || c.includes('offline') || c.includes('network') || c.includes('deadline');
}

/** Tela para quando não deu para abrir os dados: a pessoa continua conectada e pode tentar de novo. */
function renderSemConexao(u) {
  $('#app').innerHTML = `
    <div class="max-w-md mx-auto mt-16 p-6 bg-white rounded-2xl shadow text-center">
      <p class="text-4xl" aria-hidden="true">📶</p>
      <h1 class="text-lg font-bold mt-2">A internet está fraca ou desligada</h1>
      <p class="text-slate-600 mt-2">Não deu para abrir os seus dados agora. Você continua conectado: assim que a internet voltar, o app abre sozinho.</p>
      <button class="mt-4 px-5 py-2 rounded-lg bg-blue-600 text-white font-semibold" data-acao="tentar-abrir">Tentar de novo</button>
    </div>`;
  const tentar = () => { window.removeEventListener('online', tentar); aoAutenticar(u); };
  window.addEventListener('online', tentar);
  $('#app').querySelector('[data-acao="tentar-abrir"]').addEventListener('click', tentar);
}

/**
 * O app abriu com dados guardados no aparelho (internet fraca). Busca de novo no servidor, sem pressa;
 * quando chegar, avisa na faixa com o botão "Atualizar tela" (não troca a tela sozinho para não atrapalhar
 * quem está votando). Se a internet cair, tenta de novo quando ela voltar.
 */
async function atualizarEmSegundoPlano() {
  const r = estado.backend.rapido;
  try {
    r.soServidor = true; // só conta como atualizado se a resposta veio mesmo do servidor
    try { await carregarBase(); } finally { r.soServidor = false; }
    estado.dadosGuardados = false;
    const faixa = document.getElementById('faixa-guardados');
    if (faixa) {
      faixa.innerHTML = '<strong>Dados atualizados.</strong> <button class="underline font-semibold" data-acao="atualizar-tela">Atualizar tela</button>';
    }
  } catch (e) {
    console.error(e);
    window.addEventListener('online', atualizarEmSegundoPlano, { once: true });
  }
}

export async function carregarBase() {
  const b = estado.backend;
  const org = ehOrganizador();
  // As três buscas não dependem uma da outra: vão juntas (antes era uma depois da outra).
  const buscarPubs = async () => {
    if (org) return b.listarPublicadores();
    if (!estado.perfil.publicadorId) return [];
    const p = await b.getPublicador(estado.perfil.publicadorId);
    return p ? [p] : [];
  };
  const [config, enquetes, pubs] = await Promise.all([b.getConfig(), b.listarEnquetes({ somenteVisiveis: !org }), buscarPubs()]);
  estado.config = { ...CONFIG_PADRAO, ...config };
  estado.enquetes = enquetes;
  estado.pubs = pubs;
}

export function faixaDemo() {
  if (estado.backend?.modo !== 'demo') return '';
  return `<div class="bg-amber-100 text-amber-900 text-sm px-4 py-2 text-center">
    <strong>Modo demonstração:</strong> os dados ficam só neste navegador. Para uso real, configure o Firebase (veja docs/CONFIGURAR_FIREBASE.md).
    <button class="underline ml-2" data-acao="reiniciar-demo">Reiniciar dados de exemplo</button>
  </div>`;
}

export function renderLogin(modo = 'entrar') {
  const emDemo = estado.backend?.modo === 'demo';
  const demo = emDemo && !estado.previaLogin;
  const novo = modo === 'criar';
  $('#app').innerHTML = `
    ${faixaDemo()}
    <div class="flex items-center justify-center p-4" style="min-height:calc(100vh - 100px)">
      <div class="bg-white rounded-2xl shadow-lg w-full max-w-md p-6">
        <div class="text-right">${botaoInstalar('text-xs underline text-slate-600 mr-3')}<button class="text-xs underline text-slate-600" data-acao="fonte">${rotuloFonte()}</button></div>
        <h1 class="text-xl font-bold text-blue-800 text-center">Gestor de Escalas de Carrinho</h1>
        <p class="text-sm text-slate-500 text-center mb-5">Testemunho Público</p>
        ${estado.avisoLink ? `<div class="bg-red-50 text-red-800 text-sm rounded-lg p-3 mb-4">${estado.avisoLink === 'invalido'
          ? 'Este link não vale mais. Peça um link novo ao administrador ou entre com e-mail e senha.'
          : 'Não foi possível abrir o link. Verifique a internet e toque no link de novo.'}</div>` : ''}

        ${demo ? `
          <p class="text-sm text-slate-600 mb-3">Escolha um perfil para ver como o app funciona:</p>
          <div class="space-y-2">
            <button class="w-full bg-blue-600 text-white rounded-lg py-2 font-semibold" data-acao="entrar-demo" data-id="admin">Entrar como Administrador</button>
            <button class="w-full bg-blue-100 text-blue-800 rounded-lg py-2 font-semibold" data-acao="entrar-demo" data-id="servo">Entrar como Servo Ministerial</button>
            <button class="w-full bg-slate-100 text-slate-700 rounded-lg py-2 font-semibold" data-acao="entrar-demo" data-id="votante">Entrar como Votante</button>
          </div>
          <button class="text-sm text-blue-700 underline mt-4" data-acao="previa-login">Ver a tela de login por e-mail e senha</button>` : `
          ${emDemo ? `<div class="bg-amber-50 text-amber-900 text-sm rounded-lg p-3 mb-3">
            <strong>Prévia da tela real.</strong> É esta tela que os publicadores usam depois que o Firebase estiver configurado. Aqui, no modo demonstração, o login por e-mail não funciona.
            <button class="underline ml-1" data-acao="sair-previa">Voltar</button></div>` : ''}
          <div class="flex mb-4 border-b">
            <button class="flex-1 py-2 font-semibold ${novo ? 'text-slate-400' : 'text-blue-700 border-b-2 border-blue-700'}" data-acao="modo-login" data-id="entrar">Entrar</button>
            <button class="flex-1 py-2 font-semibold ${novo ? 'text-blue-700 border-b-2 border-blue-700' : 'text-slate-400'}" data-acao="modo-login" data-id="criar">Criar conta</button>
          </div>
          <form id="form-login" class="space-y-3" novalidate>
            ${novo ? `<div><label class="text-sm font-medium" for="lg-nome">Seu nome</label>
              <input id="lg-nome" class="w-full border rounded-lg p-2" autocomplete="name" required>
              <p class="text-xs text-slate-500 mt-1">Escreva o nome como aparece na lista de publicadores. Assim fica fácil liberar o seu acesso.</p></div>` : ''}
            <div><label class="text-sm font-medium" for="lg-email">E-mail</label>
              <input id="lg-email" type="email" class="w-full border rounded-lg p-2" autocomplete="email" required></div>
            <div><label class="text-sm font-medium" for="lg-senha">Senha</label>
              <input id="lg-senha" type="password" class="w-full border rounded-lg p-2" autocomplete="${novo ? 'new-password' : 'current-password'}" required></div>
            <p id="lg-erro" class="text-sm text-red-600 hidden"></p>
            <button class="w-full bg-blue-600 text-white rounded-lg py-2 font-semibold" type="submit">${novo ? 'Criar conta' : 'Entrar'}</button>
            ${novo ? '<p class="text-xs text-slate-500">Depois de criar a conta, um administrador precisa aprovar o seu acesso.</p>'
                   : '<button type="button" class="text-sm text-blue-700 underline" data-acao="esqueci-senha">Esqueci a minha senha</button>'}
          </form>`}
        <div class="mt-5 pt-4 border-t">
          <p class="text-sm font-medium">Recebeu um link pessoal?</p>
          <p class="text-xs text-slate-500 mb-2">Toque nele de novo na mensagem. Ou cole o link aqui:</p>
          <div class="flex gap-2">
            <input id="colar-link" class="border rounded-lg p-2 text-sm flex-1" placeholder="Cole o link aqui" aria-label="Link pessoal" autocomplete="off">
            <button type="button" class="bg-slate-100 rounded-lg px-3 text-sm" data-acao="entrar-com-link">Entrar</button>
          </div>
          <button type="button" class="link-video mt-3" data-acao="ver-video" data-id="como-votar">▶ Como votar (vídeo de 1min44)</button>
        </div>
      </div>
    </div>`;
}

export function telaPendente() {
  if (estado.perfil.papel === 'removido') {
    return `<div class="bg-white rounded-xl shadow p-6 text-center max-w-lg mx-auto mt-10">
      <h2 class="text-lg font-bold mb-2">Acesso removido</h2>
      <p class="text-slate-600">O seu acesso foi removido. Se foi engano, fale com um administrador.</p></div>`;
  }
  return `<div class="bg-white rounded-xl shadow p-6 text-center max-w-lg mx-auto mt-10">
    <h2 class="text-lg font-bold mb-2">Conta aguardando aprovação</h2>
    <p class="text-slate-600 mb-4">Seu cadastro foi recebido. Um administrador precisa liberar o seu acesso. Depois disso, entre novamente.</p>
    <button class="bg-slate-200 rounded-lg px-4 py-2" data-acao="atualizar-perfil">Já fui aprovado: atualizar</button>
  </div>`;
}
