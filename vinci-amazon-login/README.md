# Vinci — página de login da Amazon (teste)

Serviço só de teste, para capturar as **cenas** e os **aparelhos** da Amazon da conta do Leandro, pelo caminho não oficial (biblioteca `alexa-remote2`), região `amazon.com.br`.

- O usuário abre a URL pública do serviço e faz o **login na própria página da Amazon** (e-mail, senha e o desafio, se pedir).
- A **senha não é guardada** — nem em log, nem em arquivo. Só a sessão (cookie) fica em memória, enquanto o serviço roda.
- Depois do login, o serviço lê e **imprime no log**: quantas cenas e quantos aparelhos encontrou.

Hospedado no Render (plano grátis). Nada de cliente: só a conta do Leandro.
