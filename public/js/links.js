import { $, abrirModal, comBotaoTravado, ehAdmin, esc, estado, pubPorId, semInternet, tentar, toast } from './nucleo.js';
import { registrar } from './telaAuditoria.js';
import { renderAba } from './shell.js';
import { recarregarUsuarios, dataHora } from './usuarios.js';
import { PAPEIS } from './data.js';
import { PAPEIS_LINK, papelDoConvite, contasDeEmailDo, linksDeAdministrador, linksSemPublicador } from './acessos.js';
import { urlWhats } from './votos.js';
import { campoBusca, textoBusca } from './busca.js';
import { formatarCodigo, mensagemDoAcesso } from './codigo.js';

/* ============================================================ links de acesso (administrador) */

export const novoToken = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
export const urlDoLink = (token) => `${location.origin}${location.pathname.replace(/index\.html$/, '')}#convite-${token}`;

let criandoCodigos = false;

export async function renderLinks() {
  const c = $('#conteudo');
  const [convites, pubs] = await Promise.all([estado.backend.listarConvites(), estado.backend.listarPublicadores(), recarregarUsuarios()]);
  estado.pubs = pubs; // relê sempre: outro organizador pode ter cadastrado ou excluído alguém
  estado.convites = convites.filter((cv) => cv.ativo !== false);
  // v3.25: links de antes da v3.25 ainda não têm código. Na primeira vez que o administrador abre esta tela,
  // o app cria os códigos que faltam (uma vez só; quem já entrou pelo link não precisa fazer nada).
  const semCodigo = estado.convites.filter((cv) => !cv.codigo);
  if (semCodigo.length && ehAdmin() && !criandoCodigos) {
    criandoCodigos = true;
    c.innerHTML = `<p class="text-slate-600 p-4">Criando os códigos pessoais (${semCodigo.length})…</p>`;
    let feitos = 0;
    try {
      for (const cv of semCodigo) { cv.codigo = await estado.backend.criarCodigoPara(cv.id); feitos += 1; }
    } catch (e) {
      console.error(e);
      toast('Alguns códigos não foram criados. Abra esta tela de novo para tentar.', 'erro');
    } finally {
      criandoCodigos = false;
    }
    if (feitos) {
      registrar({ area: 'links', acao: 'Criou os códigos pessoais dos links existentes', detalhe: `${feitos} código(s)` });
      toast(`${feitos} código(s) pessoal(is) criado(s).`);
    }
  }
  // v3.33: links de cadastros excluídos continuam dando acesso, mas não têm linha na tabela.
  const soltos = linksSemPublicador(estado.convites, estado.pubs);
  const avisoSoltos = soltos.length ? `
    <div class="bg-amber-50 text-amber-900 text-sm rounded-lg p-3 mb-4" role="alert">
      <strong>${soltos.length} link(s) de cadastros excluídos ainda funcionam:</strong> ${esc(nomesDosLinks(soltos))}.
      <button class="underline font-semibold ml-1" data-acao="revogar-links-soltos">Cancelar esses links</button>
    </div>` : '';
  const porPub = new Map(estado.convites.map((cv) => [cv.publicadorId, cv]));
  const aparelhos = (token) => estado.usuarios.filter((u) => u.conviteId === token && u.papel !== 'removido').length;
  // Data do primeiro aceite do aviso de privacidade feito por este link (em qualquer aparelho).
  const aceite = (token) => estado.usuarios.filter((u) => u.conviteId === token && u.privacidadeAceitaEm).map((u) => u.privacidadeAceitaEm).sort()[0];
  const lista = estado.pubs.filter((p) => p.ativo !== false).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
  // "Gerar para todos" pula quem já entra com e-mail e senha, para não criar um segundo acesso da mesma pessoa.
  const semLink = lista.filter((p) => !porPub.has(p.id) && !contasDeEmailDo(p.id, estado.usuarios).length).length;
  const opcoesPerfil = (atual) => PAPEIS_LINK.map((v) => `<option value="${v}" ${v === atual ? 'selected' : ''}>${PAPEIS[v]}</option>`).join('');
  const demo = estado.backend.modo === 'demo';
  // v3.24: lista quem tem link de Administrador (acesso total sem senha), para o administrador revisar.
  const admins = linksDeAdministrador(estado.convites);
  const avisoAdmins = admins.length ? `
    <div class="bg-red-50 text-red-800 text-sm rounded-lg p-3 mb-4 aviso-borda-vermelha" role="alert">
      <strong>⚠️ ${admins.length} link(s) de Administrador sem senha:</strong> ${admins.map((cv) => esc(cv.nome || 'sem nome')).join(', ')}.
      Quem tiver um desses links ou códigos, mesmo encaminhado, pode mudar tudo no app.
      Mande só para a pessoa certa e toque em <strong>Revogar</strong> (ou <strong>Gerar novo</strong>) se ela perder o celular ou o link for parar em outras mãos.
    </div>` : '';

  c.innerHTML = `
    <h2 class="text-lg font-bold mb-1">Links de acesso</h2>
    <p class="text-sm text-slate-700 mb-3">Cada publicador recebe um <strong>link pessoal</strong>. Ao tocar nele (no WhatsApp, por exemplo), a pessoa entra direto no app e já pode votar: <strong>sem e-mail e sem senha</strong>. Ideal para quem tem dificuldade com tecnologia.</p>
    <div class="bg-amber-50 text-amber-900 text-sm rounded-lg p-3 mb-4">
      Quem tiver o link <strong>ou o código</strong> entra como aquela pessoa, <strong>com o perfil escolhido aqui</strong> (Votante, Servo Ministerial ou Administrador). Mande cada um só para a pessoa certa.
      O botão <strong>Enviar no WhatsApp</strong> já manda o link e o código juntos.
      Se for parar em mãos erradas, toque em <strong>Revogar</strong> (link e código param de funcionar e os aparelhos que os usavam saem) ou em <strong>Gerar novo</strong>.
    </div>
    ${avisoAdmins}
    ${avisoSoltos}
    ${campoBusca('Buscar publicador')}
    <div class="mb-3"><button class="bg-blue-600 text-white rounded-lg px-4 py-2 font-semibold ${semLink ? '' : 'opacity-50'}" data-acao="gerar-todos-links" ${semLink ? '' : 'disabled'}>Gerar links para quem ainda não tem (${semLink})</button></div>
    <div class="bg-white rounded-xl shadow-sm border overflow-x-auto">
      <table class="w-full text-sm">
        <thead class="bg-slate-100 text-left"><tr><th class="p-3">Publicador</th><th class="p-3">Perfil</th><th class="p-3">Link</th><th class="p-3">Código</th><th class="p-3"></th></tr></thead>
        <tbody>${lista.map((p) => {
          const cv = porPub.get(p.id);
          const contas = contasDeEmailDo(p.id, estado.usuarios);
          const perfil = cv ? papelDoConvite(cv) : 'votante';
          return `<tr class="border-t" data-busca="${esc(textoBusca(p.nome, cv ? 'ativo' : 'sem link', PAPEIS[perfil]))}">
            <td class="p-3 font-medium">${esc(p.nome)}
              ${contas.length ? `<p class="text-xs text-amber-700 font-normal mt-1">Já entra com e-mail (${esc(contas.map((u) => PAPEIS[u.papel] || u.papel).join(', '))})</p>` : ''}</td>
            <td class="p-3">${cv
              ? `<select class="border rounded-lg p-1" data-acao="perfil-link" data-id="${esc(cv.id)}" aria-label="Perfil do link de ${esc(p.nome)}">${opcoesPerfil(perfil)}</select>`
              : `<select class="border rounded-lg p-1" data-perfil-novo="${esc(p.id)}" aria-label="Perfil do novo link de ${esc(p.nome)}">${opcoesPerfil(perfil)}</select>`}</td>
            <td class="p-3">${cv ? `<span class="text-green-700">Ativo</span> <span class="text-xs text-slate-500">· ${aparelhos(cv.id)} aparelho(s)</span>
              <br><span class="text-xs ${aceite(cv.id) ? 'text-green-700' : 'text-slate-500'}">${aceite(cv.id) ? `Privacidade aceita em ${dataHora(aceite(cv.id))}` : 'Privacidade: ainda não aceitou'}</span>` : '<span class="text-slate-400">Sem link</span>'}</td>
            <td class="p-3 whitespace-nowrap">${cv?.codigo ? `<span class="codigo-tabela">${esc(formatarCodigo(cv.codigo))}</span>
              <button class="text-blue-700 underline text-xs ml-2" data-acao="copiar-codigo" data-id="${esc(cv.id)}">Copiar</button>` : '<span class="text-slate-400">—</span>'}</td>
            <td class="p-3 text-right whitespace-nowrap">${cv ? `
              <button class="text-blue-700 underline mr-3" data-acao="copiar-link" data-id="${esc(cv.id)}">Copiar link</button>
              <button class="bg-green-600 text-white rounded-lg px-3 py-1 mr-3" data-acao="whats-link" data-id="${esc(cv.id)}">Enviar no WhatsApp</button>
              ${demo ? `<button class="text-slate-600 underline mr-3" data-acao="testar-link" data-id="${esc(cv.id)}">Testar como esta pessoa</button>` : ''}
              <button class="text-slate-600 underline mr-3" data-acao="gerar-link" data-id="${esc(p.id)}">Gerar novo</button>
              <button class="text-red-600 underline" data-acao="revogar-link" data-id="${esc(cv.id)}">Revogar</button>`
              : `<button class="bg-blue-600 text-white rounded-lg px-3 py-1" data-acao="gerar-link" data-id="${esc(p.id)}">Gerar link</button>`}</td></tr>`;
        }).join('') || '<tr><td class="p-4 text-slate-500" colspan="5">Cadastre os publicadores primeiro.</td></tr>'}</tbody>
      </table>
    </div>`;
}

/**
 * Gera (ou troca) o link pessoal de um publicador.
 * papel: perfil que o link dá. Se não vier, usa o escolhido na tela; num link trocado, mantém o do link antigo.
 */
export async function criarLinkPara(pubId, { pergunta = true, papel } = {}) {
  const pub = pubPorId(pubId);
  if (!pub) return false;
  const atual = estado.convites.find((cv) => cv.publicadorId === pubId);
  const escolhido = document.querySelector(`select[data-perfil-novo="${CSS.escape(pubId)}"]`)?.value;
  const perfil = papel || (atual ? papelDoConvite(atual) : escolhido) || 'votante';

  if (pergunta) {
    const contas = contasDeEmailDo(pubId, estado.usuarios);
    if (!atual && contas.length && !confirm(`${pub.nome} já entra com e-mail e senha (${contas.map((u) => PAPEIS[u.papel] || u.papel).join(', ')}). Um link cria um segundo acesso para a mesma pessoa. Gerar mesmo assim?`)) return false;
    if (atual && !confirm(`Gerar um link novo para ${pub.nome}? O link antigo para de funcionar e os aparelhos que o usavam saem.`)) return false;
    if (!atual && perfil === 'admin' && !confirm(`O link de ${pub.nome} vai dar acesso de Administrador, sem senha: quem tiver o link pode mudar tudo no app. Continuar?`)) return false;
  }
  const ok = await tentar(async () => {
    if (atual) await estado.backend.revogarConvite(atual.id);
    await estado.backend.criarConvite(novoToken(), { publicadorId: pubId, nome: pub.nome, papel: perfil });
  });
  if (ok) registrar({ area: 'links', acao: atual ? 'Gerou um link novo (o antigo parou)' : 'Gerou o link pessoal', alvo: pub.nome, detalhe: `perfil: ${PAPEIS[perfil]}` });
  return ok;
}

/** Muda o perfil de um link que já existe: vale para o link e para todos os aparelhos que já entraram por ele. */
export async function mudarPerfilDoLink(token, papel) {
  const cv = estado.convites.find((x) => x.id === token);
  if (!cv || !PAPEIS_LINK.includes(papel)) return;
  const antes = papelDoConvite(cv);
  if (antes === papel) return;
  const aparelhos = estado.usuarios.filter((u) => u.conviteId === token && u.papel !== 'removido');
  const outrosAdmins = estado.usuarios.filter((u) => u.papel === 'admin' && u.conviteId !== token);
  if (antes === 'admin' && !outrosAdmins.length) {
    toast('Este link é o único acesso de Administrador. Nomeie outro antes de mudar.', 'erro');
    return renderAba();
  }
  const aviso = papel === 'admin' ? '\n\nAtenção: quem tiver o link poderá mudar tudo no app, sem senha.' : '';
  if (!confirm(`Mudar o link de ${cv.nome} de ${PAPEIS[antes]} para ${PAPEIS[papel]}? Vale também para os ${aparelhos.length} aparelho(s) que já entraram por ele.${aviso}`)) return renderAba();
  const ok = await tentar(async () => {
    await estado.backend.atualizarConvite(token, { papel });
    for (const u of aparelhos) await estado.backend.atualizarUsuario(u.id, { papel });
  }, 'Perfil do link alterado.');
  if (ok) registrar({ area: 'links', acao: 'Mudou o perfil do link pessoal', alvo: cv.nome, detalhe: `${PAPEIS[antes]} → ${PAPEIS[papel]}` });
  renderAba();
}

// v3.23: enquanto os links estão sendo gerados, um segundo toque no botão não faz nada.
// Antes, tocar duas vezes gerava tudo de novo e a mesma pessoa ficava com dois links.
let gerandoLinks = false;

export async function gerarTodosLinks() {
  if (gerandoLinks) return;
  gerandoLinks = true;
  const botao = document.querySelector('[data-acao="gerar-todos-links"]');
  if (botao) { botao.disabled = true; botao.textContent = 'Gerando links…'; }
  try {
    const comLink = new Set(estado.convites.map((cv) => cv.publicadorId));
    const semLink = estado.pubs.filter((p) => p.ativo !== false && !comLink.has(p.id));
    // Quem já entra com e-mail fica de fora, para não duplicar o acesso.
    const faltam = semLink.filter((p) => !contasDeEmailDo(p.id, estado.usuarios).length);
    let gerados = 0;
    for (const p of faltam) {
      // Confere de novo antes de cada um: se a pessoa ganhou link nesse meio tempo, pula.
      if (estado.convites.some((cv) => cv.publicadorId === p.id)) continue;
      if (!(await criarLinkPara(p.id, { pergunta: false }))) break;
      gerados += 1;
    }
    const pulados = semLink.length - faltam.length;
    toast(`${gerados} link(s) gerado(s).${pulados ? ` ${pulados} pessoa(s) que já entram com e-mail ficaram de fora.` : ''}`);
  } finally {
    gerandoLinks = false;
    renderAba(); // redesenha a tela (o botão volta ao normal)
  }
}

export const mensagemDoLink = (nome, url, papel = 'votante', codigo = '') =>
  mensagemDoAcesso({ nome, url, codigo, papel, rotuloPerfil: PAPEIS[papel] });

export async function copiarLink(token) {
  const url = urlDoLink(token);
  try { await navigator.clipboard.writeText(url); toast('Link copiado.'); } catch { prompt('Copie o link:', url); }
}

export async function copiarCodigo(token) {
  const cv = estado.convites.find((x) => x.id === token);
  if (!cv?.codigo) return;
  const codigo = formatarCodigo(cv.codigo);
  try { await navigator.clipboard.writeText(codigo); toast('Código copiado.'); } catch { prompt('Copie o código:', codigo); }
}

export function enviarLinkWhats(token) {
  const cv = estado.convites.find((x) => x.id === token);
  if (!cv) return;
  window.open(urlWhats(pubPorId(cv.publicadorId), mensagemDoLink(cv.nome, urlDoLink(token), papelDoConvite(cv), cv.codigo)), '_blank', 'noopener');
}

export async function revogarLink(token) {
  const cv = estado.convites.find((x) => x.id === token);
  if (!cv || !confirm(`Revogar o link de ${cv.nome}? Ele para de funcionar e os aparelhos que o usavam saem.`)) return;
  if (await tentar(() => estado.backend.revogarConvite(token), 'Link revogado.')) {
    registrar({ area: 'links', acao: 'Revogou o link pessoal', alvo: cv.nome });
    renderAba();
  }
}

/** "Ana, Beto (3 links)": cada nome uma vez só. */
function nomesDosLinks(links) {
  const total = new Map();
  for (const cv of links) total.set(cv.nome || 'sem nome', (total.get(cv.nome || 'sem nome') || 0) + 1);
  return [...total].map(([nome, n]) => (n > 1 ? `${nome} (${n} links)` : nome)).join(', ');
}

/** v3.33: cancela os links que sobraram de cadastros já excluídos. */
export const revogarLinksSoltos = (botao) => comBotaoTravado(botao, 'Cancelando…', async () => {
  if (semInternet()) return;
  // Relê tudo do banco na hora de apagar, para não usar uma lista antiga.
  const dados = await tentar(() => Promise.all([estado.backend.listarConvites(), estado.backend.listarPublicadores()]));
  if (!dados) return;
  const soltos = linksSemPublicador(...dados).filter((cv) => cv.id !== estado.perfil.conviteId);
  if (!soltos.length) return renderAba();
  if (!confirm(`Cancelar ${soltos.length} link(s) de cadastros excluídos: ${nomesDosLinks(soltos)}? Os aparelhos que os usavam saem do app.`)) return;
  let feitos = 0;
  await tentar(async () => {
    for (const cv of soltos) { await estado.backend.revogarConvite(cv.id); feitos += 1; }
  }, 'Links cancelados.');
  if (feitos) registrar({ area: 'links', acao: 'Cancelou links de cadastros excluídos', alvo: `${feitos} link(s)`, detalhe: nomesDosLinks(soltos.slice(0, feitos)) });
  renderAba();
});

/* ------------------------------------------------------------ meu código (qualquer pessoa que entrou por link) */

/** v3.25: mostra à própria pessoa o código dela, para anotar e usar em outro celular. */
export async function mostrarMeuCodigo() {
  const token = estado.perfil?.conviteId;
  if (!token) return;
  let codigo = null;
  try { codigo = (await estado.backend.getConvite(token))?.codigo || null; } catch (e) { console.warn('meu código', e); }
  abrirModal(`
    <h2 class="text-lg font-bold mb-2">🔑 Meu código de acesso</h2>
    ${codigo ? `
      <p class="text-slate-700 mb-3">Use este código para entrar no TPMobile em outro celular, ou se o app pedir para entrar de novo:</p>
      <p class="codigo-grande mb-3">${esc(formatarCodigo(codigo))}</p>
      <p class="text-sm text-slate-600 mb-4">Anote num lugar seguro e não passe para ninguém: quem tiver o código entra como você.</p>`
    : '<p class="text-slate-700 mb-4">O seu código ainda não foi criado. Peça ao administrador.</p>'}
    <div class="text-right"><button class="bg-blue-600 text-white rounded-lg px-4 py-2 font-semibold" data-acao="fechar-modal">Fechar</button></div>`);
}
