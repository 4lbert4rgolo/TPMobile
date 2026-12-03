// Tema claro / escuro (v3.26).
//
// Roda ANTES de a página ser desenhada (está no <head> do index.html), para o app não piscar branco
// quando abre no tema escuro. Fica num arquivo separado, e não dentro do index.html, porque a política
// de segurança (CSP) só deixa rodar scripts vindos de arquivos do próprio site.
//
// Preferência guardada no aparelho (mesma chave das outras preferências do app: "tp:pref:tema"):
//   "claro" (padrão)  |  "escuro"  |  "auto" (segue o tema do celular ou do computador)
// O tema escuro é a classe "tema-escuro" no <html>; as cores estão no fim do css/app.css.
(function () {
  var pref = null;
  try { pref = localStorage.getItem('tp:pref:tema'); } catch (e) { /* sem armazenamento: fica claro */ }
  var escuroNoAparelho = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function aplicar() {
    var escuro = pref === 'escuro' || (pref === 'auto' && !!(escuroNoAparelho && escuroNoAparelho.matches));
    document.documentElement.classList.toggle('tema-escuro', escuro);
    // Cor da barra do navegador / do celular acompanha o tema.
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', escuro ? '#0b2a25' : '#0f7a68');
  }

  aplicar();

  // No modo "auto", se o celular trocar de tema com o app aberto, o app troca junto.
  if (escuroNoAparelho) {
    var aoMudar = function () { if (pref === 'auto') aplicar(); };
    if (escuroNoAparelho.addEventListener) escuroNoAparelho.addEventListener('change', aoMudar);
    else if (escuroNoAparelho.addListener) escuroNoAparelho.addListener(aoMudar); // Safari antigo
  }

  // O app (js/app.js) chama isto quando a pessoa escolhe outro tema no menu.
  window.__aplicarTema = function (novo) { pref = novo; aplicar(); };
})();
