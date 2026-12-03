// Restaurar dados a partir de um backup (só o administrador).
// Aceita os dois tipos de backup do TPMobile:
//  - "Baixar backup" do app (Menu > Privacidade e dados): publicadores, config, costumes, enquetes[{enquete, votos, escala}], usuarios;
//  - backup automático do Google Drive (Apps Script): { tipo: 'backup-automatico', colecoes: {...} }.
// Funções puras (sem tela e sem banco), testadas em tests/restaurar.test.mjs.
//
// A restauração NUNCA apaga o que existe hoje: ela grava por cima os registros que estão no backup
// (com o mesmo id) e cria os que faltam. Contas de acesso não são criadas (dependem de login):
// só o perfil, o nome e o publicador ligado das contas que já existem.

/** Partes que podem ser restauradas, na ordem em que aparecem na tela. */
export const PARTES = [
  ['publicadores', 'Publicadores'],
  ['config', 'Pontos e horários padrão'],
  ['costumes', 'Horários de costume'],
  ['enquetes', 'Enquetes, com votos, escala e pedidos de troca'],
  ['usuarios', 'Perfis das contas que já existem'],
];

/**
 * Datas do Firestore vêm no arquivo como { seconds, nanoseconds } (backup do app) ou texto (backup do Drive).
 * Para gravar de volta, viram texto ISO; e os campos que o próprio app preenche (atualizadoEm) saem.
 */
export function limpar(valor) {
  if (Array.isArray(valor)) return valor.map(limpar);
  if (valor && typeof valor === 'object') {
    const seg = valor.seconds ?? valor._seconds;
    if (typeof seg === 'number' && Object.keys(valor).every((k) => ['seconds', 'nanoseconds', '_seconds', '_nanoseconds'].includes(k))) {
      return new Date(seg * 1000).toISOString();
    }
    const saida = {};
    for (const [k, v] of Object.entries(valor)) if (k !== '_subcolecoes') saida[k] = limpar(v);
    return saida;
  }
  return valor;
}

const semCampos = (obj, ...campos) => { const c = { ...obj }; for (const k of campos) delete c[k]; return c; };
const listaDe = (colecao) => Object.entries(colecao || {}).map(([id, d]) => ({ id, ...d }));

/**
 * Lê o conteúdo do arquivo e devolve sempre o mesmo formato:
 * { tipo, geradoEm, publicadores[], config|null, costumes[{publicadorId, padrao}], enquetes[{enquete, votos[], escala|null, trocas[]}], usuarios[] }
 * Lança erro com mensagem clara se não for um backup do TPMobile.
 */
export function normalizarBackup(dados) {
  if (!dados || dados.app !== 'TPMobile') throw new Error('Este arquivo não é um backup do TPMobile.');

  if (dados.colecoes) {
    const c = dados.colecoes;
    return {
      tipo: 'Backup automático do Google Drive',
      geradoEm: dados.geradoEm || '',
      publicadores: listaDe(c.publicadores).map(limpar),
      config: c.config?.geral ? limpar(c.config.geral) : null,
      costumes: listaDe(c.disponibilidadePadrao).filter((d) => d.padrao).map((d) => ({ publicadorId: d.publicadorId || d.id, padrao: limpar(d.padrao) })),
      enquetes: listaDe(c.enquetes).map((e) => ({
        enquete: limpar(e),
        votos: listaDe(e._subcolecoes?.votos).map((v) => limpar({ ...v, publicadorId: v.publicadorId || v.id })),
        escala: e._subcolecoes?.escala?.atual ? limpar(e._subcolecoes.escala.atual) : null,
        trocas: listaDe(e._subcolecoes?.trocas).map(limpar),
      })),
      usuarios: listaDe(c.usuarios).map(({ id, nome, email, papel, publicadorId }) => ({ id, nome, email, papel, publicadorId })),
    };
  }

  if (Array.isArray(dados.enquetes)) {
    return {
      tipo: 'Backup baixado pelo app',
      geradoEm: dados.geradoEm || '',
      publicadores: (dados.publicadores || []).map(limpar),
      config: dados.config ? limpar(dados.config) : null,
      costumes: (dados.costumes || []).filter((d) => d.padrao).map((d) => ({ publicadorId: d.publicadorId || d.id, padrao: limpar(d.padrao) })),
      enquetes: dados.enquetes.filter((x) => x?.enquete?.id).map((x) => ({
        enquete: limpar(x.enquete),
        votos: (x.votos || []).map((v) => limpar({ ...v, publicadorId: v.publicadorId || v.id })),
        escala: x.escala ? limpar(x.escala) : null,
        trocas: (x.trocas || []).map(limpar),
      })),
      usuarios: (dados.usuarios || []).map(({ id, nome, email, papel, publicadorId }) => ({ id, nome, email, papel, publicadorId })),
    };
  }

  throw new Error('Não reconheci o formato deste backup do TPMobile.');
}

const igual = (a, b) => JSON.stringify(ordenar(a)) === JSON.stringify(ordenar(b));
function ordenar(v) {
  if (Array.isArray(v)) return v.map(ordenar);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, ordenar(v[k])]));
  return v;
}

/**
 * Prévia: o que muda se restaurar, comparando com o que existe hoje.
 * @param {object} backup  resultado de normalizarBackup
 * @param {object} atual  { publicadores[], enquetes[], usuarios[] }
 * @param {string} meuUid  a conta de quem está restaurando (o perfil dela nunca muda)
 */
export function previaRestauracao(backup, atual, meuUid) {
  const pubsHoje = new Map(atual.publicadores.map((p) => [p.id, p]));
  const enqHoje = new Map(atual.enquetes.map((e) => [e.id, e]));
  const usuHoje = new Map(atual.usuarios.map((u) => [u.id, u]));
  const campos = (o) => semCampos(o, 'id', 'atualizadoEm', 'criadoEm');

  const publicadores = { novos: [], alterados: [], iguais: 0 };
  for (const p of backup.publicadores) {
    const hoje = pubsHoje.get(p.id);
    if (!hoje) publicadores.novos.push(p.nome);
    else if (!igual(campos(hoje), campos(p))) publicadores.alterados.push(p.nome);
    else publicadores.iguais += 1;
  }

  const enquetes = { novas: [], existentes: [], votos: 0, escalas: 0, trocas: 0 };
  for (const x of backup.enquetes) {
    (enqHoje.has(x.enquete.id) ? enquetes.existentes : enquetes.novas).push(x.enquete.titulo || x.enquete.id);
    enquetes.votos += x.votos.length;
    enquetes.escalas += x.escala ? 1 : 0;
    enquetes.trocas += x.trocas.length;
  }

  // Perfis: só contas que existem hoje, nunca a de quem está restaurando, e só o que mudou.
  // v3.23: o restaurar NUNCA aumenta o acesso de ninguém. Se alguém foi removido ou rebaixado depois do
  // backup, continua como está hoje (fica em "naoSobem", só para mostrar na prévia).
  const usuarios = { mudam: [], ignorados: 0, naoSobem: [] };
  for (const u of backup.usuarios) {
    const hoje = usuHoje.get(u.id);
    if (!hoje || u.id === meuUid || !u.papel) { usuarios.ignorados += 1; continue; }
    let para = u.papel;
    if (nivelDoPerfil(para) > nivelDoPerfil(hoje.papel)) {
      usuarios.naoSobem.push({ id: u.id, nome: hoje.nome || u.nome || '', hoje: hoje.papel, backup: u.papel });
      para = hoje.papel;
    }
    if (hoje.papel !== para || (hoje.nome || '') !== (u.nome || '') || (hoje.publicadorId || null) !== (u.publicadorId || null)) {
      usuarios.mudam.push({ id: u.id, nome: u.nome || hoje.nome || '', de: hoje.papel, para, publicadorId: u.publicadorId || null });
    }
  }

  return {
    publicadores,
    config: Boolean(backup.config),
    costumes: backup.costumes.length,
    enquetes,
    usuarios,
  };
}

/** Quanto acesso cada perfil dá (maior = mais acesso). Perfil desconhecido conta como nenhum. */
export function nivelDoPerfil(papel) {
  return { removido: 0, pendente: 1, votante: 2, servo: 3, admin: 4, anciao: 4 }[papel] ?? 0;
}

/** Perfil antigo "anciao" vale como administrador (v2.9). */
const perfilAtual = (papel) => (papel === 'anciao' ? 'admin' : papel);

/**
 * Grava o backup no banco, só nas partes escolhidas. Nunca apaga nada.
 * @param {object} backend  estado.backend (Firebase ou demonstração)
 * @param {object} backup  resultado de normalizarBackup
 * @param {Set<string>} partes  ids de PARTES
 * @param {object} previa  resultado de previaRestauracao (para saber quais perfis mudam)
 * @param {(feito: number, total: number) => void} [progresso]
 * @returns {Promise<{gravados: number}>}
 */
export async function aplicarRestauracao(backend, backup, partes, previa, progresso = () => {}) {
  const tarefas = [];
  if (partes.has('publicadores')) for (const p of backup.publicadores) tarefas.push(() => backend.salvarPublicador(p));
  if (partes.has('config') && backup.config) tarefas.push(() => backend.salvarConfig(semCampos(backup.config, 'id')));
  if (partes.has('costumes')) for (const c of backup.costumes) tarefas.push(() => backend.salvarPadrao(c.publicadorId, c.padrao));
  if (partes.has('enquetes')) {
    for (const x of backup.enquetes) {
      const id = x.enquete.id;
      tarefas.push(() => backend.salvarEnquete(x.enquete));
      for (const v of x.votos) tarefas.push(() => backend.salvarVoto(id, v.publicadorId, semCampos(v, 'id', 'publicadorId', 'atualizadoEm')));
      if (x.escala) tarefas.push(() => backend.salvarEscala(id, semCampos(x.escala, 'id', 'atualizadoEm')));
      for (const t of x.trocas) if (t.id) tarefas.push(() => backend.salvarTroca(id, t));
    }
  }
  if (partes.has('usuarios')) {
    for (const u of previa.usuarios.mudam) {
      tarefas.push(() => backend.atualizarUsuario(u.id, { papel: perfilAtual(u.para), nome: u.nome, publicadorId: u.publicadorId }));
    }
  }
  // Uma gravação de cada vez, em ordem: a enquete fica gravada antes dos votos e da escala dela.
  let feito = 0;
  for (const tarefa of tarefas) {
    await tarefa();
    feito += 1;
    progresso(feito, tarefas.length);
  }
  return { gravados: feito };
}
