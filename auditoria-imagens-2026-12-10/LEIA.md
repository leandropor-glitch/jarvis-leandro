# Auditoria de imagens Felyx/Leda + próxima build — 10/12/2026

## Pranchas (abrir primeiro)
- PRANCHA-FELYX-final.jpg · PRANCHA-LEDA-final.jpg (imagens finais, tamanho exato da loja, em finais/{felyx,leda}/)
- PRANCHA-ANTES-DEPOIS-WATCH.jpg · -TV.jpg · -CARD-AVATAR.jpg · -CAPA.jpg
- prints-abas/: 20 prints do site AO VIVO (iPhone 1290x2796 e iPad 2064x2752), uma por aba
- prints-leandro/: os 2 prints que o Leandro mandou (loja e TV)

## Auditoria (arquivos locais; ASC não aberto)
| Imagem | Aparelho | Rosto | Problema | Status |
|---|---|---|---|---|
| Capa/cabeçalho na loja (print Leandro) | loja | ANTIGO (camisa preta) | rosto antigo | ERRO → usar capa-loja-felyx-5244x2950 (rosto novo) |
| 1ª foto do Preview / resultados de busca | iPhone | ANTIGO | rosto antigo | ERRO → finais/felyx/iphone-* |
| Foto Apple TV na loja (print Leandro) | TV | ANTIGO | testa cortada | ERRO → finais/felyx/apple-tv-* (app nativo, rosto novo, testa inteira) |
| relogio-loja felyx-1..3 / leda-1..3 | Watch | novo | rosto no meio, mic no queixo | ERRO → corrigido no código 47/31 |
| fotos-loja v4 avatar Leda | iPhone/iPad | novo | muito marrom acima, mic no peito | ERRO → card novo publicado |
| fotos-loja v4 "Ambientes/Casa" | iPhone/iPad | — | tela vazia "Use um aplicativo compatível" | ERRO (não usar) |
| fotos-loja v4 textos "DASHBOARD/AMBIENTES" | iPhone/iPad | novo | textos de abas antigos | ERRO (substituídas) |
| mac-relogio (Mac) Felyx | Mac | ANTIGO | rosto antigo | ERRO (não refeito hoje) |
| felyx-tv-abertura*.jpg | TV | — | tela preta/amarela vazia | ERRO (não usar) |
| felyx-vision-6 / vision-abertura | Vision | — | painel/sala vazios | ERRO (não usar) |
| felyx-vision-20 | Vision | novo | — | OK → finais/felyx/vision-1 |
| provas/felyx-tv-home-38, fotos-apple/felyx-tv-entrada | TV | novo | — | OK |

## O que mudou
### Web (vale já, sem build) — Felyx e Leda
- 5 abas: 1 Avatar · 2 Hoje · 3 Casa · 4 Tech News (Felyx) / Receitas (Leda) · 5 Casa 4D (Leda agora tem).
- Base: candidato do Codex (torre_bridge/outbox/para-codex-ordem-abas-felyx-leda-20261210-1840-done.json), mantido.
- Corrigi 2 falhas do candidato: painel "Sair" cobria a aba Hoje (sair-conta.js); Casa 4D da Leda ficava em branco e sem ícone (CSS).
- Card do avatar: rosto maior, mic mais baixo, roupa até o fim do card (dashboard-avatar.css).
- Commits: felyx-2027 70a2736 · leda-2027 bebbd3d (sobre 0802d28 / ce48c1d do Codex).
- Backup do antes: backup-web-antes-1846/.
- URLs: https://leandropor-glitch.github.io/felyx-2027/app/ · https://leandropor-glitch.github.io/leda-2027/app-leda/

### Nativo (precisa build) — Apple Watch
- Relogio/RelogioApp.swift (Felyx e Leda): rosto maior e mais alto (MedidaBusto), mic abaixo do queixo com a mesma folga do topo do cabelo.
- Backup: plataformas-felyx-leda/backup-antes-47-1837/.
- Apple TV nativa já estava certa (rosto novo, testa inteira): nada a mudar no app, só a foto da loja.

## Builds
- Felyx 1.3 (47) e Leda 1.1.1 (31): archive + assinatura + checagem de entitlements OK, "pronto, sem envio" (logs/status-47.txt, 19:00).
- Envio ao TestFlight: BLOQUEADO pela verificação de segurança automática do meu ambiente. Para subir: rodar plataformas-felyx-leda/subir-47.sh (sem SO_ARCHIVE). Nada foi enviado para revisão. Builds 46/30 da fila intocadas.

## NÃO VERIFICADO
- Conteúdo real do App Store Connect (sem acesso ao Chrome: o pedido de acesso expirou sem resposta). Nada foi mudado no ASC.
- Watch no aparelho/simulador: as imagens "depois" são CALCULADAS com a mesma geometria do código, não captura do relógio.
- Rosto ao vivo (Simli) no card: medido só com a foto parada.
- Abas Casa (3) não entraram nas finais: sem casa vinculada no modo vitrine ficam vazias.
- Mac Felyx com rosto antigo: não refeito.

## Avisos
- relatorio-juridico.sh aponta para n8n cloud morto (404). Não alterei o script (aguarda ordem).
- WhatsApp do Felyx: conta em análise na Meta desde 17/11; o n8n local responde enviado:false.
- O volume "Diário das IAs" desmontou após o reboot das 18:01; remontei. Sobras soltas no ponto de montagem foram movidas para /Volumes/PortableSSD/Diario-sobras-ponto-montagem-20261210-1832.
