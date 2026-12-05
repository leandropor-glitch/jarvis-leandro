#!/usr/bin/env python3
"""Gera app-leda/ e app-paola/ a partir de app/ (Felyx): cópia exata do Felyx com a identidade de cada uma.

Pedido do Leandro (05/12/2026, 00h04 BRT): "Todos iguais!!!!!" — Felyx, Leo, Barbara, Leda e Paola com o mesmo
layout, a mesma mecânica e o mesmo onboarding ("Conectar CASA" + "PRINT DAS CENAS"); cada uma com a sua paleta,
o seu rosto, a sua voz e a aba Receitas. Mesmo padrão do tools/gerar-leo-do-felyx.py.

- Os apps nativos da Leda e da Paola abrem .../jarvis-leandro/app-leda/ e .../app-paola/: a página nova entra no
  mesmo endereço, sem build novo.
- Contas: Leda e Paola já entravam com as contas do Felyx (felyx_app_usuarios). A página nova usa o servidor do
  Felyx (felyx-pre-vps), onde estão o onboarding e a casa. A sessão antiga (leda.sessao / paola.session.v1) é
  aproveitada na primeira abertura: o update não desloga.
- Arquivos próprios de cada uma (rosto, ícones, privacidade, suporte, excluir conta) ficam na pasta e são mantidos.

Uso: python3 tools/gerar-leda-paola-do-felyx.py [leda] [paola]   (rodar de novo sempre que o app/ do Felyx mudar)
"""
import pathlib, re, shutil, sys, tempfile

RAIZ = pathlib.Path(__file__).resolve().parent.parent
FELYX = RAIZ / 'app'
LEDA_FONTE = RAIZ / 'tools' / 'fontes' / 'leda-visual-20261205.html'   # página da Leda antes da troca (paleta, receitas, persona)

CFG = {
    'leda': dict(nome='Leda', fala='Léda', art='a', dir='app-leda', voz='Sulafat',
                 proprios=['leda-busto.jpg', 'leda-rosto.jpg', 'icone-1024.png', 'icone-180.png', 'icone-192.png', 'icone-512.png',
                           'privacidade.html', 'suporte.html', 'excluir-conta.html', 'manifest.json'],
                 legado=['leda.sessao', 'leda_sessao'], fora='leda.signed-out',
                 acento='#c98a4b', rgb='201,138,75', fundo='#291b16', fundo_rgb='41,27,22', tinta='#2a1b15',
                 busto='leda-busto.jpg', rosto='leda-rosto.jpg'),
    'paola': dict(nome='Paola', fala='Páola', art='a', dir='app-paola', voz='Aoede',
                  proprios=['paola-avatar-aprovado.png', 'paola-rosto.png', 'privacidade.html', 'suporte.html', 'excluir-conta.html'],
                  legado=['paola.session.v1'], fora='',
                  acento='#FF3D9E', rgb='255,61,158', fundo='#08060A', fundo_rgb='8,6,10', tinta='#14040D',
                  busto='paola-avatar-aprovado.png', rosto='paola-avatar-aprovado.png'),
}

# Paola não tinha a persona na página (ficava no servidor dela); estas linhas seguem o modelo das outras IAs.
PAOLA_PERSONA = {
    'const SYSTEM': 'const SYSTEM = `Você é a Paola (na tela escreve-se Paola; fala-se "Páola"), a inteligência da casa criada pela Vinci. Fale SEMPRE em português do Brasil.',
    'Personalidade:': 'Personalidade: uma mulher jovem, alegre, acolhedora e prática, com bom humor e muito capricho com a casa e a cozinha. Frases curtas, próprias para serem ouvidas.',
    'Como chamar a pessoa:': 'Como chamar a pessoa: pelo nome que ela escolheu no cadastro (bloco COMO CHAMAR), exatamente como está escrito, tratando por "você". Sem COMO CHAMAR, não use nome nenhum; nunca invente nem adivinhe nomes.',
    'Nomes:': 'Nomes: o seu nome é Paola (fala-se "Páola") e só Paola. Nunca diga, soletre ou escreva a palavra "Jarvis". Quando o usuário disser "vinte" ou "20" falando da empresa, ele quer dizer "Vinci". Pronúncia de "Vinci": sempre em italiano, "Víntchi". Nunca diga "Vince", "Vínsi" nem "Vinssi". Chamar alguém pelo nome errado é ofensa.',
    'Quem você é:': 'Quem você é: quando perguntarem quem você é, diga que é a Paola, a inteligência da casa criada pela Vinci, que cuida da casa, conversa sobre qualquer assunto e ajuda na cozinha com as receitas.',
    'Telas do app:': 'Telas do app: quando pedirem para ir, abrir, mostrar ou voltar para a tela da Paola, o Dashboard, as Receitas ou os Ambientes, chame abrir_tela e responda só "Ok." (mesmo se já estiver na tela pedida).',
    'const OPENING': 'const OPENING = \'Mensagem automática do sistema: a sessão acabou de abrir. Diga exatamente "Oi! Paola em linha. Como posso ajudar na sua casa?" e nada mais. Não chame nenhuma função agora.\';',
    'const CHAMA_FELIX': r"const CHAMA_FELIX = /(^|[^a-zà-ú])(p[aá]ola|paula|pa[oó]la|páula)([^a-zà-ú]|$)/i;",
    'const SO_O_NOME': r"const SO_O_NOME = /^\W*(ei|oi|ô|o|olá|e aí)?\W*(p[aá]ola|paula|pa[oó]la|páula)\W*$/i;",
}


def troca(txt, velho, novo, n=None, arquivo=''):
    achados = txt.count(velho)
    if achados == 0 or (n is not None and achados != n):
        sys.exit(f'[{arquivo}] esperado {n or ">=1"} de {velho[:70]!r}, achei {achados}')
    return txt.replace(velho, novo)


def linha(txt, prefixo):
    """Linha inteira (sem o \\n) que começa com o prefixo, no começo de uma linha."""
    m = re.search(r'(?m)^' + re.escape(prefixo) + r'.*$', txt)
    if not m:
        sys.exit(f'não achei a linha {prefixo!r}')
    return m


def bloco_ate(txt, prefixo, proximo):
    """Da linha que começa com o prefixo até antes da linha que começa com o próximo (para persona em várias linhas)."""
    a = linha(txt, prefixo).start()
    b = linha(txt[a:], proximo).start() + a
    return txt[a:b].rstrip('\n')


def persona(ia, felyx, leda):
    """Troca só as linhas de identidade do prompt do Felyx; o resto (regras, casa, cenas, onboarding) é o do Felyx."""
    if ia == 'paola':
        novas = dict(PAOLA_PERSONA)
    else:
        novas = {p: linha(leda, p).group(0) for p in ('const SYSTEM', 'Como chamar a pessoa:', 'Nomes:', 'Quem você é:',
                                                      'Telas do app:', 'Cérebro:', 'const OPENING', 'const CHAMA_FELIX', 'const SO_O_NOME')}
        novas['Personalidade:'] = bloco_ate(leda, 'Personalidade:', 'Como chamar a pessoa:')
    novas['const VOICE'] = "const VOICE = '%s';" % CFG[ia]['voz']
    for prefixo, novo in novas.items():
        m = linha(felyx, prefixo)
        felyx = felyx[:m.start()] + novo + felyx[m.end():]
    return felyx


def paleta(t, c):
    """Cores fixas do Felyx viram as da IA (mesma troca que a Barbara faz)."""
    for a, b in [('#d6ff1a', c['acento']), ('#D6FF1A', c['acento']), ('#e1fe06', c['acento']), ('#E1FE06', c['acento']),
                 ('214,255,26', c['rgb']), ('225,254,6', c['rgb']), ('214, 255, 26', c['rgb']), ('225, 254, 6', c['rgb']),
                 ('#06070a', c['fundo']), ('#0a0b0e', c['fundo']), ('rgba(6,7,10,', 'rgba(%s,' % c['fundo_rgb']),
                 ('rgba(8,9,11,.96)', 'rgba(%s,.96)' % c['fundo_rgb']), ('#hud[data-tab="home"]{background:#000}', '#hud[data-tab="home"]{background:%s}' % c['fundo'])]:
        t = t.replace(a, b)
    return t


def visual(ia, leda):
    """CSS do rosto, da paleta e da aba Receitas: o da Leda (12/11/2026); a Paola usa o mesmo com as cores dela."""
    v = re.search(r'<style id="ledaVisual">(.*?)</style>', leda, re.S).group(1)
    # "todos iguais": só fica o rosto dela, a aba Receitas e as 4 abas; barra, microfone, fundo e painéis são os do Felyx
    linhas = v.split('\n')
    if not linhas[1].startswith('/* Leda (12/11/2026, revisão 3)') or not linhas[102].startswith(':root{--bg:#291b16'):
        sys.exit('fonte da Leda mudou: conferir as linhas do ledaVisual')
    manter = [2, 5, 6, 7, 8, 15, 16] + list(range(20, 33)) + list(range(41, 67)) + [79, 97, 98, 102, 104]
    v = '\n'.join(linhas[i] for i in manter)
    # aba principal: o retrato dela no MESMO quadro e posição do rosto do Felyx
    v += ('\nhtml body #hud[data-tab="home"] .face .ledaBusto{display:block!important;position:absolute!important;inset:0!important;width:100%!important;'
          'height:100%!important;object-fit:contain;object-position:50% 100%;translate:none!important;animation:ledaRespira 5.5s ease-in-out infinite}')
    if ia == 'paola':
        cores = [('#291b16', '#08060A'), ('#2a1b15', '#14040D'), ('#2c1d17', '#0f0a0e'), ('#34231c', '#120C11'), ('#3a271f', '#1a1018'),
                 ('#3d2a22', '#1d1119'), ('#4a3328', '#2a1621'), ('#563c2f', '#3a2232'), ('#8c5527', '#a3175e'), ('#a8692f', '#c41f72'),
                 ('#a88d77', '#8a7a83'), ('#bfa38b', '#9E8E97'), ('#c98a4b', '#FF3D9E'), ('#d39a5f', '#ff5aae'), ('#e2b07a', '#ff8cc6'),
                 ('#e8b77f', '#ff9ccd'), ('#f3e8dc', '#F2EAEE'), ('#f6d2a4', '#ffc3e1'),
                 ('201,138,75', '255,61,158'), ('211,154,95', '255,90,174'), ('246,210,164', '255,195,225'), ('41,27,22', '8,6,10'), ('80,45,15', '90,10,50')]
        for a, b in cores:
            v = v.replace(a, b)
        v = v.replace('1.2487', '1')      # o retrato da Paola é quadrado (1254x1254)
        v = v.replace('Leda', 'Paola').replace('leda', 'paola')
    extra = """
/* 05/12/2026: Felyx com a paleta d%(art)s %(nome)s (gerado por tools/gerar-leda-paola-do-felyx.py) */
:root{--bg:%(fundo)s;--accent:%(acento)s;--accent-rgb:%(rgb)s;--accent-ink:%(tinta)s}
#hud .panel{border-color:rgba(%(rgb)s,.38)!important}
""" % dict(CFG[ia], art=CFG[ia]['art'])
    return '<style id="%sVisual">' % ia + v + extra + '</style>\n'


def receitas(ia, leda):
    """Aba Receitas (lista, filtros e "Ensina"). A Leda leva também as frases de vó do cumprimento dela."""
    b = re.search(r'<script>((?:(?!</script>).)*RECEITAS_PADRAO.*?)</script>', leda, re.S).group(1)
    if ia == 'paola':
        b = b[b.index('/* ---------- aba Receitas'):]
        b = b.replace('Leda', 'Paola').replace('leda', 'paola').replace('RECEITAS_LEDA', 'RECEITAS_PAOLA')
    return '<script>' + b + '</script>\n'


def migrar_sessao(ia):
    """Primeira abertura depois do update: a sessão que o app já tinha vira a sessão do Felyx (mesmas contas).
    A Paola continua gravando paola.session.v1, que o widget nativo dela lê."""
    c = CFG[ia]
    if ia == 'paola':
        ler = "var t=localStorage.getItem('paola.session.v1');var reg=t?{token:t}:null;"
    else:
        ler = ("var reg=null;try{reg=JSON.parse(localStorage.getItem('leda.sessao')||'null');}catch(e){}"
               "if(!reg||!reg.token){var t=localStorage.getItem('leda_sessao');reg=t?{token:t}:null;}"
               "if(localStorage.getItem('leda.signed-out'))reg=null;")
    espelho = "var f=null;try{f=JSON.parse(localStorage.getItem('felyx.sessao')||'null');}catch(e){}if(f&&f.token)localStorage.setItem('paola.session.v1',f.token);" if ia == 'paola' else ''
    return ("<script>/* 05/12/2026: o update não desloga — sessão antiga d%s %s vira a sessão desta página */"
            "(function(){try{if(!localStorage.getItem('felyx.sessao')&&!localStorage.getItem('felyx_sessao')){%s"
            "if(reg&&reg.token){localStorage.setItem('felyx.sessao',JSON.stringify(reg));localStorage.setItem('felyx_sessao',reg.token);}}%s}catch(e){}})();"
            "window.vinciLimparSessaoAntiga=function(){try{%s%s}catch(e){}};</script>\n"
            % (c['art'], c['nome'], ler, espelho,
               ''.join("localStorage.removeItem('%s');" % k for k in c['legado']),
               ("localStorage.setItem('%s','1');" % c['fora']) if c['fora'] else ''))


def gerar(ia):
    c = CFG[ia]
    destino = RAIZ / c['dir']
    leda = LEDA_FONTE.read_text(encoding='utf-8')
    tmp = pathlib.Path(tempfile.mkdtemp(prefix='ia-')) / c['dir']
    shutil.copytree(FELYX, tmp)
    # 05/12 (Claude): as cenas do Felyx (casa Way210) não vão para outro app; cada app tem as suas, na conta dele.
    (tmp / 'cenas-casas.js').write_text("/* Cenas deste app ficam na conta (servidor). */\n(function(r){var d={versao:'',casas:[]};if(typeof module==='object'&&module.exports)module.exports=d;if(r)r.VinciCenasCasas=d;})(typeof window==='object'?window:null);\n")
    (tmp / 'cenas-conta.js').unlink(missing_ok=True)
    for velho in ['felyx-avatar-aprovado-20261127.png', 'felyx-avatar-ombros-20261127.png', 'felyx-retrato.jpg', 'felyx-retrato-16x9.jpg']:
        (tmp / velho).unlink(missing_ok=True)
    for nome in c['proprios']:
        if not (destino / nome).exists():
            sys.exit(f'{ia}: falta o arquivo próprio {nome} em {destino}')
        shutil.copy2(destino / nome, tmp / nome)
    if ia == 'paola':
        from PIL import Image
        img = Image.open(destino / 'paola-avatar-aprovado.png').convert('RGB')
        for lado in (1024, 512, 192, 180):
            img.resize((lado, lado), Image.LANCZOS).save(tmp / f'icone-{lado}.png')
        (tmp / 'manifest.json').write_text('{\n "name": "Paola AI Vinci",\n "short_name": "Paola",\n "lang": "pt-BR",\n "start_url": "./",\n'
                                           ' "scope": "./",\n "display": "standalone",\n "background_color": "#08060A",\n "theme_color": "#08060A",\n'
                                           ' "icons": [\n  {"src": "icone-192.png", "sizes": "192x192", "type": "image/png"},\n'
                                           '  {"src": "icone-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"}\n ]\n}\n', encoding='utf-8')
    N, A = c['nome'], c['art']

    # ---------- full.html ----------
    f = tmp / 'full.html'
    h = f.read_text(encoding='utf-8')
    a = 'full.html'
    h = re.sub(r'<title>[^<]*</title>', '<title>%s FULL</title>' % N, h, count=1)
    h = troca(h, '<head>', '<head>\n' + migrar_sessao(ia), 1, a)
    h = troca(h, '</head>', visual(ia, leda) + receitas(ia, leda) +
              '<style id="iaCards">html body #hud[data-tab] .face img.retrato,html body #hud.com-rosto[data-tab] .face img.retrato{display:none!important}'
              '</style>\n</head>', 1, a)
    h = troca(h, 'felyx · vinci ai', N.lower() + ' · vinci ai', None, a)
    h = troca(h, '<section class="orbWrap" aria-label="Felyx">', '<section class="orbWrap" aria-label="%s">' % N, 1, a)
    pref = 'leda' if ia == 'leda' else 'paola'
    h = troca(h, '<div class="face">\n          <img class="retrato" src="felyx-avatar-ombros-20261127.png" data-avatar-approved="20261127" alt="" aria-hidden="true">',
              '<div class="face"><img class="%sBusto" src="%s?v=20261205" decoding="sync" alt="%s" draggable="false">'
              '<img class="%sRosto" src="%s?v=20261205" alt="" draggable="false">\n'
              '          <img class="retrato" src="%s" data-avatar-approved="%s" alt="" aria-hidden="true">' % (pref, c['busto'], N, pref, c['rosto'], c['rosto'], ia), 1, a)
    h = troca(h, 'data-rotulo="Fale com o Felyx"', 'data-rotulo="Fale com %s %s"' % (A, N), 1, a)
    # abas: Felyx | Dashboard | Ambientes  ->  Nome | Dashboard | Receitas | Ambientes
    h = troca(h, 'data-tab-target="home" aria-selected="true">Felyx</button>', 'data-tab-target="home" aria-selected="true">%s</button>' % N, 1, a)
    h = troca(h, '<button type="button" role="tab" data-tab-target="rooms" aria-selected="false">Ambientes</button></nav>',
              '<button type="button" role="tab" data-tab-target="receitas" aria-selected="false">Receitas</button>'
              '<button type="button" role="tab" data-tab-target="rooms" aria-selected="false">Ambientes</button></nav>', 1, a)
    h = troca(h, '<nav class="appTabs"', '<section id="receitas" aria-label="Receitas e boas práticas do lar"></section>\n  <nav class="appTabs"', 1, a)
    h = troca(h, 'placeholder="senha do app Felyx"', 'placeholder="senha do app %s"' % N, 1, a)
    h = troca(h, "aparelho:'App · Félix GEN'", "aparelho:'App · %s'" % N, 1, a)
    h = troca(h, "aparelho: 'Felyx GEN'", "aparelho: '%s'" % N, 1, a)
    h = troca(h, "VinciOnboarding.iniciar({ ia:'felyx'", "VinciOnboarding.iniciar({ ia:'%s'" % ia, 1, a)
    h = troca(h, "talkBtn.title = 'Fale com o Felyx'; talkBtn.setAttribute('aria-label', 'Fale com o Felyx');",
              "talkBtn.title = 'Fale com %s %s'; talkBtn.setAttribute('aria-label', 'Fale com %s %s');" % (A, N, A, N), 1, a)
    h = troca(h, "const QUEM = 'Felyx', vistos = {};", "const QUEM = '%s', vistos = {};" % N, 1, a)
    h = troca(h, "aviso: 'Ninguém chamou o Félix. Não diga nada.'", "aviso: 'Ninguém chamou %s %s. Não diga nada.'" % (A, c['fala']), 1, a)
    h = troca(h, 'src="../vinci/pre-vps/ia-padrao.js" data-ia="felyx"', 'src="../vinci/pre-vps/ia-padrao.js" data-ia="%s"' % ia, 1, a)
    # o rosto do Felyx é só LiveAvatar e só do Felyx: aqui fica o retrato dela, e a voz toca direto
    h = troca(h, "let ligado = true; try{ ligado = localStorage.getItem('felyx_avatar') !== '0'; }catch(e){}",
              "let ligado = false;   // %s: sem LiveAvatar (o rosto do Felyx é só dele)" % N, 1, a)
    h = troca(h, "location.replace('./' + location.search); };", "try{ window.vinciLimparSessaoAntiga && vinciLimparSessaoAntiga(); }catch(e){} location.replace('./' + location.search); };", 1, a)
    h = persona(ia, h, leda)
    h = h.replace('o engenheiro do Felyx', 'o engenheiro d%s %s' % (A, N)).replace('o Felyx nunca abre', '%s %s nunca abre' % (A, N))
    h = h.replace('Home (o rosto do Felyx)', 'Home (%s %s)' % (A, N)).replace('o rosto do Felyx', 'a tela d%s %s' % (A, N))
    h = h.replace('Memória de longo prazo do Felyx', 'Memória de longo prazo d%s %s' % (A, N))
    h = re.sub(r'>[^<>{}]*\bFelyx\b[^<>{}]*<', lambda m: re.sub(r'\bFelyx\b', N, m.group(0)), h)
    h = paleta(h, c)
    f.write_text(h, encoding='utf-8')

    # ---------- index.html (login) ----------
    f = tmp / 'index.html'
    h = f.read_text(encoding='utf-8')
    a = 'index.html'
    h = re.sub(r'<title>[^<]*</title>', '<title>%s AI Vinci</title>' % N, h, count=1)
    h = troca(h, '<head>', '<head>\n' + migrar_sessao(ia), 1, a)
    h = troca(h, 'src="felyx-retrato.jpg" alt="Retrato do Felyx"', 'src="%s" alt="Retrato d%s %s"' % (c['rosto'], A, N), 2, a)
    h = re.sub(r'Pronúncia do seu nome: Felyx se escreve com Y[^.]*?\(FÉ-lix[^)]*\);[^.]*\.', 'Pronúncia do seu nome: "%s".' % c['fala'], h)
    h = re.sub(r'\b(com|para) o Felyx\b', r'\1 %s %s' % (A, N), h)
    h = re.sub(r'\bdo Felyx\b', 'd%s %s' % (A, N), h).replace('ao Felyx', 'à ' + N)
    h = h.replace('O seu Félix', 'A sua %s' % N).replace('Félix', c['fala'])
    h = troca(h, "sessao = null; store.del('felyx.sessao'); localStorage.removeItem('felyx_sessao');",
              "sessao = null; store.del('felyx.sessao'); localStorage.removeItem('felyx_sessao'); try{ window.vinciLimparSessaoAntiga && vinciLimparSessaoAntiga(); }catch(e){}", 1, a)
    if ia == 'paola':
        # conta de revisão das lojas da Paola (final 9999) entra pela rota própria dela (03/12/2026)
        h = troca(h, "async function api(acao, dados){\n  const r = await fetch(",
                  "async function api(acao, dados){\n  if (acao === 'entrar' && dados && digitos(dados.telefone) === '5521999999999') {\n"
                  "    const rv = await fetch('https://ia.uservinci.com/api/paola/revisao-entrar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao, ...dados }) });\n"
                  "    return rv.json();\n  }\n  const r = await fetch(", 1, a)
        h = troca(h, "  store.set('felyx.sessao', sessao);\n  avisarNativo('login'",
                  "  store.set('felyx.sessao', sessao);\n  try{ localStorage.setItem('paola.session.v1', sessao.token); }catch(e){}\n  avisarNativo('login'", 1, a)
    h = re.sub(r'>[^<>{}]*\bFelyx\b[^<>{}]*<', lambda m: re.sub(r'\bFelyx\b', N, m.group(0)), h)
    h = paleta(h, c)
    h = troca(h, '</head>', '<style>:root{--bg:%s;--accent:%s;--accent-rgb:%s;--accent-ink:%s}html,body{background:%s!important}</style>\n</head>'
              % (c['fundo'], c['acento'], c['rgb'], c['tinta'], c['fundo']), 1, a)
    f.write_text(h, encoding='utf-8')

    # ---------- etapas da casa ----------
    f = tmp / 'house-import-ui.js'
    t = f.read_text(encoding='utf-8')
    f.write_text(t.replace('o Felyx não vê suas senhas', '%s %s não vê suas senhas' % (A, N)), encoding='utf-8')

    # troca a pasta inteira (os arquivos próprios já estão na cópia)
    shutil.rmtree(destino)
    shutil.move(str(tmp), str(destino))
    for nome in ['full.html', 'index.html']:
        t = (destino / nome).read_text(encoding='utf-8')
        sobras = [x.group(0) for x in re.finditer(r'>[^<>{}]*\b(Felyx|Félix)\b[^<>{}]*<', t)]
        print(ia, nome, 'textos visíveis com Felyx:', sobras[:10])
    print('ok:', destino)


if __name__ == '__main__':
    for ia in (sys.argv[1:] or ['leda', 'paola']):
        gerar(ia)
