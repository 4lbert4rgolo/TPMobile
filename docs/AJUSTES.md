# Histórico de versões do TPMobile

**Versão atual: v3.31 (preparada em 06/12/2026).** As versões aparecem da mais antiga (no começo) para a mais nova (no fim). Os passos "Para publicar" de cada versão já foram feitos; ficam aqui só como registro.

| Versão | Resumo |
|---|---|
| 2.0 | Login, três perfis, enquete configurável e escala automática |
| 2.1 | Correções de tela, sugestão de publicador em Usuários, guia de entrada |
| 2.2 | Gestão de usuários, links pessoais, letras maiores, tela de votar mais simples |
| 2.3 | Ponto de votação por publicador e bloqueios por ponto |
| 2.4 | App instalável (PWA) |
| 2.5 | Lembretes de quem não votou, horários de costume, separador "/" |
| 2.6 | Telefone opcional no cadastro |
| 2.7 | Visual verde e novo ícone |
| 2.8 | Menu hambúrguer, privacidade e retenção de 3 meses, backup, código em módulos, testes no GitHub |
| 2.9 | Perfis Votante / Servo Ministerial / Administrador, escala sem sobrescrita, equilíbrio entre semanas, Minha escala, busca, backup automático no Drive |
| 3.0 | Configuração de pontos; fim do tipo "enquete de evento" |
| 3.1 | Auditoria, aceite de privacidade, reserva e "Preciso trocar", importar publicadores, arquivar enquetes, internet fraca, novo visual da impressão, do Excel e da escala |
| 3.2 | Votação em dois passos: grade única de horários e escolha dos pontos pelo votante |
| 3.3 | Equipes do mesmo gênero (casal é exceção) e par fixo "de preferência" |
| 3.4 | Cada pessoa no máximo uma vez por dia; enviar a escala no grupo como imagem ou PDF |
| 3.5 | Notificações no celular e app Android (.apk) |
| 3.6 | Voto mais simples: sem a opção de reserva ("só se precisar") |
| 3.7 | Rodapé com copyright (e na cor do cabeçalho) |
| 3.9 | Prazo da votação, lembrete na véspera e aviso quando a escala muda |
| 3.10 | Menu novo: barra de botões embaixo, grupos, ícones e contadores de pendência |
| 3.11 | "Avisar no grupo": mensagem curta com prazo e link |
| 3.12 | Tela Início: o que fazer agora, próximo horário, resumo da semana, mural de novidades e atalhos |
| 3.13 | Perfil escolhido no link pessoal; uma linha por pessoa em Usuários; aviso de acesso duplicado |
| 3.14 | Segurança: App Check, CSP, bibliotecas de Excel no próprio site (SheetJS 0.20.3) e regras mais rígidas |
| 3.15 | App Check ligado (Google Cloud Fraud Defense), ainda sem bloquear |
| 3.16 | Abertura mais rápida: Excel carrega só na hora; módulos do Firebase baixados juntos |
| 3.17 | Abertura bem mais rápida: arquivos do app vêm do aparelho, com troca de versão segura |
| 3.18 | Internet fraca ou sem internet: abre com os dados do aparelho e sem pedir Ctrl+F5 |
| 3.19 | Tela Hoje, relatório do mês (administrador), restaurar backup e ferramentas atualizadas |
| 3.20 | Vídeos de ajuda dentro do app |
| 3.21 | Troca autorizada pelo organizador e aviso ao par |
| 3.22 | Novidades com foto e link de PDF |
| 3.23 | Correções da revisão de bugs e esteira única de publicação |
| 3.24 | Aviso dos links de Administrador e limpeza das marcas do script |
| 3.25 | Código pessoal e nova tela de entrada (sem "Criar conta") |
| 3.25.1 | Cores verdes de volta (o GitHub não refaz mais o CSS) |
| 3.26 | Tema claro, escuro ou automático |
| 3.27 | Firebase do navegador atualizado (10.14.1 → 12.19.0) |
| 3.28 | Firebase 13.4.0 (app e testes, com o pedido #8 do Dependabot) |
| 3.29 | Registro de erros (Menu > Erros recentes) e Apps Script publicado pelo GitHub |
| 3.30 | Envio das notificações mais resistente a falhas do Google |

---

## 2.0 e 2.1 — Ponto de partida (zip TPMobile_879ab0.zip)

O seu zip tinha o código da **versão 2.0** (login, três perfis, enquete configurável e escala automática), com estas personalizações suas, que foram **mantidas**:
- `public/js/firebase-config.js` com o seu `apiKey` e `appId` (o arquivo deste pacote é o seu, sem alteração);
- o ícone azul no `public/index.html`.

O seu `package.json` tinha sido recriado por `npm init`; o deste pacote tem os comandos `npm test`, `npm run css` e `npm run serve`.

### Correções e telas (versão 2.1)
- Abrir o `index.html` com dois cliques deixava a página em "Carregando…". Agora a página explica o motivo e o que fazer (`npm run serve`, Laragon ou o endereço publicado). Se o app não iniciar por outro motivo, aparece um aviso depois de 8 segundos.
- No modo demonstração há o link "Ver a tela de login por e-mail e senha", para ver a tela real.
- Em **Usuários**, se o nome da conta for igual ao de um publicador, o app já sugere a ligação.
- Novos guias: `docs/COMO_ENTRAR.md` (como cada pessoa entra, com texto pronto para o grupo).
- **Publicação pelo GitHub:** nos arquivos `.github/workflows/firebase-hosting-merge.yml` e `firebase-hosting-pull-request.yml` (os seus, gerados pelo Firebase CLI), removi só a linha `npm ci && npm run build`. O projeto não tem `package-lock.json` nem script `build` (o CSS já vai pronto), então essa linha fazia a publicação falhar.

## v2.2 — Usuários, links pessoais e acessibilidade
- **Usuários:** alterar nome, perfil e publicador; **Remover acesso** (ou **Recusar**), **Reativar como votante** e **Excluir registro**. Não deixa remover a si mesmo nem tirar o perfil do único administrador.
- **Links de acesso (aba nova):** um link pessoal por publicador, sem e-mail e sem senha. Botões Copiar, Enviar no WhatsApp, Gerar novo e Revogar.
- **Letras maiores** (hoje fica no ☰ Menu e na tela de entrada), lembrado no aparelho.
- **Tela de votar mais simples:** "Olá, nome!", 2 passos escritos, botão **Copiar para todos os pontos** e aviso verde "Pronto! Seus votos foram salvos".
- **Regras do Firestore** (`firestore.rules`) atualizadas: coleção `convites`, entrada pelo link e perfil `removido`.

## v2.3 — Ponto de votação e bloqueios por ponto
- **Publicador, campo "Onde vota":** "Todos os pontos" (padrão) ou "Somente em" um ou mais pontos. A tabela de publicadores ganhou a coluna **Pontos**.
- **Tela de votar:** a pessoa vê só os pontos dela e a frase "Você vota apenas em …". Quem vota em mais de um ponto tem o filtro **Mostrar** (Todos os pontos ou um só), lembrado no aparelho. O botão "Copiar para todos os pontos" copia só para os pontos dela, e o voto salvo guarda só esses pontos.
- **Escala:** o gerador nunca escala alguém fora do ponto dele. Se um organizador puser a pessoa em outro ponto à mão, aparece o aviso "… está configurado para votar só em …".
- **Bloqueios na enquete:** cada bloqueio agora pode valer para **todos os pontos** ou para **um ponto só**, e pode ser de um horário ou do **dia todo**. Os bloqueios antigos (sem ponto) continuam valendo em todos os pontos.
- O texto do WhatsApp ganhou a seção "Atenção", com os bloqueios e o ponto de cada um.
- Testes: 11 testes do gerador e 66 verificações da interface no navegador (modo demonstração).

### O que foi preciso para atualizar (v2.3)
1. Extraia o zip por cima do projeto. Apague o `favicon.png` antigo da raiz, se ainda existir (o usado é `public/favicon.png`).
2. No console do Firebase, em **Firestore Database > Regras**, cole o conteúdo de `firestore.rules` e publique. Sem isso, os links pessoais e a gestão de usuários não funcionam.
3. Em **Authentication > Método de login**, ative **Anônimo** (necessário para o link pessoal).
4. Publique o site (push para o GitHub ou `firebase deploy --only hosting`) e atualize a página com Ctrl+F5.

### Compatibilidade com os dados que já existiam
- Publicadores sem o campo novo valem para todos os pontos.
- Enquetes e bloqueios antigos continuam como estavam.
- Votos antigos continuam valendo; só deixam de contar os votos em pontos que a pessoa não pode mais votar.

### Arquivos alterados em relação ao zip
- `.github/workflows/firebase-hosting-merge.yml`
- `.github/workflows/firebase-hosting-pull-request.yml`
- `README.md`
- `docs/CONFIGURAR_FIREBASE.md`
- `firestore.rules`
- `package.json`
- `public/css/app.css`
- `public/css/tailwind.css`
- `public/index.html`
- `public/js/app.js`
- `public/js/data.js`
- `public/js/escala.js`
- `tests/escala.test.mjs`

### Arquivos novos (v2.1 a v2.3)
- `docs/AJUSTES.md`
- `docs/COMO_ENTRAR.md`

---

## v2.4 — App instalável
- **Instalar como app** (Android, computador e iPhone): ícone na tela, tela cheia, abertura mais rápida. Botão **📲 Instalar app** (hoje no ☰ Menu) e na tela de entrada; no iPhone mostra o passo a passo.
- **Campo "Recebeu um link pessoal?"** na tela de entrada: cola a mensagem inteira com o link e entra (necessário no app instalado do iPhone, que tem armazenamento próprio).
- O app pede ao navegador para **não apagar o login** guardado quando faltar espaço.
- Arquivos novos: `public/manifest.webmanifest`, `public/sw.js`, `public/icons/*` (ícones feitos a partir do seu ícone azul), `docs/APP_INSTALAVEL.md`.
- `firebase.json`: o manifesto também não fica em cache. `scripts/verificar-publicacao.mjs`: confere os arquivos novos antes de publicar.
- Não precisa mexer em regras do Firestore nem em Authentication.

## v2.5 e v2.6 — Lembretes, horários de costume, separador na escala e telefone

**Separador na escala.** Quem está na mesma dupla/trio aparece assim: `Ana / Bruno / Carlos` (tela, impressão e Excel). Para usar "e", troque a constante `SEPARADOR_ESCALA` em `public/js/telaEscala.js` por `' e '`.

**Avisar quem não votou.**
- Aba *Enquetes*: cada enquete aberta mostra "12 de 40 já votaram" e o atalho "ver quem falta e lembrar".
- Aba *Votos*: barra de progresso, botão **Lembrar** em cada pessoa que não votou (abre o WhatsApp com a mensagem pronta; você escolhe o contato e envia) e botão **Lembrar o grupo** (texto pronto com o link geral e quantos faltam, sem citar nomes).
- Se a pessoa tem link pessoal (aba *Links de acesso*, só o administrador enxerga), a mensagem leva o link pessoal; senão, leva o link geral.

**Horários de costume.** Ao salvar o voto, a caixa "Guardar como meu costume" grava os horários por *dia da semana + horário + ponto*. Nas próximas enquetes, quem ainda não votou já encontra tudo marcado com o aviso "Marcamos os seus horários de costume. Confira e salve". Horários bloqueados e dias sem carrinho nunca são marcados. Quem já votou tem o botão "Marcar meus horários de costume".

**Para publicar:** rode `npm run deploy` (site) **e** `npm run deploy:regras` (regras do Firestore, nova coleção `disponibilidadePadrao`). Sem as regras novas, salvar o costume dá erro de permissão (o voto em si continua sendo salvo). Alternativa: copiar o conteúdo de `firestore.rules` em Firebase Console > Firestore > Regras > Publicar.

**Telefone no cadastro (v2.6).** O cadastro do publicador tem o campo opcional "Telefone com WhatsApp" (DDD + número; o 55 do Brasil é acrescentado sozinho). Com telefone, os botões **Lembrar** e **Enviar link** abrem a conversa direto com a pessoa; sem telefone, o WhatsApp deixa você escolher o contato. O "Lembrar o grupo" continua igual. Os telefones ficam no Firestore, visíveis só para os organizadores (e para a própria pessoa), e nunca no código do GitHub.

## v2.7 — Novo visual (verde, como o AlpDesk) e novo ícone

Cores trocadas do azul para o verde do AlpDesk (`#0f7a68` nos botões e cabeçalho, `#0b5f51` nos textos de destaque, `#1eb39a` como realce). Novo ícone: calendário com visto, nos arquivos `public/icons/` (192, 512, maskable, iPhone), `favicon.svg` e `favicon.png`, e também no cabeçalho do app. Quem já instalou o app no celular pode precisar remover e instalar de novo para o ícone da tela inicial mudar.


## v2.8 — Menu hambúrguer, privacidade, backup e código organizado

**Menu hambúrguer.** O botão **☰ Menu** (canto direito do cabeçalho) abre um painel com as seções do seu perfil, "Letras maiores", "Instalar app", "Privacidade e dados" e "Sair". Fecha com o ✕, tocando fora do painel ou com a tecla Esc. O cabeçalho mostra a seção atual.

**Privacidade e dados.** Tela com o que o app guarda, quem vê o quê, por quanto tempo (3 meses) e como pedir correção ou remoção. O prazo fica em `MESES_DE_RETENCAO` (`public/js/retencao.js`).

**Backup e dados antigos (só administrador).**
- *Baixar backup*: arquivo `tpmobile-backup-AAAA-MM-DD.json` com publicadores, enquetes, votos, escalas, costumes e usuários. Links pessoais ficam de fora de propósito (quem tem o link entra no app).
- *Apagar dados antigos*: lista as enquetes que terminaram há mais de 3 meses (nunca as que estão com votação aberta), baixa o backup e só então apaga, depois de confirmar. Nada é apagado sozinho.

**Código separado por área** (`public/js/`): `nucleo.js` (estado e utilidades), `sessao.js` (login e início), `shell.js` (cabeçalho, menu e troca de seção), `votar.js`, `votos.js`, `publicadores.js`, `enquetes.js`, `telaEscala.js`, `usuarios.js`, `links.js`, `dados.js`, `retencao.js`, `instalar.js`, e `app.js` (liga os botões às ações). Nada mudou no funcionamento. Continua sendo uma única página (`index.html`).

**Testes automáticos.** `npm test` roda no GitHub a cada envio e **antes de cada publicação** (se falhar, o site não é publicado). As regras do Firestore têm testes próprios (`npm run test:regras`, precisa de Java), que rodam no GitHub.

**Para publicar:** nada de regras novas. Basta fazer o merge da branch `melhorias-urgentes` no `master`.


## v2.9 — Perfis, escala sem sobrescrita, equilíbrio entre semanas, Minha escala e busca

**Perfis.** Agora são três: **Votante**, **Servo Ministerial** e **Administrador**. O perfil "Ancião" deixou de existir: anciãos têm o mesmo acesso do administrador. Quem estava como "Ancião" passa a valer como Administrador na hora, e o cadastro é regravado como `admin` na primeira vez que um administrador abre a tela **Usuários**. As regras do Firestore aceitam o valor antigo `anciao` como administrador, para ninguém perder acesso no meio da troca.

**Dois organizadores ao mesmo tempo.** A escala ganhou um número de versão. Ao trocar um horário, o app grava só aquele horário em cima da versão que está no banco naquele momento (transação do Firestore): se outra pessoa mudou outro horário, a mudança dela é mantida. Se ela mudou o **mesmo** horário enquanto você editava, nada é apagado: aparece "Fulano mudou este horário enquanto você editava" e a tela mostra a versão nova. "Gerar escala" e "Publicar" só gravam se ninguém mexeu desde que você abriu a escala. Embaixo da escala aparece "Última alteração: nome, data e hora".

**Equilíbrio entre semanas.** Ao gerar a escala, o app olha as últimas 4 escalas (enquetes anteriores que não são rascunho) e dá prioridade a quem participou menos. Cada participação média por escala vale meia participação da semana atual, então o equilíbrio da semana continua mandando e as regras (limite das irmãs, par fixo, trio, ponto de votação) continuam valendo. Pode ser desligado em cada enquete, em *Regras da escala*. Os números ficam em `SEMANAS_EQUILIBRIO` e `PESO_HISTORICO` (`public/js/escala.js`).

**Minha escala.** Nova seção no menu para quem tem o acesso ligado a um publicador (votantes e organizadores). Mostra os próximos horários da pessoa nas escalas publicadas, agrupados por dia, com os companheiros de equipe. Cada horário tem o link **Google Agenda** (bom para Android), e o botão **Levar tudo para o calendário** baixa um arquivo `.ics` (abre direto no Calendário do iPhone), com lembrete 1 hora antes. Os horários que já passaram ficam numa seção recolhida.

**Busca.** Campo de busca nas listas de **Publicadores**, **Usuários** e **Links de acesso**. Não diferencia acento nem maiúscula ("marcia" acha "Márcia") e aceita mais de uma palavra.

**Arquivos novos:** `public/js/busca.js`, `public/js/agenda.js` (regras da Minha escala e do calendário), `public/js/telaMinha.js`, `tests/melhorias.test.mjs`. Também: `scripts/apps-script/` (backup automático no Google Drive, ver o README da pasta).

**Publicação (feita em 18/11/2026):** merge da branch `melhorias-em-breve` no `master` e `npm run deploy:regras` (regras do Firestore com o perfil antigo `anciao` valendo como administrador).

**Depois de publicar:** um administrador abre Menu > Usuários uma vez, para o app regravar os cadastros antigos de "Ancião" como Administrador. Quem já tinha instalado o app no celular recebe a versão nova na próxima abertura com internet.


## v3.0 — Configuração de pontos

**Menu > Pontos** (Servo Ministerial e Administrador; também pelo botão **Configurar pontos** em Enquetes). Lista dos pontos com:
- **Adicionar**, **renomear**, mudar a **ordem** (↑ ↓) e **Remover**;
- **Em uso**: só os pontos em uso vêm marcados numa enquete nova (guardado em `config/geral`, campo `pontosPausados`);
- **Salvar alterações** com confirmação quando há nome trocado ou ponto removido, avisando quem votava só nos pontos removidos (essas pessoas passam a ver todos os pontos).

Trocar o nome de um ponto atualiza o "Onde vota" dos publicadores, os horários de costume e as enquetes **em rascunho**. Enquetes abertas, encerradas ou publicadas continuam com o nome antigo, porque os votos e a escala delas usam o nome do ponto como chave.

**Fim da "enquete de evento".** O botão *Nova enquete de evento* e o campo *Tipo* saíram: semanas com congresso ou assembleia usam a enquete normal, com dias desmarcados e bloqueios. Enquetes antigas do tipo evento continuam aparecendo como "Evento". O editor da enquete não cria mais pontos novos (antes ele os acrescentava sozinho à configuração): isso agora é feito só em Menu > Pontos. O cadastro do publicador oferece só os pontos da configuração.

**Arquivos novos:** `public/js/pontos.js` (regras, testadas em `tests/pontos.test.mjs`) e `public/js/telaPontos.js`. Sem mudança nas regras do Firestore (a configuração já era gravada pelos organizadores).


## v3.1 — Auditoria, privacidade, trocas e novo visual

**Impressão, Excel e escala na tela.** Mesmas cores do app. Impressão: uma folha A4 deitada por ponto, com faixa verde (ponto e período), cabeçalho verde-escuro, horários em verde-claro, textos centralizados, reuniões em bege, "Pregação" em cinza e rodapé com a legenda e a data. Excel: uma aba por ponto no mesmo desenho, com título mesclado e linhas zebradas. As cores do Excel vêm da biblioteca **xlsx-js-style** (carregada pelo jsDelivr depois da SheetJS comum); se ela não carregar, a planilha sai igual, sem cores. A escala na tela ficou centralizada, com cabeçalho verde-escuro.

**Auditoria.** Coleção `auditoria`: cada ação de organizador (gerar, trocar pessoas, publicar, enquetes, votos lançados por outra pessoa, publicadores, importação, pontos, usuários, links, backup, limpeza) e cada aceite de privacidade ou pedido de troca vira um registro com nome, perfil e hora do servidor. Menu > **Auditoria** (administrador) com busca e filtro por área; cada escala tem **Histórico desta escala** (organizadores). Ninguém edita um registro; os com mais de 3 meses saem em "Apagar dados antigos". Regras: cada um registra só em nome próprio (uid e nome conferidos, hora do servidor); votante só registra privacidade e trocas.

**Aceite de privacidade.** No primeiro acesso (conta ou link pessoal), a pessoa lê o aviso e marca "Li e concordo" antes de usar o app. Grava `privacidadeAceitaEm` e `privacidadeVersao` no próprio usuário (a regra só deixa a pessoa mudar esses dois campos). O administrador vê a data em Usuários e em Links de acesso. O aviso agora cita reservas, pedidos de troca, auditoria e o backup no Drive.

**Reserva ("só se precisar").** Na tela de votar, cada horário tem três estados: posso (verde), só se precisar (bege tracejado) e desmarcado. A reserva fica em `reserva` no voto, não entra no gerador e não gera aviso se a pessoa for escalada. Aparece no editor do horário ("reserva neste horário") e na lista de votos.

**Preciso trocar.** Na Minha escala, cada horário futuro tem **Preciso trocar** (motivo opcional). O pedido fica em `enquetes/{id}/trocas`. Na Escala, os organizadores veem **Pedidos de troca** com os substitutos: reservas primeiro, depois quem marcou o horário, ordenados por participações, com aviso de quem está no limite. Um toque troca a pessoa (com o controle de versão da escala), encerra o pedido, registra na auditoria e oferece avisar o substituto pelo WhatsApp. Também dá para dispensar o pedido. A pessoa pode cancelar o próprio pedido.

**Importar publicadores.** Em Publicadores > **Importar**: envia .xlsx/.csv ou cola as linhas da planilha (colunas Nome, Gênero, Telefone, Onde vota, Precisa de trio). A prévia separa quem será cadastrado, quem tem erro (com o motivo e a linha) e quem já existe. Modelo em Excel para baixar.

**Arquivar enquetes.** Enquetes encerradas ou publicadas podem ser arquivadas: saem da lista, da Escala e dos Votos, sem apagar nada. "Mostrar as enquetes arquivadas" traz de volta.

**Internet fraca.** Firestore com cache persistente no aparelho (`persistentLocalCache`); o service worker guarda as bibliotecas (Firebase, Excel, fontes), então o app abre sem internet; voto feito offline fica guardado e é enviado quando a conexão volta; faixa "Sem internet" no topo. Mudanças na escala continuam precisando de internet (usam transação).

**Arquivos novos:** `public/js/relatorios.js`, `auditoria.js`, `telaAuditoria.js`, `trocas.js`, `importar.js`, `tests/v31.test.mjs`; testes novos em `tests-regras/regras.spec.mjs`.

**Para publicar:** merge no `master` e `npm run deploy:regras` (as regras mudaram: auditoria, trocas e aceite de privacidade). Sem as regras novas, o aceite de privacidade falha e ninguém consegue passar da tela de aceite.

## v3.2 — Votação em dois passos (20/11/2026)

- Quem vota em mais de um ponto agora vê **uma grade única de horários** ("Em quais horários posso?") e, logo abaixo, caixinhas **"Onde quero participar?"**. Os horários valem para todos os pontos marcados (posso e reserva).
- O próprio votante escolhe os pontos. O campo "Onde vota" do cadastro continua como **restrição opcional** feita pelo organizador: só aparecem as caixinhas dos pontos liberados.
- Horários bloqueados em um ponto não são copiados para ele.
- Link "Preciso de horários diferentes em um ponto específico" abre a tela antiga, por ponto. Votos antigos com horários diferentes por ponto abrem direto nela, sem perder nada.
- Organizadores continuam vendo os votos separados por ponto. Nenhuma mudança nas regras do Firestore.
- Código novo: `public/js/votoUnico.js` (lógica pura) e `tests/votoUnico.test.mjs`.
- Para publicar: aprovar o merge (o deploy roda os testes antes).


## v3.6 — Voto sem a opção de reserva (22/11/2026)

A opção "só se precisar" (reserva) saiu: agora **um toque marca "posso" e outro toque desmarca**. A legenda da votação, a contagem, a lista de votos, o editor do horário e os substitutos dos pedidos de troca não falam mais em reserva. Substituto sugerido é sempre quem marcou o horário, primeiro quem participou menos.

Votos antigos com reserva: a marcação é ignorada (não conta como "marcou" nem como substituto) e some quando a pessoa salvar o voto de novo. Sem mudança nas regras do Firestore.

## v3.5 — Notificações no celular e app Android (21/11/2026)

**Avisos na barra de notificação** (detalhes em [NOTIFICACOES.md](NOTIFICACOES.md)): nova enquete (todos), "Falta o seu voto" (botão **🔔 Notificar quem falta** na aba Votos), escala publicada (cada escalado recebe os próprios horários), pedido de troca (organizadores) e "Você entrou na escala" (substituto). O toque abre o app na aba certa (`?aba=...`).
- Ativar: faixa "Receber avisos no celular?" na primeira vez ou Menu > **🔔 Avisos no celular** (também desativa). iPhone só com o app na tela de início.
- Como funciona: o app guarda o token do aparelho em `dispositivos` e grava o pedido de aviso em `notificacoes`; o script do Google (`scripts/apps-script/Notificacoes.gs`, no mesmo projeto do backup) envia a cada 5 minutos pela API HTTP v1 do Firebase Cloud Messaging, com a conta dona do projeto (sem chave de servidor e sem plano pago); o `sw.js` mostra a notificação (eventos `push` e `notificationclick`).
- Regras novas no Firestore para `dispositivos` e `notificacoes` (**rodar `npm run deploy:regras`**). Falta colar a chave Web Push em `firebase-config.js` (`chaveNotificacoes`) e ativar o script (`ativarNotificacoes`).
- Pedidos enviados são apagados depois de 30 dias e aparelhos sem uso há 3 meses saem da lista (junto com o backup diário). O backup não inclui `dispositivos`.

**App Android** (detalhes em [APP_ANDROID.md](APP_ANDROID.md)): .apk gerado no PWABuilder (Trusted Web Activity), enviado pelo WhatsApp. O app abre o próprio site, então as atualizações continuam automáticas. O `firebase.json` passou a publicar a pasta `.well-known` (para o `assetlinks.json`, que esconde a barra de endereço).

Testes novos: `tests/notificacoes.test.mjs` e regras em `tests-regras/regras.spec.mjs`.

## v3.4 — Uma vez por dia e escala enviada como imagem ou PDF (21/11/2026)

**Cada pessoa no máximo uma vez por dia.** O gerador não coloca a mesma pessoa em dois horários do mesmo dia, nem em pontos diferentes. Regra nova `regras.umPorDia` (ligada por padrão; desligue em Enquetes > Editar > Regras da escala > "Cada pessoa no máximo uma vez por dia"). Na validação, quem foi colocado duas vezes no mesmo dia num ajuste manual aparece em **vermelho** ("Fulano está mais de uma vez em segunda-feira, 23/11: …"). Os substitutos dos pedidos de troca também não incluem quem já está escalado naquele dia.

**Enviar a escala no grupo.** Os botões de imprimir e Excel deram lugar a:
- **Enviar imagem deste ponto** — uma imagem PNG do ponto aberto.
- **Imagens de todos os pontos** — uma imagem por ponto, todas de uma vez.
- **PDF com todos os pontos** — um PDF, uma página A4 deitada por ponto.

No celular abre a janela **Compartilhar** do aparelho: escolha o WhatsApp e o grupo. No computador (quando o navegador não tem essa janela) os arquivos são baixados, para anexar no WhatsApp Web. A imagem tem o mesmo visual da impressão (faixa verde, cabeçalho escuro, nomes centralizados um embaixo do outro, reuniões em bege, "Pregação" em cinza). **Imprimir** e **Exportar Excel** continuam no botão **Mais**.

Como é feito (`public/js/compartilhar.js`): `planoDaPagina()` calcula a posição de cada texto e retângulo (função pura, testada); `pintar()` desenha num `<canvas>`; o PDF é montado à mão (`pdfDeImagens()`), sem biblioteca, com a imagem JPEG em cada página; `compartilharArquivos()` usa a Web Share API (`navigator.share` com arquivos) e baixa os arquivos quando ela não existe. Funciona sem internet.

Sem mudança nas regras do Firestore. Testes novos em `tests/umPorDia.test.mjs` e `tests/compartilhar.test.mjs`.

## v3.3 — Equipes do mesmo gênero e par fixo "de preferência" (21/11/2026)

**Equipes do mesmo gênero.** O gerador só monta duplas e trios só de irmãos ou só de irmãs. A exceção é o casal com par fixo (basta um dos cadastros apontar para o outro): os dois saem juntos e podem completar um trio com mais alguém. Na validação, uma equipe de irmão com irmã que não são casal aparece em **vermelho** ("Equipe com irmão e irmã que não são casal"). Os substitutos sugeridos nos pedidos de troca também respeitam essa regra. Quem está sem gênero no cadastro não bloqueia.

**Par fixo com três opções** (Regras da escala, no editor da enquete; campo `regras.parFixo`):
- **De preferência com o par** (`preferencia`, padrão): o casal entra como uma unidade sempre que os dois estão livres (marcaram, não estão em outro ponto e não passaram do limite). Se o par não puder, a pessoa entra sozinha e forma equipe com alguém do mesmo gênero. Não mostra aviso de "sem o par".
- **Só com o par** (`sempre`): como era antes. Sem o par, a pessoa fica de fora do horário, e o ajuste manual sem o par mostra o aviso amarelo.
- **Não considerar o par fixo nesta enquete** (`ignorar`).

Enquetes antigas guardavam só `parFixoJunto`: `false` continua valendo como "não considerar"; `true` (que era o padrão) passa a valer como "de preferência".

Sem mudança nas regras do Firestore. Testes novos em `tests/escala.test.mjs`.

## v3.7 — Rodapé com copyright (23/11/2026)

Rodapé no mesmo modelo do AlpDesk: faixa escura com linha verde no topo, "TPMobile © 2026" e "Desenvolvido por Albert Argolo". Aparece na tela de entrada e dentro do app, e não sai na impressão. Fica no `index.html` (um só lugar), com o estilo `.rodape-site` em `app.css`. Sem mudança nas regras do Firestore.

## v3.9 — Prazo da votação, lembrete na véspera e aviso de mudança (25/11/2026)

**Prazo da votação.** No editor da enquete, campo novo **"A votação fecha em"** (data e hora; opcional). Enquete nova já vem com a véspera do primeiro dia às 20h; ao duplicar, o prazo anda 7 dias junto com as datas.
- O votante vê "⏰ A votação fecha domingo, 29/11 às 20h"; o card da enquete e o texto do WhatsApp também mostram o prazo.
- No horário, o app trava a votação na hora e o script do Google muda a enquete para **encerrada** em até 5 minutos, registra no histórico como "TPMobile (automático)" e avisa os organizadores ("10 de 12 votaram. Já dá para gerar a escala").
- A partir das **18h**, quem ainda não votou numa enquete que fecha nas próximas 30 horas recebe "⏰ A votação fecha amanhã às 20h" (uma vez por enquete).
- Reabrir uma votação com o prazo vencido pede para mudar o prazo antes. O organizador continua podendo lançar votos por alguém depois do prazo.
- Guardado na enquete como `prazo` (texto ISO em UTC; `null` = sem prazo). `public/js/prazo.js` tem as contas (testadas).

**Lembrete na véspera.** Todo dia, a partir das 18h, quem está escalado no dia seguinte recebe "🛒 Amanhã você está no carrinho: 06:00 às 08:00 – Bairro Novo, com Ana." Só vale para escalas publicadas.

**Aviso quando a escala muda.** Se um organizador troca alguém num horário de escala **já publicada**, quem entrou recebe "Você entrou na escala: …, com Fulano" e quem saiu recebe "Você não está mais na escala em …". Quem pediu troca também é avisado quando ela é resolvida ("✅ Troca resolvida: Gil entra no seu lugar").

As tarefas automáticas ficam no `Notificacoes.gs`, dentro da mesma rodada de 5 minutos (não precisa de gatilho novo): `encerrarPorPrazo_`, `rotinaDiaria_` (`lembrarVespera_` e `avisarPrazo_`). Para testar o lembrete sem esperar as 18h: executar `testarLembreteVespera`. **Para valer, copie o `Notificacoes.gs` novo para o projeto do Apps Script.** Sem mudança nas regras do Firestore. Testes novos em `tests/prazo.test.mjs`.

## v3.10 — Menu novo (25/11/2026)

- **Barra de botões fixa embaixo** (só no celular): votante tem **Votar · Minha escala · Escala · Menu**; organizador tem **Enquetes · Votos · Escala · Menu**. A tela aberta fica em verde e um pontinho laranja indica pendência. No computador continua só o botão Menu do alto. A barra "Salvar meus votos" fica logo acima dela, e ela não sai na impressão.
- **Menu em grupos**: Para mim, Organizar a semana, Cadastros, Administração, Preferências e Sobre, com **ícone** em cada item.
- **Contadores** (só organizadores): "faltam N" em Votos (enquete aberta), "N troca(s)" em Escala (pedidos abertos na escala publicada) e "N aguardando" em Usuários (só administrador). São atualizados a cada troca de tela, sem atrapalhar se falhar.
- Código: `public/js/menu.js` (grupos, atalhos e contadores, testados em `tests/menu.test.mjs`); desenho em `shell.js`; estilos `.barra-baixo`, `.menu-icone` e `.menu-contador` em `app.css`. Sem mudança nas regras do Firestore.

## v3.11 — "Avisar no grupo" (25/11/2026)

O botão "Texto do WhatsApp" da enquete passou a se chamar **Avisar no grupo** e a mensagem ficou curta: título da enquete, prazo ("Vote até domingo, 29/11 às 20h"), link do app e, se houver, os dias sem carrinho (assembleia, congresso). Dias, horários e pontos não vão mais na mensagem, porque o irmão já vê tudo no app. A janela ganhou o botão **Abrir no WhatsApp**, além de Copiar.

## v3.12 — Tela Início (25/11/2026)

O app passa a abrir na tela **Início** (primeiro botão da barra de baixo e primeiro item do menu):
- **O que fazer agora:** "⏰ Falta o seu voto" com o prazo e o botão **Votar agora**, ou "✅ Você já votou" com **Mudar meu voto**.
- **Seu próximo horário** na escala publicada (dia, horário, ponto e dupla), com atalho para a Minha escala e o pedido de troca.
- **Resumo da semana** (servos e administradores): quantos votaram, votação encerrada esperando a escala, escala publicada com trocas abertas e acessos aguardando aprovação; cada linha leva para a tela certa. Atalhos: Nova enquete, Avisar no grupo, Gerar escala e Enviar escala.
- **Mural de novidades:** servos e administradores escrevem (**+ Escrever**): título, texto e "mostrar até" (opcional, depois some sozinha); podem avisar todos no celular na hora. Mostra as 5 mais recentes, com o selo **Novo** para quem ainda não viu (marca por pessoa, neste aparelho). Editar e apagar ficam registrados no histórico (área "Novidades").
- **Atalhos grandes:** Votar, Minha escala, Escala completa e Avisos no celular.

Código: `public/js/telaInicio.js` (tela), `public/js/novidades.js` (regras do mural, testadas em `tests/novidades.test.mjs`). Coleção nova `novidades` no Firestore com regras próprias: todos com acesso leem; servos e administradores escrevem (**rodar `npm run deploy:regras`**).

## v3.13 — Perfil no link pessoal, sem usuário duplicado (25/11/2026)

**Por que duplicava.** Todo link pessoal criava um usuário **Votante** em cada aparelho que o abria. Quando um administrador promovia a pessoa a Servo em Usuários, só aquele aparelho mudava: o próximo celular (ou o app instalado) criava outro Votante. A tela Usuários mostrava uma linha por aparelho.

**Links de acesso.**
- Coluna nova **Perfil**: antes de tocar em **Gerar link**, escolha Votante, Servo Ministerial ou Administrador. Quem abrir o link já entra com esse perfil, em qualquer aparelho.
- Num link que já existe, trocar o perfil vale na hora para o link e para todos os aparelhos que já entraram por ele. **Gerar novo** mantém o perfil do link antigo.
- Link de **Administrador** pede confirmação (dá acesso a tudo sem senha). O app não deixa tirar o perfil do único administrador.
- Se o publicador **já entra com e-mail e senha**, aparece "Já entra com e-mail (perfil)" e o app pergunta antes de gerar um link (seria um segundo acesso da mesma pessoa). **Gerar links para quem ainda não tem** pula essas pessoas.
- A mensagem do WhatsApp de um link de Servo ou Administrador diz o perfil e reforça que não pode ser encaminhada.

**Usuários.**
- **Uma linha por pessoa:** os aparelhos do mesmo link ficam juntos ("Link pessoal · 3 aparelho(s)"). Salvar, Remover acesso, Reativar e Excluir valem para todos os aparelhos, e o perfil e o nome salvos também vão para o link.
- Se os aparelhos da pessoa estavam com perfis diferentes (as duplicações antigas), a linha avisa: confira o perfil e toque em **Salvar** para igualar tudo.
- Aviso "também entra pelo link pessoal" / "também entra com e-mail" quando a mesma pessoa tem os dois acessos.
- **Unificação automática dos duplicados antigos:** na primeira vez que um administrador abre Usuários ou Links de acesso, o app iguala o perfil de todos os aparelhos de cada link (fica o maior: se um aparelho já tinha sido promovido a Servo, todos viram Servo) e grava esse perfil no link, para o próximo aparelho já entrar certo. Aparelhos com acesso removido continuam removidos. Fica registrado na Auditoria ("Unificou acessos duplicados do link pessoal"). Quem tem conta de e-mail **e** link continua com os dois acessos, só com o aviso.
- **Remover acesso** de quem entra pelo link também desativa o link, para um celular novo não entrar de novo; **Reativar** liga o link de volta como Votante.

**Regras do Firestore:** quem entra pelo link só pode gravar o perfil que o link dá (links antigos, sem o campo, continuam dando Votante). Teste novo em `tests-regras/regras.spec.mjs`.

Código: `public/js/acessos.js` (regras puras: perfil do link, agrupar aparelhos, contas de e-mail do publicador), testado em `tests/acessos.test.mjs`; mudanças em `links.js`, `usuarios.js`, `data.js` (`atualizarConvite` e perfil vindo do link) e `firestore.rules`.

**Para publicar:** merge no `master` **e `npm run deploy:regras`** (sem as regras novas, um link de Servo ou Administrador dá erro de permissão ao entrar). Depois, um administrador abre Menu > Usuários uma vez: os duplicados são unificados sozinhos.

## v3.14 — Reforço de segurança (25/11/2026)

Nada muda na tela para os irmãos. Detalhes e passo a passo em [docs/SEGURANCA.md](SEGURANCA.md).

- **App Check (reCAPTCHA v3, invisível):** o app prova para o Firebase que é o TPMobile de verdade. Só liga quando a chave for colada em `chaveAppCheck` (`firebase-config.js`); a aplicação (Enforce) é feita no console depois de alguns dias olhando as métricas.
- **Política de conteúdo (CSP)** e `Permissions-Policy` nos cabeçalhos do site (`firebase.json`): o navegador só roda scripts do próprio site, do Firebase e do reCAPTCHA. O script de "o app não conseguiu iniciar" saiu de dentro do `index.html` para `js/falha-inicio.js`.
- **Bibliotecas de Excel no próprio site:** saem do cdnjs/jsdelivr e passam para `public/vendor`, copiadas do npm por `scripts/copiar-bibliotecas.mjs` (roda sozinho no `npm install` e no deploy do GitHub). A **leitura** de planilhas (importar publicadores) usa a SheetJS **0.20.3**, que corrige as falhas da 0.18.5; a xlsx-js-style continua só para **gerar** a escala em Excel e o modelo.
- **Regras do Firestore mais rígidas:**
  - voto do votante: só os campos do voto (`disponibilidade`, `nome`), com tamanho limitado;
  - pedido de troca do votante: só os campos do pedido, motivo até 200 letras (também ao pedir de novo);
  - auditoria: o perfil gravado tem de ser o perfil real de quem fez; textos com limite;
  - aviso de pedido de troca: um por pedido (id `troca~enquete~pedido~criadoEm`, conferido pelas regras), sem avisos repetidos.
  Testes novos em `tests-regras/regras.spec.mjs` e `tests/notificacoes.test.mjs`.

**Para publicar:** merge no `master` (o deploy do GitHub instala e copia as bibliotecas) **e `npm run deploy:regras`**. No seu computador, rode `npm install` uma vez depois do `git pull` (cria `public/vendor`). Para ativar o App Check, siga o docs/SEGURANCA.md.

## v3.15 — App Check ligado (25/11/2026)

- Chave de site do App Check preenchida em `firebase-config.js` e app registrado no Firebase (App Check > Apps > TPmobile: **Registrado**).
- O provedor passou a ser o **Google Cloud Fraud Defense** (antigo reCAPTCHA Enterprise, `ReCaptchaEnterpriseProvider`), porque o reCAPTCHA clássico foi descontinuado.
- O Cloud Firestore continua **Não aplicado**: por enquanto o App Check só mede. Aplicar depois de alguns dias, conforme o docs/SEGURANCA.md.

## v3.16 — Abertura mais rápida (25/11/2026)

Depois da v3.14 o app ficou mais lento para abrir: a biblioteca de Excel (415 KB) era baixada em todo carregamento, antes de o app começar.
- A biblioteca de Excel agora carrega **só quando alguém gera uma planilha** (escala em Excel ou modelo de importação), pela função `carregarExcel()` em `js/nucleo.js`.
- O módulo do App Check é baixado junto com os outros módulos do Firebase, e não depois deles.

## v3.17 — Abertura bem mais rápida (25/11/2026)

Medição no site (v3.16): uns 2,3 s só para baixar os ~38 arquivos do app, porque o service worker buscava cada um na internet a cada abertura, numa cadeia (um arquivo puxa o outro).
- **Arquivos do app vêm do aparelho:** ao instalar uma versão, o service worker baixa todos os arquivos de uma vez para uma "gaveta" com o nome da versão; ao abrir, usa essa gaveta (no teste: 38 arquivos em ~0,2 s). Nunca mistura arquivo novo com antigo.
- **Versão nova chega sozinha:** o navegador confere se há versão nova; se houver, baixa inteira em segundo plano e o app **recarrega sozinho** quando isso acontece nos primeiros 20 s (e a pessoa não está digitando nem com uma janela aberta); senão, aparece na próxima abertura.
- **Nome da versão automático:** o deploy do GitHub troca `VERSAO` no `sw.js` pelo código do commit, então toda publicação gera uma versão nova, mesmo se alguém esquecer de mudar.
- **Conferência antes de publicar:** `npm run verificar` agora confere que todo arquivo de `public/js` está na lista do `sw.js` e que todos os arquivos da lista existem (se faltar um, a versão nova não instalaria).
- As três primeiras buscas no banco (configuração, enquetes e publicadores) agora vão juntas.

## v3.18 — Internet fraca ou sem internet (30/11/2026)

**O problema:** com a internet fraca aparecia "O app não conseguiu iniciar — atualize com Ctrl+F5" (até no celular, onde não existe Ctrl+F5), e sem internet o app voltava para a tela de login.
- O aviso aparecia sempre depois de 8 s, mesmo o app ainda carregando; e com internet fraca o Firebase espera uns 10 s pelo servidor antes de usar os dados guardados no aparelho.
- Qualquer leitura que falhasse na abertura mandava para o login (parecia que a pessoa tinha saído da conta).

**O que mudou:**
- **Abertura rápida com internet fraca:** na abertura, o app pergunta ao servidor e, se ele não responder em 3,5 s, usa os dados guardados no aparelho (faixa "Internet fraca. Mostrando os dados guardados…"). Continua buscando em segundo plano; quando chega, a faixa vira "Dados atualizados · **Atualizar tela**" (não troca a tela sozinho para não atrapalhar quem está votando). Teste com servidor demorando 10 s: abre em ~3,9 s (antes passava de 10 s).
- **Sem internet:** abre com os dados do aparelho. Se ainda não há nada guardado, mostra "A internet está fraca ou desligada" com **Tentar de novo** e abre sozinho quando a internet voltar, sem mandar para o login.
- **Aviso de demora:** depois de 8 s mostra "A conexão está lenta — o app ainda está abrindo" com **Tentar de novo** (recarrega a página). Erro de verdade mostra "Não foi possível abrir o app"; a dica do F12 só aparece no computador. Sem internet, diz "Sem internet".
- Se as bibliotecas do Firebase não baixarem, a mensagem fala da internet (antes mandava conferir o `firebase-config.js`).

Código: `correr()` / `rapido` em `data.js` (leitura com prazo), `renderSemConexao()` e `atualizarEmSegundoPlano()` em `sessao.js`, faixa `#faixa-guardados` em `shell.js`, avisos em `js/falha-inicio.js`. Testado com um Firestore simulado (normal, fraca, sem internet, sem nada guardado e login demorando).

## 30/11/2026 — App Check aplicado, chave do app guardada e scripts do Google corrigidos

Sem versão nova do app (o site não mudou).
- **App Check aplicado** no Cloud Firestore (97–98% dos pedidos já verificados). Site, backup e notificações conferidos depois.
- **Chave do app Android** guardada no repositório privado `TPmobile_bkp` (pasta `android/`); senhas no Gerenciador de Senhas do Google. `docs/APP_ANDROID.md` atualizado.
- **Apps Script corrigido:** o `Código.gs` estava com o conteúdo das notificações (o backup tinha sumido), e backup e notificações falhavam com "PROJETO is not defined". Cada código voltou para o seu arquivo; backup manual e notificações automáticas funcionando. O `Notificacoes.gs` agora confere se o código do backup está no projeto e avisa com clareza. Tabela "qual código vai em cada arquivo" em `scripts/apps-script/README.md`.

## v3.19 — Tela Hoje, relatório do mês e restaurar backup (30/11/2026)

- **Tela "Hoje"** (Menu > Para mim > Hoje, e atalho "Quem está hoje" na tela Início), para todos os perfis: quem está em cada ponto hoje ou amanhã, pelas escalas publicadas. O horário de agora fica em verde ("Agora"), a próxima equipe em bege ("Próximo") e os horários que já passaram ficam apagados. Ponto sem ninguém escalado no dia vira uma linha só. Servos e administradores tocam no nome para abrir o WhatsApp de quem tem telefone cadastrado.
- **Relatório do mês** (Menu > Administração > Relatório do mês), **só para o administrador**: escolha o mês e veja, para cada publicador, quantas vezes foi escalado, em quantos dias diferentes, em cada ponto, quantos horários marcou como "posso" e a última vez. Mostra também o total de horários com equipe, a média por pessoa, quem marcou que podia mas não foi escalado e quem não marcou nem participou. Botão **Baixar planilha (Excel)** com as cores do app. Conta só as escalas publicadas.
- **Restaurar backup** (Menu > Privacidade e dados, só o administrador): escolha o arquivo baixado pelo app ou o automático da pasta "TPMobile Backups" do Drive. O app mostra a prévia (publicadores novos e alterados, enquetes novas e que já existem, votos, escalas, pedidos de troca, perfis que mudam), deixa escolher as partes, **baixa um backup de agora** e só então grava. **Nada é apagado**: o que está no backup é gravado por cima e o que falta é criado. Contas de acesso não são criadas; só o perfil das contas que existem (nunca o de quem está restaurando). Fica registrado na Auditoria.
- **Ferramentas de desenvolvimento atualizadas:** `firebase` 12 e `@firebase/rules-unit-testing` 5 (só para os testes das regras), e o `@grpc/grpc-js` corrigido via `overrides`. O `npm audit` não mostra mais nenhum aviso alto (o que vai para o site já estava com 0). Nova verificação **Dependências** no GitHub: roda todo dia 1º, quando o `package.json` muda, ou à mão (Actions > Dependências > Run workflow).

Código: `hoje.js` / `telaHoje.js`, `relatorioMes.js` / `telaRelatorio.js`, `restaurar.js` (+ trecho em `dados.js`); testes em `tests/hoje.test.mjs`, `tests/relatorioMes.test.mjs` e `tests/restaurar.test.mjs`.

**Depois do merge, no seu computador:** `git pull` e `npm install` (as ferramentas mudaram de versão). As regras do Firestore não mudaram.

## v3.20 — Vídeos de ajuda dentro do app (30/11/2026)

- **Vídeos de ajuda** (Menu > Sobre > Vídeos de ajuda): o "Como votar" para todos; os vídeos dos organizadores (criar a enquete, acompanhar a votação, montar e publicar a escala, pedidos de troca) para servos e administradores; "Cadastros e acessos" só para o administrador. Gravados no modo demonstração (nomes de exemplo), sem narração, no formato do celular.
- **Atalhos para o "Como votar":** na tela de entrada (abaixo de "Recebeu um link pessoal?") e no aviso "Falta o seu voto" da tela Início.
- Os vídeos ficam em `public/videos/` (cerca de 9 MB no total) e **não entram no cache do app**: só são baixados quando alguém toca para assistir. Precisam de internet.

Código: `videos.js` (+ trechos em `app.js`, `shell.js`, `sessao.js`, `telaInicio.js`, `sw.js` e `app.css`); teste em `tests/videos.test.mjs`. Para regravar os vídeos quando o app mudar bastante, troque os arquivos `.mp4` e `.jpg` de `public/videos/` mantendo os mesmos nomes.

## v3.21 — Troca autorizada pelo organizador e aviso ao par (30/11/2026)

Regra: quando alguém pede substituição, **um servo ministerial ou o administrador autoriza** quem entra no lugar, e **o par (quem vai junto no horário) é avisado da troca**.

- Em Escala > Pedidos de troca, tocar no nome do substituto agora pede confirmação: *"Autorizar Fulano no lugar de Ciclano? (horário) — quem vai junto também recebe o aviso."* Só organizadores veem esse painel e só eles podem mudar a escala (regra do Firestore, que não mudou).
- Ao autorizar, saem três avisos no celular: para o substituto ("Você entrou na escala"), para quem pediu ("Troca resolvida") e, **novo**, para o par ("🔄 Troca no seu horário: Fulano não vai poder ir. Ciclano vai com você…").
- Depois de autorizar abre a janela **"Troca autorizada"** com botão de WhatsApp para o substituto, o par e quem pediu, cada um com a mensagem pronta. Quem não tem telefone cadastrado aparece com "avise pessoalmente".
- Em Minha escala, quem pediu vê: "Troca pedida: aguardando um organizador autorizar quem vai no seu lugar."

Código: `trocas.js` (`parceirosDaTroca`, `mensagemParceiro`, `mensagemQuemPediu`), `notificacoes.js` (`avisoParceirosTroca`), `telaEscala.js` (`resolverTroca`, `avisosDaTrocaPeloWhats`), `telaMinha.js`; teste em `tests/notificacoes.test.mjs`. O script de notificações do Google não precisou mudar.

## v3.22 — Novidades com foto e link de PDF (30/11/2026)

- **Foto na novidade:** ao escrever uma novidade, o botão **📷 Adicionar foto** abre a câmera ou a galeria. O próprio celular diminui a foto antes de enviar (lado maior até 1280 px, JPEG; uma foto de 4 MB vira cerca de 150–250 KB). No mural a foto aparece dentro da novidade; tocando, abre em tela cheia. Ao editar dá para **trocar** ou **tirar** a foto; apagar a novidade apaga a foto junto.
- **Link do PDF:** campo **"Link do PDF (opcional)"**. Só aceita links do Google Drive ou Google Docs (`https://drive.google.com/...` ou `https://docs.google.com/...`). No mural aparece o botão **📄 Abrir PDF**. O PDF precisa estar compartilhado como "Qualquer pessoa com o link: leitor".
- **Limites:** uma foto por novidade; a foto fica num registro separado (`novidadesFotos/{id}`, mesmo id da novidade) com no máximo ~700 mil letras de base64 (cerca de 500 KB), bem abaixo do limite de 1 MB do Firestore; só servos e administradores enviam ou apagam; todos com acesso veem.
- Sem custo extra: não usa o Cloud Storage (que exigiria o plano pago). A política de conteúdo (CSP) não mudou: ela já permitia imagens `data:`.

Código: `novidades.js` (`linkPdfValido`, `medidasReduzidas`, `FOTO_MAX`), `telaInicio.js` (formulário, prévia, `reduzirFoto`, fotos do mural), `data.js` (`lerFotoNovidade`, `salvarFotoNovidade`, `excluirFotoNovidade`, id criado antes para a foto), `firestore.rules` (campos `pdf` e `temFoto`, coleção `novidadesFotos`); testes em `tests/novidades.test.mjs` e `tests-regras/regras.spec.mjs`.

**Depois do merge, no seu computador:** `git pull` e **`npm run deploy:regras`** (as regras do Firestore mudaram; sem isso, publicar novidade com foto ou PDF dá "sem permissão").

---
## v3.23 — Correções da revisão de bugs e esteira única de publicação (03/12/2026)

Revisão completa do código (03/12/2026). Correções:

1. **Voto feito sem internet que não chegava a tempo:** se a votação fechasse antes de a internet voltar, o servidor recusava o voto e a pessoa não ficava sabendo. Agora o app anota o voto pendente no aparelho e, quando a internet volta (ou na próxima abertura), confere no servidor. Se não chegou, abre a janela **"Seu voto não foi registrado"**, orientando a falar com um servo ou administrador. A mensagem de "sem internet" também avisa que o voto só conta se chegar antes de a votação fechar.
2. **Tela antiga reabrindo enquete fechada:** abrir/encerrar votação, arquivar e publicar escala agora mudam **só o campo que mudou** (`atualizarEnquete`, com `updateDoc`), em vez de regravar a enquete inteira a partir da cópia do aparelho. Ao salvar o editor, o app confere a enquete no servidor: se a situação mudou depois que o editor foi aberto (ex.: o prazo fechou a votação), mantém a do servidor, a não ser que o pedido seja abrir a votação.
3. **Voto depois do prazo:** a enquete ganha o campo `prazoEm` (o mesmo prazo, como data do Firestore), e as regras recusam voto do votante depois dele. Antes, dava para votar até ~5 minutos depois do prazo (o tempo de o script fechar a votação). O organizador continua podendo lançar o voto de alguém depois do prazo. Enquetes antigas sem `prazoEm` continuam como antes; o campo é criado na próxima vez que a enquete for salva.
4. **Tela de Escala do votante em branco:** se a publicação ficasse pela metade (enquete "publicada", escala ainda não liberada), o votante via a tela vazia. Agora aparece "A escala ainda não foi publicada".
5. **Restaurar backup nunca aumenta acesso:** quem foi removido ou rebaixado depois do backup continua com o acesso de hoje. A prévia mostra quem ficou assim. Diminuir acesso continua possível.
6. **Links duplicados:** o botão **"Gerar links para quem ainda não tem"** fica travado ("Gerando links…") até terminar. Antes, um segundo toque gerava tudo de novo e a mesma pessoa ficava com dois links (aconteceu com 7 pessoas em 21/11; os duplicados foram apagados em 03/12/2026).

Automação:

- **Esteira única** (`deploy.yml`): no `master`, os testes do código **e** os das regras precisam passar antes de publicar; o CSS é refeito no próprio GitHub (`npm run css`); duas publicações nunca rodam ao mesmo tempo. O fluxo **Testes** passa a rodar só nos outros branches.
- **Regras publicadas pelo GitHub:** passo novo, desligado até dar a permissão à conta de serviço (veja `docs/PUBLICAR.md`).
- **Dependabot** (`.github/dependabot.yml`): todo mês abre pedidos para atualizar as bibliotecas e as ações do GitHub.

Código: `votoPendente.js` (novo), `votar.js` (`avisarVotosPerdidos`, `conferirVotosPendentes`), `sessao.js`, `enquetes.js`, `telaEscala.js`, `data.js` (`atualizarEnquete`, `getEnqueteDoServidor`, `esperarEnvios`, `prazoEm`), `restaurar.js` (`nivelDoPerfil`), `dados.js`, `links.js` (`gerarTodosLinks` com trava), `firestore.rules` (`votacaoAceitaVoto`); testes em `tests/votoPendente.test.mjs`, `tests/restaurar.test.mjs` e `tests-regras/regras.spec.mjs`.

**Depois do merge, no seu computador:** `git pull` e **`npm run deploy:regras`** (as regras mudaram), a não ser que a publicação das regras pelo GitHub já esteja ligada.

---
## v3.24 — Aviso dos links de Administrador e limpeza das marcas do script (03/12/2026)

Etapa 2 do plano de 03/12/2026 (`docs/MELHORIAS.md`).

- **Aviso dos links de Administrador:** na tela **Links de acesso** aparece uma caixa vermelha listando quem tem link de **Administrador** (acesso total, sem senha). O texto orienta a passar a pessoa para e-mail e senha e deixar o link como Votante ou Servo Ministerial. Se não houver nenhum link de Administrador, a caixa não aparece.
- **Limpeza das marcas do aviso de prazo:** cada aviso de prazo deixava uma marca `prazoAvisado-...` nas propriedades do Apps Script, e nada apagava. Agora a rotina diária (18h) apaga as marcas de enquetes que já não estão abertas (`limparMarcasPrazo_`).

Código: `acessos.js` (`linksDeAdministrador`), `links.js` (caixa de aviso), `scripts/apps-script/Notificacoes.gs` (`limparMarcasPrazo_`, chamada em `rotinaDiaria_`); teste em `tests/acessos.test.mjs`.

**Depois do merge:** atualizar o `Notificacoes.gs` no Apps Script (copiar o conteúdo novo por cima do antigo e salvar). As regras do Firestore **não** mudaram.

---
## v3.25 — Código pessoal e nova tela de entrada (03/12/2026)

Decidido em 03/12/2026: **só o administrador principal entra com e-mail e senha**; todos os outros entram pelo link ou pelo código.

- **Código pessoal:** cada link ganha um código curto de 8 caracteres (ex.: `ABCD-2345`), sem 0/O nem 1/I/L para ninguém confundir. O código leva ao mesmo acesso do link (mesmo perfil, conta como mais um aparelho). Pode ser digitado com ou sem traço, em maiúscula ou minúscula.
- **Tela Links de acesso:** coluna **Código** com **Copiar**; **Enviar no WhatsApp** manda o link e o código na mesma mensagem; **Gerar novo** troca os dois; **Revogar** desliga os dois. Os links que já existiam ganham código automaticamente na primeira vez que o administrador abre a tela (ninguém precisa entrar de novo).
- **Tela de entrada nova:** "Digite o seu código" em destaque (o campo também aceita o link colado). **"Criar conta" foi removido.** E-mail e senha ficam num link pequeno, "Entrar com e-mail e senha".
- **Menu > Meu código de acesso:** quem entrou por link ou código vê o próprio código, para usar em outro celular.
- O aviso vermelho dos links de Administrador (v3.24) deixou de sugerir e-mail e senha.

Por dentro: o código é o id do documento `codigos/{codigo}`, que guarda só `conviteId`; o convite guarda o campo `codigo`. Convite e código são gravados juntos (`writeBatch`). Ao entrar pelo código, o app entra anônimo, lê `codigos/{codigo}`, descobre o convite e segue o mesmo caminho do link. As regras deixam **ler** um código conhecido, mas **não listar**; só o administrador cria e apaga; o formato é conferido no servidor.

Código: `codigo.js` (novo: `gerarCodigo`, `lerEntrada`, `formatarCodigo`, `mensagemDoAcesso`), `data.js` (`criarConvite` com código, `criarCodigoPara`, `conviteDoCodigo`, `getConvite`, `revogarConvite`), `links.js` (coluna Código, códigos dos links antigos, `copiarCodigo`, `mostrarMeuCodigo`), `sessao.js` (`renderLogin`, `entrarComCodigo`), `shell.js`, `app.js`, `css/app.css`, `firestore.rules` (`codigos`); testes em `tests/codigo.test.mjs` e `tests-regras/regras.spec.mjs`.

**Depois do merge:** as regras do Firestore mudaram. Se a variável `PUBLICAR_REGRAS` já está como `sim`, o GitHub publica sozinho; senão, `npm run deploy:regras`. Depois, o administrador abre **Menu > Links de acesso** uma vez para criar os códigos dos links existentes.

---
## v3.25.1 — Cores verdes de volta (03/12/2026)

- **Problema:** depois da v3.25 o site ficou com cores misturadas (botões azuis e header verde). A esteira da v3.23 refazia o `tailwind.css` no GitHub (`npm run css`), mas o verde do app não estava no `tailwind.config.js`, só no `tailwind.css` pronto do repositório. Refeito, o arquivo voltava para o azul padrão do Tailwind.
- **Correção:** o deploy não refaz mais o CSS (publica o `tailwind.css` do repositório, que é verde). As cores verdes também foram para o `tailwind.config.js`, e o `npm run verificar` agora trava a publicação se o botão principal (`bg-blue-600`) não for o verde `rgb(15 122 104)`.
- Quatro classes usadas nas telas novas e que não existiam no `tailwind.css` (aviso vermelho dos links de Administrador e janela do voto perdido) foram trocadas por classes que existem ou por classes do `app.css`.

---
## v3.26 — Tema claro, escuro ou automático (03/12/2026)

- **Menu > Preferências > Tema** (e também no alto da tela de entrada): cada toque troca entre **claro → escuro → automático**. O automático segue o tema do celular ou do computador, e troca junto se o celular mudar com o app aberto. A escolha fica guardada no aparelho; o padrão continua **claro**.
- O tema é aplicado **antes** de a página aparecer (`js/tema-inicio.js`, no `<head>`), para o app não piscar branco ao abrir no escuro. A cor da barra do celular acompanha o tema.
- **Imagem, PDF e impressão da escala continuam claros** em qualquer tema (são desenhados com cores fixas; as cores escuras valem só na tela).
- Como o `tailwind.css` do repositório não é refeito (v3.25.1), as cores escuras são sobrepostas no fim do `css/app.css`, classe por classe. O teste `tests/tema.test.mjs` confere que toda cor clara do Tailwind usada no app tem a versão escura. **Ao usar uma cor nova do Tailwind, acrescente a versão escura no `app.css`.**

Código: `tema-inicio.js` (novo), `nucleo.js` (`TEMAS`, `temaAtual`, `proximoTema`, `rotuloTema`), `app.js` (ação `tema`), `shell.js` (menu), `sessao.js` (tela de entrada), `index.html`, `sw.js`, `css/app.css`; teste em `tests/tema.test.mjs`. As regras do Firestore **não** mudaram.

## v3.26.1 — Vídeos de ajuda regravados (03/12/2026)

- **"Como votar"** regravado com a nova tela de entrada: o primeiro passo agora mostra o **código pessoal** (link ou código pelo WhatsApp, sem senha). Duração: 1min45.
- **"4. Pedidos de troca"** mostra a confirmação da autorização e a janela **"Troca autorizada"** com o WhatsApp do substituto, do par e de quem pediu (regra da v3.21).
- **"5. Cadastros e acessos"**: legenda dos links atualizada para "link e código pessoal".
- Os outros três vídeos dos organizadores foram regravados e saíram iguais (as telas deles não mudaram).

---
## v3.27 — Firebase do navegador atualizado (04/12/2026)

- O app carregava o Firebase **10.14.1**, e os testes usavam o **12.19.0**. Agora o navegador também usa o **12.19.0**.
- Antes de trocar, conferido em 04/12/2026: nenhuma mudança das versões 11, 12 e 13 quebra o que o app usa (login, banco, App Check e notificações); a única exigência nova é o navegador entender JavaScript ES2020 (celulares e navegadores dos últimos anos entendem). Os cinco módulos da 12.19.0 existem no servidor do Google e têm todas as 39 funções que o app chama; e um teste ao vivo com o Firebase de verdade (entrar anônimo, App Check obrigatório, ler do banco, apagar a conta de teste) passou.
- **Teste novo** `tests/firebase-versao.test.mjs`: trava a publicação se a versão do navegador (`FIREBASE_VERSAO` em `data.js`) ficar diferente da versão do pacote `firebase` dos testes (`package-lock.json`). Quando o Dependabot atualizar o pacote, atualize `FIREBASE_VERSAO` no mesmo pedido.
- **Dependabot:** passa a ignorar a versão 4 do Tailwind (muda o jeito de gerar o CSS; ver v3.25.1).

Pedidos do Dependabot abertos em 04/12/2026: **#4, #5 e #6** (ações `setup-node`, `setup-java` e `checkout` do GitHub) podem entrar se os Testes estiverem verdes, e tiram os avisos de "Node.js 20 is deprecated". **#7** (Firebase 13, rules-unit-testing 6 e Tailwind 4) **não deve entrar como está**: feche-o; o Dependabot abre de novo só com o que vale (sem o Tailwind 4).

---
## v3.28 — Firebase 13.4.0 (04/12/2026)

- O Dependabot abriu o pedido **#8** (Firebase 12.19.0 → 13.4.0 e `@firebase/rules-unit-testing` 5 → 6, já sem o Tailwind 4). Os testes das regras passaram; os do código falharam **de propósito**, pelo teste da v3.27: o pacote dos testes iria para a 13.4.0 e o app continuaria na 12.19.0.
- Este complemento entra **no mesmo pedido** e passa o app (`FIREBASE_VERSAO` em `data.js`) para a **13.4.0**.
- Conferido antes, em 04/12/2026: a versão 13.0 não tem mudança que quebre login, banco, App Check ou notificações (as mudanças que quebram são só do AI Logic, que o app não usa); os cinco módulos da 13.4.0 existem no servidor do Google com todas as funções que o app usa; e o teste ao vivo com o Firebase de verdade (entrar anônimo, App Check obrigatório, ler do banco, apagar a conta de teste) passou.

---
## v3.29 — Registro de erros e Apps Script pelo GitHub (04/12/2026)

Etapas 3 e 4 do plano (`docs/MELHORIAS.md`), adiantadas de 05/12 para 04/12.

**Registro de erros**
- Quando algo dá errado no aparelho de alguém, o app grava um registro curto na coleção `erros`: erro de JavaScript que ninguém tratou, operação que falhou sem tratamento e ação que mostrou a mensagem vermelha (salvar, gerar escala...). Guarda a mensagem, os detalhes técnicos, a tela, quem era, o navegador e a versão do app.
- **Não** registra falta de internet, erros de extensões do navegador nem a mesma mensagem repetida; no máximo 10 registros por abertura do app.
- **Menu > Administração > Erros recentes** (só o administrador): os últimos 100, com "Detalhes técnicos" e o botão para apagar a lista.
- Regras: qualquer pessoa logada grava um registro curto sobre ela mesma (tamanhos conferidos no servidor); só o administrador lê e apaga; ninguém altera.
- O script do Google apaga os registros com mais de **30 dias** (na limpeza diária, junto com os avisos antigos).

**Apps Script pelo GitHub (clasp)**
- Fluxo novo `.github/workflows/apps-script.yml`: quando algo em `scripts/apps-script/` muda no `master`, o GitHub envia `appsscript.json`, `Codigo.gs` e `Notificacoes.gs` para o projeto "TPMobile Backup" com o clasp. Fim do copiar e colar.
- Precisa ligar uma vez: segredo `CLASPRC_JSON` e variável `APPS_SCRIPT_ID` (passo a passo em `scripts/apps-script/README.md`). Sem eles, o fluxo só avisa e termina sem erro.

Código: `erros.js` e `telaErros.js` (novos), `nucleo.js` (`ganchoErro` em `tentar`), `data.js` (`registrarErro`, `listarErros`, `apagarErros`), `menu.js`, `shell.js`, `app.js`, `sw.js`, `css/app.css`, `firestore.rules` (`erros`), `scripts/apps-script/Notificacoes.gs` (`DIAS_GUARDAR_ERROS`), `.github/workflows/apps-script.yml`, `.gitignore`; testes em `tests/erros.test.mjs` e `tests-regras/regras.spec.mjs`.

**Depois do merge:** as regras do Firestore mudaram e sobem sozinhas pelo deploy (`PUBLICAR_REGRAS`). Para o `Notificacoes.gs` novo chegar ao Apps Script: ligue o envio pelo GitHub (README do apps-script) e rode **Actions > Apps Script > Run workflow**; ou, até ligar, copie o arquivo à mão.

---
## v3.30 — Notificações mais resistentes (04/12/2026)

**O que a investigação encontrou.** A "taxa de erros" de 38% (enviarNotificacoes) e 43% (fazerBackup) no Apps Script vem quase toda de 28 a 30/11, quando o script ainda estava sendo montado (o Código.gs chegou a ter o conteúdo errado). Desde 01/12 sobra cerca de 1 falha por dia em 288 rodadas, todas do lado do Google: a trava recusada ("Há muitas operações de LockService") e rodadas que ficaram presas 8 minutos até o Google responder "erro do servidor". O backup diário rodou certo todos os dias desde 01/12. Os avisos já enviados chegaram a todos os aparelhos cadastrados (ex.: 4 enviados, 0 falhas).

**O que mudou no `Notificacoes.gs`**
- Trava recusada pelo Google: o script sai sem erro e a próxima rodada (5 minutos depois) faz o trabalho.
- Falha passageira do FCM (Google fora do ar, limite de envios, autorização vencida, sem resposta): espera 2 s e tenta de novo. Se ainda falhar, o aviso **continua pendente** e sai na próxima rodada, até 6 tentativas (cerca de 30 minutos). Antes, ele era marcado como "enviada" e quem não recebeu ficava sem.
- Quem já tinha recebido não ganha notificação dobrada: a "tag" faz a nova substituir a anterior.
- Cada aviso é tratado separado: um aviso com problema não trava mais os que vêm depois. O aviso guarda `tentativas` e `ultimoErro`; na 6ª falha vira `falhou`.
- Rodada passou de 4 minutos: para e deixa o resto para a próxima (o Google derruba em 6).
- Aparelho com token de outro projeto (`SENDER_ID_MISMATCH`) também sai da lista, como os desinstalados.

Código: `scripts/apps-script/Notificacoes.gs`; testes novos em `tests/apps-script-envio.test.mjs` (o script roda numa imitação do Apps Script).

**Depois do merge:** o fluxo **Apps Script** do GitHub envia o arquivo sozinho (confira em Actions). Nada muda no site.

---
## Documentação revisada (04/12/2026, sem versão nova do app)

- `COMO_ENTRAR.md` reescrito para o **link e código pessoal** (v3.25): sem "Criar conta"; e-mail e senha só para o administrador principal; Menu > Meu código de acesso; texto pronto para o grupo.
- `GUIA_ORGANIZADORES.md`: troca **autorizada** com aviso ao par (v3.21), novidades com **foto e PDF** (v3.22), **vídeos de ajuda**, tela **Hoje**, relatório do mês, restaurar backup e **Erros recentes**.
- `README.md`: linha da versão enxuta (o histórico fica só aqui), código pessoal, tema, Hoje, vídeos, troca autorizada, novidades com foto, relatório, restaurar backup, erros recentes e App Check.
- `APP_INSTALAVEL.md`, `CONFIGURAR_FIREBASE.md` (primeiro administrador criado no console, sem "Criar conta"), `SEGURANCA.md` (login) e cabeçalho do `MELHORIAS.md`.

## v3.31 — Testes de ponta a ponta, backup completo e site de prévia (06/12/2026)

Etapas 5 e 6 do plano (`docs/MELHORIAS.md`).

- **Testes de ponta a ponta** (`tests-e2e/fluxo.spec.mjs`, `npm run test:e2e`): um robô (Playwright + Chromium) usa o app ligado aos emuladores do Firebase e faz a semana inteira: o votante entra pelo link e vota; o administrador entra com e-mail e senha, gera e publica a escala; o votante pede troca; o administrador autoriza o substituto; o backup baixado traz o pedido de troca. Roda no GitHub a cada envio e **trava a publicação** se falhar. Quando falha, as fotos das telas ficam anexadas na execução (`telas-do-robo`).
- O app só fala com os emuladores quando o robô pede e o endereço é `localhost` (`emuladorDoTeste` em `data.js`); no site oficial nada muda. O `firebase.json` ganhou o emulador de login (porta 9099).
- **Backup completo:** o "Baixar backup" agora inclui os **pedidos de troca** de cada enquete e o **mural de novidades** (texto, PDF e se tem foto; as fotos ficam de fora por serem grandes), e faz as buscas **em paralelo** (antes era um pedido de cada vez). O restaurar já sabia ler os pedidos de troca.
- **Site de prévia** (`.github/workflows/previa.yml`): publica o branch no canal `previa` do Firebase Hosting, num endereço fixo, para testar no celular antes do merge. **Desligado até você ligar:** precisa liberar o domínio da prévia no reCAPTCHA do App Check e no login do Firebase e criar a variável `PREVIA_LIGADA` (passo a passo em `docs/PUBLICAR.md`). A prévia usa o mesmo banco do site oficial.

---
## v3.32 — Publicadores duplicados (15/12/2026)

**O problema.** Ao cadastrar um publicador, às vezes apareciam vários registros iguais. Três causas, todas reproduzidas no modo demonstração:
1. O botão **Salvar** continuava ativo durante a gravação. Com internet lenta, cada toque a mais criava outro registro (4 toques = 4 registros).
2. Se o cadastro era gravado mas o ajuste do **par fixo** falhava, a tela mostrava erro; ao salvar de novo, nascia um segundo registro.
3. O botão **Cadastrar** da importação tinha o mesmo defeito do item 1.

**O que mudou**
- O botão trava e mostra "Salvando…" até terminar (`comBotaoTravado` em `nucleo.js`).
- O número (id) do publicador nasce com o formulário. Salvar de novo grava por cima do mesmo registro.
- Nome que já existe (sem diferenciar acento, maiúscula ou espaço): o app pergunta se é outra pessoa antes de cadastrar.
- Sem internet, o app avisa na hora e mantém o formulário aberto, em vez de ficar esperando.

Os registros duplicados que já existem **não** são apagados por esta versão.

Código: `publicadores.js`, `nucleo.js`, `busca.js`, `css/app.css`, `sw.js`; testes em `tests/duplicados.test.mjs`. As regras do Firestore não mudaram.

---
## v3.33 — Excluir publicador cancela o link de acesso (15/12/2026)

**O problema.** Excluir um publicador não apagava o link pessoal dele. O link continuava funcionando, sem aparecer em Links de acesso, e quem já tinha entrado seguia com acesso.

**O que mudou**
- Quando o **administrador** exclui um publicador, o link, o código e os aparelhos da pessoa são cortados junto. A pergunta de confirmação avisa.
- O **Servo Ministerial** continua podendo excluir, mas as regras do banco não deixam ele mexer em links. Nesse caso o app avisa, e o administrador vê em **Links de acesso** os links de cadastros excluídos, com o botão **Cancelar esses links**.
- Quem entrou por link não consegue excluir o próprio cadastro (perderia o acesso).
- Contas de e-mail e senha não são apagadas.

Código: `publicadores.js`, `links.js`, `acessos.js`, `nucleo.js`, `app.js`, `sw.js`; testes em `tests/acessos.test.mjs`. As regras do Firestore não mudaram.

## v3.34 — Erros recentes sem "Script error." (17/12/2026)

Os 4 registros de 15/12 (Elianne, Regina Santos e Tais, todos no Safari do iPhone, na tela Início) eram "Script error." sem nenhum detalhe. Esse texto aparece quando o erro acontece dentro de um script de **outro site** — no TPMobile, o reCAPTCHA que o App Check carrega do Google. Por segurança, o navegador esconde a mensagem verdadeira, então não há o que corrigir no app; nas três pessoas o erro apareceu logo antes do novo login pelo app instalado na tela de início (que no iPhone tem armazenamento separado do Safari), e duas já votaram normalmente.
- O registro passa a **ignorar** "Script error." sem arquivo e sem pilha (`ehErroDeScriptExterno` em `erros.js`, testado).
- Para os outros erros, guarda **arquivo, linha e coluna** quando o navegador não manda a pilha (comum no Safari), para facilitar achar o problema.

## v3.35 — Ativar avisos: nunca mais "não acontece nada" (17/12/2026)

Alguns irmãos tocavam em **Ativar** e nada acontecia. O botão esperava para sempre por uma de três coisas: a resposta à pergunta de permissão (em alguns Androids o Chrome mostra só um sininho discreto na barra de endereço), o service worker (se ele não se instalou na primeira abertura) ou o endereço do aparelho no Firebase.
- O botão vira **"Ativando…"** na hora do toque e aparece "Se o celular perguntar, toque em Permitir".
- Cada etapa tem **tempo limite** (permissão 30 s, service worker 10 s, endereço 20 s, gravação 15 s) e, se passar, uma mensagem diz o que fazer.
- Se o service worker não estiver instalado, o app tenta instalar de novo antes de desistir. No iPhone, a busca do endereço é tentada uma segunda vez (a primeira às vezes falha).
- Link aberto **dentro do WhatsApp** (ou Instagram/Facebook): a faixa e a tela de avisos explicam como abrir no Chrome ou no Safari, porque por dentro desses apps não há notificação. iPhone com iOS antigo (antes do 16.4) ganha uma mensagem própria.
- Toda falha ao ativar fica em **Menu > Erros recentes** ("Avisos no celular"), com o aparelho e o navegador, para descobrir a causa.

Código: `notificacoes.js` (`comLimite`, `navegadorDentroDeApp`), `telaNotificacoes.js`, `telaErros.js`; testes em `tests/notificacoes.test.mjs`.

## v3.36 — Avisos no Samsung Internet (17/12/2026)

O registro de 17/12 às 13:40 (Valnei Argolo, **Samsung Internet no Android**) mostrou `[avisos/sem-resposta-da-permissao]`: o navegador não respondeu à pergunta de permissão em 30 s. Liberar nas configurações do Android não resolve sozinho, porque a permissão que o site usa é a do próprio navegador (por site), e o botão só some depois que o aparelho é registrado no Firebase.
- `pedirPermissao` (em `notificacoes.js`): se a permissão já está liberada, **não pergunta de novo** e segue direto para o registro; aceita a forma antiga (callback) e a nova (promessa) do `requestPermission`; e confere a permissão a cada meio segundo, porque no Samsung Internet a promessa pode nunca terminar.
- Mensagens próprias para o **Samsung Internet**: ☰ > Configurações > Sites e downloads > Notificações (ou abrir no Chrome).
- As mensagens de erro (vermelhas) ficam **10 s** na tela em vez de 4 s, e a do tempo esgotado 15 s; um toque fecha. Antes sumiam rápido demais para ler.

Testes em `tests/notificacoes.test.mjs`.

## v3.37 — Troca: perguntar a quem marcou o horário (17/12/2026)

Pedido do Albert: quem votou no horário e não foi escalado deve ser avisado quando alguém pede troca, e confirmar se pode ir.
- No quadro **Pedidos de troca** (aba Escala), o botão **🔔 Perguntar quem pode** avisa no celular quem marcou o horário, vota naquele ponto, é do gênero certo e não está escalado no horário (nem em outro horário do dia). Abre também uma janela com o WhatsApp de cada um, com a pergunta pronta.
- A pessoa vê em **Minha escala** o quadro **"Você pode ir no lugar?"** e toca em **Posso ir** ou **Não posso** (pode mudar de ideia enquanto o pedido estiver aberto). "Posso ir" avisa os organizadores no celular.
- Os nomes no pedido mostram **✅ pode ir**, **❌ não pode** ou **⏳ perguntado**, e quem pode ir aparece primeiro. A regra da v3.21 continua: **o organizador autoriza** quem entra.
- Ao autorizar, quem disse "Posso ir" e não foi escolhido recebe "Troca resolvida: você não precisa ir".
- Cancelar o próprio pedido passa a mudar só o status (não apaga respostas que chegaram nesse meio-tempo).

Dados: no pedido de troca, `convidados` (gravado pelo organizador), `convidadosEm` e `respostas` (`{ publicadorId: 'sim' | 'nao' }`).
Regras do Firestore: quem está em `convidados` lê o pedido e grava só a própria resposta, com o pedido aberto; e pode criar um aviso `troca-resposta` para os organizadores com id fixo `resposta~{enquete}~{pedido}~{publicador}` (um por pessoa e pedido). **Publicar as regras junto** (a variável PUBLICAR_REGRAS já faz isso no deploy). O script do Google não muda.

Código: `trocas.js`, `notificacoes.js`, `telaEscala.js`, `telaMinha.js`, `data.js`, `app.js`; testes em `tests/trocaConvite.test.mjs` e `tests-regras/regras.spec.mjs` (51 testes de regras passando no emulador).
