// Mural de novidades da tela Início: avisos escritos pelos servos ministeriais e administradores.
// Ex.: "Carrinho do Atacadão suspenso neste sábado". Cada novidade pode ter um "válido até":
// depois dessa data ela some sozinha do mural (continua no banco até alguém apagar).
// Funções puras, testadas em tests/novidades.test.mjs.

export const LIMITES_NOVIDADE = { titulo: 80, texto: 600, pdf: 500 };

/* Foto da novidade: o celular diminui a foto antes de enviar e ela fica em novidadesFotos/{id}
   (um registro separado, para o mural não carregar as fotos de uma vez).
   O Firestore aceita até 1 MB por registro; as regras recusam mais de FOTO_MAX letras de base64. */
export const FOTO_MAX = 700000;
export const FOTO_LADO = 1280;

/** Link do PDF: só do Google Drive ou Google Docs, começando com https. */
export const linkPdfValido = (url) => /^https:\/\/(drive|docs)\.google\.com\/\S+$/.test(String(url || '').trim());

/** Novo tamanho da foto: o lado maior fica com no máximo `max` pixels (sem aumentar foto pequena). */
export function medidasReduzidas(largura, altura, max = FOTO_LADO) {
  const fator = Math.min(1, max / Math.max(largura, altura));
  return { largura: Math.round(largura * fator), altura: Math.round(altura * fator) };
}
export const MAX_NO_MURAL = 5;

/** Novidades que aparecem hoje: sem data de fim ou com "válido até" hoje ou depois; mais novas primeiro. */
export function novidadesVisiveis(lista, hojeISO) {
  return (lista || [])
    .filter((n) => !n.ate || n.ate >= hojeISO)
    .sort((a, b) => String(b.criadoISO || '').localeCompare(String(a.criadoISO || '')))
    .slice(0, MAX_NO_MURAL);
}

/** Quantas a pessoa ainda não viu neste aparelho (mais novas que a última visita ao Início). */
export const naoLidas = (visiveis, ultimaVistaISO) =>
  visiveis.filter((n) => !ultimaVistaISO || String(n.criadoISO || '') > ultimaVistaISO).length;

/** Confere o formulário. Devolve a mensagem de erro, ou '' se estiver tudo certo. */
export function validarNovidade({ titulo, texto, ate, pdf }, hojeISO) {
  if (!String(titulo || '').trim()) return 'Escreva um título.';
  if (titulo.trim().length > LIMITES_NOVIDADE.titulo) return `O título pode ter até ${LIMITES_NOVIDADE.titulo} letras.`;
  if (String(texto || '').length > LIMITES_NOVIDADE.texto) return `O texto pode ter até ${LIMITES_NOVIDADE.texto} letras.`;
  if (ate && ate < hojeISO) return 'A data "mostrar até" já passou.';
  if (pdf && (String(pdf).length > LIMITES_NOVIDADE.pdf || !linkPdfValido(pdf))) return 'O link do PDF precisa ser do Google Drive (começando com https://drive.google.com/ ou https://docs.google.com/).';
  return '';
}

/** Aviso no celular de uma novidade nova (vai para todos). */
export function avisoNovidade({ titulo, texto }) {
  return {
    tipo: 'novidade',
    titulo: `📢 ${titulo}`.slice(0, 80),
    corpo: (texto || 'Toque para ver no mural do app.').slice(0, 300),
    url: '?aba=inicio',
    para: { todos: true },
  };
}
