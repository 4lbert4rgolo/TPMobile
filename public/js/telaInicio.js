// Tela Início: o primeiro lugar que a pessoa vê ao abrir o app.
//  - "O que fazer agora": votar (com o prazo) ou "você já votou";
//  - o próximo horário da pessoa na escala;
//  - para servos e anciãos, o resumo da semana (votos, trocas, escala, usuários) com atalhos;
//  - o mural de novidades, escrito pelos servos e administradores.
// Cada bloco é carregado separado: se um falhar (sem internet, por exemplo), os outros aparecem.

import { $, abrirModal, ehOrganizador, esc, estado, fecharModal, gravarPref, lerPref, tentar, toast } from './nucleo.js';
import { votacaoAberta, textoPrazo } from './prazo.js';
import { carregarMeusHorarios } from './telaMinha.js';
import { rotuloDia } from './agenda.js';
import { toISO, dataCurta } from './escala.js';
import { calcularContadores } from './menu.js';
import { novidadesVisiveis, naoLidas, validarNovidade, avisoNovidade, LIMITES_NOVIDADE, FOTO_MAX, medidasReduzidas } from './novidades.js';
import { avisar } from './notificacoes.js';
import { registrar } from './telaAuditoria.js';

const hojeISO = () => toISO(new Date());
const visiveis = () => (estado.enquetes || []).filter((e) => !e.arquivada);

/** Botão grande de atalho. */
const atalho = (icone, rotulo, acao, extra = '') =>
  `<button class="atalho" data-acao="${acao}" ${extra}><span class="atalho-icone" aria-hidden="true">${icone}</span><span>${rotulo}</span></button>`;

/* ------------------------------------------------------------ blocos */

async function blocoAgora() {
  const aberta = visiveis().find((e) => votacaoAberta(e));
  const pubId = estado.perfil.publicadorId;
  if (!aberta) return `<div class="cartao-inicio"><p class="text-slate-600">Nenhuma votação aberta agora. Quando abrir, você recebe o aviso.</p></div>`;
  const prazo = aberta.prazo ? ` A votação fecha <strong>${esc(textoPrazo(aberta.prazo))}</strong>.` : '';
  if (!pubId) return `<div class="cartao-inicio"><p><strong>${esc(aberta.titulo)}</strong>: votação aberta.${prazo}</p></div>`;
  let jaVotou = false;
  try { jaVotou = Boolean(await estado.backend.getVoto(aberta.id, pubId)); } catch { /* sem internet: mostra como pendente */ }
  return jaVotou
    ? `<div class="cartao-inicio cartao-ok"><p class="font-semibold">✅ Você já votou em ${esc(aberta.titulo)}.</p>
        <p class="text-sm mt-1">Dá para mudar até a votação fechar.${prazo}</p>
        <button class="mt-3 px-4 py-2 rounded-lg bg-white border font-semibold" data-acao="aba" data-id="votar">Mudar meu voto</button></div>`
    : `<div class="cartao-inicio cartao-pendente"><p class="font-semibold">⏰ Falta o seu voto: ${esc(aberta.titulo)}</p>
        <p class="text-sm mt-1">Marque os horários em que você pode.${prazo}</p>
        <div class="flex flex-wrap items-center gap-3 mt-3">
          <button class="px-5 py-2 rounded-lg bg-blue-600 text-white font-semibold" data-acao="aba" data-id="votar">Votar agora</button>
          <button class="link-video" data-acao="ver-video" data-id="como-votar">▶ Ver como votar</button>
        </div></div>`;
}

async function blocoProximo() {
  if (!estado.perfil.publicadorId) return '';
  let itens = [];
  try { itens = await carregarMeusHorarios(); } catch { return ''; }
  const prox = itens.find((i) => i.data >= hojeISO());
  if (!prox) return '';
  const com = prox.companheiros.length ? `, com ${prox.companheiros.map(esc).join(' e ')}` : '';
  return `<div class="cartao-inicio">
    <p class="titulo-bloco">📅 Seu próximo horário</p>
    <p class="text-lg font-bold">${esc(rotuloDia(prox.data))}</p>
    <p>${esc(prox.turno)} · ${esc(prox.ponto)}${com}</p>
    <button class="mt-3 px-4 py-2 rounded-lg bg-slate-100 font-semibold" data-acao="aba" data-id="minha">Ver minha escala ou pedir troca</button></div>`;
}

async function blocoResumo() {
  if (!ehOrganizador()) return '';
  const b = estado.backend;
  const aberta = visiveis().find((e) => e.status === 'aberta');
  const publicada = visiveis().find((e) => e.status === 'publicada');
  const fechada = visiveis().find((e) => e.status === 'fechada');
  const [votos, trocas, usuarios] = await Promise.all([
    aberta ? b.listarVotos(aberta.id).catch(() => null) : null,
    publicada ? b.listarTrocas(publicada.id).catch(() => []) : [],
    estado.perfil.papel === 'admin' ? b.listarUsuarios().catch(() => null) : null,
  ]);
  const c = calcularContadores({ pubs: estado.pubs, votosAberta: votos, trocasPublicada: trocas, usuarios });
  const ativos = (estado.pubs || []).filter((p) => p.ativo !== false).length;
  const linhas = [];
  if (aberta) linhas.push(['✅', `<strong>${ativos - c.votos} de ${ativos}</strong> já votaram em ${esc(aberta.titulo)}`, 'votos', c.votos ? `faltam ${c.votos}` : '']);
  if (fechada) linhas.push(['📋', `Votação de ${esc(fechada.titulo)} encerrada: <strong>falta gerar e publicar a escala</strong>`, 'escala', '']);
  if (publicada) linhas.push(['📋', `Escala de ${esc(publicada.titulo)} publicada`, 'escala', c.escala ? `${c.escala} troca${c.escala > 1 ? 's' : ''}` : '']);
  if (c.usuarios) linhas.push(['🔑', 'Acesso aguardando aprovação', 'usuarios', `${c.usuarios} aguardando`]);
  if (!linhas.length) linhas.push(['📝', 'Nenhuma enquete em andamento. Crie a da próxima semana.', 'enquetes', '']);
  return `<section class="cartao-inicio">
    <p class="titulo-bloco">Resumo da semana</p>
    <div class="divide-y">${linhas.map(([i, t, aba, pend]) => `
      <button class="linha-resumo" data-acao="aba" data-id="${aba}"><span aria-hidden="true">${i}</span><span class="flex-1 text-left">${t}</span>${pend ? `<span class="menu-contador">${pend}</span>` : ''}<span aria-hidden="true" class="text-slate-400">›</span></button>`).join('')}</div>
    <div class="grade-atalhos mt-3">
      ${atalho('➕', 'Nova enquete', 'ir-nova-enquete')}
      ${aberta ? atalho('📣', 'Avisar no grupo', 'texto-whats', `data-id="${esc(aberta.id)}"`) : ''}
      ${atalho('🗂️', 'Gerar escala', 'aba', 'data-id="escala"')}
      ${publicada ? atalho('📤', 'Enviar escala', 'aba', 'data-id="escala"') : ''}
    </div></section>`;
}

function blocoAtalhos() {
  const tem = (id) => (estado.perfil.publicadorId || id !== 'minha');
  return `<section><p class="titulo-bloco px-1">Atalhos</p><div class="grade-atalhos">
    ${atalho('🗳️', 'Votar', 'aba', 'data-id="votar"')}
    ${tem('minha') ? atalho('📅', 'Minha escala', 'aba', 'data-id="minha"') : ''}
    ${atalho('📍', 'Quem está hoje', 'aba', 'data-id="hoje"')}
    ${atalho('📋', 'Escala completa', 'aba', 'data-id="escala"')}
    ${atalho('🔔', 'Avisos no celular', 'abrir-avisos')}
  </div></section>`;
}

async function blocoNovidades() {
  let lista = [];
  try { lista = await estado.backend.listarNovidades(); } catch (e) { console.warn('novidades', e); }
  estado.novidades = lista;
  const mostrar = novidadesVisiveis(lista, hojeISO());
  // Marca de "já vi" por pessoa (num aparelho usado por duas pessoas, cada uma tem a sua).
  const chave = `novidades-vistas-${estado.perfil.uid || ''}`;
  const vista = lerPref(chave);
  gravarPref(chave, new Date().toISOString()); // a partir de agora, estas já foram vistas
  const org = ehOrganizador();
  const itens = mostrar.map((n) => {
    const nova = !vista || String(n.criadoISO || '') > vista;
    return `<article class="novidade">
      <div class="flex items-start justify-between gap-2">
        <h3 class="font-bold">${nova ? '<span class="selo-novo">Novo</span> ' : ''}${esc(n.titulo)}</h3>
        ${org ? `<span class="flex gap-3 text-sm shrink-0"><button class="text-blue-700 underline" data-acao="editar-novidade" data-id="${esc(n.id)}">Editar</button><button class="text-red-600 underline" data-acao="excluir-novidade" data-id="${esc(n.id)}">Apagar</button></span>` : ''}
      </div>
      ${n.texto ? `<p class="text-sm text-slate-700 mt-1 whitespace-pre-line">${esc(n.texto)}</p>` : ''}
      ${n.temFoto ? `<button class="novidade-foto" data-acao="ver-foto-novidade" data-id="${esc(n.id)}" aria-label="Ver a foto em tela cheia"><img data-foto-novidade="${esc(n.id)}" alt="Foto da novidade"></button>` : ''}
      ${n.pdf ? `<a class="novidade-pdf" href="${esc(n.pdf)}" target="_blank" rel="noopener noreferrer">📄 Abrir PDF</a>` : ''}
      <p class="text-xs text-slate-500 mt-1">${esc(n.autorNome || '')}${n.criadoISO ? ` · ${dataCurta(toISO(new Date(n.criadoISO)))}` : ''}${n.ate ? ` · até ${dataCurta(n.ate)}` : ''}</p>
    </article>`;
  }).join('');
  return `<section class="cartao-inicio">
    <div class="flex items-center justify-between gap-2"><p class="titulo-bloco">📢 Novidades${naoLidas(mostrar, vista) ? ` <span class="menu-contador">${naoLidas(mostrar, vista)} nova${naoLidas(mostrar, vista) > 1 ? 's' : ''}</span>` : ''}</p>
      ${org ? '<button class="px-3 py-1 rounded-lg bg-blue-600 text-white text-sm font-semibold" data-acao="nova-novidade">+ Escrever</button>' : ''}</div>
    ${itens || '<p class="text-sm text-slate-500">Nenhuma novidade por enquanto.</p>'}
  </section>`;
}

/* ------------------------------------------------------------ tela */

export async function renderInicio() {
  const c = $('#conteudo');
  const nome = (estado.perfil.nome || '').split(' ')[0];
  c.innerHTML = `<div class="space-y-4 max-w-3xl">
    <p class="text-xl font-bold">Olá, ${esc(nome)}!</p>
    <div id="ini-agora"></div><div id="ini-proximo"></div><div id="ini-resumo"></div><div id="ini-novidades"></div>
    ${blocoAtalhos()}
  </div>`;
  const encher = async (id, fn) => { try { const el = $(id); const html = await fn(); if (el) el.innerHTML = html; } catch (e) { console.warn(id, e); } };
  await Promise.all([encher('#ini-agora', blocoAgora), encher('#ini-proximo', blocoProximo), encher('#ini-resumo', blocoResumo), encher('#ini-novidades', blocoNovidades)]);
  carregarFotosDoMural();
}

/* ------------------------------------------------------------ fotos das novidades */

// Fotos já baixadas nesta visita (id da novidade → base64), para não buscar de novo a cada volta ao Início.
const fotosBaixadas = new Map();
const urlDaFoto = (base64) => `data:image/jpeg;base64,${base64}`;

/** Depois que o mural aparece, busca cada foto (uma por vez não trava a tela; elas chegam em paralelo). */
function carregarFotosDoMural() {
  document.querySelectorAll('img[data-foto-novidade]').forEach(async (img) => {
    const id = img.dataset.fotoNovidade;
    try {
      if (!fotosBaixadas.has(id)) fotosBaixadas.set(id, await estado.backend.lerFotoNovidade(id));
      const b64 = fotosBaixadas.get(id);
      if (b64) img.src = urlDaFoto(b64); else img.closest('.novidade-foto')?.remove();
    } catch (e) { console.warn('foto da novidade', e); img.closest('.novidade-foto')?.remove(); }
  });
}

/** Foto em tela cheia (tocar fora ou no X fecha). */
export function verFotoNovidade(id) {
  const b64 = fotosBaixadas.get(id);
  if (!b64) return;
  abrirModal(`<div class="flex justify-end mb-2"><button class="text-slate-500 text-xl leading-none" data-acao="fechar-modal" aria-label="Fechar">✕</button></div>
    <img class="foto-cheia" src="${urlDaFoto(b64)}" alt="Foto da novidade">`, 'max-w-3xl');
}

/**
 * Diminui a foto no próprio celular antes de enviar: desenha num "canvas" (uma tela invisível)
 * com o lado maior em até 1280 px e salva como JPEG. Se ainda ficar grande, tenta menor e mais leve.
 * Devolve só o texto base64 (sem o "data:image/jpeg;base64," do começo).
 */
async function reduzirFoto(arquivo) {
  // createImageBitmap já corrige a foto deitada (a orientação que a câmera grava no arquivo).
  const imagem = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  for (const [lado, qualidade] of [[1280, 0.8], [1280, 0.65], [1024, 0.6], [800, 0.55]]) {
    const { largura, altura } = medidasReduzidas(imagem.width, imagem.height, lado);
    const canvas = document.createElement('canvas');
    canvas.width = largura; canvas.height = altura;
    canvas.getContext('2d').drawImage(imagem, 0, 0, largura, altura);
    const base64 = canvas.toDataURL('image/jpeg', qualidade).split(',')[1];
    if (base64.length <= FOTO_MAX) return base64;
  }
  throw new Error('foto grande demais');
}

// Foto escolhida no formulário: undefined = não mexeu; null = tirou a foto; texto = foto nova.
let fotoDoFormulario;

function mostrarPreviaFoto(base64) {
  const caixa = $('#nv-foto-previa');
  if (!caixa) return;
  caixa.innerHTML = base64
    ? `<img src="${urlDaFoto(base64)}" alt="Prévia da foto"><button type="button" class="text-sm text-red-600 underline" data-acao="tirar-foto-novidade">Tirar a foto</button>`
    : '';
}

export async function escolherFotoNovidade(arquivo) {
  if (!arquivo) return;
  if (!arquivo.type.startsWith('image/')) return toast('Escolha uma foto (imagem).', 'erro');
  try {
    $('#nv-foto-previa').innerHTML = '<p class="text-sm text-slate-500">Preparando a foto…</p>';
    fotoDoFormulario = await reduzirFoto(arquivo);
    mostrarPreviaFoto(fotoDoFormulario);
  } catch (e) {
    console.warn(e); mostrarPreviaFoto(null);
    toast('Não foi possível usar esta foto. Tente outra.', 'erro');
  }
}

export function tirarFotoNovidade() { fotoDoFormulario = null; mostrarPreviaFoto(null); }

document.addEventListener('change', (e) => {
  if (e.target?.id === 'nv-foto') { escolherFotoNovidade(e.target.files?.[0]); e.target.value = ''; }
});

/* ------------------------------------------------------------ escrever novidade (servo / administrador) */

export function abrirNovidade(id) {
  const n = id ? (estado.novidades || []).find((x) => x.id === id) : null;
  abrirModal(`<h2 class="font-bold mb-2">${n ? 'Editar novidade' : 'Nova novidade'}</h2>
    <label class="text-sm font-medium" for="nv-titulo">Título</label>
    <input id="nv-titulo" class="w-full border rounded-lg p-2 mb-2" maxlength="${LIMITES_NOVIDADE.titulo}" value="${esc(n?.titulo || '')}" placeholder="Ex.: Carrinho do Atacadão suspenso no sábado">
    <label class="text-sm font-medium" for="nv-texto">Texto (opcional)</label>
    <textarea id="nv-texto" class="w-full border rounded-lg p-2 mb-2" rows="4" maxlength="${LIMITES_NOVIDADE.texto}">${esc(n?.texto || '')}</textarea>
    <label class="text-sm font-medium" for="nv-ate">Mostrar até (opcional)</label>
    <input id="nv-ate" type="date" class="w-full border rounded-lg p-2 mb-2" value="${esc(n?.ate || '')}">
    <p class="text-xs text-slate-500 mb-2">Depois dessa data, a novidade sai do mural sozinha.</p>
    <p class="text-sm font-medium nv-foto-titulo">Foto (opcional)</p>
    <label class="nv-foto-botao px-3 py-2 rounded-lg bg-slate-100 text-sm font-semibold cursor-pointer">📷 ${n?.temFoto ? 'Trocar a foto' : 'Adicionar foto'}
      <input id="nv-foto" type="file" accept="image/*" class="sr-only"></label>
    <div id="nv-foto-previa" class="nv-foto-previa"></div>
    <label class="text-sm font-medium" for="nv-pdf">Link do PDF (opcional)</label>
    <input id="nv-pdf" type="url" inputmode="url" class="w-full border rounded-lg p-2" maxlength="${LIMITES_NOVIDADE.pdf}" value="${esc(n?.pdf || '')}" placeholder="https://drive.google.com/…">
    <p class="text-xs text-slate-500 mb-2">Suba o PDF no Google Drive, compartilhe como "Qualquer pessoa com o link" e cole o link aqui. Não use PDFs com telefones ou dados pessoais.</p>
    ${n ? '' : '<label class="flex items-center gap-2 text-sm"><input type="checkbox" id="nv-avisar" checked> Avisar todos no celular</label>'}
    <div class="flex justify-end gap-2 mt-4">
      <button class="px-4 py-2 rounded-lg bg-slate-100" data-acao="fechar-modal">Cancelar</button>
      <button class="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold" data-acao="salvar-novidade" data-id="${esc(n?.id || '')}">Publicar</button>
    </div>`);
  fotoDoFormulario = undefined;
  if (n?.temFoto && fotosBaixadas.get(n.id)) mostrarPreviaFoto(fotosBaixadas.get(n.id));
  $('#nv-titulo')?.focus();
}

export async function salvarNovidade(id) {
  const dados = { titulo: $('#nv-titulo').value.trim(), texto: $('#nv-texto').value.trim(), ate: $('#nv-ate').value || null, pdf: $('#nv-pdf').value.trim() || null };
  const erro = validarNovidade(dados, hojeISO());
  if (erro) return toast(erro, 'erro');
  const avisarTodos = !id && $('#nv-avisar')?.checked;
  const antes = id ? (estado.novidades || []).find((x) => x.id === id) : null;
  const temFoto = fotoDoFormulario === undefined ? !!antes?.temFoto : !!fotoDoFormulario;
  const ok = await tentar(async () => {
    // A foto vai primeiro (com o id da novidade); assim o mural nunca mostra uma novidade com foto que ainda não chegou.
    const idFinal = id || estado.backend.novoIdNovidade();
    if (fotoDoFormulario) await estado.backend.salvarFotoNovidade(idFinal, fotoDoFormulario);
    await estado.backend.salvarNovidade({ ...dados, temFoto, id: idFinal, nova: !id, autorNome: estado.perfil.nome || '' });
    if (fotoDoFormulario === null && antes?.temFoto) await estado.backend.excluirFotoNovidade(idFinal).catch(() => {});
    if (fotoDoFormulario !== undefined) fotosBaixadas.delete(idFinal);
  }, 'Novidade publicada.');
  if (!ok) return;
  registrar({ area: 'novidades', acao: id ? 'Editou uma novidade' : 'Publicou uma novidade', alvo: dados.titulo });
  if (avisarTodos) avisar(estado.backend, avisoNovidade(dados));
  fecharModal();
  renderInicio();
}

export async function excluirNovidade(id) {
  const n = (estado.novidades || []).find((x) => x.id === id);
  if (!n || !confirm(`Apagar a novidade "${n.titulo}"?`)) return;
  const ok = await tentar(() => estado.backend.excluirNovidade(id), 'Novidade apagada.');
  if (ok) { registrar({ area: 'novidades', acao: 'Apagou uma novidade', alvo: n.titulo }); renderInicio(); }
}
