import { ORGANIZADORES } from './data.js';

/* ============================================================ utilidades */

export const $ = (seletor, raiz = document) => raiz.querySelector(seletor);
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const STATUS = {
  rascunho: ['Rascunho', 'bg-slate-200 text-slate-700'],
  aberta: ['Votação aberta', 'bg-green-100 text-green-800'],
  fechada: ['Votação encerrada', 'bg-amber-100 text-amber-800'],
  publicada: ['Escala publicada', 'bg-blue-100 text-blue-800'],
};

export const estado = {
  backend: null,
  perfil: null,
  pubs: [],
  config: null,
  enquetes: [],
  aba: null,
  enqueteId: null,
  ponto: null,
  voto: null,
  ed: null,
  escala: null,
  votos: [],
  usuarios: [],
  convites: [],
  avisoLink: null,
  menuAberto: false,
};

export const SEM_ACESSO = ['pendente', 'removido'];
export const lerPref = (k) => { try { return localStorage.getItem(`tp:pref:${k}`); } catch { return null; } };
export const gravarPref = (k, v) => { try { localStorage.setItem(`tp:pref:${k}`, v); } catch { /* sem armazenamento */ } };
export const fonteGrande = () => document.documentElement.classList.contains('fonte-grande');
export const rotuloFonte = () => (fonteGrande() ? 'A− Letras normais' : 'A+ Letras maiores');
// Tema (v3.26): "claro" (padrão), "escuro" ou "auto" (segue o celular). Quem aplica é o js/tema-inicio.js.
export const TEMAS = ['claro', 'escuro', 'auto'];
export const temaAtual = () => (TEMAS.includes(lerPref('tema')) ? lerPref('tema') : 'claro');
export const proximoTema = (atual) => TEMAS[(TEMAS.indexOf(atual) + 1) % TEMAS.length];
export const rotuloTema = (t = temaAtual()) => ({ claro: '☀️ Tema: claro', escuro: '🌙 Tema: escuro', auto: '🌓 Tema: automático' }[t]);
export const tokenDoLink = () => (/^#convite-([a-f0-9]{32})$/.exec(location.hash) || [])[1] || null;

export const ehOrganizador = () => ORGANIZADORES.includes(estado.perfil?.papel);
export const ehAdmin = () => estado.perfil?.papel === 'admin';
export const enqueteAtual = () => estado.enquetes.find((e) => e.id === estado.enqueteId) || null;
export const pubPorId = (id) => estado.pubs.find((p) => p.id === id) || null;

/**
 * Carrega a biblioteca de Excel com cores (vendor/xlsx-estilo.js) só quando alguém for gerar uma planilha.
 * Antes ela era baixada em todo carregamento do app (415 KB) e atrasava a abertura.
 * Devolve true quando a variável global XLSX está pronta; false se não deu para carregar.
 */
let carregandoExcel = null;
export function carregarExcel() {
  if (typeof XLSX !== 'undefined') return Promise.resolve(true);
  if (!carregandoExcel) {
    carregandoExcel = new Promise((ok) => {
      const s = document.createElement('script');
      s.src = 'vendor/xlsx-estilo.js';
      s.onload = () => ok(typeof XLSX !== 'undefined');
      s.onerror = () => { carregandoExcel = null; s.remove(); ok(false); }; // deixa tentar de novo
      document.head.appendChild(s);
    });
  }
  return carregandoExcel;
}

export function toast(msg, tipo = 'ok', ms = tipo === 'erro' ? 10000 : 4000) {
  // Erros ficam mais tempo na tela (dá tempo de ler as instruções); um toque fecha.
  const cor = tipo === 'erro' ? 'bg-red-600' : 'bg-slate-800';
  const el = document.createElement('div');
  el.className = `${cor} text-white text-sm px-4 py-2 rounded-lg shadow-lg`;
  el.textContent = msg;
  el.addEventListener('click', () => el.remove());
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), ms);
}

export function abrirModal(html, largura = 'max-w-lg') {
  $('#modal').innerHTML = `
    <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" data-acao="fechar-modal-fundo">
      <div class="bg-white rounded-xl shadow-xl w-full ${largura} max-h-[90vh] overflow-y-auto p-5" role="dialog" aria-modal="true">${html}</div>
    </div>`;
}
export const fecharModal = () => { $('#modal').innerHTML = ''; };

export function erroAmigavel(e) {
  const c = String(e?.code || '');
  if (/invalid-credential|wrong-password|user-not-found/.test(c)) return 'E-mail ou senha incorretos.';
  if (c.includes('email-already-in-use')) return 'Já existe uma conta com este e-mail.';
  if (c.includes('weak-password')) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (c.includes('invalid-email')) return 'E-mail inválido.';
  if (c.includes('too-many-requests')) return 'Muitas tentativas. Aguarde um pouco e tente de novo.';
  if (c.includes('network')) return 'Sem conexão. Verifique a internet.';
  if (c.includes('unavailable') || (typeof navigator !== 'undefined' && navigator.onLine === false)) return 'Sem internet agora. Esta ação precisa de conexão: tente de novo quando a internet voltar.';
  if (c.includes('permission-denied')) return 'Você não tem permissão para esta ação.';
  return 'Não foi possível concluir. Tente novamente.';
}

/** Número próprio para um registro novo. Guardado no formulário, faz o "tentar de novo" gravar por cima em vez de duplicar. */
export const novoIdRegistro = () => crypto.randomUUID();

/**
 * Trava o botão enquanto a ação roda (v3.32). Um segundo toque antes do fim é ignorado.
 * O "finally" roda dando certo ou errado, então o botão nunca fica travado depois que a ação termina.
 */
export async function comBotaoTravado(botao, textoDurante, acao) {
  if (!botao || botao.disabled) return;
  const textoAntes = botao.textContent;
  botao.disabled = true;
  botao.textContent = textoDurante;
  try {
    await acao();
  } finally {
    botao.disabled = false;
    botao.textContent = textoAntes;
  }
}

/** Sem internet o Firebase fica esperando e o envio sairia depois, sem ninguém ver: melhor avisar na hora. */
export function semInternet() {
  if (navigator.onLine || estado.backend.modo !== 'firebase') return false;
  toast('Sem internet agora. Tente de novo quando a internet voltar.', 'erro');
  return true;
}

/** v3.29: o registro de erros (erros.js) se liga aqui, para saber das ações que falharam. */
export const ganchoErro = { fn: null };

export async function tentar(acao, mensagemOk) {
  try {
    const r = await acao();
    if (mensagemOk) toast(mensagemOk);
    return r ?? true;
  } catch (e) {
    console.error(e);
    ganchoErro.fn?.(e);
    toast(erroAmigavel(e), 'erro');
    return false;
  }
}
