# TPMobile — melhorias recomendadas e prioridades

Atualizado em 18/11/2026, com a v2.9 publicada. Critério: o que protege os dados e a escala vem antes do que só deixa o app mais agradável.

## Já feito

| O quê | Versão |
|---|---|
| Tela Início com mural de novidades escrito pelos servos e administradores | v3.12 |
| "Avisar no grupo" com mensagem curta | v3.11 |
| Menu novo: barra de botões embaixo, grupos, ícones e contadores | v3.10 |
| Prazo da votação, lembrete na véspera (18h) e aviso quando a escala publicada muda | v3.9 |
| Voto mais simples: opção de reserva ("só se precisar") removida | v3.6 |
| Notificações no celular (FCM + script do Google) e app Android (.apk pelo PWABuilder) | v3.5 |
| Uma vez por dia por pessoa; escala enviada no grupo como imagem ou PDF | v3.4 |
| Equipes do mesmo gênero e par fixo "de preferência" | v3.3 |
| Auditoria, aceite de privacidade, reserva e "Preciso trocar", importar publicadores, arquivar enquetes, internet fraca, novo visual da impressão e do Excel | v3.1 |
| Configuração de pontos (Menu > Pontos) e fim da "enquete de evento" | v3.0 |
| Perfis: só Votante, Servo Ministerial e Administrador (anciãos = Administrador) | v2.9 |
| Evitar que dois organizadores se sobrescrevam (versão da escala, troca horário a horário) | v2.9 |
| Equilíbrio entre semanas (últimas 4 escalas, pode desligar por enquete) | v2.9 |
| "Minha escala" com Google Agenda e arquivo de calendário (.ics) | v2.9 |
| Busca em Publicadores, Usuários e Links de acesso | v2.9 |
| Backup automático diário no Google Drive (Apps Script, `scripts/apps-script/`) | v2.9 |
| Menu hambúrguer, `app.js` em módulos, privacidade e retenção de 3 meses, botão de backup | v2.8 |
| Testes automáticos no GitHub antes de cada publicação, inclusive das regras do Firestore no emulador | v2.8 |
| Visual verde e novo ícone | v2.7 |
| Telefone opcional no cadastro (Lembrar abre a conversa direto) | v2.6 |
| Avisar quem não votou, horários de costume, separador "/" | v2.5 |
| App instalável (PWA) e link pessoal para votantes | anteriores |

## ✅ Depois de publicar a v2.9 (18/11/2026)

1. Um administrador abre Menu > **Usuários** uma vez (regrava os antigos "Ancião" como Administrador).
2. Instalar o **backup automático no Google Drive** ([scripts/apps-script/README.md](../scripts/apps-script/README.md)), se ainda não foi feito.
3. Teste real com 2 ou 3 irmãos, incluindo a "Minha escala" no iPhone e no Android, e avisar o grupo sobre a nova seção.

## 🟢 Ideias para depois

Guardadas em 22/11/2026. Lembrete na véspera, prazo da votação e aviso de mudança foram feitos na v3.9.

| Ideia | Observação |
|---|---|
| ~~Tela "Hoje"~~ | **Feito na v3.19.** |
| ~~Relatório de participação do mês~~ | **Feito na v3.19** (só para o administrador). |
| ~~Restaurar dados a partir de um backup~~ | **Feito na v3.19** (só para o administrador, com prévia). |

## Ordem sugerida

1. Acompanhar o uso do prazo e do lembrete da véspera nas próximas semanas.
2. Avaliar a tela "Hoje" e o relatório do mês.

## 🗓️ Plano depois da revisão de bugs (03/12/2026)

A revisão de 03/12/2026 corrigiu 5 bugs e montou a esteira única de publicação (**v3.23**, veja `docs/AJUSTES.md`).
O que ficou para depois está abaixo, em ordem. Cada etapa vira uma branch própria, com testes, e é publicada antes da seguinte.
As datas estão na agenda do Google (terças à noite, 19h às 20h30).

| # | Quando | Etapa | O que fazer | Por quê |
|---|---|---|---|---|
| 0 | sáb 05/12 | **Publicar a v3.23** | Aplicar o pacote, fazer o merge, `npm run deploy:regras`. Dar o papel *Administrador do Firebase Rules* à conta de serviço do GitHub e criar a variável `PUBLICAR_REGRAS = sim` (veja `docs/PUBLICAR.md`). | Coloca as correções no ar; daí em diante as regras sobem sozinhas. |
| 1 | ter 08/12 | **Atualizar o Firebase do navegador** (v3.24) | Trocar `FIREBASE_VERSAO` em `data.js` de 10.14.1 para a 12 (a mesma dos testes). Testar login por link, e-mail, votar, notificações e App Check. | A versão 10 está velha; testes e app usando versões diferentes escondem problemas. |
| 2 | ter 15/12 | **Links de Administrador e limpeza do script** (v3.25) | Aviso na tela de Links quando houver link de Administrador sem senha, sugerindo passar a pessoa para e-mail e senha. No `Notificacoes.gs`, apagar as marcas `prazoAvisado-...` de enquetes que já fecharam. | Link de Administrador encaminhado dá acesso total; as marcas acumulam até bater no limite do Apps Script. |
| 3 | ter 22/12 | **Registro de erros** (v3.26) | Gravar numa coleção `erros` (com regra de tamanho) os erros que acontecem nos celulares; tela "Erros recentes" para o administrador; o script apaga os de mais de 30 dias. | Saber dos problemas sem depender de alguém reclamar no grupo. |
| — | ter 29/12 | *Folga (fim de ano)* | | |
| 4 | ter 05/01 | **Apps Script pelo GitHub** (clasp) | Publicar `scripts/apps-script` com o `clasp` numa ação do GitHub, a cada merge que mexer nessa pasta. | Hoje o script é copiado à mão; fácil esquecer e ficar diferente do repositório. |
| 5 | ter 12/01 | **Testes de ponta a ponta** (Playwright) | Um "robô" abre o app no emulador e faz: entrar pelo link, votar, gerar e publicar a escala, pedir troca. Roda no GitHub junto com os outros testes. | Pega bugs de tela e de fluxo (como os da v3.23) que os testes atuais não alcançam. |
| 6 | ter 19/01 | **Backup completo e site de prévia** | Backup do app incluindo pedidos de troca e novidades, com as buscas em paralelo (mais rápido). Site de prévia para cada branch (canal de prévia do Firebase Hosting); antes, liberar o domínio de prévia no reCAPTCHA do App Check e no login. | Backup mais confiável; testar no celular antes do merge, sem mexer no site oficial. |

Se uma etapa atrasar, as próximas andam uma semana; a ordem importa mais que as datas.
## Fora do TPMobile

- Notificação automática (push): feita na v3.5.
