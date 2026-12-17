// "Quem votou": para cada ponto, dia e horário, a lista de quem marcou que pode ir.
// Funções puras (testadas em tests/quemVotou.test.mjs); o desenho fica em telaQuemVotou.js.

import { celulaBloqueada, chave } from './escala.js';

const porNome = (a, b) => a.nome.localeCompare(b.nome, 'pt');

/**
 * Agrupa os votos por ponto → dia → horário, na ordem da enquete.
 * Dias desativados ficam de fora; horários bloqueados vêm com "bloqueio" (motivo) e sem nomes.
 * @returns [{ ponto, dias: [{ data, horarios: [{ turno, bloqueio, pessoas: [{ id, nome }] }] }] }]
 */
export function quemVotouPorHorario(enquete, votos, nomeDe = () => '') {
  const pontos = enquete?.pontos || [];
  const dias = (enquete?.dias || []).filter((d) => d.ativo !== false);
  const turnos = enquete?.turnos || [];
  // ponto → chave(data, turno) → pessoas
  const mapa = new Map(pontos.map((p) => [p, new Map()]));
  for (const v of votos || []) {
    const nome = (v.nome || nomeDe(v.publicadorId) || 'Sem nome').trim();
    for (const [ponto, lista] of Object.entries(v.disponibilidade || {})) {
      const doPonto = mapa.get(ponto);
      if (!doPonto || !Array.isArray(lista)) continue;
      for (const k of new Set(lista)) {
        if (!doPonto.has(k)) doPonto.set(k, []);
        doPonto.get(k).push({ id: v.publicadorId, nome });
      }
    }
  }
  return pontos.map((ponto) => ({
    ponto,
    dias: dias.map((d) => ({
      data: d.data,
      horarios: turnos.map((turno) => {
        const bloqueio = celulaBloqueada(enquete, d.data, turno, ponto) || null;
        const pessoas = bloqueio ? [] : [...(mapa.get(ponto).get(chave(d.data, turno)) || [])].sort(porNome);
        return { turno, bloqueio, pessoas };
      }),
    })),
  }));
}

/** Enquetes que aparecem na tela: só as que já saíram do rascunho e não foram arquivadas. */
export function enquetesVisiveis(enquetes, atualId = null) {
  return (enquetes || []).filter((e) => ['aberta', 'fechada', 'publicada'].includes(e.status) && (!e.arquivada || e.id === atualId));
}
