/* Vídeos de ajuda: gravações curtas do app (modo demonstração, dados fictícios), guardadas em public/videos.
   Os vídeos NÃO entram na "gaveta" do service worker: só são baixados quando alguém toca para assistir. */
import { abrirModal, esc } from './nucleo.js';

/** Lista de vídeos. "para": quem vê ('todos', 'organizadores' = servo e admin, 'admin'). */
export const VIDEOS = [
  { id: 'como-votar', titulo: 'Como votar', duracao: '1min45', para: 'todos', resumo: 'Votar, ver a sua escala, guardar na agenda e pedir troca.' },
  { id: 'org-1-enquete', titulo: '1. Criar a enquete da semana', duracao: '1min09', para: 'organizadores', resumo: 'Datas, prazo, dias sem carrinho, reuniões e avisar no grupo.' },
  { id: 'org-2-votacao', titulo: '2. Acompanhar a votação', duracao: '45s', para: 'organizadores', resumo: 'Quem falta, lembrar e lançar votos por alguém.' },
  { id: 'org-3-escala', titulo: '3. Montar e publicar a escala', duracao: '51s', para: 'organizadores', resumo: 'Gerar, ajustar, publicar e enviar no grupo.' },
  { id: 'org-4-trocas', titulo: '4. Pedidos de troca', duracao: '35s', para: 'organizadores', resumo: 'Escolher quem entra no lugar de quem pediu.' },
  { id: 'org-5-cadastros', titulo: '5. Cadastros e acessos', duracao: '1min', para: 'admin', resumo: 'Publicadores, pontos, links, usuários, relatório e backup.' },
];

/** Vídeos que cada perfil vê (quem ainda não entrou vê só o "Como votar"). */
export function videosDoPerfil(papel) {
  return VIDEOS.filter((v) => v.para === 'todos'
    || (v.para === 'organizadores' && ['servo', 'admin'].includes(papel))
    || (v.para === 'admin' && papel === 'admin'));
}

export const enderecoVideo = (id) => `videos/${id}.mp4`;

/** Abre o vídeo numa janela com o player do próprio celular. */
export function abrirVideo(id) {
  const v = VIDEOS.find((x) => x.id === id);
  if (!v) return;
  // playsinline: no iPhone o vídeo toca dentro da janela (e a pessoa pode pôr em tela cheia).
  // preload="metadata": só baixa o vídeo quando a pessoa toca no play.
  abrirModal(`
    <div class="flex items-center justify-between mb-2">
      <h2 class="font-bold">${esc(v.titulo)}</h2>
      <button class="text-slate-500 text-xl leading-none" data-acao="fechar-modal" aria-label="Fechar">✕</button>
    </div>
    <video class="video-ajuda" src="${enderecoVideo(v.id)}" poster="videos/${v.id}.jpg" controls playsinline preload="metadata"></video>
    <p class="text-xs text-slate-500 mt-2">Os nomes do vídeo são de exemplo. Precisa de internet para assistir.</p>`, 'max-w-sm');
}

/** Lista dos vídeos do perfil (Menu > Vídeos de ajuda). */
export function abrirVideosAjuda(papel) {
  const lista = videosDoPerfil(papel).map((v) => `
    <button class="video-item" data-acao="ver-video" data-id="${v.id}">
      <img src="videos/${v.id}.jpg" alt="" loading="lazy">
      <span><strong>${esc(v.titulo)}</strong><small>${esc(v.duracao)} · ${esc(v.resumo)}</small></span>
    </button>`).join('');
  abrirModal(`
    <div class="flex items-center justify-between mb-3">
      <h2 class="font-bold">Vídeos de ajuda</h2>
      <button class="text-slate-500 text-xl leading-none" data-acao="fechar-modal" aria-label="Fechar">✕</button>
    </div>
    <div class="space-y-2">${lista}</div>`);
}
