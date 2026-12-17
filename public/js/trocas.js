// "Preciso trocar": pedidos de troca e sugestão de substitutos.
// Funções puras (sem tela e sem banco), testadas em tests/trocas.test.mjs.
//
// Um pedido fica em enquetes/{id}/trocas/{idDaTroca}:
//   { publicadorId, nome, ponto, data, turno, motivo, status, criadoEm,
//     substitutoId?, substitutoNome?, resolvidoPor?, resolvidoEm? }
// status: 'aberta' → 'resolvida' (alguém entrou no lugar), 'dispensada' (organizador) ou 'cancelada' (a própria pessoa).
//
// v3.37: o organizador pode perguntar a quem marcou o horário e não está escalado se pode ir:
//   convidados: [publicadorId, ...]  (gravado pelo organizador)
//   convidadosEm: ISO
//   respostas: { publicadorId: 'sim' | 'nao' }  (cada convidado grava só a própria resposta)
// O organizador continua autorizando quem entra no lugar.

import { chave, pontosDoPublicador, contarParticipacoes, REGRAS_PADRAO, generosCompativeis, umaVezPorDia } from './escala.js';

/**
 * Identificação do pedido: a mesma pessoa no mesmo horário gera sempre o mesmo id,
 * então pedir duas vezes não duplica. Usa a posição do turno e do ponto (os nomes podem ter "/").
 */
export function idDaTroca(pubId, enquete, ponto, data, turno) {
  return `${pubId}_${data}_${enquete.turnos.indexOf(turno)}_${enquete.pontos.indexOf(ponto)}`;
}

export function novaTroca({ pubId, nome, enquete, ponto, data, turno, motivo = '' }, agora = new Date()) {
  return {
    id: idDaTroca(pubId, enquete, ponto, data, turno),
    publicadorId: pubId,
    nome,
    ponto,
    data,
    turno,
    motivo: String(motivo || '').trim().slice(0, 200),
    status: 'aberta',
    criadoEm: agora.toISOString(),
  };
}

export const trocasAbertas = (trocas) => (trocas || []).filter((t) => t.status === 'aberta');

/** Pedido aberto desta pessoa neste horário, se houver. */
export const trocaDoHorario = (trocas, pubId, ponto, data, turno) =>
  trocasAbertas(trocas).find((t) => t.publicadorId === pubId && t.ponto === ponto && t.data === data && t.turno === turno) || null;

/** A célula com o substituto no lugar de quem pediu a troca (na mesma posição). */
export function substituirPessoa(celula, saiId, entra) {
  if (celula?.tipo !== 'equipe') return celula;
  return { ...celula, pessoas: celula.pessoas.map((p) => (p.id === saiId ? { id: entra.id, nome: entra.nome } : p)) };
}

/**
 * Quem pode entrar no lugar: marcou o horário como "posso",
 * vota naquele ponto, está ativo, não está em outro ponto no mesmo horário (nem em outro horário do dia,
 * com a regra de uma vez por dia) e é do mesmo gênero
 * de quem fica na equipe (a não ser que forme casal com alguém dela).
 * Ordem: quem participou menos nesta escala primeiro.
 * `acimaDoLimite` avisa quando a irmã (ou o irmão, se houver limite) já chegou ao máximo.
 */
export function substitutos({ enquete, matriz, votos, publicadores, troca }, maximo = 8) {
  const regras = { ...REGRAS_PADRAO, ...(enquete.regras || {}) };
  const k = chave(troca.data, troca.turno);
  const celula = matriz?.[troca.ponto]?.[troca.data]?.[troca.turno];
  const naCelula = new Set(celula?.tipo === 'equipe' ? celula.pessoas.map((p) => p.id) : []);

  // Ocupados: no mesmo horário em outro ponto e, com a regra de uma vez por dia, em qualquer horário do dia.
  const ocupados = new Set();
  for (const ponto of Object.keys(matriz || {})) {
    for (const [turno, c] of Object.entries(matriz[ponto]?.[troca.data] || {})) {
      if (turno !== troca.turno && !umaVezPorDia(regras)) continue;
      if (turno === troca.turno && ponto === troca.ponto) continue; // a própria célula já está em naCelula
      if (c?.tipo === 'equipe') c.pessoas.forEach((p) => ocupados.add(p.id));
    }
  }

  const participacoes = contarParticipacoes(matriz || {});
  const votoDe = new Map((votos || []).map((v) => [v.publicadorId, v]));
  // Quem fica na equipe depois que a pessoa sair (para conferir irmão/irmã).
  const porId = new Map(publicadores.map((p) => [p.id, p]));
  const ficam = [...naCelula].filter((id) => id !== troca.publicadorId).map((id) => porId.get(id)).filter(Boolean);

  const lista = [];
  for (const p of publicadores) {
    if (p.ativo === false || p.id === troca.publicadorId || naCelula.has(p.id) || ocupados.has(p.id)) continue;
    if (!pontosDoPublicador(p, enquete.pontos).includes(troca.ponto)) continue;
    if (!generosCompativeis([...ficam, p])) continue; // equipe só de irmãos ou só de irmãs (casal é exceção)
    const v = votoDe.get(p.id);
    if (!(v?.disponibilidade?.[troca.ponto] || []).includes(k)) continue;
    const tipo = 'disponivel';
    const carga = participacoes.get(p.id)?.total || 0;
    const limite = p.genero === 'F' ? regras.maxIrmas : regras.maxIrmaos;
    lista.push({ id: p.id, nome: p.nome, tipo, carga, acimaDoLimite: Boolean(limite) && carga >= limite, requerTrio: Boolean(p.requerTrio) });
  }

  return lista
    .sort((a, b) => a.acimaDoLimite - b.acimaDoLimite || a.carga - b.carga || a.nome.localeCompare(b.nome, 'pt'))
    .slice(0, maximo);
}

/** Mensagem pronta para avisar o substituto pelo WhatsApp. */
/** Quem continua na equipe depois da troca (o "par" de quem pediu), sem o substituto. */
export function parceirosDaTroca(celulaDepois, troca, sub) {
  if (celulaDepois?.tipo !== 'equipe') return [];
  return celulaDepois.pessoas.filter((p) => p.id !== sub.id && p.id !== troca.publicadorId);
}

export const mensagemParceiro = (par, troca, sub, lugar) =>
  `Olá, ${par.nome.split(' ')[0]}! Houve uma troca no seu horário do carrinho: ${lugar}. ${troca.nome} não vai poder ir e ${sub.nome} vai no lugar. Confira em Minha escala no app.`;

export const mensagemQuemPediu = (troca, sub, lugar) =>
  `Olá, ${troca.nome.split(' ')[0]}! Sua troca foi autorizada: ${sub.nome} vai no seu lugar em ${lugar}. Você não precisa mais ir nesse horário.`;

export const mensagemSubstituto = (sub, troca, lugar) =>
  `Olá, ${sub.nome.split(' ')[0]}! Você entrou na escala do carrinho no lugar de ${troca.nome}: ${lugar}. Confira em Minha escala no app. Obrigado!`;

/* ------------------------------------------------------------ v3.37: perguntar a quem marcou o horário */

export const RESPOSTAS_TROCA = ['sim', 'nao'];

/** Resposta de um convidado: 'sim', 'nao', 'aguardando' (foi perguntado e não respondeu) ou null (não foi perguntado). */
export function respostaDe(troca, pubId) {
  const r = troca?.respostas?.[pubId];
  if (RESPOSTAS_TROCA.includes(r)) return r;
  return (troca?.convidados || []).includes(pubId) ? 'aguardando' : null;
}

/** Quem ainda não foi perguntado, entre os possíveis substitutos. */
export const naoPerguntados = (troca, subs) => subs.filter((s) => !(troca.convidados || []).includes(s.id));

/** Possíveis substitutos na ordem de mostrar: quem disse que pode primeiro, quem disse que não pode por último. */
export function ordenarPorResposta(troca, subs) {
  const peso = { sim: 0, aguardando: 1, null: 1, nao: 2 };
  return subs
    .map((s, i) => ({ ...s, resposta: respostaDe(troca, s.id), i }))
    .sort((a, b) => peso[a.resposta] - peso[b.resposta] || a.i - b.i)
    .map(({ i, ...s }) => s);
}

/** Pedidos abertos em que esta pessoa foi perguntada (e que não são dela). */
export const convitesPara = (trocas, pubId) =>
  trocasAbertas(trocas).filter((t) => t.publicadorId !== pubId && (t.convidados || []).includes(pubId));

/** Mensagem para perguntar pelo WhatsApp (para quem não ativou os avisos no celular). */
export const mensagemConvite = (pessoa, troca, lugar) =>
  `Olá, ${pessoa.nome.split(' ')[0]}! ${troca.nome} não vai poder ir no carrinho em ${lugar}. Você marcou esse horário: pode ir no lugar? Responda no app TPMobile, em Minha escala (Posso ir / Não posso).`;
