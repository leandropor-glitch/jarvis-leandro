# Casa 4D: padrão do bot 4D e da planta interativa

Identificador da ordem: **VINCI-CASA4D-2212** (Leandro, 26/12/2026). Vale para Claude, Codex, Gemini e qualquer IA que mexa na Casa 4D do Felyx e da Leda.

> "Agora defina ambiente a ambiente os detalhes e torne a planta interativa. É isso que eu espero da casa 4D."

## O que o cliente recebe
1. A partir da planta dele: geometria, orientação, aberturas, cotas e proporções preservadas. Nunca um modelo fixo de casa.
2. Planta humanizada ultrarrealista, mobiliada, com materiais, paisagismo e luz natural, em duas vistas da mesma casa: **perspectiva** elevada sem teto, com paredes em volume e a entrada à frente, e **superior**. Nada de interface de celular gravada na imagem.
3. Interação de verdade, nunca só uma imagem: toda área é tocável e abre o mesmo painel nas duas vistas, com destaque, zoom, arraste, busca e foco.
4. Painel de cada ambiente: descrição, medida se conhecida, materiais sugeridos, circuitos e cenas. O que é dedução aparece como dedução.
5. Trocar de vista ou de dia para noite mantém a seleção e os estados.
6. Sem imagem renderizada, a planta desenhada continua interativa.
7. Correção de nome, área, posição e vínculo sem perder o que já foi editado, com desfazer.
8. Toque no iPhone, no iPad e no Android, alvo mínimo de 44 px.

## Regras do bot 4D
- **Um resolvedor só** para texto e voz: `app-assets/casa4d/resolvedor.mjs`. Não criar outro interpretador na página, na voz nem no servidor.
- Ferramentas de voz: `casa_4d {texto}` para abrir, ajustar, cenas e vistas; `editar_casa_4d` para corrigir a planta. O bot passa a frase do cliente e responde com a mensagem que voltou.
- Frases de aceite: "abrir suíte 2", "luz da mesa de jantar a 50%", "ar da sala a 23 graus", "piscina azul".
- Ambiguidade: pergunta "Qual deles?" com as opções. Nunca escolhe sozinho.
- Identificadores estáveis de casa, pavimento, ambiente e aparelho. Nome serve para falar, nunca para casar vínculo quando há homônimo.
- Só mostra controle que a central liberou para aquele aparelho. Sem dimmer liberado, não há barra de brilho.
- **Sucesso só com leitura de retorno.** Sem leitura: "Pedido enviado. Falta a confirmação". Falha parcial diz quais aparelhos faltaram. Casa desconectada não recebe comando.
- Não inventa aparelho. Item sem vínculo é simulação e aparece como "simulado".
- Ligar e desligar são ações separadas, nunca alternância. TV e cortina só quando vinculadas, por cena.
- Fechadura, portão, alarme e câmera nunca entram na planta nem nas cenas dela.

## Cenas
- Por cômodo e gerais: Cheguei, Cinema, Receber, Boa noite e Apagar tudo, com escopo que o cliente configura.
- Boa noite apaga a área comum e não mexe no ar nem nas luzes dos quartos.
- Cenas, vínculos e planta são guardados por casa e sincronizados entre os aparelhos do cliente, também depois de um vínculo novo em outro telefone. Duas edições do mesmo item: avisa, não apaga em silêncio.

## Onde está
| Peça | Caminho (felyx-2027 e leda-2027) |
|---|---|
| Página | `app/casa4d/interativa.html`, `app-leda/casa4d/interativa.html` |
| Modelo, resolvedor, cenas, execução, tela | `app-assets/casa4d/` |
| Ponte com a casa vinculada | `app-assets/ar-dimmer/planta.js` (`VinciPlantaCasa`) |
| Voz | `voz-planta.js`, `app-assets/voz-telas.js`, instruções em `full.html` |
| Contrato da sincronização no servidor | `servidor/casa4d-v1.mjs` |
| Testes | `testes/casa4d/` |

As duas marcas usam os mesmos arquivos de `app-assets/casa4d`: mudou em uma, copia para a outra e roda os testes das duas.

## Antes de entregar qualquer mudança
1. Inventário, backup com SHA-256 e plano de retorno.
2. `node --test testes/casa4d/unidade.test.mjs` e `node testes/casa4d/tela.test.cjs`, com `CASA_REF` apontando para a casa de referência (privada, fora deste repositório).
3. Dizer o que é simulação, o que é emulação e o que foi testado em aparelho e casa reais.
4. Não publicar em loja nem operar a casa real sem ordem expressa. Nenhum segredo no cliente.
