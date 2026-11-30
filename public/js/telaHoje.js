// Tela "Hoje": quem está em cada ponto hoje (ou amanhã), com o horário de agora em destaque.
// A lógica fica em hoje.js (testada); aqui só busca as escalas e desenha.

import { $, esc, estado, ehOrganizador } from './nucleo.js';
import { horariosDoDia, isoLocal, linkWhats } from './hoje.js';
import { rotuloDia } from './agenda.js';
import { SEPARADOR_ESCALA } from './relatorios.js';

/** Escalas publicadas (guardadas em estado.escalasPublicadas para trocar Hoje/Amanhã sem buscar de novo). */
async function escalasPublicadas() {
  const publicadas = estado.enquetes.filter((e) => e.status === 'publicada');
  const escalas = new Map();
  await Promise.all(publicadas.map(async (e) => {
    try { escalas.set(e.id, await estado.backend.getEscala(e.id)); } catch (err) { console.error(err); }
  }));
  return { publicadas, escalas };
}

const ROTULO = { agora: 'Agora', proximo: 'Próximo', passou: '', depois: '', 'sem-hora': '' };

function htmlPessoas(h) {
  if (h.tipo === 'bloqueio') return `<span class="hoje-sem">Sem carrinho${h.nota ? `: ${esc(h.nota)}` : ''}</span>`;
  if (h.tipo === 'vazio') return '<span class="hoje-sem">Ninguém escalado</span>';
  // Organizadores veem o WhatsApp de cada um (para avisar ou confirmar); os demais veem só os nomes.
  const org = ehOrganizador();
  return h.pessoas.map((p) => {
    const pub = org ? estado.pubs.find((x) => x.id === p.id) : null;
    const link = pub ? linkWhats(pub.telefone) : null;
    const nome = esc(p.nome);
    return link
      ? `<a class="hoje-whats" href="${esc(link)}" target="_blank" rel="noopener" title="Abrir conversa no WhatsApp">${nome}</a>`
      : nome;
  }).join(esc(SEPARADOR_ESCALA));
}

function htmlHorario(h) {
  const etiqueta = ROTULO[h.situacao] && h.tipo === 'equipe' ? `<span class="hoje-etiqueta">${ROTULO[h.situacao]}</span>` : '';
  return `<li class="hoje-item hoje-${h.situacao}">
    <span class="hoje-turno">${esc(h.turno)}</span>
    <span class="hoje-pessoas">${htmlPessoas(h)}</span>
    ${etiqueta}
  </li>`;
}

export async function renderHoje() {
  const c = $('#conteudo');
  const { publicadas, escalas } = await escalasPublicadas();
  const agora = new Date();
  const amanha = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1);
  const dia = estado.hojeDia === 'amanha' ? amanha : agora;
  const data = isoLocal(dia);
  const pontos = horariosDoDia({ enquetes: publicadas, escalas, data, agora, ordemPontos: estado.config?.pontos || [] });

  const botao = (id, rotulo) => `<button class="px-3 py-2 rounded-lg text-sm font-semibold ${estado.hojeDia === id || (!estado.hojeDia && id === 'hoje') ? 'bg-blue-600 text-white' : 'bg-white border'}" data-acao="hoje-dia" data-id="${id}">${rotulo}</button>`;
  const temEquipe = pontos.some((p) => p.horarios.some((h) => h.tipo === 'equipe'));

  c.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
      <h2 class="text-xl font-bold">${estado.hojeDia === 'amanha' ? 'Amanhã' : 'Hoje'}</h2>
      <div class="flex gap-2">${botao('hoje', 'Hoje')}${botao('amanha', 'Amanhã')}</div>
    </div>
    <p class="text-slate-600 mb-4">${esc(rotuloDia(data))} · quem está em cada ponto, pelas escalas publicadas.</p>
    ${!pontos.length || !temEquipe
      ? `<div class="bg-white rounded-xl border p-6 text-slate-600">Nenhuma equipe escalada para ${estado.hojeDia === 'amanha' ? 'amanhã' : 'hoje'} nas escalas publicadas.</div>`
      : pontos.map((p) => `
        <section class="bg-white rounded-xl border p-4 mb-3">
          <h3 class="font-bold text-lg mb-2">📍 ${esc(p.ponto)}</h3>
          ${p.horarios.some((h) => h.tipo === 'equipe')
            ? `<ul class="hoje-lista">${p.horarios.map(htmlHorario).join('')}</ul>`
            : '<p class="hoje-sem">Ninguém escalado neste ponto.</p>'}
        </section>`).join('')}
    ${ehOrganizador() && temEquipe ? '<p class="text-xs text-slate-500 mt-2">Toque no nome para abrir a conversa no WhatsApp (só para quem tem telefone cadastrado).</p>' : ''}`;
}
