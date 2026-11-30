// Avisos enquanto o app abre, para não ficar "Carregando…" sem explicação.
// Fica num arquivo separado (e não dentro do index.html) por causa da política de segurança (CSP),
// que só deixa rodar scripts vindos de arquivos do próprio site.
//
//  - Demorando (internet fraca): depois de 8 s mostra "Conexão lenta" e continua tentando abrir.
//    Quando o app termina de abrir, ele mesmo troca esse aviso pela tela normal.
//  - Erro de verdade (o código do app não carregou): mostra "Não foi possível abrir" com "Tentar de novo".
//  - Sem internet: diz isso, em vez de pedir Ctrl+F5.
// O botão "Tentar de novo" recarrega a página (no celular não existe Ctrl+F5).
(function () {
  var computador = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  function mostrar(icone, titulo, texto, comBotao) {
    var app = document.getElementById('app');
    // Só troca enquanto ainda está carregando (ou mostrando um destes avisos): nunca por cima do app aberto.
    if (!app || !(app.querySelector('[data-carregando]') || app.querySelector('[data-aviso-abertura]'))) return;
    app.innerHTML = '<div data-aviso-abertura style="max-width:28rem;margin:3rem auto;padding:1.5rem;background:#fff;border:1px solid #e2e8f0;border-radius:1rem;font-family:Inter,sans-serif;line-height:1.5;text-align:center">'
      + '<p style="font-size:2rem;margin:0" aria-hidden="true">' + icone + '</p>'
      + '<h1 style="font-size:1.1rem;font-weight:700;margin:.25rem 0 .5rem">' + titulo + '</h1>'
      + '<p style="margin:0;color:#334155">' + texto + '</p>'
      + (comBotao ? '<button id="tentar-de-novo" style="margin-top:1rem;background:#0f7a68;color:#fff;border:0;border-radius:.6rem;padding:.6rem 1.2rem;font-size:1rem;cursor:pointer">Tentar de novo</button>' : '')
      + '</div>';
    var b = document.getElementById('tentar-de-novo');
    if (b) b.addEventListener('click', function () { location.reload(); });
  }

  function semInternet() {
    mostrar('📶', 'Sem internet', 'Conecte-se à internet e toque em Tentar de novo. Depois da primeira vez, o app abre mesmo com a internet fraca.', true);
  }

  function erro() {
    if (navigator.onLine === false) return semInternet();
    mostrar('⚠️', 'Não foi possível abrir o app',
      'Toque em Tentar de novo.' + (computador ? ' Se continuar assim, aperte F12, abra a aba Console e envie a mensagem em vermelho.' : ' Se continuar, feche o app e abra de novo.'),
      true);
  }

  if (location.protocol === 'file:') {
    mostrar('📁', 'Abra pelo endereço do site, não pelo arquivo',
      'Este app não funciona abrindo o index.html direto do computador (endereço começando com file://), porque o navegador bloqueia os scripts. '
      + 'Rode <b>npm install</b> uma vez e depois <b>npm run serve</b>, e abra http://localhost:8080, ou, no Laragon, coloque a pasta do projeto em C:\\laragon\\www e abra http://tpmobile.test, ou use o endereço publicado no Firebase.', false);
    return;
  }

  // O código do app (js/app.js e o que ele importa) não carregou: erro de verdade.
  document.addEventListener('DOMContentLoaded', function () {
    var modulo = document.querySelector('script[type="module"][src$="app.js"]');
    if (modulo) modulo.addEventListener('error', erro);
  });

  // Demorando: avisa que a conexão está lenta, mas continua tentando.
  setTimeout(function () {
    if (navigator.onLine === false) return semInternet();
    mostrar('⏳', 'A conexão está lenta', 'O app ainda está abrindo. Aguarde mais um pouco ou toque em Tentar de novo.', true);
  }, 8000);
})();
