// Tela "Quem votou": todos os perfis veem, por ponto, dia e horário, quem marcou que pode ir (pedido em 17/12/2026).
// A lógica fica em quemVotou.js (testada); aqui só busca os votos e desenha.

import { $, esc, estado, enqueteAtual, pubPorId } from './nucleo.js';
import { nomeDia, dataCurta } from './escala.js';
import { escolherEnquetePadrao, seletorEnquete } from './votar.js';
import { enquetesVisiveis, quemVotouPorHorario } from './quemVotou.js';

function htmlHorario(h, meuId) {
  let pessoas;
  if (h.bloqueio) pessoas = `<span class="text-slate-400">Sem carrinho: ${esc(h.bloqueio)}</span>`;
  else if (!h.pessoas.length) pessoas = '<span class="text-slate-400">Ninguém votou</span>';
  else pessoas = h.pessoas.map((p) => (p.id === meuId ? `<strong class="text-green-700">${esc(p.nome)} (você)</strong>` : esc(p.nome))).join(', ');
  const conta = h.bloqueio ? '' : `<span class="inline-block min-w-[1.75rem] text-center rounded-full px-2 text-xs font-semibold ${h.pessoas.length ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-500'}">${h.pessoas.length}</span>`;
  return `<li class="py-2 border-t first:border-t-0 flex gap-3 items-start">
      <span class="w-32 shrink-0 font-medium text-slate-700">${esc(h.turno)}</span>
      ${conta}
      <span class="flex-1">${pessoas}</span>
    </li>`;
}

export async function renderQuemVotou() {
  const c = $('#conteudo');
  const lista = enquetesVisiveis(estado.enquetes, estado.enqueteId);
  if (!lista.length) {
    c.innerHTML = '<p class="text-slate-600">Ainda não há enquete aberta para mostrar.</p>';
    return;
  }
  escolherEnquetePadrao(lista);
  const enquete = enqueteAtual();
  const votos = await estado.backend.listarVotos(enquete.id);
  const grupos = quemVotouPorHorario(enquete, votos, (id) => pubPorId(id)?.nome || '');
  const ponto = grupos.some((g) => g.ponto === estado.qvPonto) ? estado.qvPonto : grupos[0]?.ponto;
  const g = grupos.find((x) => x.ponto === ponto);
  const meuId = estado.perfil?.publicadorId || null;

  const botoesPonto = grupos.length > 1
    ? `<div class="flex flex-wrap gap-2 mb-4">${grupos.map((x) => `<button class="px-3 py-2 rounded-lg text-sm font-semibold ${x.ponto === ponto ? 'bg-blue-600 text-white' : 'bg-white border'}" data-acao="qv-ponto" data-id="${esc(x.ponto)}">📍 ${esc(x.ponto)}</button>`).join('')}</div>`
    : '';

  c.innerHTML = `
    ${seletorEnquete(lista, 'escolher-enquete')}
    <p class="text-slate-600 mb-3">Quem marcou que pode ir em cada horário. ${votos.length} pessoa(s) votaram até agora.</p>
    ${botoesPonto}
    ${g && g.dias.length ? g.dias.map((d) => `
      <section class="bg-white rounded-xl border p-4 mb-3">
        <h3 class="font-bold mb-1">${esc(nomeDia(d.data))}, ${esc(dataCurta(d.data))}${grupos.length === 1 ? ` · ${esc(g.ponto)}` : ''}</h3>
        <ul class="text-sm">${d.horarios.map((h) => htmlHorario(h, meuId)).join('')}</ul>
      </section>`).join('')
      : '<div class="bg-white rounded-xl border p-6 text-slate-600">Esta enquete não tem dias ativos.</div>'}`;
}
