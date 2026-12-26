# Regras permanentes do projeto Félix (Vinci Automação)

## Nomes e pronúncia — inegociável
Chamar alguém pelo nome errado é ofensa. Vale para todos os Félix (GEN, FULL, PRO, V, app, WhatsApp, avatar), para os textos e para quem trabalha neste projeto.

- **Félix**: a marca se escreve **Felyx** (F-E-L-Y-X) nas telas, nos botões e no código, e se fala sempre **Félix**, como o nome em português. Nunca "Felics", "Felis" nem soletrado.
- **Vinci** (a empresa, Vinci Automação, e Leonardo da Vinci): sempre em italiano, **Víntchi**. Nunca "Vince", "Vínsi" nem "Vinssi". Quando o Leandro fala "vinte" ou "20" sobre a empresa, ele quer dizer Vinci.
- **Respostas ao Leandro**: por escrito é sempre **Felyx** (com Y) e **Vinci**, inclusive nas mensagens, listas, relatórios e alertas. **Félix** e **Víntchi** são só a pronúncia: vão nas instruções de voz (Gemini, TTS, avatar), nunca no texto escrito. (Correção do Leandro em 15/11/2026.)
- **Onde a regra está gravada**:
  - no prompt de cada página de voz (`felyx-vinci-site/{gen,full,pro,v}.html` e `jarvis-leandro/app/index.html`);
  - na voz dos áudios do WhatsApp: o nó Gemini TTS troca Felyx por Félix e Vinci por Víntchi nos workflows "Felyx — WhatsApp" e "Felyx — mandar áudio".
  - Página ou fluxo novo que fale precisa ter a mesma regra.

## Como trabalhar com o Leandro
Leia `TUDO-QUE-ME-IRRITA-NO-CLAUDE.md` antes de responder. Resumo: trabalho ao vivo, o Claude faz (clica, digita, abre o Chrome, o terminal ou um site) em vez de passar a tarefa de volta; nunca "não consigo" antes de tentar; vai até o fim da tarefa.

## Rodada com o GPT (Codex) e o Gemini — SUSPENSA (06/11/2026, 17h20)
- O Leandro mandou parar: as supervisões de 15 minutos foram apagadas e a rodada de 2 em 2 horas está desligada. Ele vai reescrever o pedido. Não rodar nem religar nada disso até ele mandar o texto novo.
- Os registros que já existem ficam em `rodadas/`.

## Skynet Chat — proibido (desde 06/11/2026)
- Não existe mais nenhuma relação do Claude, do Codex (ChatGPT) e do Gemini com o Skynet Chat (skynetchat.net / Shapes): nada de rotina, tarefa, pendência, extensão, ponte, espelho ou cérebro ligado a ele.
- A Janete roda só com o cérebro próprio no aparelho (vinciautomacao.com/janete e /janete-lite). A ponte antiga do Codex (`janete/bridge`, extensão do Chrome e túnel) foi removida deste repositório.

## Login Google pelo ChatGPT
- O ChatGPT do Mac tem a senha do Google do Leandro salva e a digita. Quando o Claude precisar entrar no Google (Play Store, Play Console, Agenda, Chrome), no n8n, no LiveAvatar ou em qualquer site com login Google, pede ao ChatGPT que preencha a caixa de senha, que já vem marcada. Não pedir a senha ao Leandro.
- A senha nunca aparece na conversa nem em arquivo deste repositório: só o ChatGPT digita.

## Casa 4D (ordem VINCI-CASA4D-2212, 26/12/2026)
- O padrão do bot 4D e da planta interativa está em `CASA-4D.md`. Ler antes de mexer na Casa 4D, na voz dela ou nas cenas da planta.
- Resumo: toda área tocável nas duas vistas abre o mesmo painel; um resolvedor só para texto e voz; sucesso só com leitura de retorno; simulação sempre identificada; nenhum aparelho inventado; cada casa com a própria planta.

## Outras regras
- Segurança (câmeras, fechaduras, maçanetas, alarmes): só com API oficial do fabricante. Biblioteca não oficial nunca, porque está em jogo o nome, a marca e a reputação do Leandro.
- Alerta de bebê ou de câmera: alarme alto e imagem da câmera na hora, sem conversa com o Félix.
- O rosto do Félix é só LiveAvatar. Nunca outro avatar que mexa a boca errado.
- Falha nunca vai para o cliente. O Félix ganha tempo ("deixa eu dar uma olhadinha aqui") e manda a falha em silêncio pelo canal interno (workflow "Felyx — falhas").
- A palavra "Alexa" não existe para o cliente: o sistema da casa se chama Vinci.
- Chaves e senhas ficam em arquivo ou nas credenciais do n8n, nunca na conversa.
