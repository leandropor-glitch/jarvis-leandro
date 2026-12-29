# Felyx — ponto de continuação (16/10/2026, 17h10)

Leia este arquivo inteiro antes de qualquer coisa. Ele resume a conversa anterior com o Claude.

## Regras fixas do Leandro
- Felyx (escreve-se Felyx, fala-se "Félix"). Nunca dizer nem escrever "Alexa" nem "Jarvis".
- "20" ou "vinte" significa **Vinci**.
- Voz Algieba em todos os canais. ElevenLabs não.
- Navegar pelo Google Chrome, não pelo navegador embutido.
- Passos manuais em lista numerada. A última linha de mensagem que pede teste é o link clicável.
- Não mexer no app da Vinci (Tuya/OEM): decidido.

## Infraestrutura
- **n8n:** vinciautomacao.app.n8n.cloud, projeto O92IYnPANXQV7ZNk.
- **Repositório:** github.com/leandropor-glitch/jarvis-leandro (GitHub Pages).
  - **Projeto FX (29/12/2026):** o site www.vinciautomacao.com (/felyx, /leda, /scopo e /vinci) passou a buscar as páginas em https://felyx-vinci.github.io/projeto-fx/ (pasta `projeto-fx/` do repositório felyx-vinci/felyx-vinci.github.io). Mudança de página para o site entra lá. Este repositório fica como ponte para apps antigos.
  - Site do Felyx: `felyx.html` e `felyx-hud.html`.
  - App: `app/`. Projetos nativos: `apple/` e `android/`.
- **Mac Mini:** usuário leandroportella, macOS 27, Xcode 27.1 e Android Studio instalados. Acesso pelo Desktop Commander.
  - Ponte da casa em `~/jarvis-alexa-ponte`, porta 3456.
  - Túnel Cloudflare fixo pelo launchd: `com.vinci.felyx-ponte` e `com.vinci.felyx-tunel`. O endereço é avisado sozinho na Data Table felyx_ponte.
  - Tudo do app fica em `~/FelyxApp`:
    - `jarvis-leandro`: cópia do repositório.
    - `bin`: xcodegen, gradle 8.14.3 e jdk21. O Android precisa do JDK 21; o JBR 25 do Android Studio quebra o Gradle 8.
    - `chave-android`: keystore de envio da Play Store e suas senhas. Ainda falta backup.
    - `entregas`: Felyx.ipa, FelyxAI-1.0.0.aab e FelyxAI-teste.apk.

## Workflows n8n (todos publicados)
| Workflow | ID | Papel |
|---|---|---|
| Jarvis cópia Claude (cérebro) | vyAtvfh6nk5Es0lQ | Agente Claude Haiku. Lê o painel (Data Table) e tem a ferramenta "Ler notícia". Memória do dia `-r4` |
| Felyx — ponte Gemini Live | IusDICYBSZm8z00Q | /felix/token, /pergunta, /mercado, /noticias, /boasvindas |
| Felyx — ler notícia | HlIQSF1sptp6ACzJ | Abre a matéria e extrai o texto (sub-workflow do cérebro) |
| Felyx — WhatsApp | G4bV9cRAkRaGscBN | Meta Cloud API (+55 21 96778-9150, Phone ID 1379919548538322). Proteção contra duplicidade de transcritores. Comando da casa vai pelo atalho, sem IA |
| Felyx — atalho da casa | RwyNr64qIkjDe4QS | Comando simples vai direto para a ponte /acao ou /comando (cerca de 3 s) |
| **Felyx — app (login e casa)** | hsy4DwI0zHn5UYQD | POST /felix/app {acao}: codigo, verificar, senha, entrar, sessao, sair, casa, comando. O código vai primeiro pelo modelo de autenticação da Meta (`codigo_app_felyx`); se a Meta recusar, vai em texto simples |
| Felyx — utilitário Meta (modelo de autenticação) | 1dMldhWsMsgbizqT | Rodar à mão: cria/consulta o modelo `codigo_app_felyx` na WABA 1591473832732583. Pode ser arquivado quando o modelo estiver aprovado |

### Data Tables
| Tabela | ID | Conteúdo |
|---|---|---|
| felyx_painel | am8Jc1m5PlYUv2kU | Linhas noticias, mercado, boasvindas e aparelhos |
| felyx_whatsapp_contatos | rmHuadZik1GNY4Aq | contatos autorizados (números só na Data Table, não registrar aqui) |
| felyx_whatsapp_recentes | LYqLQTceKXvNoFqM | Mensagens recentes, usadas contra duplicidade |
| felyx_ponte | 3XOtOZtiF0ubkhY7 | Endereço do túnel da casa |
| felyx_app_usuarios | diqPFf01b6S5wlsQ | Senha em scrypt; código, ticket e sessões guardados só como hash |

## App Felyx AI Vinci (estado atual)
- **Uma página para quase tudo:** `app/index.html` serve iPhone, iPad, Mac, Vision Pro e Android, no layout aprovado de cada um (parâmetro `?p=ios|ipad|mac|vision|android`).
  - Login: número autorizado, código no WhatsApp e senha própria.
  - Seções: casa (cenas, aparelhos, favoritos), notícias e mercado, voz Gemini Live (Algieba), chat em texto.
  - Atalho do WhatsApp em Ajustes.
- **Apple** (`apple/`, gerado com XcodeGen a partir de `project.yml`):
  - Alvo multiplataforma FelyxAI (iOS, macOS, visionOS) usando WKWebView e mais:
    - microfone;
    - links externos abrindo fora do app;
    - token no Keychain;
    - Siri: Falar, Ativar cena, Comando da casa, Perguntar.
  - Alvo FelyxAI-TV: SwiftUI nativo (a TV não tem WebView). Respostas só em texto.
  - Bundle com.vinci.felyx, time **J3WX42F6Y7** (conta Individual).
  - Envio às lojas: `apple/enviar-lojas.sh` (archive + upload das 4 plataformas). iOS/visionOS/tvOS: archive sem assinatura (`CODE_SIGNING_ALLOWED=NO`); macOS: assinatura ad-hoc, senão o entitlement de sandbox não entra e a App Store recusa.
- **Android** (`android/`): WebView, atalhos do ícone (Falar, Casa, WhatsApp). O .aab de release está assinado.

## Feito em 16/10/2026 (tarde)
- **App Store Connect:** app **Felyx AI Vinci** criado (Apple ID 6823749242; iOS, macOS, tvOS, visionOS; pt-BR; SKU felyx-ai-vinci). Os 4 builds 1.0.0 (1) foram enviados e o iOS já aparece como "Pronta para envio" no TestFlight. https://appstoreconnect.apple.com/apps/6823749242
- **Play Console:** app **Felyx AI Vinci** criado na conta Vinci Lab (id 4972361764809538063, pacote com.vinci.felyx). `FelyxAI-1.0.0.aab` publicado no **teste interno**, com a lista "Teste EU". Link para o testador entrar: https://play.google.com/apps/internaltest/4700990083462037162
- **Meta:** modelo de autenticação `codigo_app_felyx` (pt_BR, botão copiar código, expira em 10 min) criado na WABA; estava **PENDING** no fim da sessão. O login já tenta o modelo e cai para texto enquanto não aprovar.
- **Cérebro:** reconhece Joana e Felipinho pelo aviso "(Nome falando pelo app)" / "(Nome falando pelo WhatsApp)"; o workflow do WhatsApp agora manda esse aviso também. Testado: "Oi, Joana!".
- **Login real:** testado pelo GitHub Pages com o número do Leandro: o código chegou no WhatsApp (pelo caminho de texto). Falta só ele digitar o código e criar a senha.

## Próximos passos
1. **Lojas (parte do Leandro):** no App Store Connect, aceitar o acordo atualizado (Paid Applications Schedule, em Business, mesmo o app sendo grátis a tela pede) e preencher a ficha do app (capturas, descrição, privacidade) antes de enviar para revisão. No Play Console, concluir o painel "Começar a configuração do app" (classificação, política de privacidade, segurança de dados, público) antes de ir para produção.
2. **Meta:** conferir se o modelo `codigo_app_felyx` foi aprovado (rodar o workflow 1dMldhWsMsgbizqT); quando aprovar, o código passa a chegar mesmo fora da janela de 24 h.
3. **Backup da `chave-android`** (keystore da Play Store): ainda falta.
4. **Lista de pendências:** está na memória, em /areas/pendencias.md. O Leandro vai dividir os itens entre Claude, Gemini e ChatGPT.

## Versão 1.0.1 (16/10/2026, 18h20)
- Ícone oficial (marca/icone-oficial.png) e retrato novo do Felyx dentro do app (app/felyx-retrato.jpg, sem ciborgue, do cabelo ao V da camisa).
- Apple: 1.0.1 (2) enviada nas 4 plataformas com `apple/enviar-lojas.sh` (lista padrão de plataformas corrigida).
- Android: 1.0.1 (versionCode 2) publicada no teste interno da Play Console.

## 17/10/2026 (manhã) — app no TestFlight "não consegui conectar a voz"
- **Causa:** na noite de 16/10 o site felyx.html ganhou login (telefone + senha da casa; workflow `Felyx — login e acesso` Hh7SMvhAhGmYzjrn, tabelas felyx_acesso, felyx_config e felyx_sessoes) e a ponte Gemini Live passou a exigir sessão em `/felix/token`, `/felix/pergunta` e `/felix/boasvindas`. O app tem login próprio (hsy4DwI0zHn5UYQD, hash em felyx_app_usuarios) e não mandava sessão nenhuma → 401 → voz e chat do app pararam.
- **Correção:** sub-workflow novo **`Felyx — sessão válida?`** (fM6kN2wSnKzKIVjO): recebe `token`, aceita a sessão do site (felyx_sessoes) **ou** a do app (SHA-256 em felyx_app_usuarios.sessoes) e devolve { token, telefone, nome, expira, origem }. Os três nós "Verificar sessão" da ponte chamam esse sub-workflow; "Sessão ok?" e "Negar" ficaram iguais. A página `app/index.html` (versão 1.0.2) passou a mandar `?s=<token>` em /felix/token e `sessao` no corpo de /felix/pergunta, e volta para o login quando recebe 401/relogar. `FelyxAPI.perguntar` (Siri "Perguntar" e Apple TV) também manda `sessao` — isso só vale na próxima build nativa (project.yml já está em 1.0.2 (3)).
- Nada mudou no site felyx.html nem no login dele. Nenhuma build nova é necessária para iPhone/iPad/Mac/Android: a página é carregada do GitHub Pages.

## 17/10/2026 (13h) — casa fora do ar, cenas e "casa online"
- **Túnel da ponte morreu por fora** (~03h): o cloudflared ficou em loop "Unauthorized: Tunnel not found" e o script reavisava o endereço morto a cada 15 min (só olhava se o processo estava vivo). Reinstalado com `mac/instalar-tunel-fixo.sh` (agora o `felyx-tunel.sh` testa `$URL/` a cada 2 min e, com 2 falhas, derruba o cloudflared e sai; o launchd religa com endereço novo). Endereço novo avisado ao n8n às 13h14; lista de aparelhos atualizada (131 itens, 36 cenas).
- **Cenas na Amazon:** todas as 36 (Tuya/Smart Life) vêm com `supportsDeactivation:false` — a Amazon só aceita *ativar*; "desativar" devolve "Endpoint action and capabilities are null or empty". A cena **Cama** está configurada na Smart Life como *inverter*: cada ativação alterna acende/apaga (confirmado às 13h17–13h21 com 5 ativações de teste, que o Leandro viu em casa).
- **Bug corrigido no atalho da casa:** "desliga/desativa a cena X" ATIVAVA a cena. Agora: cena desativável → sceneDeactivate; cena só de ativar → `recusado:true` com explicação (app mostra o aviso; WhatsApp responde direto, sem cérebro). Cenas passaram a ser acionadas por `/acao` (sceneActivate, silencioso) em vez de `/comando` (frase falada no Echo).
- **Ponte (server.js):** ações `ativar`/`desativar` (sceneActivate/Deactivate), campo `desativavel` e `fabricante` em `/dispositivos`, rota de diagnóstico `/bruto?nome=`. Cópia de referência em `mac/ponte/server.js`; backup no Mac `server.js.bak-20261017`.
- **App:** indicador "casa online" passou a vir do n8n (`casa` devolve `ponte.online` = Mac avisou o endereço nos últimos 25 min; o aviso só sai com túnel saudável); começa como "casa…" e atualiza a cada 10 min. Cartão de cena não finge estado ligado/desligado. Resposta `recusado` vira aviso, não "casa sem resposta". Painel `aparelhos` agora traz `desativavel`.
- **Pendente de decisão (para a build 4):** como mostrar cenas que invertem (Cama) — hoje o cartão só dispara; se ele quiser ver o estado, a saída é ligar o cartão ao aparelho da cena (ex.: "Casal Cama") ou criar cenas pares na Smart Life.

## Versão 1.0.3 (4) — 17/10/2026, 13h30
- Única mudança nativa: a WKWebView abre a página com `reloadRevalidatingCacheData` (confere o ETag no GitHub Pages a cada abertura → correções da página chegam na hora) e, se não houver rede na abertura, cai uma vez para a cópia em cache. Página também em 1.0.3 (Ajustes mostra "versão 1.0.3").
- Enviada nas 4 plataformas Apple com `apple/enviar-lojas.sh`. Android não gerado (sem mudança).

## Versão 1.0.2 (3) — enviada em 17/10/2026, 12h44–12h49
- Apple: 4 plataformas (iOS, macOS, visionOS, tvOS) enviadas com `apple/enviar-lojas.sh`; todas com "Upload succeeded". Logs em `apple/build/envio-iOS-1.0.2.log` e `apple/build/envio-outras-1.0.2.log`. O xcodegen fica em `~/FelyxApp/bin/xcodegen/bin/xcodegen` (o script já aponta para lá).
- Android: NÃO foi gerada 1.0.2 — nada mudou no app Android (só WebView da página, que já é 1.0.2 no GitHub Pages). Se for subir, lembrar de versionCode 3.
- A sessão do App Store Connect no Chrome do Mac Mini tinha expirado (login pede Apple ID + 2FA), então a conferência do TestFlight ficou para o Leandro.

## Publicação em produção (em andamento, 16/10/2026 19h)
- Conta de demonstração para revisores: número **0000000000**, senha **Felyx2026Revisao** (linha 550000000000 em felyx_app_usuarios; comandos da casa simulados; o cérebro recebe aviso de modo demonstração).
- Páginas: app/privacidade.html, app/suporte.html, app/excluir-conta.html. Capturas e banner em lojas/capturas.
- Play Console — feito: política de privacidade, detalhes do login (conta demo), anúncios (não), classificação (Livre), público-alvo (18+), ID de publicidade (não), app governamental (não), recursos financeiros (nenhum), saúde (nenhum).
- Play Console — falta: Segurança dos dados (parei na etapa Tipos de dados: marcado Número de telefone; falta Áudio > gravações de voz e Atividade no app > outro conteúdo gerado; depois uso/tratamento), ficha da loja (descrição, ícone, banner, capturas, categoria Casa e decoração / Estilo de vida, contato), criar versão de produção com o .aab 1.0.1 e enviar para revisão.
- App Store Connect — falta tudo da ficha: capturas (lojas/capturas), descrição, palavras-chave, URL de suporte e privacidade, privacidade do app, classificação etária, dados de revisão (conta demo), escolher build 1.0.1 (2) e enviar para revisão; o mesmo para macOS, visionOS e tvOS.

## 17/10/2026 (14h30–15h) — ENVIADO PARA REVISÃO nas duas lojas
- **App Store Connect:** as 4 versões 1.0 (iOS, macOS, visionOS, tvOS) com build **1.0.3 (4)** foram enviadas para revisão ("Aguardando revisão"). Preenchido: capturas (iPhone 1206×2622, iPad, Mac, Vision Pro 3840×2160, Apple TV 1920×1080 — as de Vision/TV foram geradas a partir das do Mac), descrição, palavras-chave, subtítulo "A inteligência da sua casa", categoria Estilo de vida/Utilidades, direitos de conteúdo "não contém terceiros", classificação 4+ (Livre no Brasil), preço grátis, disponibilidade só Brasil, privacidade publicada (telefone, áudio, conteúdo do usuário, ID de usuário — funcionalidade do app, vinculados, sem rastreamento), conta demo 0000000000 para o revisor. Texto promocional do Leandro mantido: "Felyx, a Engenharia Reversa da Mente de Leonardo Da Vinci."; URLs de suporte/marketing: vinciautomacao.com (dele).
- **Play Console:** "Enviar 10 mudanças para revisão" feito → "Alterações em análise". Produção com o bundle **2 (1.0.1)**, país Brasil, ficha da loja (ícone, banner, 4 capturas, descrições), categoria Casa e lar, contato leandro@vinciautomacao.com / vinciautomacao.com, Segurança dos dados concluída (telefone, voz efêmera, conteúdo do usuário, ID de usuário; URL de exclusão excluir-conta.html; login "usuário, senha e outras autenticações"). Declaração de IA na ficha ficou como "Não rotular recursos" — se o Leandro quiser rotular (o retrato do Felyx), é em Páginas de detalhes do app > Avaliação.
- Capturas usadas estão também no MacBook em ~/Downloads/Felyx-lojas.
- Pendente: tablet screenshots na Play (opcional), backup da chave-android, modelo Meta codigo_app_felyx.

## 25–26/10/2026 — ajustes do cérebro, cenas, casa online e voz por chamada
- **Cenas:** numa cena, qualquer verbo (ligar, desligar, apagar, desativar) ACIONA a cena (as da Smart Life alternam; ex.: Cama). Atalho da casa (RwyNr64qIkjDe4QS) não recusa mais; responde "Feito: cena X acionada." Cérebro: regra 4 CENAS no prompt e "Vinci controlar aparelho" aceita `acao: ativar`. Proibido citar Amazon.
- **Cérebro responde a tudo:** seção CONHECIMENTO GERAL no prompt (responde qualquer assunto como o Claude; nunca diz que só serve para a casa).
- **Modelo do cérebro:** Claude **Sonnet 5**, thinking DESLIGADO. Não usar Sonnet 5.5: ele não aceita thinking desligado, e com thinking a Memória do dia guarda blocos assinados que quebram a mensagem seguinte ("Invalid signature in thinking block"). Memória do dia agora em `-r6`.
- **Casa online/fora do ar (app):** o workflow do app (hsy4DwI0zHn5UYQD) testa `GET {ponte}/` na hora do pedido `casa` (nó "Ponte responde?"). A data em felyx_ponte só muda quando o endereço do túnel muda, por isso a regra antiga dos 25 min dava "fora do ar" falso.
- **Voz (app 1.0.6 e felyx.html):** meia-via — enquanto o Felyx fala ou consulta o cérebro, o microfone não envia nada; sessão com `activityHandling: NO_INTERRUPTION`. Palavra de chamada: com `inputAudioTranscription`, a página só toca a resposta e só consulta o cérebro quando a fala chama "Félix" (aceita Felix/Felyx/Félis); "Félix" sozinho abre 15 s para a próxima fala sem o nome. Texto digitado e mensagens do app sempre valem. Se o Gemini não mandar transcrição, volta ao comportamento antigo.

## 28/10/2026 — Felyx Lite
- **`felyx-lite.html`** (GitHub Pages): o Felyx só no Gemini Live, sem WhatsApp. V da Vinci (#D6FF1A) pulsando, modelo `gemini-3.8-live`, voz Algieba.
  - Login do app (`felix/app` acao `entrar`, sessão em `localStorage` felyx_lite_sessao); token temporário em `felix/token?s=`.
  - Ferramentas: `controlar_casa` → `felix/app` acao `comando` (atalho da casa; cenas viram "ativar cena X", porque cena da Smart Life só alterna), `buscar_informacao` → `felix/mercado` / `felix/noticias`, `consultar_cerebro` → `felix/pergunta`.
- Versão de teste local (sem login, chave do .env) em `~/FelyxApp/felix-lite` (porta 3470).
- A busca do Google embutida no Gemini Live exige faturamento ativo na conta Google; sem ele a sessão cai com "quota exceeded".

## Felyx Pro e rosto ao vivo (28/10/2026)
- LiveAvatar (HeyGen), conta antiga do Leandro, chave na credencial n8n "LiveAvatar API". Avatar de foto "Felyx" 0226a9a8-ce65-48b8-9498-1586723c5720. Modo LITE: 1 crédito/min. Saldo era 861; não precisa upgrade.
- `felyx-pro.html`: o Felyx Lite inteiro (voz Algieba) com o vídeo do avatar. A voz do Gemini vai pelo `ws_url` da sessão (`agent.speak` com PCM 24 kHz em base64) e volta sincronizada pelo LiveKit.
- `felyx.html` (todos os apps): o avatar agora é padrão. Abre com a sessão, fecha após 3 min sem conversa e reabre quando chamam o Felyx. Se não estiver pronto, a voz toca local. `?avatar=0` desliga no aparelho.
- n8n: `Felyx Pro — abrir sessão do LiveAvatar` (JLw24AUBBNObeQLv, POST felix/pro-sessao, exige login); `Felyx Pro — cérebro do LiveAvatar (OpenAI compatível)` (Eelp3zNpL9b1iReA, para o modo FULL); utilitário `ver conta` (nA6xnr4Jyb7ZWrZ0).
- O LiveTalking/MuseTalk no RunPod foi reprovado; a GPU está pausada.
- Falta: Apple TV (nativa, precisa de LiveKit em Swift), reduzir a latência e melhorar a boca (rugas).
