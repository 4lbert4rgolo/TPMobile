// Registro de erros (v3.29).
//
// Quando algo dá errado no celular de alguém, o app grava um registro curto na coleção "erros" do Firestore.
// O administrador vê em Menu > Erros recentes, sem depender de alguém avisar no grupo.
// O script do Google (Notificacoes.gs) apaga os registros com mais de 30 dias.
//
// O que é registrado:
//  - "erro":     erro de JavaScript que ninguém tratou (o app quebrou em algum ponto);
//  - "promessa": operação assíncrona que falhou sem tratamento (ex.: leitura do banco);
//  - "acao":     ação da pessoa que falhou e mostrou a mensagem vermelha (salvar, gerar escala...).
// O que NÃO é registrado (seria só barulho): falta de internet, erros de extensões do navegador,
// "Script error." sem detalhes (erro dentro de um script de OUTRO site, como o reCAPTCHA do App Check:
// o navegador esconde tudo de propósito, então não há o que corrigir no app) e a mesma mensagem
// repetida na mesma sessão. No máximo LIMITE_POR_SESSAO registros por abertura do app.

import { estado, ganchoErro } from './nucleo.js';

export const LIMITE_POR_SESSAO = 10;

// Erros que não são do app: internet caiu, extensão do navegador, aviso inofensivo do próprio navegador.
const IGNORAR = [
  /ResizeObserver loop/i,
  /Failed to fetch|NetworkError|Load failed|network request failed/i,
  /chrome-extension:|moz-extension:|safari-extension:/i,
  /unavailable|client is offline|offline/i,
];

/**
 * "Script error." sem arquivo nem linha: o erro aconteceu num script de outro site (ex.: reCAPTCHA).
 * Por segurança, o navegador não mostra a mensagem verdadeira para a página, só esse texto.
 */
export const ehErroDeScriptExterno = (mensagem, arquivo = '', pilha = '') =>
  /^script error\.?$/i.test(String(mensagem || '').trim()) && !arquivo && !pilha;

/** Monta o registro (só texto, cortado nos tamanhos que as regras do Firestore aceitam). */
export function montarErro({ erro, origem, tela = '', versao = '', navegador = '', perfil = null, uid = '' }) {
  const mensagem = String(erro?.message || erro?.reason?.message || erro || 'Erro sem mensagem');
  const codigo = erro?.code ? `[${erro.code}] ` : '';
  return {
    mensagem: (codigo + mensagem).slice(0, 500),
    pilha: String(erro?.stack || '').slice(0, 3000),
    origem: String(origem || 'erro').slice(0, 20),
    tela: String(tela || '').slice(0, 40),
    versao: String(versao || '').slice(0, 40),
    navegador: String(navegador || '').slice(0, 300),
    uid: String(uid || ''),
    nome: String(perfil?.nome || '').slice(0, 100),
  };
}

/**
 * Decide se vale registrar. `jaVistos` é um Set com as mensagens desta sessão (para não repetir).
 * Devolve false para falta de internet, extensões, repetidos e quando passou do limite da sessão.
 */
export function deveRegistrar(registro, jaVistos, { online = true } = {}) {
  if (!online) return false;
  const texto = `${registro.mensagem}\n${registro.pilha}`;
  if (IGNORAR.some((r) => r.test(texto))) return false;
  if (jaVistos.size >= LIMITE_POR_SESSAO) return false;
  const chave = `${registro.origem}|${registro.mensagem}`;
  if (jaVistos.has(chave)) return false;
  jaVistos.add(chave);
  return true;
}

/* ------------------------------------------------------------ ligação com o navegador */

const vistos = new Set();

/** Versão do app (nome do cache do service worker, ex.: "tpmobile-2b4d29d"). */
async function versaoDoApp() {
  try {
    const nomes = await caches.keys();
    return nomes.find((n) => /^tpmobile-(?!bibliotecas)/.test(n)) || '';
  } catch {
    return '';
  }
}

/** Grava o erro sem atrapalhar a pessoa: se não der para gravar, fica só no console. */
export async function relatarErro(erro, origem = 'erro') {
  try {
    const backend = estado.backend;
    if (!backend || backend.modo !== 'firebase' || !backend.registrarErro) return;
    const uid = backend.usuarioAtual?.()?.uid;
    if (!uid) return; // sem login, as regras não deixam gravar
    const registro = montarErro({
      erro, origem, tela: estado.aba, navegador: navigator.userAgent, perfil: estado.perfil, uid,
      versao: await versaoDoApp(),
    });
    if (!deveRegistrar(registro, vistos, { online: navigator.onLine })) return;
    await backend.registrarErro(registro);
  } catch (e) {
    console.warn('Não foi possível registrar o erro:', e); // nunca relata o próprio relato (evita repetição sem fim)
  }
}

/** Liga o registro: erros soltos, promessas sem tratamento e ações que falharam (via tentar() do nucleo.js). */
export function ligarRegistroDeErros() {
  window.addEventListener('error', (ev) => {
    if (ehErroDeScriptExterno(ev.message, ev.filename, ev.error?.stack)) return; // sem detalhes: nada a corrigir no app
    // Arquivo e linha ajudam a achar o erro quando o navegador não manda a pilha (comum no Safari).
    const onde = ev.filename ? `\nem ${ev.filename}:${ev.lineno || 0}:${ev.colno || 0}` : '';
    const erro = ev.error || { message: ev.message };
    if (onde && !erro.stack) erro.stack = onde.trim();
    relatarErro(erro, 'erro');
  });
  window.addEventListener('unhandledrejection', (ev) => relatarErro(ev.reason, 'promessa'));
  ganchoErro.fn = (e) => relatarErro(e, 'acao');
}
