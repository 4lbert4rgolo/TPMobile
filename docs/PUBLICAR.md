# Publicar uma versão nova

## Como funciona hoje (pelo GitHub)
O site é publicado sozinho pelo GitHub Actions (`.github/workflows/`):

1. **A cada envio ao GitHub** numa branch (menos o `master`), o fluxo **Testes** roda:
   - `npm test` e `npm run verificar` (testes do código e conferência da pasta `public`);
   - os testes das **regras do Firestore** no emulador;
   - os **testes de ponta a ponta** (v3.31): um robô abre o app nos emuladores e faz a semana inteira (veja abaixo);
   - o **site de prévia**, se estiver ligado (veja abaixo).
2. **Quando algo entra no `master`** (push ou merge de uma branch), o fluxo **Deploy para o Firebase Hosting** (v3.23: esteira única) faz, nesta ordem:
   1. testes do código, testes das regras do Firestore **e** testes de ponta a ponta (os três precisam passar);
   2. confere a pasta `public` e publica o site em https://tpmobile-81727.web.app (o CSS vai como está no repositório);
   3. publica as regras do Firestore (**só depois de ligado**, veja abaixo).

Para acompanhar: no GitHub, aba **Actions**. Verde = deu certo; vermelho = algo falhou e o site **não** foi publicado (o site anterior continua no ar).

### Passo a passo
1. Faça as mudanças numa branch e envie ao GitHub. Espere os **Testes** ficarem verdes.
2. Faça o merge da branch no `master` (pelo GitHub, em *Pull requests*, ou pelo terminal).
3. Se o arquivo `firestore.rules` mudou e a publicação das regras pelo GitHub ainda não foi ligada, publique as regras à mão (passo abaixo).
4. No computador, atualize a sua cópia: `git checkout master` e `git pull`.
5. Abra o site e atualize com **Ctrl+F5**. O app instalado no celular pega a versão nova na próxima abertura com internet.

## Testes de ponta a ponta (v3.31)
Arquivo `tests-e2e/fluxo.spec.mjs`. Um robô (Playwright, com o navegador Chromium) usa o app de verdade, ligado aos **emuladores** do Firebase (login e banco no próprio computador do GitHub, nada no banco oficial), e faz:
1. o votante entra pelo **link pessoal** e vota;
2. o administrador entra com **e-mail e senha**, **gera** e **publica** a escala;
3. o votante pede **troca** na Minha escala;
4. o administrador **autoriza** o substituto;
5. o administrador baixa o **backup**, que precisa trazer o pedido de troca.

Depois de cada passo o teste confere no banco do emulador se a gravação aconteceu. Se falhar, as fotos das telas ficam anexadas na execução, em **telas-do-robo**.
- Pelo terminal (precisa do Java): `npm install`, `npx playwright install chromium` e `npm run test:e2e`.
- O app só fala com os emuladores quando o robô pede e o endereço é `localhost`; no site oficial isso é ignorado (`emuladorDoTeste` em `data.js`).

## Site de prévia (v3.31, desligado até você ligar)
O fluxo **Site de prévia** (`.github/workflows/previa.yml`) publica o branch enviado num endereço separado (canal `previa` do Firebase Hosting), para testar no celular **antes** do merge. O endereço é sempre o mesmo (`https://tpmobile-81727--previa-XXXXXXXX.web.app`); cada envio troca o que está lá.

**Atenção:** a prévia usa o **mesmo banco** do site oficial. O que for feito nela (votos, escala, trocas) vale de verdade. Use para ver telas e testar com cuidado.

Para ligar (uma vez):
1. No GitHub: **Actions > Site de prévia > Run workflow** (escolha o branch). No fim do log aparece o endereço da prévia.
2. No Google Cloud (projeto TPMOBILE): **Segurança > reCAPTCHA** (Fraud Defense) > a chave do App Check > **Domínios** > adicione o domínio da prévia (`tpmobile-81727--previa-XXXXXXXX.web.app`) e salve. Sem isso, o App Check barra a prévia e ela não consegue ler o banco.
3. No Firebase: **Authentication > Configurações > Domínios autorizados** > adicione o mesmo domínio.
4. No GitHub: **Settings > Secrets and variables > Actions > Variables** > crie `PREVIA_LIGADA` com o valor `true`. A partir daí, todo envio de branch atualiza a prévia sozinho.

## Regras do Firestore

### Publicar as regras pelo GitHub (v3.23, precisa ligar uma vez)
O passo "Publicar as regras do Firestore" do deploy fica **desligado** até a conta de serviço do GitHub ter permissão para mexer nas regras. Para ligar:

1. Abra o **Google Cloud Console** do projeto `tpmobile-81727` > **IAM e administrador** > **IAM**.
2. Ache a conta de serviço que o GitHub usa (nome parecido com `github-action-...@tpmobile-81727.iam.gserviceaccount.com`) e clique no lápis.
3. **Adicionar outro papel** > **Administrador do Firebase Rules** (*Firebase Rules Admin*) > **Salvar**.
4. No GitHub: **Settings** > **Secrets and variables** > **Actions** > aba **Variables** > **New repository variable**: nome `PUBLICAR_REGRAS`, valor `sim`.

Pronto: a partir do próximo merge, o site e as regras sobem juntos, e o servidor fica sempre igual ao `firestore.rules` do repositório.

### Publicar as regras à mão (enquanto não ligar)
Na pasta do projeto:

```
firebase login
npm run deploy:regras
```

Ou: cole o conteúdo de `firestore.rules` em Firebase Console > **Firestore Database** > **Regras** e clique em **Publicar**.

A última mudança nas regras foi na **v3.23** (voto recusado depois do prazo da votação).

## Publicar pelo terminal (alternativa)
```
firebase login
npm run deploy
```
O `npm run deploy` primeiro **confere** a pasta `public` (se o `index.html` é o do app, se estão todos os arquivos e se a configuração do Firebase está preenchida) e só então publica. Se algo estiver errado, ele avisa e **não publica nada**. Prefira o GitHub: ele também roda os testes.

## Cuidados
- **Não rode `firebase init` de novo.** Ele cria um `public/index.html` de boas-vindas ("Firebase Hosting Setup Complete") e pergunta se pode sobrescrever o seu. Se perguntar "File public/index.html already exists. Overwrite?", responda **N**. O `firebase.json` e o `.firebaserc` já estão prontos.
- Ao criar arquivos novos em `public/js/`, acrescente-os também na lista `ARQUIVOS` do `public/sw.js` e troque a `VERSAO` (ex.: `tpmobile-v2.9` → `tpmobile-v3.0`). Assim o app instalado guarda a versão nova.
- Classes novas do Tailwind só funcionam depois de `npm install` e `npm run css` (o `tailwind.css` é gerado). Sem isso, use classes que já existem no arquivo.

## Se aparecer a página de boas-vindas do Firebase
1. Abra o console do Firebase > **Hosting** > **Histórico de versões** (Release history) e olhe a versão mais recente do domínio `tpmobile-81727.web.app`:
   - **Poucos arquivos (1 ou 2):** foi publicado o modelo do Firebase. Restaure o `public/index.html` do GitHub e publique de novo.
   - **Cerca de 30 arquivos e data de hoje:** o app foi publicado. Atualize com Ctrl+F5 ou teste numa janela anônima.
   - **Versão antiga, de antes das suas mudanças:** a publicação nova não aconteceu. Veja a aba **Actions** do GitHub para achar o erro.
   - **O app aparece mais abaixo na lista:** alguém voltou a uma versão antiga (Rollback). No menu da versão do app, escolha **Rollback** para ela, ou publique de novo.
2. Rode `npm run verificar` na pasta do projeto. Ele diz exatamente o que está errado.
