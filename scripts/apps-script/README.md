# Backup automático no Google Drive

Script do Google Apps Script que copia todo o Firestore do TPMobile para a pasta **TPMobile Backups** do seu Google Drive, todo dia entre 3h e 4h. Guarda 90 dias (igual à regra de retenção do app) e deixa de fora a coleção `convites` (links pessoais).

## Como instalar (uma vez)
1. Entre em https://script.google.com com a **mesma conta Google dona do projeto no Firebase** e clique em **Novo projeto**. Dê o nome "TPMobile Backup".
2. Engrenagem (Configurações do projeto) → marque **Mostrar arquivo de manifesto "appsscript.json" no editor**.
3. No editor, cole o conteúdo de `appsscript.json` e de `Codigo.gs` nos arquivos de mesmo nome. Salve (Ctrl+S).
4. Escolha a função `fazerBackup` e clique em **Executar**. Autorize (se aparecer "O Google não verificou este app": Avançado → Acessar). Confira a pasta no Drive.
5. Escolha a função `ativarBackupDiario` e clique em **Executar** (só uma vez).

Para desligar: execute `desativarBackup`. Se uma execução falhar, o Google manda um e-mail avisando.

## Publicar pelo GitHub (v3.29) — sem copiar e colar

Desde a v3.29, o GitHub envia os três arquivos para o Apps Script sozinho, com o **clasp** (ferramenta oficial do Google), toda vez que algo em `scripts/apps-script/` muda no `master` (fluxo `.github/workflows/apps-script.yml`). Para ligar, uma vez só:

1. **Ativar a API:** abra https://script.google.com/home/usersettings (com a conta dona do projeto) e ligue **API do Google Apps Script**.
2. **Fazer login no clasp**, no PowerShell (qualquer pasta):
   ```
   npx @google/clasp@3 login
   ```
   Abre o navegador: escolha a sua conta e clique em **Permitir**. Ao terminar, aparece "You are logged in".
3. **Copiar a credencial:** ainda no PowerShell, rode `notepad $env:USERPROFILE\.clasprc.json`, selecione tudo (Ctrl+A) e copie (Ctrl+C).
4. **Guardar no GitHub como segredo:** GitHub > **Settings** > **Secrets and variables** > **Actions** > aba **Secrets** > **New repository secret**. Nome `CLASPRC_JSON`, valor: cole o que copiou. **Add secret**.
5. **ID do projeto:** no Apps Script, abra o projeto "TPMobile Backup" > **Configurações do projeto** (engrenagem) > **ID do script** > copiar. No GitHub, aba **Variables** (não Secrets) > **New repository variable**. Nome `APPS_SCRIPT_ID`, valor: cole o ID.
6. **Primeiro envio:** GitHub > **Actions** > **Apps Script** > **Run workflow** > **Run workflow**. Deve terminar verde.
7. **Conferir no Apps Script:** os arquivos ficam `appsscript.json`, `Codigo.gs` e `Notificacoes.gs` (o antigo `Código.gs`, com acento, é trocado por `Codigo.gs`, com o mesmo conteúdo). Os gatilhos continuam os mesmos. Em **Execuções**, as próximas rodadas devem aparecer como "Concluído".

Cuidados:
- O envio **substitui o projeto inteiro** pelos arquivos do repositório: um arquivo criado só no editor do Apps Script é apagado. Mude sempre pelo repositório.
- O segredo `CLASPRC_JSON` dá acesso aos seus projetos do Apps Script: não compartilhe. Para cortar o acesso, remova o "clasp" em https://myaccount.google.com/permissions e refaça os passos 2 a 4.
- Se o fluxo falhar com "401" ou "invalid_grant", a credencial venceu: refaça os passos 2 a 4.

## Qual código vai em cada arquivo (atenção ao atualizar)

Só vale para quem ainda atualiza **à mão** (antes de ligar o envio pelo GitHub, acima). O projeto "TPMobile Backup" tem três arquivos, e cada um recebe o arquivo **de mesmo nome** do repositório:

| Arquivo no Apps Script | Colar o conteúdo de | O que faz |
|---|---|---|
| `appsscript.json` | `scripts/apps-script/appsscript.json` | Permissões |
| `Código.gs` | `scripts/apps-script/Codigo.gs` | Backup (e as configurações `PROJETO`, `BASE`… que as notificações usam) |
| `Notificacoes.gs` | `scripts/apps-script/Notificacoes.gs` | Notificações no celular |

O `Código.gs` precisa ficar **acima** do `Notificacoes.gs` na lista de arquivos. Em 30/11/2026 o `Código.gs` estava com o conteúdo das notificações: o backup sumiu e as notificações falhavam com "PROJETO is not defined". Agora o `Notificacoes.gs` confere isso e mostra uma mensagem clara. Depois de atualizar, confira em **Execuções** se as próximas rodadas aparecem como "Concluído".

## Notificações no celular (arquivo Notificacoes.gs)
O mesmo projeto também envia os avisos do app para o celular. Passo a passo em [docs/NOTIFICACOES.md](../../docs/NOTIFICACOES.md): atualizar o `appsscript.json` (permissão `firebase.messaging`), adicionar o arquivo `Notificacoes.gs`, executar `ativarNotificacoes` (uma vez) e `testarNotificacao`.

## O que vai no arquivo
Um `.json` por dia (`tpmobile-backup-AAAA-MM-DD_HH-mm.json`), com todas as coleções do banco do jeito que estão no Firestore: `publicadores`, `enquetes` (com as subcoleções `votos` e `escala` dentro de cada enquete, em `_subcolecoes`), `disponibilidadePadrao`, `config` e `usuarios`. O arquivo tem nomes e telefones: a pasta do Drive deve ficar só com você.

É diferente do botão **Baixar backup** do app (Menu > Privacidade e dados), que gera um resumo organizado para leitura. Os dois servem de cópia de segurança e os dois podem ser restaurados pelo app: Menu > Privacidade e dados > **Restaurar backup** (só o administrador; mostra uma prévia e baixa um backup de agora antes de gravar).

## Como funciona (para quem quer entender o código)
- O script usa a **sua** conta Google (`ScriptApp.getOAuthToken()`): por ser dona do projeto, ela lê o Firestore sem precisar de senha ou chave.
- Lê o banco pela API REST do Firestore, página por página (até 300 documentos por vez), e descobre as subcoleções de cada documento com `listCollectionIds`.
- As configurações (pasta, dias guardados, horário) ficam nas `const` do começo do `Codigo.gs`.
