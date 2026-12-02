(() => {
 'use strict';
 const section=document.getElementById('receitas');if(!section)return;
 const recipes=[
  { tipo:'doce', nome:'Brigadeiro de panela', resumo:'Leite condensado, 1 colher de manteiga e 3 de chocolate em pó. Mexe sem parar até desgrudar do fundo.', pedido:'me ensina a fazer brigadeiro, passo a passo' },
  { tipo:'doce', nome:'Bolo de caneca', resumo:'Um ovo, uma colher de açúcar, farinha, leite e chocolate. Três minutinhos no micro-ondas.', pedido:'me ensina um bolo de caneca com um ovo e uma colher de açúcar' },
  { tipo:'doce', nome:'Bolo de cenoura com cobertura', resumo:'Liquidificador faz quase tudo; o segredo é a cobertura brilhante.', pedido:'me ensina o bolo de cenoura com cobertura de chocolate' },
  { tipo:'doce', nome:'Pudim de leite', resumo:'Calda no ponto de caramelo e banho-maria sem pressa.', pedido:'me ensina a fazer pudim de leite condensado' },
  { tipo:'salgado', nome:'Arroz soltinho', resumo:'Refoga o arroz no alho antes da água fervendo, e não mexe mais.', pedido:'me ensina a fazer arroz soltinho' },
  { tipo:'salgado', nome:'Feijão temperado', resumo:'Panela de pressão, louro e um refogado caprichado no final.', pedido:'me ensina a fazer um feijão bem temperado' },
  { tipo:'salgado', nome:'Escondidinho de carne seca', resumo:'Purê de aipim cremoso e queijo gratinado por cima.', pedido:'me ensina escondidinho de carne seca' },
  { tipo:'salgado', nome:'Omelete de geladeira', resumo:'Dois ovos e o que tiver na geladeira; frigideira bem quente.', pedido:'me ensina uma omelete com o que eu tenho na geladeira' },
  { tipo:'salgado', nome:'Sopa de legumes', resumo:'Para dia frio ou corpo cansado: tudo picadinho e paciência.', pedido:'me ensina uma sopa de legumes caseira' },
  { tipo:'salgado', nome:'Pão de queijo', resumo:'Polvilho, queijo, ovo e leite; a massa não pode grudar na mão.', pedido:'me ensina a fazer pão de queijo mineiro' },
  { tipo:'lar', nome:'Mancha de gordura na roupa', resumo:'Detergente de louça na hora, sem esfregar com água quente.', pedido:'como eu tiro mancha de gordura da roupa?' },
  { tipo:'lar', nome:'Geladeira sem cheiro', resumo:'Um potinho de bicarbonato ou de pó de café no fundo.', pedido:'como eu tiro o cheiro ruim da geladeira?' },
  { tipo:'lar', nome:'Conta de luz mais leve', resumo:'Ar a 23 graus, porta fechada e nada ligado em cômodo vazio.', pedido:'me dá dicas para economizar na conta de luz aqui em casa' },
  { tipo:'lar', nome:'Plantas felizes', resumo:'Água pela manhã, dedo na terra antes de regar de novo.', pedido:'como eu cuido das minhas plantas de casa?' },
  { tipo:'lar', nome:'Casa em ordem em 15 minutos', resumo:'Um cômodo por vez, do alto para baixo, e uma música animada.', pedido:'me ensina a arrumar a casa em 15 minutos' },
  { tipo:'lar', nome:'Antes de viajar', resumo:'Gás fechado, tomadas desligadas, lixo fora e a casa organizada.', pedido:'o que eu preciso conferir em casa antes de viajar?' },
  { tipo:'força', nome:'Mulher que voa', resumo:'Mulheres pilotam aviões, comandam países e fazem ciência. E fazem bolo também, se quiserem.', pedido:'me conta a história de uma mulher pioneira que inspire a gente' },
  { tipo:'força', nome:'Um conselho para hoje', resumo:'Um conselho de vó para começar o dia com coragem.', pedido:'me dá um conselho de vó para hoje' }
];
 const filters=[['todas','Tudo'],['doce','Doces'],['salgado','Salgados'],['lar','Boas práticas do lar'],['força','Força e conselhos']];
 const make=(tag,text,className)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(className)el.className=className;return el;};
 const intro=make('header',null,'recipes-intro');intro.append(make('h2','Receitas'),make('p','Cozinha, cuidados com a casa e inspiração para o dia. Escolha um assunto para a Paola explicar em voz.'));
 const nav=make('div',null,'recipes-filters');nav.setAttribute('aria-label','Filtrar receitas');
 const list=make('div',null,'recipes-list');
 const feedback=make('p',null,'recipes-feedback');feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');
 const titleFor=type=>({doce:'Doce',salgado:'Salgado',lar:'Boas práticas do lar',força:'Força e conselhos'}[type]||'Receita');
 let sending=false;
 function draw(type){
  list.replaceChildren();
  recipes.filter(recipe=>type==='todas'||recipe.tipo===type).forEach(recipe=>{
   const card=make('article',null,'recipe-card');
   const button=make('button','Ensina, Paola');button.type='button';button.disabled=sending;
   button.addEventListener('click',async()=>{
    if(sending)return;
    if(!window.PaolaVoice?.ask){feedback.textContent='A voz ainda não está disponível. Recarregue a Paola e tente novamente.';return;}
    sending=true;list.querySelectorAll('button').forEach(b=>b.disabled=true);feedback.textContent='Conectando a Paola para explicar…';
    try{
     await window.PaolaVoice.ask('Paola, '+recipe.pedido+'. Explique de forma clara e em passos curtos, mantendo sua personalidade.');
     feedback.textContent='Pedido enviado à Paola. Ouça a resposta na aba Paola.';
    }catch(error){feedback.textContent=error.message||'Não foi possível enviar o pedido. Tente novamente.';}
    finally{sending=false;list.querySelectorAll('button').forEach(b=>b.disabled=false);}
   });
   card.append(make('small',titleFor(recipe.tipo)),make('h3',recipe.nome),make('p',recipe.resumo),button);list.append(card);
  });
 }
 filters.forEach(([key,title],index)=>{
  const button=make('button',title);button.type='button';button.setAttribute('aria-pressed',String(index===0));
  button.addEventListener('click',()=>{nav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));draw(key);});nav.append(button);
 });
 section.append(intro,nav,feedback,list);draw('todas');
})();
