Você é o auditor independente dos testes do Scopo, um caderno de reuniões que grava, transcreve no próprio aparelho e liga cada anotação ao áudio. Quem testou foi o Claude, que também escreveu o aplicativo; por isso o dono, Leandro, pediu a sua auditoria. Não seja gentil: procure o que o teste não prova, o que está mal testado e o que falta.

Endereços, se você conseguir abrir: aplicativo https://leandropor-glitch.github.io/jarvis-leandro/notes/ ; código https://github.com/leandropor-glitch/jarvis-leandro/tree/main/notes ; servidor de login, carteiro e testes https://github.com/leandropor-glitch/jarvis-leandro/tree/main/scopo-app . Diga claramente se abriu ou não cada um. Não afirme que rodou nada que não rodou.

COMO FOI TESTADO
A) Navegador Chromium automatizado, com toque simulado, microfone e câmera falsos e a IA de transcrição TROCADA por um texto fixo (a IA de verdade foi testada à parte). Seis tamanhos de tela. Resultado: 111 de 111. Lista abaixo.
B) Login em servidor local idêntico ao publicado: código certo e errado, código reusado, 6 erros bloqueiam, pedir de novo antes de 20 s recusa, senha certa e errada, senhas diferentes, apagar o login com senha errada (recusa) e certa (apaga), login apagado não entra, carteiro fora do ar (cai no caminho de reserva por e-mail), e-mail forjado recusado, resposta automática ignorada. Tudo passou.
C) Login no ar: pela tela publicada, o código de 6 dígitos chegou no Gmail em cerca de 5 s; o código certo validou; site de outra origem foi recusado (404). A criação da senha no ar NÃO foi feita: é do dono.
D) iPad Pro 13 M4 de verdade, por cabo, versão de teste: abre na tela de login; fala com o servidor; vira página pelo botão a 61 quadros por segundo; escreve e guarda; troca claro e escuro; transcreveu 16 s de duas vozes sintéticas em 5 s, separando as 2 vozes, com erros de nome ("Leandro" virou "Leonardo", "Vinci" virou "Vicia", "planta" virou "plantar"). Gravar pelo microfone no iPad AINDA NÃO passou: o sistema está esperando alguém tocar em Permitir.
E) Android: pacote gerado e assinado; no emulador o app instala e abre, mas o emulador ficou lento demais e o roteiro ainda não terminou.
F) Pacote do iPhone 1.0.0 (1) enviado à Apple com sucesso. Não foi para revisão.

NÃO TESTADO: iPhone de verdade; gravação com a tela bloqueada; reunião real com ruído e várias pessoas; letra de mão de gente (só rabisco simulado); gestos do sistema da Apple contra a setinha; abrir o Obsidian; ligação telefônica no meio da gravação; reunião longa, de 1 hora ou mais.

ACHADOS QUE O CLAUDE JÁ TEM
1. Não existe botão para apagar uma nota.
2. O envio do código sai de uma conta Gmail comum: cerca de 50 cadastros por dia; alguém mal-intencionado pode gastar essa cota. O caminho de reserva continua.
3. A cópia do e-mail com o código fica nos enviados da conta da Vinci.

LISTA DOS 111 TESTES
[OK] Abertura: aviso de microfone, câmera e privacidade aparece
[OK] Abertura: dica 1 cabe na tela sem cortar (Toque e comece a reunião)
[OK] Abertura: dica 2 cabe na tela sem cortar (Escreva à vontade)
[OK] Abertura: dica 3 cabe na tela sem cortar (Vire a página)
[OK] Abertura: dica 4 cabe na tela sem cortar (Acabou? Toque em stop)
[OK] Abertura: dica 5 cabe na tela sem cortar (Tudo fica guardado aqui)
[OK] Abertura: dica 6 cabe na tela sem cortar (Não lembra por que anotou?)
[OK] Abertura: seis dicas diferentes e fecham no caderno
[OK] Abertura: não repete dica nem aviso ao reabrir
[OK] Abertura: "Ver as dicas" reabre
[OK] Abertura: fecha com Esc
[OK] Regras: sem zoom na pinça (1)
[OK] Regras: campos com letra de 16 px ou mais (iPhone não amplia ao tocar) (titulo27.1514 16 17.68 17.68 17.68 17.68 16)
[OK] Escrita: rabisco salvo sozinho, sem botão ([29])
[OK] Escrita: nota aparece no índice depois de fechar e abrir
[OK] Escrita: título escrito à mão vira o nome no índice
[OK] Escrita: rabisco volta igual
[OK] Escrita: chave muda para teclado e digita
[OK] Escrita: chave de linhas e quadriculado
[OK] Escrita: volta para linhas
[OK] Escrita: claro e escuro troca e fica guardado
[OK] Escrita: caneta azul no claro (#1f3f9f)
[OK] Folha: iPhone em pé: uma folha por tela
[OK] Folha: iPhone em pé: seta longe da borda (30 px ou mais) (84 px do lado, 88 px de baixo)
[OK] Folha: iPhone em pé: toque vira e volta ((2, 1))
[OK] Folha: iPhone em pé: arrasto vira e volta ((2, 1))
[OK] Folha: iPhone em pé: gesto tomado pelo sistema não vira
[OK] Folha: iPhone em pé: as quatro bordas não viram
[OK] Folha: iPhone em pé: nada passa da largura da tela
[OK] Folha: iPhone em pé: botões de baixo inteiros na tela
[OK] Folha: iPhone pequeno: uma folha por tela
[OK] Folha: iPhone pequeno: seta longe da borda (30 px ou mais) (84 px do lado, 88 px de baixo)
[OK] Folha: iPhone pequeno: toque vira e volta ((2, 1))
[OK] Folha: iPhone pequeno: arrasto vira e volta ((2, 1))
[OK] Folha: iPhone pequeno: gesto tomado pelo sistema não vira
[OK] Folha: iPhone pequeno: as quatro bordas não viram
[OK] Folha: iPhone pequeno: nada passa da largura da tela
[OK] Folha: iPhone pequeno: botões de baixo inteiros na tela
[OK] Folha: iPhone deitado: duas páginas
[OK] Folha: iPhone deitado: seta longe da borda (30 px ou mais) (126 px do lado, 54 px de baixo)
[OK] Folha: iPhone deitado: toque vira e volta ((3, 1))
[OK] Folha: iPhone deitado: arrasto vira e volta ((3, 1))
[OK] Folha: iPhone deitado: gesto tomado pelo sistema não vira
[OK] Folha: iPhone deitado: as quatro bordas não viram
[OK] Folha: iPhone deitado: nada passa da largura da tela
[OK] Folha: iPhone deitado: botões de baixo inteiros na tela
[OK] Folha: Duo aberto: duas páginas
[OK] Folha: Duo aberto: seta longe da borda (30 px ou mais) (103 px do lado, 90 px de baixo)
[OK] Folha: Duo aberto: toque vira e volta ((3, 1))
[OK] Folha: Duo aberto: arrasto vira e volta ((3, 1))
[OK] Folha: Duo aberto: gesto tomado pelo sistema não vira
[OK] Folha: Duo aberto: as quatro bordas não viram
[OK] Folha: Duo aberto: nada passa da largura da tela
[OK] Folha: Duo aberto: botões de baixo inteiros na tela
[OK] Folha: iPad deitado: duas páginas
[OK] Folha: iPad deitado: seta longe da borda (30 px ou mais) (122 px do lado, 90 px de baixo)
[OK] Folha: iPad deitado: toque vira e volta ((3, 1))
[OK] Folha: iPad deitado: arrasto vira e volta ((3, 1))
[OK] Folha: iPad deitado: gesto tomado pelo sistema não vira
[OK] Folha: iPad deitado: as quatro bordas não viram
[OK] Folha: iPad deitado: nada passa da largura da tela
[OK] Folha: iPad deitado: botões de baixo inteiros na tela
[OK] Folha: iPad em pé: uma folha por tela
[OK] Folha: iPad em pé: seta longe da borda (30 px ou mais) (84 px do lado, 88 px de baixo)
[OK] Folha: iPad em pé: toque vira e volta ((2, 1))
[OK] Folha: iPad em pé: arrasto vira e volta ((2, 1))
[OK] Folha: iPad em pé: gesto tomado pelo sistema não vira
[OK] Folha: iPad em pé: as quatro bordas não viram
[OK] Folha: iPad em pé: nada passa da largura da tela
[OK] Folha: iPad em pé: botões de baixo inteiros na tela
[OK] Folha: girar o aparelho troca caderno por bloco e não perde nada (14)
[OK] Gravação: antes de gravar não há stop nem cronômetro
[OK] Gravação: cronômetro liga sozinho e anda (00:02)
[OK] Gravação: hora exata aparece com segundos (15:54:28)
[OK] Gravação: bola toda cinza, sem o desenho do microfone
[OK] Gravação: stop só com borda, sem vermelho
[OK] Gravação: tocar de novo pausa e o tempo para
[OK] Gravação: retoma de onde parou
[OK] Gravação: câmera abre e o áudio continua
[OK] Gravação: escrever não interrompe a gravação
[OK] Gravação: não deixa abrir outra nota gravando
[OK] Gravação: fechar no meio não perde o áudio: a nota volta com o stop (00:08)
[OK] Gravação: encerrar guarda e abre o índice
[OK] Gravação: depois de encerrar abre caderno novo
[OK] Gravação: microfone negado mostra aviso claro
[OK] Resumo: resumo pronto para validar
[OK] Resumo: pergunta qual voz é a minha
[OK] Resumo: nomes tirados da conversa (Marina,Leandro)
[OK] Resumo: o que prometi fica no lado certo (Você ficou de retornar Leandro Eu vou te mandar a proposta até sexta-feira.até sexta-feira00:05 Marina Você consegue me )
[OK] Resumo: o que prometeram a mim fica no lado certo
[OK] Resumo: agenda com dia e hora
[OK] Relatório: perfil só dos outros, sem quem anota
[OK] Transcrição: falas com nome, minuto e anotação no meio
[OK] Momento: mostra o rabisco e o que era dito
[OK] Momento: botão toca o áudio
[OK] Momento: tocar no rabisco abre o momento
[OK] Obsidian: só oferece depois de validar
[OK] Obsidian: arquivo com ficha, resumo, promessas, perfil, desenho e transcrição (Obra -img src=x onerror=window.X=1-.md)
[OK] Sua IA: pedido pronto pede participantes, promessas e perfil
[OK] Sua IA: resposta errada avisa e não estraga a nota
[OK] Sua IA: resposta certa volta para a nota e pede nova validação
[OK] Sua IA: perfil e padrões guardados
[OK] Segurança: código escondido em título ou resposta de IA não roda
[OK] Arquivos: anexar não interrompe o áudio
[OK] Arquivos: clipe abre foto, gravação com duração, arquivo e total (1 foto | 18 KB | Gravação, 00:03 | 16 KB | 1 arquivo | 240 KB |  | Total da nota | 273 KB)
[OK] Carga: 200 notas: abre, lista e entra numa nota de 40 páginas (abrir 0.3s, índice 0.1s, nota 2.3s)
[OK] Sem internet: abre e escreve sem internet
[OK] Acessibilidade: todo botão tem nome para leitor de tela
[OK] Acessibilidade: contraste dos símbolos no escuro (mínimo 3) (7.5)
[OK] Acessibilidade: contraste dos símbolos no claro (mínimo 3) (4)
[OK] Geral: nenhum erro de programação durante a bateria

RESPONDA EM PORTUGUÊS, NESTE FORMATO
1. Veredito em uma frase: a bateria sustenta ou não um teste fechado com poucas pessoas? E a publicação na loja?
2. Os 5 maiores buracos do teste, do mais grave ao menos grave, cada um com: por que importa, como testar, resultado esperado.
3. Testes da lista que provam menos do que o nome diz.
4. Riscos de segurança, privacidade e recusa nas lojas que ficaram de fora.
5. O que você abriu e conferiu de fato, e o que não conseguiu.
