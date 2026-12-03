// Código pessoal (v3.25): um "apelido curto" do link pessoal.
//
// O link carrega um token longo de 32 caracteres (impossível de adivinhar, mas impossível de digitar).
// O código tem 8 caracteres e leva ao MESMO convite: quem digita o código entra exatamente como se tivesse
// tocado no link (mesmo perfil, mesma pessoa, conta como mais um aparelho).
//
// O alfabeto não tem 0/O nem 1/I/L, para ninguém confundir ao ler no papel ou no celular.
// 31 símbolos ^ 8 posições = ~852 bilhões de códigos possíveis.

export const ALFABETO = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const TAMANHO_CODIGO = 8;

/**
 * Sorteia um código novo. `aleatorio` devolve bytes aleatórios (no navegador, crypto.getRandomValues).
 * Bytes acima de 247 são descartados: 248 = 8 x 31, então cada símbolo sai com a mesma chance.
 */
export function gerarCodigo(aleatorio = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  let codigo = '';
  while (codigo.length < TAMANHO_CODIGO) {
    for (const b of aleatorio(16)) {
      if (b >= 248) continue;
      codigo += ALFABETO[b % ALFABETO.length];
      if (codigo.length === TAMANHO_CODIGO) break;
    }
  }
  return codigo;
}

/** "ABCD2345" -> "ABCD-2345" (só para mostrar; o traço não faz parte do código). */
export function formatarCodigo(codigo) {
  const c = String(codigo || '');
  return c.length === TAMANHO_CODIGO ? `${c.slice(0, 4)}-${c.slice(4)}` : c;
}

/**
 * Entende o que a pessoa digitou ou colou no campo da tela de entrada:
 * - o link inteiro (ou só o token de 32 caracteres) -> { tipo: 'token', valor }
 * - o código, com ou sem traço/espaços, maiúsculo ou minúsculo -> { tipo: 'codigo', valor: 'ABCD2345' }
 * - qualquer outra coisa -> null
 */
export function lerEntrada(texto) {
  const bruto = String(texto || '').trim();
  const token = /([a-f0-9]{32})/i.exec(bruto);
  if (token) return { tipo: 'token', valor: token[1].toLowerCase() };
  const limpo = bruto.toUpperCase().replace(/[\s\-_.]/g, '');
  if (limpo.length !== TAMANHO_CODIGO) return null;
  for (const ch of limpo) if (!ALFABETO.includes(ch)) return null;
  return { tipo: 'codigo', valor: limpo };
}

/**
 * Mensagem do WhatsApp com o link E o código (v3.25).
 * `rotuloPerfil` é o nome do perfil para mostrar ("Servo Ministerial"...); para Votante a mensagem é a mais simples.
 */
export function mensagemDoAcesso({ nome, url, codigo, papel = 'votante', rotuloPerfil = '' }) {
  const linhaCodigo = codigo ? `\nOu abra o app e digite o código: *${formatarCodigo(codigo)}*` : '';
  return papel === 'votante'
    ? `Olá, ${nome}! Este é o seu acesso para votar nas escalas do carrinho. É só tocar no link, não precisa de senha:\n${url}${linhaCodigo}\nPor favor, não encaminhe para outras pessoas.`
    : `Olá, ${nome}! Este é o seu acesso ao TPMobile como ${rotuloPerfil}. É só tocar no link, não precisa de senha:\n${url}${linhaCodigo}\nPor favor, não encaminhe para ninguém: quem tiver este link ou código entra com o seu acesso.`;
}
