// Tela "Hoje": quem está em cada ponto hoje (ou amanhã), com o horário de agora em destaque.
// Funções puras (sem tela e sem banco), testadas em tests/hoje.test.mjs.

import { horarioDoTurno } from './agenda.js';
import { celulaBloqueada } from './escala.js';

/**
 * Monta os horários de um dia, por ponto, a partir das escalas PUBLICADAS.
 * @param {object} p
 * @param {object[]} p.enquetes  enquetes (só as publicadas são usadas)
 * @param {Map<string, object>} p.escalas  id da enquete -> escala ({ publicada, matriz })
 * @param {string} p.data  dia no formato AAAA-MM-DD
 * @param {Date} p.agora  para saber qual horário é "agora" (só faz diferença se data for hoje)
 * @param {string[]} [p.ordemPontos]  ordem dos pontos (a da configuração)
 * @returns {{ ponto: string, horarios: Array<{turno, inicio, fim, situacao, tipo, pessoas, nota}> }[]}
 *   situacao: 'agora' | 'proximo' | 'depois' | 'passou' | 'sem-hora'  ('proximo' = próxima equipe do dia)
 *   tipo: 'equipe' | 'vazio' | 'bloqueio'
 */
export function horariosDoDia({ enquetes, escalas, data, agora = new Date(), ordemPontos = [] }) {
  const porPonto = new Map();
  for (const e of enquetes) {
    if (e.status !== 'publicada') continue;
    const escala = escalas.get(e.id);
    if (!escala?.publicada || !escala.matriz) continue;
    const turnos = e.turnos || [];
    for (const ponto of Object.keys(escala.matriz)) {
      const dia = escala.matriz[ponto]?.[data];
      if (!dia) continue;
      const lista = porPonto.get(ponto) || [];
      const ordem = turnos.length ? turnos.filter((t) => t in dia) : Object.keys(dia);
      for (const turno of ordem) {
        const cel = dia[turno] || {};
        const motivo = cel.tipo === 'bloqueio' ? (cel.nota || 'Sem carrinho') : celulaBloqueada(e, data, turno, ponto);
        const h = horarioDoTurno(turno);
        lista.push({
          turno,
          inicio: h?.inicio || null,
          fim: h?.fim || null,
          tipo: cel.tipo === 'equipe' ? 'equipe' : motivo ? 'bloqueio' : 'vazio',
          pessoas: cel.tipo === 'equipe' ? cel.pessoas : [],
          nota: motivo || '',
        });
      }
      porPonto.set(ponto, lista);
    }
  }

  // Situação de cada horário em relação a agora (o "próximo" é o primeiro que ainda não começou, em cada ponto).
  const hojeISO = isoLocal(agora);
  const minutosAgora = agora.getHours() * 60 + agora.getMinutes();
  const minutos = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
  for (const lista of porPonto.values()) {
    let marcouProximo = false;
    for (const h of lista) {
      if (!h.inicio) { h.situacao = 'sem-hora'; continue; }
      if (data > hojeISO) h.situacao = 'depois';
      else if (data < hojeISO) h.situacao = 'passou';
      else if (minutosAgora >= minutos(h.fim)) h.situacao = 'passou';
      else if (minutosAgora >= minutos(h.inicio)) h.situacao = 'agora';
      else h.situacao = 'depois';
      // "Próximo" é a próxima EQUIPE (um horário vazio ou sem carrinho não conta).
      if (h.situacao === 'depois' && data === hojeISO && h.tipo === 'equipe' && !marcouProximo) { h.situacao = 'proximo'; marcouProximo = true; }
    }
  }

  const ordem = (p) => { const i = ordemPontos.indexOf(p); return i === -1 ? 999 : i; };
  return [...porPonto.entries()]
    .sort(([a], [b]) => ordem(a) - ordem(b) || a.localeCompare(b, 'pt'))
    .map(([ponto, horarios]) => ({ ponto, horarios }));
}

/** Data local no formato AAAA-MM-DD (sem passar pelo fuso UTC). */
export function isoLocal(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Link do WhatsApp para um telefone brasileiro ("(11) 98888-7777" -> https://wa.me/5511988887777). */
export function linkWhats(telefone) {
  let n = String(telefone || '').replace(/\D/g, '');
  if (!n) return null;
  if (n.length === 10 || n.length === 11) n = `55${n}`;
  return n.length >= 12 ? `https://wa.me/${n}` : null;
}
