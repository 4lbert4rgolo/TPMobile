// Tela "Avisos no celular": ativar e desativar as notificações neste aparelho.
// A lógica fica em notificacoes.js; aqui só os textos, os botões e a faixa de convite.

import { $, abrirModal, ehAdmin, estado, fecharModal, gravarPref, lerPref, toast } from './nucleo.js';
import { ehIOS, emModoApp } from './instalar.js';
import { chaveNotificacoes } from './firebase-config.js';
import { suporte, ativar, desativar, renovar, tokenGuardado, ehSamsungInternet } from './notificacoes.js';
import { relatarErro } from './erros.js';

/** Na demonstração não há chave de verdade: usa uma de mentira para dar para testar a tela. */
export const chave = () => (estado.backend?.modo === 'demo' ? 'demo' : chaveNotificacoes);
const situacao = () => suporte({ chave: chave(), ios: ehIOS(), instalado: emModoApp(), tokenGuardado: tokenGuardado() });

/** Faixa de convite, mostrada uma vez até a pessoa ativar ou tocar em "Agora não". */
export function faixaNotificacoes() {
  if (lerPref('avisos-dispensado')) return '';
  if (situacao() === 'navegador-interno') {
    // Aberto dentro do WhatsApp: não dá para ativar aqui, então a faixa explica como abrir no navegador.
    return `<div class="faixa-avisos" id="faixa-avisos" role="region" aria-label="Avisos no celular">
      <span>🔔 <strong>Para receber avisos no celular</strong>, abra o TPMobile no Chrome (ou no Safari, no iPhone).</span>
      <span class="faixa-avisos-botoes">
        <button class="bg-blue-600 text-white rounded-lg px-3 py-1 text-sm font-semibold" data-acao="abrir-avisos">Como fazer</button>
        <button class="text-sm underline" data-acao="dispensar-avisos">Agora não</button>
      </span></div>`;
  }
  if (situacao() !== 'pode-ativar') return '';
  return `<div class="faixa-avisos" id="faixa-avisos" role="region" aria-label="Avisos no celular">
    <span>🔔 <strong>Receber avisos no celular?</strong> Nova enquete, sua escala e trocas chegam na barra de notificação.</span>
    <span class="faixa-avisos-botoes">
      <button class="bg-blue-600 text-white rounded-lg px-3 py-1 text-sm font-semibold" data-acao="ativar-avisos">Ativar</button>
      <button class="text-sm underline" data-acao="dispensar-avisos">Agora não</button>
    </span>
  </div>`;
}

export function dispensarFaixa() {
  gravarPref('avisos-dispensado', '1');
  $('#faixa-avisos')?.remove();
}

const TEXTOS = {
  'sem-config': () => (ehAdmin()
    ? 'Os avisos ainda não foram configurados. Falta colar a "chave de notificações" no arquivo <code>firebase-config.js</code> (veja docs/NOTIFICACOES.md).'
    : 'Os avisos ainda não estão disponíveis. Fale com o administrador.'),
  'ios-instalar': () => 'No iPhone, os avisos só funcionam com o app instalado na tela de início (iOS 16.4 ou mais novo). Instale pelo Safari: Compartilhar > <strong>Adicionar à Tela de Início</strong>, abra pelo ícone e volte aqui.',
  'sem-suporte': () => 'Este navegador não recebe notificações. No Android, use o Chrome ou o app do TPMobile.',
  'navegador-interno': () => 'Você abriu o TPMobile <strong>dentro do WhatsApp</strong> (ou de outro app), e por aí não dá para receber avisos. <strong>Android:</strong> toque nos três pontinhos ⋮ no alto > <strong>Abrir no Chrome</strong>. <strong>iPhone:</strong> abra no Safari, toque em Compartilhar > <strong>Adicionar à Tela de Início</strong> e entre pelo ícone. Depois ative os avisos lá.',
  'ios-antigo': () => 'Este iPhone precisa estar no <strong>iOS 16.4 ou mais novo</strong> para receber avisos. Atualize em Ajustes > Geral > Atualização de Software e tente de novo.',
  bloqueado: () => (ehSamsungInternet()
    ? 'As notificações foram <strong>bloqueadas</strong> no Samsung Internet. Para liberar: toque em ☰ (embaixo, à direita) > Configurações > Sites e downloads > Notificações e permita o TPMobile. Depois volte aqui.'
    : 'As notificações foram <strong>bloqueadas</strong> neste aparelho. Para liberar: toque no cadeado ao lado do endereço (ou nas configurações do app) > Permissões > Notificações > Permitir. Depois volte aqui.'),
  ativo: () => 'Os avisos estão <strong>ativos</strong> neste aparelho. Você recebe: nova enquete, lembrete de votar, sua escala publicada e trocas.',
  'pode-ativar': () => (ehSamsungInternet() ? '<strong>Samsung Internet:</strong> se nada acontecer ao tocar em Ativar, libere em ☰ > Configurações > Sites e downloads > Notificações, ou abra o TPMobile no Chrome. ' : '') + 'Receba na barra de notificação: <strong>nova enquete</strong>, <strong>lembrete de votar</strong>, <strong>sua escala</strong> quando for publicada e avisos de <strong>troca</strong>. Pode desligar quando quiser.',
};

export function abrirAvisos() {
  const s = situacao();
  const botao = s === 'ativo'
    ? '<button class="px-4 py-2 rounded-lg bg-slate-100" data-acao="desativar-avisos">Desativar neste aparelho</button>'
    : s === 'pode-ativar' ? '<button class="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold" data-acao="ativar-avisos">Ativar avisos</button>' : '';
  abrirModal(`<h2 class="font-bold mb-2">🔔 Avisos no celular</h2>
    <p class="text-sm text-slate-700">${TEXTOS[s]()}</p>
    <p class="text-xs text-slate-500 mt-2">Os avisos podem levar alguns minutos para chegar. Cada aparelho ativa separado.</p>
    <div class="flex justify-end gap-2 mt-4">${botao}<button class="px-4 py-2 rounded-lg bg-slate-100" data-acao="fechar-modal">Fechar</button></div>`);
}

let ativando = false;

export async function ativarAvisos(botao) {
  if (ativando) return; // evita dois pedidos com dois toques
  ativando = true;
  // Resposta na hora do toque: o botão muda para "Ativando…" (antes parecia que nada acontecia).
  const botoes = [...document.querySelectorAll('[data-acao=ativar-avisos]')];
  botoes.forEach((b) => { b.disabled = true; b.dataset.textoOriginal = b.textContent; b.textContent = 'Ativando…'; });
  toast('Ativando os avisos… Se o celular perguntar, toque em Permitir.');
  try {
    const r = await ativar(estado.backend, chave(), estado.perfil.uid);
    if (r === 'negado') {
      relatarErro(new Error(`Ativar avisos: a pessoa não permitiu (permissão "${Notification.permission}")`), 'avisos');
      toast('Você não permitiu as notificações. Dá para liberar depois nas configurações do navegador.', 'erro');
    } else {
      toast('Pronto! Os avisos vão chegar neste aparelho.');
    }
  } catch (e) {
    console.error(e);
    // Fica em Menu > Erros recentes, com o aparelho e o navegador, para descobrir a causa.
    relatarErro(Object.assign(new Error(`Ativar avisos falhou: ${e?.code ? `[${e.code}] ` : ''}${e?.message || e}`), { stack: e?.stack || '' }), 'avisos');
    if (e?.code === 'avisos/sem-resposta-da-permissao') {
      toast(ehSamsungInternet()
        ? 'O Samsung Internet não mostrou a pergunta. Toque em ☰ (embaixo, à direita) > Configurações > Sites e downloads > Notificações e permita o TPMobile (ou abra o link no Chrome). Depois toque em Ativar de novo.'
        : 'O celular não mostrou a pergunta. Procure um sininho 🔔 ao lado do endereço e toque em Permitir, ou libere em Configurações > Apps > Chrome > Notificações.', 'erro', 15000);
    } else if (e?.code === 'avisos/sw-nao-ficou-pronto') {
      toast('O app ainda não terminou de se instalar neste aparelho. Feche e abra o TPMobile (com internet) e tente de novo.', 'erro');
    } else if (e?.code === 'messaging/permission-blocked') {
      toast('As notificações estão bloqueadas neste aparelho. Libere nas configurações do navegador (cadeado ao lado do endereço > Notificações > Permitir).', 'erro');
    } else {
      // O código entre parênteses ajuda a descobrir o problema (ex.: regras do Firestore não publicadas).
      toast(`Não foi possível ativar os avisos agora. (${e?.code || e?.message || 'erro desconhecido'})`, 'erro');
    }
  }
  ativando = false;
  botoes.forEach((b) => { b.disabled = false; b.textContent = b.dataset.textoOriginal || 'Ativar'; });
  dispensarFaixa();
  fecharModal();
}

export async function desativarAvisos() {
  await desativar(estado.backend);
  toast('Avisos desligados neste aparelho.');
  fecharModal();
}

/** Ao entrar no app: renova o token sem perguntar nada (só se já estava ativo). */
export const renovarAvisos = () => renovar(estado.backend, chave(), estado.perfil?.uid);
