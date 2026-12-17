import { abrirTextoWhats, campoMudou, editorDe, excluirEnquete, mudarStatus, novoEditor, renderEditor, salvarEditor } from './enquetes.js';
import { arquivarEnquete } from './enquetes.js';
import { aceitarPrivacidade } from './dados.js';
import { resolverTroca, dispensarTroca, perguntarTroca } from './telaEscala.js';
import { pedirTroca, cancelarTroca, responderTroca } from './telaMinha.js';
import { abrirImportacao, previaImportacao, confirmarImportacao, baixarModeloImportacao, arquivoDeImportacao } from './publicadores.js';
import { filtrarAuditoria, abrirHistoricoEscala } from './telaAuditoria.js';
import { instalarApp } from './instalar.js';
import { copiarCodigo, copiarLink, criarLinkPara, mostrarMeuCodigo, enviarLinkWhats, gerarTodosLinks, mudarPerfilDoLink, revogarLink, revogarLinksSoltos } from './links.js';
import { $, SEM_ACESSO, erroAmigavel, estado, fecharModal, fonteGrande, gravarPref, proximoTema, pubPorId, rotuloFonte, rotuloTema, temaAtual, tentar, toast } from './nucleo.js';
import { excluirPublicador, formularioPublicador, salvarPublicadorForm } from './publicadores.js';
import { carregarBase, entrarComCodigo, iniciar, renderLogin } from './sessao.js';
import { ligarRegistroDeErros } from './erros.js';
import { apagarErros } from './telaErros.js';
import { abrirMenu, fecharMenu, renderAba, renderApp } from './shell.js';
import { baixarRelatorioExcel } from './telaRelatorio.js';
import { atualizarResumoCelula, desenharEscala, editarCelula, enviarEscala, exportarExcel, gerarEscalaAcao, gravarCelula, imprimir, publicarEscala } from './telaEscala.js';
import { excluirRegistroUsuario, reativarUsuario, removerAcesso, salvarUsuario } from './usuarios.js';
import { alternarPontoVoto, alternarVoto, copiarPonto, votoPorPonto, votoSimples, marcarPonto, renderAreaVoto, salvarVoto, usarCostume } from './votar.js';
import { abrirLembreteGrupo, avisarQuemFalta, lembrar, votarPor } from './votos.js';
import { abrirAvisos, ativarAvisos, desativarAvisos, dispensarFaixa } from './telaNotificacoes.js';
import { abrirNovidade, salvarNovidade, excluirNovidade, verFotoNovidade, tirarFotoNovidade } from './telaInicio.js';
import { abrirPrivacidade, baixarBackup, confirmarRestauracao, limparDadosAntigos } from './dados.js';
import { normalizarPapel } from './data.js';
import { filtrarLinhas } from './busca.js';
import { baixarICS } from './telaMinha.js';
import { abrirVideo, abrirVideosAjuda } from './videos.js';
import {
  renderPontos, nomeDoPontoMudou, pontoAtivoMudou, adicionarPonto, moverPonto, removerPonto, desfazerPontos, salvarPontos,
} from './telaPontos.js';

/* ============================================================ eventos */

const acoes = {
  aba: (el) => { estado.aba = el.dataset.id; estado.ed = null; estado.pontosEd = null; renderApp(); },
  menu: () => (estado.menuAberto ? fecharMenu() : abrirMenu()),
  'fechar-menu': fecharMenu,
  privacidade: () => { fecharMenu(); abrirPrivacidade(); },
  'abrir-avisos': () => { fecharMenu(); abrirAvisos(); },
  'ativar-avisos': ativarAvisos,
  'desativar-avisos': desativarAvisos,
  'dispensar-avisos': dispensarFaixa,
  'avisar-quem-falta': avisarQuemFalta,
  backup: baixarBackup,
  'limpar-antigos': limparDadosAntigos,
  'fechar-menu-fundo': (el, e) => { if (e.target === el) fecharMenu(); },
  sair: () => {
    if (estado.perfil?.conviteId && !confirm('Se sair, você vai precisar do seu link ou do seu código (Menu > Meu código de acesso) para entrar de novo. Sair mesmo?')) return;
    estado.backend.sair();
  },
  fonte: () => {
    const grande = !fonteGrande();
    document.documentElement.classList.toggle('fonte-grande', grande);
    gravarPref('fonte', grande ? 'grande' : 'normal');
    document.querySelectorAll('[data-acao=fonte]').forEach((b) => { b.textContent = rotuloFonte(); });
  },
  // v3.26: troca o tema na ordem claro -> escuro -> automático.
  tema: () => {
    const novo = proximoTema(temaAtual());
    gravarPref('tema', novo);
    window.__aplicarTema?.(novo);
    document.querySelectorAll('[data-acao=tema]').forEach((b) => { b.textContent = rotuloTema(novo); });
    toast(novo === 'auto' ? 'Tema automático: segue o tema do seu celular.' : `Tema ${novo}.`);
  },
  'entrar-demo': (el) => estado.backend.entrarDemo(el.dataset.id),
  'reiniciar-demo': () => { if (confirm('Voltar aos dados de exemplo?')) { estado.backend.reiniciarDemo(); location.reload(); } },
  'modo-login': (el) => renderLogin(el.dataset.id),
  instalar: () => { fecharMenu(); instalarApp(); },
  'previa-login': () => { estado.previaLogin = true; renderLogin('codigo'); },
  'sair-previa': () => { estado.previaLogin = false; renderLogin(); },
  'esqueci-senha': async () => {
    const email = $('#lg-email').value.trim();
    if (!email) return toast('Digite o seu e-mail no campo acima.', 'erro');
    await tentar(() => estado.backend.resetSenha(email), 'Se o e-mail existir, enviamos o link para redefinir a senha.');
  },
  'atualizar-perfil': async () => {
    const perfil = await estado.backend.getUsuario(estado.perfil.uid);
    estado.perfil = { ...perfil, papel: normalizarPapel(perfil.papel), uid: estado.perfil.uid };
    if (!SEM_ACESSO.includes(perfil.papel)) await carregarBase();
    renderApp();
  },
  'fechar-modal': fecharModal,
  'fechar-modal-fundo': (el, e) => { if (e.target === el) fecharModal(); },

  'escolher-enquete': (el) => { estado.enqueteId = el.value; estado.ponto = null; renderAba(); },
  'escolher-ponto': (el) => { estado.ponto = el.dataset.id; desenharEscala(); },

  'alternar-voto': alternarVoto,
  'marcar-tudo': (el) => marcarPonto(el.dataset.ponto, true),
  'limpar-ponto': (el) => marcarPonto(el.dataset.ponto, false),
  'salvar-voto': salvarVoto,
  'usar-costume': usarCostume,
  'guardar-costume': (el) => { estado.voto.guardarPadrao = el.checked; },
  'lembrar': (el) => lembrar(el.dataset.id),
  'lembrar-grupo': () => abrirLembreteGrupo(),
  'abrir-whats-texto': () => window.open(`https://wa.me/?text=${encodeURIComponent($('#texto-whats').value)}`, '_blank', 'noopener'),
  'alternar-ponto-voto': (el) => alternarPontoVoto(el.dataset.ponto),
  'voto-por-ponto': votoPorPonto,
  'voto-simples': votoSimples,
  'copiar-ponto': (el) => copiarPonto(el.dataset.ponto),
  'filtro-ponto': (el) => { estado.voto.filtro = el.dataset.ponto; gravarPref('filtro-ponto', estado.voto.filtro); renderAreaVoto(); },
  'votar-por': (el) => votarPor(el.dataset.id),

  'novo-publicador': () => formularioPublicador(null),
  'editar-publicador': (el) => formularioPublicador(el.dataset.id),
  'excluir-publicador': (el) => excluirPublicador(el.dataset.id),

  'nova-enquete': () => { estado.ed = novoEditor(); renderAba(); },
  'ir-nova-enquete': () => { estado.aba = 'enquetes'; estado.ed = novoEditor(); renderApp(); },
  'nova-novidade': () => abrirNovidade(),
  'editar-novidade': (el) => abrirNovidade(el.dataset.id),
  'salvar-novidade': (el) => salvarNovidade(el.dataset.id),
  'excluir-novidade': (el) => excluirNovidade(el.dataset.id),
  'ver-foto-novidade': (el) => verFotoNovidade(el.dataset.id),
  'tirar-foto-novidade': () => tirarFotoNovidade(),
  'arquivar-enquete': (el) => arquivarEnquete(el.dataset.id, true),
  'desarquivar-enquete': (el) => arquivarEnquete(el.dataset.id, false),
  'mostrar-arquivadas': () => { estado.verArquivadas = !estado.verArquivadas; renderAba(); },

  'aceitar-privacidade': aceitarPrivacidade,

  'resolver-troca': (el) => resolverTroca(el.dataset.id, el.dataset.sub),
  'dispensar-troca': (el) => dispensarTroca(el.dataset.id),
  'perguntar-troca': (el) => perguntarTroca(el.dataset.id),
  'pedir-troca': (el) => pedirTroca(el),
  'cancelar-troca': (el) => cancelarTroca(el),
  'responder-troca': (el) => responderTroca(el),

  'importar-publicadores': abrirImportacao,
  'previa-importacao': previaImportacao,
  'confirmar-importacao': confirmarImportacao,
  'baixar-modelo-importacao': baixarModeloImportacao,

  'ponto-adicionar': adicionarPonto,
  'ponto-subir': (el) => moverPonto(Number(el.dataset.id), -1),
  'ponto-descer': (el) => moverPonto(Number(el.dataset.id), 1),
  'ponto-remover': (el) => removerPonto(Number(el.dataset.id)),
  'pontos-desfazer': desfazerPontos,
  'pontos-salvar': salvarPontos,
  'editar-enquete': (el) => { estado.ed = editorDe(estado.enquetes.find((e) => e.id === el.dataset.id)); renderAba(); },
  'duplicar-enquete': (el) => { estado.ed = editorDe(estado.enquetes.find((e) => e.id === el.dataset.id), true); renderAba(); },
  'cancelar-editor': () => { estado.ed = null; renderAba(); },
  'salvar-enquete': (el) => salvarEditor(el.dataset.id),
  'abrir-votacao': (el) => mudarStatus(el.dataset.id, 'aberta', 'Votação aberta.'),
  'encerrar-votacao': (el) => mudarStatus(el.dataset.id, 'fechada', 'Votação encerrada.'),
  'excluir-enquete': (el) => excluirEnquete(el.dataset.id),
  'ver-votos': (el) => { estado.enqueteId = el.dataset.id; estado.aba = 'votos'; renderApp(); },
  'montar-escala': (el) => { estado.enqueteId = el.dataset.id; estado.ponto = null; estado.aba = 'escala'; renderApp(); },
  'texto-whats': (el) => abrirTextoWhats(el.dataset.id),
  'copiar-whats': async () => {
    const texto = $('#texto-whats');
    try { await navigator.clipboard.writeText(texto.value); toast('Texto copiado.'); } catch { texto.select(); toast('Selecione e copie o texto.'); }
  },
  'add-bloqueio': () => {
    const data = $('#bl-dia').value;
    const turno = $('#bl-turno').value;
    if (!data || !turno) return toast('Escolha o dia e o horário.', 'erro');
    estado.ed.bloqueios.push({ data, turno, ponto: $('#bl-ponto').value, motivo: $('#bl-motivo').value.trim() });
    renderEditor();
  },
  'del-bloqueio': (el) => { estado.ed.bloqueios.splice(Number(el.dataset.id), 1); renderEditor(); },

  'baixar-ics': baixarICS,
  'gerar-escala': gerarEscalaAcao,
  'publicar-escala': () => publicarEscala(true),
  'despublicar-escala': () => publicarEscala(false),
  imprimir: () => imprimir(false),
  'imprimir-todos': () => imprimir(true),
  'exportar-excel': exportarExcel,
  'enviar-imagem': () => enviarEscala('imagem'),
  'enviar-imagens-todos': () => enviarEscala('imagens'),
  'enviar-pdf': () => enviarEscala('pdf'),
  'editar-celula': (el) => editarCelula(el.dataset.ponto, el.dataset.data, el.dataset.turno),
  'limpar-celula': () => gravarCelula([]),
  'salvar-celula': () => {
    const pessoas = [...document.querySelectorAll('#modal input[name=celula]:checked')]
      .map((i) => pubPorId(i.value)).filter(Boolean).map((p) => ({ id: p.id, nome: p.nome }));
    gravarCelula(pessoas);
  },

  'salvar-usuario': (el) => salvarUsuario(el.dataset.id),
  'remover-usuario': (el) => removerAcesso(el.dataset.id),
  'reativar-usuario': (el) => reativarUsuario(el.dataset.id),
  'excluir-usuario': (el) => excluirRegistroUsuario(el.dataset.id),

  'gerar-link': async (el) => { if (await criarLinkPara(el.dataset.id)) renderAba(); },
  'gerar-todos-links': gerarTodosLinks,
  'copiar-link': (el) => copiarLink(el.dataset.id),
  'copiar-codigo': (el) => copiarCodigo(el.dataset.id),
  'apagar-erros': () => apagarErros(),
  'meu-codigo': () => { fecharMenu(); mostrarMeuCodigo(); },
  'whats-link': (el) => enviarLinkWhats(el.dataset.id),
  'atualizar-tela': () => { const f = document.getElementById('faixa-guardados'); if (f) f.hidden = true; renderAba(); },
  'hoje-dia': (el) => { estado.hojeDia = el.dataset.id; renderAba(); },
  'relatorio-mes': (el) => { estado.relatorioMes = el.value; renderAba(); },
  'relatorio-excel': () => baixarRelatorioExcel(),
  'confirmar-restauracao': () => confirmarRestauracao(),
  'ver-video': (el) => abrirVideo(el.dataset.id),
  'videos-ajuda': () => { fecharMenu(); abrirVideosAjuda(estado.perfil?.papel); },
  'revogar-link': (el) => revogarLink(el.dataset.id),
  'revogar-links-soltos': revogarLinksSoltos,
  'perfil-link': (el) => mudarPerfilDoLink(el.dataset.id, el.value),
  'testar-link': async (el) => { await estado.backend.resgatarConvite(el.dataset.id); estado.aba = null; },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-acao]');
  if (!el || el.tagName === 'SELECT') return;
  acoes[el.dataset.acao]?.(el, e);
});

/* Histórico da escala: carrega só quando a pessoa abre a seção ("toggle" não sobe, por isso o "true"). */
document.addEventListener('toggle', (e) => {
  const el = e.target;
  if (el.matches?.('details[data-historico]') && el.open) abrirHistoricoEscala(el.dataset.historico, el.querySelector('#historico-escala'));
}, true);

/* Internet fraca: mostra ou esconde o aviso de "Sem internet" quando a conexão cai ou volta. */
function atualizarFaixaOffline() {
  const faixa = document.getElementById('faixa-offline');
  if (faixa) faixa.hidden = navigator.onLine;
  if (navigator.onLine && faixa && estado.estavaOffline) toast('A internet voltou.');
  estado.estavaOffline = !navigator.onLine;
}
window.addEventListener('online', atualizarFaixaOffline);
window.addEventListener('offline', atualizarFaixaOffline);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'ponto-novo') { e.preventDefault(); adicionarPonto(); return; }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('td.celula-editavel')) {
    e.preventDefault();
    e.target.click();
  }
  if (e.key === 'Escape') { if ($('#modal').innerHTML) fecharModal(); else fecharMenu(); }
});

document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.matches('select[data-acao]')) acoes[el.dataset.acao]?.(el, e);
  else if (el.matches('[data-ponto-ativo]')) pontoAtivoMudou(el);
  else if (el.matches('[data-importar-arquivo]')) arquivoDeImportacao(el);
  else if (el.matches('select[data-aud-filtro]')) filtrarAuditoria();
  else if (el.matches('[data-ponto-nome]')) renderPontos(); // ao sair do campo, mostra "Antes: ..." e libera o Salvar
  else if (el.name === 'celula') atualizarResumoCelula();
  else if (el.name === 'pb-onde') document.querySelectorAll('input[name=pb-ponto]').forEach((i) => { i.disabled = el.value !== 'alguns'; });
  else if (el.dataset.campo) campoMudou(el);
});

document.addEventListener('input', (e) => {
  if (e.target.matches('[data-busca-campo]')) filtrarLinhas(e.target);
  else if (e.target.matches('[data-ponto-nome]')) nomeDoPontoMudou(e.target);
  else if (e.target.matches('[data-aud-filtro]')) filtrarAuditoria();
  else if (e.target.dataset.campo) campoMudou(e.target, true);
});

document.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;

  if (form.id === 'form-publicador') return salvarPublicadorForm(form);

  // v3.25: entrar com o código pessoal (ou com o link colado no mesmo campo).
  if (form.id === 'form-codigo') return entrarComCodigo();

  if (form.id === 'form-login') {
    const erro = $('#lg-erro');
    erro.classList.add('hidden');
    if (estado.backend.modo === 'demo') {
      erro.textContent = 'Modo demonstração: o login por e-mail só funciona depois de configurar o Firebase.';
      erro.classList.remove('hidden');
      return;
    }
    try {
      await estado.backend.login($('#lg-email').value.trim(), $('#lg-senha').value);
    } catch (err) {
      erro.textContent = erroAmigavel(err);
      erro.classList.remove('hidden');
    }
  }
});

// v3.29: registra os erros que acontecem nos aparelhos (Menu > Erros recentes).
ligarRegistroDeErros();
iniciar();
