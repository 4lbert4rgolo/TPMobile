// Camada de dados: o app só fala com este arquivo.
// Há dois "backends" com a mesma interface: Firebase (de verdade) e demonstração (localStorage).

import { papelDoConvite } from './acessos.js';
import { gerarCodigo } from './codigo.js';
import { toISO } from './escala.js';

// Versão do Firebase carregada no navegador (do servidor do Google, gstatic).
// v3.27: 10.14.1 -> 12.19.0; v3.28: 12.19.0 -> 13.4.0 (junto com o pedido #8 do Dependabot).
// É sempre a mesma versão do pacote "firebase" usado nos testes (package-lock.json).
// O teste tests/firebase-versao.test.mjs trava a publicação se as duas ficarem diferentes:
// quando o Dependabot atualizar o pacote, atualize aqui também.
export const FIREBASE_VERSAO = '13.4.0';

export const PAPEIS = {
  pendente: 'Aguardando aprovação',
  votante: 'Votante',
  servo: 'Servo Ministerial',
  admin: 'Administrador',
  removido: 'Acesso removido',
};

export const ORGANIZADORES = ['servo', 'admin'];

/**
 * O perfil "Ancião" deixou de existir: anciãos têm o mesmo acesso do administrador.
 * Cadastros antigos com papel "anciao" passam a valer como "admin" (e são gravados assim
 * na primeira vez que um administrador abre a tela de Usuários).
 */
export const normalizarPapel = (papel) => (papel === 'anciao' ? 'admin' : papel);

export const CONFIG_PADRAO = {
  pontos: ['Bairro Novo', 'Atacadão Novo Mix', 'Morada dos Canários e Sabiás'],
  turnos: ['06:00 às 08:00', '08:00 às 10:00', '10:00 às 12:00', '14:00 às 16:00', '16:00 às 18:00', '18:00 às 20:00'],
  // diaSemana: 0 = domingo ... 6 = sábado
  bloqueiosPadrao: [{ diaSemana: 4, turno: '18:00 às 20:00', motivo: 'Reunião de meio de semana' }],
};

export function configurado(cfg) {
  return Boolean(cfg && cfg.apiKey && cfg.appId);
}

/* ------------------------------------------------------------------ Firebase */

/**
 * Endereços de teste (computador do desenvolvedor): o App Check não tem reCAPTCHA para eles, então usa um
 * "token de depuração". Na primeira vez, o Console (F12) mostra o token; cadastre-o no Firebase
 * (App Check > Apps > ⋮ > Gerenciar tokens de depuração). Veja docs/SEGURANCA.md.
 */
export const ehEnderecoDeTeste = (host) => host === 'localhost' || host === '127.0.0.1' || host.endsWith('.test');

/**
 * Testes de ponta a ponta (tests-e2e): o robô define `self.__TP_EMULADOR__ = { host, projectId }` antes do app
 * abrir, e o app passa a falar com os emuladores do Firebase (login na porta 9099, banco na 8080), sem App Check.
 * Só vale em endereço de teste (localhost): no site oficial isso é ignorado.
 */
export const emuladorDoTeste = () => (ehEnderecoDeTeste(location.hostname) && self.__TP_EMULADOR__) || null;

export async function criarBackendFirebase(cfg, { chaveAppCheck = '' } = {}) {
  const emulador = emuladorDoTeste();
  if (emulador) { cfg = { ...cfg, projectId: emulador.projectId || cfg.projectId }; chaveAppCheck = ''; }
  const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSAO}/`;
  // Baixa os módulos ao mesmo tempo (o do App Check também, se houver chave), em vez de um depois do outro.
  const [{ initializeApp }, A, F, C] = await Promise.all([
    import(`${base}firebase-app.js`),
    import(`${base}firebase-auth.js`),
    import(`${base}firebase-firestore.js`),
    chaveAppCheck ? import(`${base}firebase-app-check.js`).catch((e) => { console.warn('App Check não carregou:', e); return null; }) : null,
  ]);

  const app = initializeApp(cfg);
  // App Check: prova para o Firebase que o pedido vem do app TPMobile de verdade (e não de um programa
  // feito para mexer no banco por fora). Usa o reCAPTCHA do Google Cloud Fraud Defense (antigo
  // reCAPTCHA Enterprise; o reCAPTCHA clássico foi descontinuado), invisível para o usuário.
  // Precisa vir ANTES de abrir o login e o banco. Sem chave, o app funciona como antes.
  if (chaveAppCheck && C) {
    try {
      if (ehEnderecoDeTeste(location.hostname)) self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
      C.initializeAppCheck(app, { provider: new C.ReCaptchaEnterpriseProvider(chaveAppCheck), isTokenAutoRefreshEnabled: true });
    } catch (e) {
      console.warn('App Check não iniciou:', e);
    }
  }
  const auth = A.getAuth(app);
  if (emulador) A.connectAuthEmulator(auth, `http://${emulador.host}:9099`, { disableWarnings: true });
  // Cache no aparelho: o que já foi aberto continua aparecendo com internet fraca ou sem internet,
  // e o que for gravado sem internet é enviado quando a conexão voltar. Se o navegador não deixar
  // (ex.: janela anônima), segue sem cache.
  let db;
  try {
    // No emulador, sem cache no aparelho: cada teste começa do zero.
    db = emulador
      ? F.initializeFirestore(app, {})
      : F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
  } catch (e) {
    console.warn('Sem cache no aparelho:', e);
    db = F.getFirestore(app);
  }
  if (emulador) F.connectFirestoreEmulator(db, emulador.host, 8080);

  const col = (...caminho) => F.collection(db, ...caminho);
  const ref = (...caminho) => F.doc(db, ...caminho);
  const comId = (d) => ({ id: d.id, ...d.data() });

  /*
   * Leitura rápida (usada só na abertura do app).
   * Normalmente o Firebase espera o servidor responder; com internet fraca ele demora uns 10 s
   * até desistir e usar os dados guardados no aparelho. Na abertura não dá para esperar tanto:
   * pergunta ao servidor e, se não responder em PRAZO_RAPIDO ms (ou estiver sem internet),
   * usa o que está guardado no aparelho e marca rapido.usouGuardado = true (aí o app avisa
   * e atualiza quando a conexão melhorar).
   */
  const PRAZO_RAPIDO = 3500;
  // soServidor: só vale resposta do servidor (para a atualização em segundo plano saber se chegou mesmo dado novo).
  const rapido = { ligado: false, usouGuardado: false, soServidor: false };
  async function correr(doServidor, doAparelho) {
    if (rapido.soServidor) return doServidor(true);
    if (!rapido.ligado) return doServidor(false);
    // Já ficou claro que a internet está fraca: não espera o servidor de novo, vai direto ao aparelho.
    if (rapido.usouGuardado) {
      try { return await doAparelho(); } catch (e) { /* não tem no aparelho: tenta o servidor abaixo */ }
    }
    const servidor = doServidor(true);
    servidor.catch(() => {}); // a resposta tardia (ou o erro) não pode virar erro solto
    try {
      const r = await Promise.race([servidor, new Promise((ok) => setTimeout(ok, PRAZO_RAPIDO, correr.PRAZO))]);
      if (r !== correr.PRAZO) return r;
    } catch (e) {
      // Sem internet ou servidor fora: tenta o que está no aparelho.
    }
    try {
      const guardado = await doAparelho();
      rapido.usouGuardado = true;
      return guardado;
    } catch (e) {
      return servidor; // nada guardado no aparelho: o jeito é esperar o servidor
    }
  }
  correr.PRAZO = Symbol('prazo');
  const obterDocs = (consulta) => correr((soServidor) => (soServidor ? F.getDocsFromServer(consulta) : F.getDocs(consulta)), () => F.getDocsFromCache(consulta));
  const obterDoc = (r) => correr((soServidor) => (soServidor ? F.getDocFromServer(r) : F.getDoc(r)), () => F.getDocFromCache(r));

  const lista = async (...caminho) => (await obterDocs(col(...caminho))).docs.map(comId);
  const um = async (...caminho) => {
    const d = await obterDoc(ref(...caminho));
    return d.exists() ? comId(d) : null;
  };
  const semId = ({ id, ...resto }) => resto;
  /** Sorteia um código que ainda não existe (a chance de repetir é mínima, mas confere mesmo assim). */
  async function codigoLivre() {
    for (let tentativa = 0; tentativa < 5; tentativa++) {
      const codigo = gerarCodigo();
      if (!(await F.getDoc(ref('codigos', codigo))).exists()) return codigo;
    }
    throw new Error('Não foi possível gerar um código novo. Tente de novo.');
  }
  // prazoEm: cópia do prazo como data do Firestore, só para as regras do servidor recusarem voto depois do prazo.
  // O app usa só "prazo" (texto); prazoEm é sempre recalculado ao gravar e nunca volta para a tela.
  const semPrazoEm = ({ prazoEm, ...resto }) => resto;
  const comPrazoEm = (dados) => {
    const { prazoEm, ...resto } = dados;
    const d = resto.prazo ? new Date(resto.prazo) : null;
    return { ...resto, prazoEm: d && !Number.isNaN(d.getTime()) ? F.Timestamp.fromDate(d) : null };
  };
  let nomeNovo = null;

  return {
    modo: 'firebase',
    rapido,

    onAuth(cb) {
      return A.onAuthStateChanged(auth, (u) =>
        cb(u ? { uid: u.uid, email: u.email, nome: u.displayName || nomeNovo || '', anonimo: u.isAnonymous } : null)
      );
    },
    usuarioAtual() {
      const u = auth.currentUser;
      return u ? { uid: u.uid, email: u.email, nome: u.displayName || nomeNovo || '', anonimo: u.isAnonymous } : null;
    },
    async login(email, senha) {
      await A.signInWithEmailAndPassword(auth, email, senha);
    },
    async registrar(nome, email, senha) {
      // O documento do usuário (papel "pendente") é criado pelo app logo após o login,
      // em um lugar só, para não haver duas gravações disputando o mesmo documento.
      nomeNovo = nome;
      const cred = await A.createUserWithEmailAndPassword(auth, email, senha);
      await A.updateProfile(cred.user, { displayName: nome });
    },
    async sair() {
      await A.signOut(auth);
    },
    async resetSenha(email) {
      await A.sendPasswordResetEmail(auth, email);
    },

    getUsuario: (uid) => um('usuarios', uid),
    async criarUsuarioPendente(uid, nome, email) {
      await F.setDoc(ref('usuarios', uid), { nome, email, papel: 'pendente', publicadorId: null, criadoEm: F.serverTimestamp() });
    },
    listarUsuarios: () => lista('usuarios'),
    atualizarUsuario: (uid, dados) => F.updateDoc(ref('usuarios', uid), dados),
    excluirUsuario: (uid) => F.deleteDoc(ref('usuarios', uid)),

    // Link pessoal: o código secreto do link é o próprio id do documento em "convites".
    // v3.25: cada convite também tem um código curto (campo "codigo"), e "codigos/{codigo}" aponta para o convite.
    listarConvites: () => lista('convites'),
    getConvite: (token) => um('convites', token),
    async criarConvite(token, dados) {
      const codigo = await codigoLivre();
      // writeBatch: grava o convite e o código juntos (ou nenhum dos dois, se algo falhar).
      const lote = F.writeBatch(db);
      lote.set(ref('convites', token), { ...dados, codigo, ativo: true, criadoEm: F.serverTimestamp() });
      lote.set(ref('codigos', codigo), { conviteId: token, criadoEm: F.serverTimestamp() });
      await lote.commit();
      return codigo;
    },
    /** Dá um código a um convite antigo (de antes da v3.25), que só tinha o link. */
    async criarCodigoPara(token) {
      const codigo = await codigoLivre();
      const lote = F.writeBatch(db);
      lote.update(ref('convites', token), { codigo });
      lote.set(ref('codigos', codigo), { conviteId: token, criadoEm: F.serverTimestamp() });
      await lote.commit();
      return codigo;
    },
    /** Descobre de qual convite é o código digitado. Entra anônimo antes, porque as regras exigem login para ler. */
    async conviteDoCodigo(codigo) {
      if (!auth.currentUser) await A.signInAnonymously(auth);
      const achado = await um('codigos', codigo);
      if (!achado?.conviteId) {
        const e = new Error('convite-invalido');
        e.code = 'app/convite-invalido';
        throw e;
      }
      return achado.conviteId;
    },
    atualizarConvite: (token, dados) => F.updateDoc(ref('convites', token), dados),
    async revogarConvite(token) {
      const convite = await um('convites', token);
      const q = F.query(col('usuarios'), F.where('conviteId', '==', token));
      for (const d of (await F.getDocs(q)).docs) await F.deleteDoc(d.ref);
      if (convite?.codigo) await F.deleteDoc(ref('codigos', convite.codigo)); // o código para junto com o link
      await F.deleteDoc(ref('convites', token));
    },
    async resgatarConvite(token) {
      let u = auth.currentUser;
      if (u && !u.isAnonymous) return { ignorado: true }; // já entrou com e-mail e senha
      if (!u) u = (await A.signInAnonymously(auth)).user;

      const convite = await um('convites', token);
      if (!convite || convite.ativo !== true) {
        const e = new Error('convite-invalido');
        e.code = 'app/convite-invalido';
        throw e;
      }

      const existente = await um('usuarios', u.uid);
      if (existente && existente.conviteId === token) return { uid: u.uid };
      if (existente) {
        // Este aparelho já estava ligado a outro link: começa uma sessão nova.
        await A.signOut(auth);
        u = (await A.signInAnonymously(auth)).user;
      }

      // O perfil vem do próprio link (escolhido por quem gerou). Links antigos valem como Votante.
      await F.setDoc(ref('usuarios', u.uid), {
        nome: convite.nome,
        email: null,
        papel: papelDoConvite(convite),
        publicadorId: convite.publicadorId,
        conviteId: token,
        criadoEm: F.serverTimestamp(),
      });
      return { uid: u.uid };
    },

    listarPublicadores: () => lista('publicadores'),
    getPublicador: (id) => um('publicadores', id),
    async salvarPublicador(p) {
      const id = p.id || F.doc(col('publicadores')).id;
      await F.setDoc(ref('publicadores', id), semId(p));
      return id;
    },
    async excluirPublicador(id) {
      await F.deleteDoc(ref('publicadores', id));
      // apaga também o "costume" do publicador, para não deixar dado órfão
      try { await F.deleteDoc(ref('disponibilidadePadrao', id)); } catch (e) { /* sem costume ou sem permissão */ }
    },

    async getConfig() {
      return (await um('config', 'geral')) || { ...CONFIG_PADRAO };
    },
    salvarConfig: (cfgGeral) => F.setDoc(ref('config', 'geral'), semId(cfgGeral)),

    async listarEnquetes({ somenteVisiveis = false } = {}) {
      const consulta = somenteVisiveis
        ? F.query(col('enquetes'), F.where('status', 'in', ['aberta', 'fechada', 'publicada']))
        : col('enquetes');
      const itens = (await obterDocs(consulta)).docs.map(comId).map(semPrazoEm);
      return itens.sort((a, b) => (b.inicio || '').localeCompare(a.inicio || ''));
    },
    async getEnquete(id) {
      const e = await um('enquetes', id);
      return e ? semPrazoEm(e) : null;
    },
    /** Busca a enquete direto no servidor (para conferir a situação antes de gravar por cima). */
    async getEnqueteDoServidor(id) {
      const d = await F.getDocFromServer(ref('enquetes', id));
      return d.exists() ? semPrazoEm(comId(d)) : null;
    },
    async salvarEnquete(e) {
      const id = e.id || F.doc(col('enquetes')).id;
      await F.setDoc(ref('enquetes', id), comPrazoEm(semId(e)));
      return id;
    },
    /**
     * Muda só alguns campos da enquete (status, arquivada...), sem regravar o resto.
     * Assim uma tela aberta há muito tempo não desfaz o que outra pessoa (ou o script do prazo) mudou.
     */
    async atualizarEnquete(id, campos) {
      const dados = 'prazo' in campos ? comPrazoEm(campos) : campos;
      await F.updateDoc(ref('enquetes', id), dados);
    },
    async excluirEnquete(id) {
      for (const v of await lista('enquetes', id, 'votos')) await F.deleteDoc(ref('enquetes', id, 'votos', v.id));
      for (const t of await lista('enquetes', id, 'trocas')) await F.deleteDoc(ref('enquetes', id, 'trocas', t.id));
      await F.deleteDoc(ref('enquetes', id, 'escala', 'atual'));
      await F.deleteDoc(ref('enquetes', id));
    },

    listarVotos: (enqueteId) => lista('enquetes', enqueteId, 'votos'),
    getVoto: (enqueteId, pubId) => um('enquetes', enqueteId, 'votos', pubId),
    salvarVoto: (enqueteId, pubId, dados) =>
      F.setDoc(ref('enquetes', enqueteId, 'votos', pubId), { ...dados, publicadorId: pubId, atualizadoEm: F.serverTimestamp() }),
    /** Espera o servidor responder a tudo que foi gravado sem internet (aceito ou recusado). */
    esperarEnvios: () => F.waitForPendingWrites(db),

    getPadrao: (pubId) => um('disponibilidadePadrao', pubId),
    salvarPadrao: (pubId, padrao) =>
      F.setDoc(ref('disponibilidadePadrao', pubId), { padrao, publicadorId: pubId, atualizadoEm: F.serverTimestamp() }),

    getEscala: (enqueteId) => um('enquetes', enqueteId, 'escala', 'atual'),
    salvarEscala: (enqueteId, dados) =>
      F.setDoc(ref('enquetes', enqueteId, 'escala', 'atual'), { ...semId(dados), atualizadoEm: F.serverTimestamp() }),

    /* ---------- privacidade: cada pessoa grava só a data do próprio aceite (ver firestore.rules) */
    aceitarPrivacidade: (uid, versao) =>
      F.updateDoc(ref('usuarios', uid), { privacidadeAceitaEm: new Date().toISOString(), privacidadeVersao: versao }),

    /* ---------- auditoria: quem fez o quê (só cria; ninguém edita) */
    // v3.29: registro de erros (erros.js). Só o administrador lê e apaga.
    registrarErro: (dados) => F.addDoc(col('erros'), { ...dados, criadoEm: F.serverTimestamp() }),
    async listarErros({ limite = 100 } = {}) {
      const q = F.query(col('erros'), F.orderBy('criadoEm', 'desc'), F.limit(limite));
      return (await F.getDocs(q)).docs.map((d) => {
        const e = comId(d);
        return { ...e, criadoEm: e.criadoEm?.toDate?.().toISOString() || null };
      });
    },
    async apagarErros(ids) {
      for (let i = 0; i < ids.length; i += 400) {
        const lote = F.writeBatch(db);
        ids.slice(i, i + 400).forEach((id) => lote.delete(ref('erros', id)));
        await lote.commit();
      }
    },
    registrarAuditoria: (evento) => {
      const u = auth.currentUser;
      return F.addDoc(col('auditoria'), { ...evento, uid: u?.uid || null, quando: F.serverTimestamp(), quandoISO: new Date().toISOString() });
    },
    async listarAuditoria({ limite = 300, enqueteId = null } = {}) {
      // Por enquete: filtra e ordena aqui mesmo (assim o Firestore não precisa de índice composto).
      const q = enqueteId
        ? F.query(col('auditoria'), F.where('enqueteId', '==', enqueteId))
        : F.query(col('auditoria'), F.orderBy('quando', 'desc'), F.limit(limite));
      const itens = (await F.getDocs(q)).docs.map((d) => {
        const x = comId(d);
        return { ...x, quando: x.quando?.toDate ? x.quando.toDate().toISOString() : x.quandoISO };
      });
      return itens.sort((a, b) => (b.quando || '').localeCompare(a.quando || '')).slice(0, limite);
    },
    async apagarAuditoriaAntes(limiteISO) {
      const q = F.query(col('auditoria'), F.where('quandoISO', '<', limiteISO));
      let n = 0;
      for (const d of (await F.getDocs(q)).docs) { await F.deleteDoc(d.ref); n += 1; }
      return n;
    },

    /* ---------- pedidos de troca ("Preciso trocar") */
    async listarTrocas(enqueteId, { publicadorId = null, convidado = null } = {}) {
      const c = col('enquetes', enqueteId, 'trocas');
      const q = publicadorId ? F.query(c, F.where('publicadorId', '==', publicadorId))
        : convidado ? F.query(c, F.where('convidados', 'array-contains', convidado)) // v3.37: pedidos em que me perguntaram
        : c;
      return (await F.getDocs(q)).docs.map(comId);
    },
    salvarTroca: (enqueteId, troca) => F.setDoc(ref('enquetes', enqueteId, 'trocas', troca.id), semId(troca)),
    /** Muda só alguns campos do pedido (sem sobrescrever as respostas que chegaram nesse meio-tempo). */
    atualizarTroca: (enqueteId, trocaId, campos) => F.updateDoc(ref('enquetes', enqueteId, 'trocas', trocaId), campos),
    /** v3.37: o organizador pergunta a mais pessoas (soma à lista de quem já foi perguntado). */
    convidarTroca: (enqueteId, trocaId, ids) =>
      F.updateDoc(ref('enquetes', enqueteId, 'trocas', trocaId), { convidados: F.arrayUnion(...ids), convidadosEm: new Date().toISOString() }),
    /** v3.37: o convidado grava só a própria resposta ('sim' ou 'nao'). */
    responderTroca: (enqueteId, trocaId, pubId, resposta) =>
      F.updateDoc(ref('enquetes', enqueteId, 'trocas', trocaId), new F.FieldPath('respostas', pubId), resposta),

    /* ---------- mural de novidades (tela Início) */
    listarNovidades: async () => (await F.getDocs(F.query(col('novidades'), F.orderBy('criadoEm', 'desc'), F.limit(20)))).docs.map(comId),
    /** Grava a novidade e devolve o id. Para uma novidade nova, o id é criado aqui (a foto usa o mesmo id). */
    async salvarNovidade(n) {
      const dados = { titulo: n.titulo, texto: n.texto || '', ate: n.ate || null, pdf: n.pdf || null, temFoto: !!n.temFoto, autorNome: n.autorNome || '', uid: auth.currentUser?.uid || null };
      if (n.id && !n.nova) { await F.updateDoc(ref('novidades', n.id), dados); return n.id; }
      const id = n.id || F.doc(col('novidades')).id;
      await F.setDoc(ref('novidades', id), { ...dados, criadoEm: F.serverTimestamp(), criadoISO: new Date().toISOString() });
      return id;
    },
    novoIdNovidade: () => F.doc(col('novidades')).id,
    async excluirNovidade(id) {
      await F.deleteDoc(ref('novidades', id));
      await F.deleteDoc(ref('novidadesFotos', id)).catch(() => {}); // a foto, se houver
    },
    async lerFotoNovidade(id) { const s = await obterDoc(ref('novidadesFotos', id)); return s.exists() ? s.data().base64 : null; },
    salvarFotoNovidade: (id, base64) => F.setDoc(ref('novidadesFotos', id), { tipo: 'image/jpeg', base64, uid: auth.currentUser?.uid || null }),
    excluirFotoNovidade: (id) => F.deleteDoc(ref('novidadesFotos', id)),

    /* ---------- notificações no celular (ver notificacoes.js) */
    // O "token" é o endereço deste aparelho no Firebase Cloud Messaging. A biblioteca de mensagens
    // só é baixada aqui, quando a pessoa ativa os avisos (quem não ativa não carrega nada a mais).
    async obterTokenPush(chave, registro) {
      const M = await import(`${base}firebase-messaging.js`);
      if (!(await M.isSupported())) return null;
      return M.getToken(M.getMessaging(app), { vapidKey: chave, serviceWorkerRegistration: registro });
    },
    async apagarTokenPush() {
      const M = await import(`${base}firebase-messaging.js`);
      return M.deleteToken(M.getMessaging(app));
    },
    salvarDispositivo: (token, uid) => F.setDoc(ref('dispositivos', token), {
      token, uid, plataforma: (navigator.userAgentData?.platform || navigator.platform || '').slice(0, 40), atualizadoEm: F.serverTimestamp(),
    }),
    removerDispositivo: (token) => F.deleteDoc(ref('dispositivos', token)),
    // Aviso com id fixo (pedido de troca) usa esse id; os demais ganham um id automático.
    enfileirarNotificacao: ({ id, ...aviso }) => {
      const dados = { ...aviso, uid: auth.currentUser?.uid || null, status: 'pendente', criadoEm: F.serverTimestamp() };
      return id ? F.setDoc(ref('notificacoes', id), dados) : F.addDoc(col('notificacoes'), dados);
    },

    /**
     * Grava a escala sem apagar a mudança de outro organizador.
     * Usa uma "transação": o Firestore lê a versão que está no banco AGORA, passa para `alterar`
     * e só grava se ninguém mexeu no meio do caminho (se mexeu, ele repete sozinho com a versão nova).
     * `alterar(atual)` devolve os dados novos, ou lança um erro de conflito (ver escala.js).
     * Cada gravação soma 1 em "versao".
     */
    async atualizarEscala(enqueteId, alterar) {
      const r = ref('enquetes', enqueteId, 'escala', 'atual');
      return F.runTransaction(db, async (tx) => {
        const snap = await tx.get(r);
        const atual = snap.exists() ? snap.data() : null;
        const novo = semId(alterar(atual));
        const dados = { ...novo, versao: (atual?.versao || 0) + 1, ajustadoEm: new Date().toISOString() };
        tx.set(r, { ...dados, atualizadoEm: F.serverTimestamp() });
        return dados;
      });
    },
  };
}

/* --------------------------------------------------------------- Demonstração */

// localStorage, ou memória se o navegador bloquear o armazenamento (aba anônima, por exemplo).
function abrirArmazenamento() {
  try {
    localStorage.setItem('tp:teste', '1');
    localStorage.removeItem('tp:teste');
    return {
      get: (k) => localStorage.getItem(k),
      set: (k, v) => localStorage.setItem(k, v),
      del: (k) => localStorage.removeItem(k),
      chaves: () => Object.keys(localStorage),
    };
  } catch {
    const m = new Map();
    return {
      get: (k) => (m.has(k) ? m.get(k) : null),
      set: (k, v) => m.set(k, String(v)),
      del: (k) => m.delete(k),
      chaves: () => [...m.keys()],
    };
  }
}

const NOVIDADES_DEMO = [
  { id: 'nv1', titulo: 'Agora a votação tem prazo', texto: 'Cada enquete mostra até quando dá para votar. Na véspera do prazo, quem ainda não votou recebe um lembrete no celular.', ate: null, autorNome: 'Administrador (demo)', criadoISO: '2026-11-25T10:00:00.000Z' },
];

const USUARIOS_DEMO = [
  { id: 'demo-admin', nome: 'Administrador (demo)', email: 'admin@demo.local', papel: 'admin', publicadorId: 'p3' },
  { id: 'u3', nome: 'Paulo (exemplo)', email: 'paulo@exemplo.com', papel: 'admin', publicadorId: 'p1' },
  { id: 'u2', nome: 'Carlos (exemplo)', email: 'carlos@exemplo.com', papel: 'votante', publicadorId: 'p9' },
  { id: 'u1', nome: 'Maria (exemplo)', email: 'maria@exemplo.com', papel: 'pendente', publicadorId: null },
];

export function criarBackendDemo() {
  const P = 'tp:demo:';
  const arm = abrirArmazenamento();
  const ler = (k, padrao) => {
    try {
      const v = arm.get(P + k);
      return v === null ? padrao : JSON.parse(v);
    } catch {
      return padrao;
    }
  };
  const gravar = (k, v) => arm.set(P + k, JSON.stringify(v));
  const novoId = () => Math.random().toString(36).slice(2, 10);
  let ouvinte = null;

  function proximaSegunda() {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
    return d;
  }

  function semear() {
    if (ler('semeado', false)) return;
    const pubs = [
      { id: 'p1', nome: 'Paulo', genero: 'M', conjuge: 'p2', requerTrio: false, ativo: true },
      { id: 'p2', nome: 'Marta', genero: 'F', conjuge: 'p1', requerTrio: false, ativo: true },
      { id: 'p3', nome: 'Ricardo', genero: 'M', conjuge: '', requerTrio: false, ativo: true },
      { id: 'p4', nome: 'Helena', genero: 'F', conjuge: '', requerTrio: false, ativo: true },
      { id: 'p5', nome: 'Bruno', genero: 'M', conjuge: '', requerTrio: false, ativo: true },
      { id: 'p6', nome: 'Luciana', genero: 'F', conjuge: '', requerTrio: false, ativo: true },
      { id: 'p7', nome: 'Davi', genero: 'M', conjuge: 'p8', requerTrio: false, ativo: true },
      { id: 'p8', nome: 'Sara', genero: 'F', conjuge: 'p7', requerTrio: false, ativo: true },
      { id: 'p9', nome: 'Tiago', genero: 'M', conjuge: '', requerTrio: false, ativo: true },
      { id: 'p10', nome: 'Rita', genero: 'F', conjuge: '', requerTrio: false, ativo: true },
      { id: 'p11', nome: 'Eduardo', genero: 'M', conjuge: '', requerTrio: true, ativo: true },
      { id: 'p12', nome: 'Alice', genero: 'F', conjuge: '', requerTrio: true, ativo: true },
    ];
    gravar('publicadores', pubs);
    gravar('config', CONFIG_PADRAO);

    const inicio = proximaSegunda();
    const fim = new Date(inicio);
    fim.setDate(fim.getDate() + 5);
    const dias = [];
    for (let i = 0; i < 6; i++) {
      const d = new Date(inicio);
      d.setDate(d.getDate() + i);
      dias.push({ data: toISO(d), ativo: true, motivo: '' });
    }
    const quinta = dias[3].data;
    gravar('enquetes', [
      {
        id: 'e1',
        titulo: `Semana de ${toISO(inicio).slice(8)}/${toISO(inicio).slice(5, 7)} a ${toISO(fim).slice(8)}/${toISO(fim).slice(5, 7)}`,
        tipo: 'semana',
        status: 'aberta',
        inicio: toISO(inicio),
        fim: toISO(fim),
        dias,
        turnos: CONFIG_PADRAO.turnos,
        pontos: CONFIG_PADRAO.pontos,
        bloqueios: [{ data: quinta, turno: '18:00 às 20:00', motivo: 'Reunião de meio de semana' }],
        regras: { maxIrmas: 3, parFixo: 'preferencia' },
      },
    ]);
    gravar('votos', {});
    gravar('escalas', {});
    gravar('semeado', true);
  }

  semear();

  const sessao = () => ler('sessao', null);

  return {
    modo: 'demo',

    onAuth(cb) {
      ouvinte = cb;
      const s = sessao();
      setTimeout(() => cb(s ? { uid: s.uid, email: s.email, nome: s.nome } : null), 0);
      return () => { ouvinte = null; };
    },
    usuarioAtual() {
      const s = sessao();
      return s ? { uid: s.uid, email: s.email, nome: s.nome, anonimo: Boolean(s.conviteId) } : null;
    },
    async login() { throw new Error('demo'); },
    async registrar() { throw new Error('demo'); },
    async resetSenha() { throw new Error('demo'); },
    async sair() {
      arm.del(P + 'sessao');
      if (ouvinte) ouvinte(null);
    },

    /** Só existe na demonstração: entra direto com um perfil. */
    entrarDemo(papel) {
      const nomes = { admin: 'Administrador (demo)', servo: 'Servo (demo)', votante: 'Votante (demo)' };
      const vinculo = { admin: 'p3', servo: 'p5', votante: 'p4' };
      const s = { uid: `demo-${papel}`, email: `${papel}@demo.local`, nome: nomes[papel], papel, publicadorId: vinculo[papel] };
      gravar('sessao', s);
      if (ouvinte) ouvinte({ uid: s.uid, email: s.email, nome: s.nome });
    },
    reiniciarDemo() {
      arm.chaves().filter((k) => k.startsWith(P) && k !== `${P}sessao`).forEach((k) => arm.del(k));
      semear();
    },

    async getUsuario() {
      const s = sessao();
      if (!s) return null;
      const guardado = ler('usuarios', USUARIOS_DEMO).find((u) => u.id === s.uid);
      return { id: s.uid, nome: s.nome, email: s.email, papel: guardado?.papel || s.papel, publicadorId: guardado?.publicadorId ?? s.publicadorId, conviteId: s.conviteId, privacidadeAceitaEm: guardado?.privacidadeAceitaEm || null };
    },
    async criarUsuarioPendente() {},
    async listarUsuarios() { return ler('usuarios', USUARIOS_DEMO); },
    async atualizarUsuario(uid, dados) {
      gravar('usuarios', ler('usuarios', USUARIOS_DEMO).map((u) => (u.id === uid ? { ...u, ...dados } : u)));
    },
    async excluirUsuario(uid) {
      gravar('usuarios', ler('usuarios', USUARIOS_DEMO).filter((u) => u.id !== uid));
    },

    async listarConvites() { return Object.values(ler('convites', {})); },
    async getConvite(token) { return ler('convites', {})[token] || null; },
    async criarConvite(token, dados) {
      const convites = ler('convites', {});
      const codigo = gerarCodigo();
      convites[token] = { ...dados, id: token, codigo, ativo: true };
      gravar('convites', convites);
      gravar('codigos', { ...ler('codigos', {}), [codigo]: token });
      return codigo;
    },
    async criarCodigoPara(token) {
      const convites = ler('convites', {});
      if (!convites[token]) return null;
      const codigo = gerarCodigo();
      convites[token] = { ...convites[token], codigo };
      gravar('convites', convites);
      gravar('codigos', { ...ler('codigos', {}), [codigo]: token });
      return codigo;
    },
    async conviteDoCodigo(codigo) {
      const token = ler('codigos', {})[codigo];
      if (!token) {
        const e = new Error('convite-invalido');
        e.code = 'app/convite-invalido';
        throw e;
      }
      return token;
    },
    async atualizarConvite(token, dados) {
      const convites = ler('convites', {});
      if (convites[token]) convites[token] = { ...convites[token], ...dados };
      gravar('convites', convites);
    },
    async revogarConvite(token) {
      const convites = ler('convites', {});
      const codigos = ler('codigos', {});
      if (convites[token]?.codigo) { delete codigos[convites[token].codigo]; gravar('codigos', codigos); }
      delete convites[token];
      gravar('convites', convites);
      gravar('usuarios', ler('usuarios', USUARIOS_DEMO).filter((u) => u.conviteId !== token));
    },
    async resgatarConvite(token) {
      const convite = ler('convites', {})[token];
      if (!convite || convite.ativo !== true) {
        const e = new Error('convite-invalido');
        e.code = 'app/convite-invalido';
        throw e;
      }
      const uid = `link-${convite.publicadorId}`;
      const papel = papelDoConvite(convite);
      const usuarios = ler('usuarios', USUARIOS_DEMO);
      if (!usuarios.some((u) => u.id === uid)) {
        usuarios.push({ id: uid, nome: convite.nome, email: null, papel, publicadorId: convite.publicadorId, conviteId: token });
        gravar('usuarios', usuarios);
      }
      gravar('sessao', { uid, email: '', nome: convite.nome, papel, publicadorId: convite.publicadorId, conviteId: token });
      if (ouvinte) ouvinte({ uid, email: '', nome: convite.nome, anonimo: true });
      return { uid };
    },

    async listarPublicadores() { return ler('publicadores', []); },
    async getPublicador(id) { return ler('publicadores', []).find((p) => p.id === id) || null; },
    async salvarPublicador(p) {
      const lista = ler('publicadores', []);
      const id = p.id || novoId();
      const item = { ...p, id };
      const i = lista.findIndex((x) => x.id === id);
      if (i >= 0) lista[i] = item; else lista.push(item);
      gravar('publicadores', lista);
      return id;
    },
    async excluirPublicador(id) {
      gravar('publicadores', ler('publicadores', []).filter((p) => p.id !== id));
      const padroes = { ...ler('padroes', {}) }; delete padroes[id]; gravar('padroes', padroes);
    },

    async getConfig() { return ler('config', { ...CONFIG_PADRAO }); },
    async salvarConfig(c) { gravar('config', c); },

    async listarEnquetes({ somenteVisiveis = false } = {}) {
      const itens = ler('enquetes', []).filter((e) => !somenteVisiveis || e.status !== 'rascunho');
      return itens.sort((a, b) => (b.inicio || '').localeCompare(a.inicio || ''));
    },
    async getEnquete(id) { return ler('enquetes', []).find((e) => e.id === id) || null; },
    async getEnqueteDoServidor(id) { return ler('enquetes', []).find((e) => e.id === id) || null; },
    async atualizarEnquete(id, campos) {
      gravar('enquetes', ler('enquetes', []).map((e) => (e.id === id ? { ...e, ...campos } : e)));
    },
    async esperarEnvios() {},
    async salvarEnquete(e) {
      const lista = ler('enquetes', []);
      const id = e.id || novoId();
      const item = { ...e, id };
      const i = lista.findIndex((x) => x.id === id);
      if (i >= 0) lista[i] = item; else lista.push(item);
      gravar('enquetes', lista);
      return id;
    },
    async excluirEnquete(id) {
      gravar('enquetes', ler('enquetes', []).filter((e) => e.id !== id));
      const votos = ler('votos', {}); delete votos[id]; gravar('votos', votos);
      const escalas = ler('escalas', {}); delete escalas[id]; gravar('escalas', escalas);
    },

    async listarVotos(enqueteId) { return Object.values(ler('votos', {})[enqueteId] || {}); },
    async getVoto(enqueteId, pubId) { return (ler('votos', {})[enqueteId] || {})[pubId] || null; },
    async salvarVoto(enqueteId, pubId, dados) {
      const votos = ler('votos', {});
      votos[enqueteId] = votos[enqueteId] || {};
      votos[enqueteId][pubId] = { ...dados, publicadorId: pubId };
      gravar('votos', votos);
    },

    async getPadrao(pubId) { const p = ler('padroes', {})[pubId]; return p ? { id: pubId, padrao: p } : null; },
    async salvarPadrao(pubId, padrao) { const todos = ler('padroes', {}); todos[pubId] = padrao; gravar('padroes', todos); },

    async aceitarPrivacidade(uid, versao) {
      const lista = ler('usuarios', USUARIOS_DEMO);
      const dados = { privacidadeAceitaEm: new Date().toISOString(), privacidadeVersao: versao };
      const s = sessao();
      gravar('usuarios', lista.some((u) => u.id === uid)
        ? lista.map((u) => (u.id === uid ? { ...u, ...dados } : u))
        : [...lista, { id: uid, nome: s?.nome, email: s?.email, papel: s?.papel, publicadorId: s?.publicadorId, conviteId: s?.conviteId, ...dados }]);
    },
    async registrarErro(dados) { gravar('erros', [{ ...dados, id: `e${Date.now()}`, criadoEm: new Date().toISOString() }, ...ler('erros', [])].slice(0, 100)); },
    async listarErros({ limite = 100 } = {}) { return ler('erros', []).slice(0, limite); },
    async apagarErros(ids) { const tirar = new Set(ids); gravar('erros', ler('erros', []).filter((e) => !tirar.has(e.id))); },
    async registrarAuditoria(evento) {
      const s = sessao();
      const agora = new Date().toISOString();
      gravar('auditoria', [{ ...evento, id: `a${Date.now()}${Math.random().toString(36).slice(2, 6)}`, uid: s?.uid, quando: agora, quandoISO: agora }, ...ler('auditoria', [])]);
    },
    async listarAuditoria({ limite = 300, enqueteId = null } = {}) {
      return ler('auditoria', []).filter((x) => !enqueteId || x.enqueteId === enqueteId).slice(0, limite);
    },
    async apagarAuditoriaAntes(limiteISO) {
      const todos = ler('auditoria', []);
      const ficam = todos.filter((x) => x.quandoISO >= limiteISO);
      gravar('auditoria', ficam);
      return todos.length - ficam.length;
    },
    async listarTrocas(enqueteId, { publicadorId = null, convidado = null } = {}) {
      return Object.values(ler('trocas', {})[enqueteId] || {})
        .filter((t) => !publicadorId || t.publicadorId === publicadorId)
        .filter((t) => !convidado || (t.convidados || []).includes(convidado));
    },
    async salvarTroca(enqueteId, troca) {
      const todas = ler('trocas', {});
      todas[enqueteId] = { ...(todas[enqueteId] || {}), [troca.id]: troca };
      gravar('trocas', todas);
    },
    async atualizarTroca(enqueteId, trocaId, campos) {
      const todas = ler('trocas', {});
      const t = todas[enqueteId]?.[trocaId];
      if (!t) throw new Error('Pedido de troca não encontrado.');
      todas[enqueteId][trocaId] = { ...t, ...campos };
      gravar('trocas', todas);
    },
    async convidarTroca(enqueteId, trocaId, ids) {
      const t = ler('trocas', {})[enqueteId]?.[trocaId];
      await this.atualizarTroca(enqueteId, trocaId, { convidados: [...new Set([...(t?.convidados || []), ...ids])], convidadosEm: new Date().toISOString() });
    },
    async responderTroca(enqueteId, trocaId, pubId, resposta) {
      const t = ler('trocas', {})[enqueteId]?.[trocaId];
      await this.atualizarTroca(enqueteId, trocaId, { respostas: { ...(t?.respostas || {}), [pubId]: resposta } });
    },
    async listarNovidades() { return ler('novidades', NOVIDADES_DEMO); },
    novoIdNovidade: () => `nv${Date.now()}`,
    async lerFotoNovidade(id) { return ler('novidadesFotos', {})[id] || null; },
    async salvarFotoNovidade(id, base64) { gravar('novidadesFotos', { ...ler('novidadesFotos', {}), [id]: base64 }); },
    async excluirFotoNovidade(id) { const f = ler('novidadesFotos', {}); delete f[id]; gravar('novidadesFotos', f); },
    async salvarNovidade(n) {
      const lista = ler('novidades', NOVIDADES_DEMO);
      const { nova, ...dados } = n;
      if (n.id && !nova) { gravar('novidades', lista.map((x) => (x.id === n.id ? { ...x, ...dados } : x))); return n.id; }
      const id = n.id || `nv${Date.now()}`;
      gravar('novidades', [{ ...dados, id, uid: sessao()?.uid, criadoISO: new Date().toISOString() }, ...lista]);
      return id;
    },
    async excluirNovidade(id) { gravar('novidades', ler('novidades', NOVIDADES_DEMO).filter((x) => x.id !== id)); const f = ler('novidadesFotos', {}); delete f[id]; gravar('novidadesFotos', f); },
    // Notificações na demonstração: nada é enviado; o pedido de aviso fica guardado para conferir.
    async obterTokenPush() { return ler('tokenPush', null) || (gravar('tokenPush', `demo-${Date.now()}`), ler('tokenPush', null)); },
    async apagarTokenPush() { gravar('tokenPush', null); },
    async salvarDispositivo(token, uid) { gravar('dispositivos', { ...ler('dispositivos', {}), [token]: { token, uid, atualizadoEm: new Date().toISOString() } }); },
    async removerDispositivo(token) { const d = ler('dispositivos', {}); delete d[token]; gravar('dispositivos', d); },
    async enfileirarNotificacao(aviso) {
      gravar('notificacoes', [{ ...aviso, id: aviso.id || `n${Date.now()}`, uid: sessao()?.uid, status: 'pendente', criadoEm: new Date().toISOString() }, ...ler('notificacoes', [])]);
    },
    async getEscala(enqueteId) { return ler('escalas', {})[enqueteId] || null; },
    async salvarEscala(enqueteId, dados) {
      const escalas = ler('escalas', {});
      escalas[enqueteId] = dados;
      gravar('escalas', escalas);
    },
    async atualizarEscala(enqueteId, alterar) {
      const escalas = ler('escalas', {});
      const atual = escalas[enqueteId] || null;
      const dados = { ...alterar(atual), versao: (atual?.versao || 0) + 1, ajustadoEm: new Date().toISOString() };
      escalas[enqueteId] = dados;
      gravar('escalas', escalas);
      return dados;
    },
  };
}
