// Votos feitos SEM internet (v3.23).
//
// Sem internet, o Firebase guarda o voto no aparelho e envia quando a conexão volta. Mas, se a votação
// fechar antes disso, o servidor recusa o voto e, até a v3.22, ninguém ficava sabendo.
// Agora o app anota no aparelho cada voto que ficou pendente e, quando a internet volta (ou na próxima
// vez que o app abre), confere no servidor se ele chegou. Se não chegou, avisa a pessoa.

const CHAVE = 'tpmobile.votosPendentes';

/** Lê a lista de votos pendentes guardada no aparelho (localStorage). */
export function lerPendentes(armazem = globalThis.localStorage) {
  try {
    const lista = JSON.parse(armazem?.getItem(CHAVE) || '[]');
    return Array.isArray(lista) ? lista : [];
  } catch {
    return []; // janela anônima ou dado estragado: segue sem lista
  }
}

function gravarPendentes(lista, armazem = globalThis.localStorage) {
  try {
    if (lista.length) armazem?.setItem(CHAVE, JSON.stringify(lista));
    else armazem?.removeItem(CHAVE);
  } catch { /* sem armazenamento: só não guarda */ }
}

/** Anota um voto que ficou guardado no aparelho. Um por enquete e pessoa (o mais novo substitui). */
export function anotarPendente({ enqueteId, pubId, titulo, disponibilidade }, armazem) {
  const lista = lerPendentes(armazem).filter((p) => !(p.enqueteId === enqueteId && p.pubId === pubId));
  lista.push({ enqueteId, pubId, titulo: titulo || '', disponibilidade, quando: new Date().toISOString() });
  gravarPendentes(lista, armazem);
}

/** Tira um voto da lista (chegou, ou a pessoa já foi avisada). */
export function tirarPendente(enqueteId, pubId, armazem) {
  gravarPendentes(lerPendentes(armazem).filter((p) => !(p.enqueteId === enqueteId && p.pubId === pubId)), armazem);
}

/** Mesma marcação de horários? (a ordem dentro de cada ponto não importa) */
export function mesmaDisponibilidade(a, b) {
  const norm = (d) => JSON.stringify(Object.keys(d || {}).sort().map((ponto) => [ponto, [...(d[ponto] || [])].sort()]));
  return norm(a) === norm(b);
}

/**
 * Confere no servidor os votos pendentes. Devolve os que NÃO chegaram (para avisar a pessoa).
 * @param {object} backend  precisa de esperarEnvios() e getVoto(enqueteId, pubId)
 */
export async function conferirPendentes(backend, armazem) {
  const lista = lerPendentes(armazem);
  if (!lista.length) return [];
  // Espera o servidor responder a tudo que estava guardado. Um voto recusado é desfeito no aparelho,
  // então depois disso a leitura mostra o que está mesmo no servidor.
  await backend.esperarEnvios();
  const perdidos = [];
  for (const p of lista) {
    const voto = await backend.getVoto(p.enqueteId, p.pubId);
    if (!voto || !mesmaDisponibilidade(voto.disponibilidade, p.disponibilidade)) perdidos.push(p);
    tirarPendente(p.enqueteId, p.pubId, armazem);
  }
  return perdidos;
}
