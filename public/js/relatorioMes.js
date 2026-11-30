// Relatório de participação do mês (só o administrador vê).
// Funções puras (sem tela e sem banco), testadas em tests/relatorioMes.test.mjs.

import { ESTILOS, dataLonga } from './relatorios.js';
import { dataCurta } from './escala.js';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** "2026-11" -> "novembro de 2026" */
export const nomeDoMes = (mes) => `${MESES[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`;

/** Meses (AAAA-MM) que aparecem nas escalas publicadas, do mais novo para o mais antigo. */
export function mesesDisponiveis(enquetes, escalas) {
  const meses = new Set();
  for (const e of enquetes) {
    const escala = escalas.get(e.id);
    if (e.status !== 'publicada' || !escala?.publicada || !escala.matriz) continue;
    for (const ponto of Object.keys(escala.matriz)) for (const data of Object.keys(escala.matriz[ponto])) meses.add(data.slice(0, 7));
  }
  return [...meses].sort().reverse();
}

/**
 * Quantas vezes cada publicador participou no mês, nas escalas PUBLICADAS.
 * @param {object} p
 * @param {object[]} p.enquetes
 * @param {Map<string, object>} p.escalas  id da enquete -> escala
 * @param {Map<string, object[]>} p.votos  id da enquete -> votos ({ publicadorId, disponibilidade: { ponto: ['data|turno'] } })
 * @param {object[]} p.publicadores
 * @param {string} p.mes  AAAA-MM
 * @returns {{ linhas: object[], pontos: string[], resumo: object }}
 *   cada linha: { id, nome, ativo, vezes, dias, porPonto: {ponto: n}, marcou, ultima }
 *   marcou = quantos horários a pessoa marcou "posso" em dias do mês (contando cada horário uma vez, em qualquer ponto)
 */
export function relatorioDoMes({ enquetes, escalas, votos = new Map(), publicadores, mes }) {
  const linhas = new Map();
  const linha = (id, nome) => {
    if (!linhas.has(id)) {
      const pub = publicadores.find((p) => p.id === id);
      linhas.set(id, { id, nome: pub?.nome || nome || '(sem nome)', ativo: pub ? pub.ativo !== false : false, vezes: 0, dias: new Set(), porPonto: {}, marcou: new Set(), ultima: '' });
    }
    return linhas.get(id);
  };
  for (const p of publicadores) if (p.ativo !== false) linha(p.id, p.nome);

  const pontos = new Set();
  let horariosComEquipe = 0;
  for (const e of enquetes) {
    if (e.status !== 'publicada') continue;
    const escala = escalas.get(e.id);
    if (!escala?.publicada || !escala.matriz) continue;
    for (const ponto of Object.keys(escala.matriz)) {
      for (const data of Object.keys(escala.matriz[ponto])) {
        if (!data.startsWith(mes)) continue;
        for (const cel of Object.values(escala.matriz[ponto][data])) {
          if (cel?.tipo !== 'equipe') continue;
          pontos.add(ponto);
          horariosComEquipe += 1;
          for (const pessoa of cel.pessoas) {
            const l = linha(pessoa.id, pessoa.nome);
            l.vezes += 1;
            l.dias.add(data);
            l.porPonto[ponto] = (l.porPonto[ponto] || 0) + 1;
            if (data > l.ultima) l.ultima = data;
          }
        }
      }
    }
    for (const v of votos.get(e.id) || []) {
      const l = linhas.get(v.publicadorId) || (publicadores.some((p) => p.id === v.publicadorId) ? linha(v.publicadorId) : null);
      if (!l) continue;
      for (const lista of Object.values(v.disponibilidade || {})) {
        for (const k of lista || []) if (String(k).startsWith(mes)) l.marcou.add(k);
      }
    }
  }

  const resultado = [...linhas.values()]
    .map((l) => ({ ...l, dias: l.dias.size, marcou: l.marcou.size }))
    .sort((a, b) => b.vezes - a.vezes || a.nome.localeCompare(b.nome, 'pt'));
  const participaram = resultado.filter((l) => l.vezes > 0);
  const totalVezes = participaram.reduce((s, l) => s + l.vezes, 0);
  return {
    linhas: resultado,
    pontos: [...pontos].sort((a, b) => a.localeCompare(b, 'pt')),
    resumo: {
      horariosComEquipe,
      participaram: participaram.length,
      media: participaram.length ? Math.round((totalVezes / participaram.length) * 10) / 10 : 0,
      // Marcou que podia, mas não foi escalado nenhuma vez: bom para conversar sobre equilíbrio.
      marcaramSemEscala: resultado.filter((l) => l.vezes === 0 && l.marcou > 0).map((l) => l.nome),
      // Ativos que não marcaram nada e não participaram.
      semParticipar: resultado.filter((l) => l.vezes === 0 && l.marcou === 0 && l.ativo).map((l) => l.nome),
    },
  };
}

/**
 * Desenho da planilha do relatório (mesmo visual da escala em Excel): linhas, estilos, mesclas e larguras.
 * Colunas: Publicador | Vezes | Dias | um por ponto | Marcou "posso" | Última vez
 */
export function planilhaDoRelatorio(rel, mes, geradoEm = new Date()) {
  const cab = ['Publicador', 'Vezes escalado', 'Dias diferentes', ...rel.pontos, 'Horários que marcou', 'Última vez'];
  const n = cab.length;
  const vazias = (k) => Array(k).fill('');
  const linhas = [];
  const estilos = [];
  const linha = (valores, est) => { linhas.push(valores); estilos.push(est); };
  linha([`Participação no carrinho — ${nomeDoMes(mes)}`, ...vazias(n - 1)], Array(n).fill(ESTILOS.titulo));
  linha([`${rel.resumo.horariosComEquipe} horário(s) com equipe · ${rel.resumo.participaram} pessoa(s) participaram · média de ${String(rel.resumo.media).replace('.', ',')} vez(es) por pessoa`, ...vazias(n - 1)], Array(n).fill(ESTILOS.subtitulo));
  linha(vazias(n), Array(n).fill(null));
  linha(cab, Array(n).fill(ESTILOS.cabecalho));
  rel.linhas.forEach((l, i) => {
    const par = i % 2 === 1;
    const valores = [l.nome, l.vezes, l.dias, ...rel.pontos.map((p) => l.porPonto[p] || 0), l.marcou, l.ultima ? dataCurta(l.ultima) : '—'];
    linha(valores, valores.map((_, c) => (c === 0 ? { ...ESTILOS.equipe(par), alignment: { vertical: 'center', indent: 1 } } : (l.vezes === 0 ? ESTILOS.vazio(par) : ESTILOS.equipe(par)))));
  });
  linha(vazias(n), Array(n).fill(null));
  linha([`Gerado pelo TPMobile em ${dataLonga(geradoEm)} · conta só as escalas publicadas`, ...vazias(n - 1)], [ESTILOS.rodape, ...Array(n - 1).fill(null)]);
  return {
    nome: 'Participação',
    linhas,
    estilos,
    mesclar: [{ s: { r: 0, c: 0 }, e: { r: 0, c: n - 1 } }, { s: { r: 1, c: 0 }, e: { r: 1, c: n - 1 } }],
    larguras: [{ wch: 28 }, ...Array(n - 1).fill({ wch: 14 })],
  };
}
