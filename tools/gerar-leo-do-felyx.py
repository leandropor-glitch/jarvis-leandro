#!/usr/bin/env python3
"""Gera app-leo-felyx/ a partir de app/ (Felyx): cópia exata do Felyx com a identidade do Leo.

Pedido do Leandro (04/12/2026, 20h45): "pega a cópia exata do Félix, transforma numa build do Léo,
trocando tudo que tem que trocar, só muda o layout". Mesma mecânica do Felyx (login, onboarding com
Amazon e Google, ponte nativa "felyx", sessão), trocando nome, persona e voz do Leo, logo Vitruviano no
lugar do rosto e os ícones do Leo. O app-leo/ antigo (Leo 1.0.7 da loja) não é tocado.

Uso: python3 tools/gerar-leo-do-felyx.py   (rodar de novo sempre que o app/ do Felyx mudar)
"""
import pathlib, re, shutil, sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
FELYX, LEO_ANTIGO, DESTINO = RAIZ / 'app', RAIZ / 'app-leo', RAIZ / 'app-leo-felyx'


def troca(txt, velho, novo, n=None, arquivo=''):
    achados = txt.count(velho)
    if achados == 0 or (n is not None and achados != n):
        sys.exit(f'[{arquivo}] esperado {n or ">=1"} de {velho[:70]!r}, achei {achados}')
    return txt.replace(velho, novo)


def bloco_prompt(html):
    ini = html.index('\nconst VOICE')
    fim = html.index('\n', html.index('\nconst OPENING') + 1)
    return ini, fim


def main():
    if DESTINO.exists():
        shutil.rmtree(DESTINO)
    shutil.copytree(FELYX, DESTINO)
    # 05/12 (Claude): as cenas do Felyx (casa Way210) não vão para outro app; cada app tem as suas, na conta dele.
    (DESTINO / 'cenas-casas.js').write_text("/* Cenas deste app ficam na conta (servidor). */\n(function(r){var d={versao:'',casas:[]};if(typeof module==='object'&&module.exports)module.exports=d;if(r)r.VinciCenasCasas=d;})(typeof window==='object'?window:null);\n")
    (DESTINO / 'cenas-conta.js').unlink(missing_ok=True)
    # identidade visual do Leo: ícones, logo e animação
    for nome in ['icone-1024.png', 'icone-180.png', 'icone-192.png', 'icone-512.png', 'leo-logo.png']:
        shutil.copy2(LEO_ANTIGO / nome, DESTINO / nome)
    shutil.copytree(LEO_ANTIGO / 'animacao', DESTINO / 'animacao')
    for velho in ['felyx-avatar-aprovado-20261127.png', 'felyx-avatar-ombros-20261127.png', 'felyx-retrato.jpg', 'felyx-retrato-16x9.jpg']:
        (DESTINO / velho).unlink(missing_ok=True)

    # ---------- full.html ----------
    f = DESTINO / 'full.html'
    h = f.read_text(encoding='utf-8')
    leo = (LEO_ANTIGO / 'full.html').read_text(encoding='utf-8')
    a = 'full.html'
    h = troca(h, '<title>Felyx FULL</title>', '<title>Leo FULL</title>', 1, a)
    estilo = leo[leo.index('<style id="leoLogo">'):leo.index('</style>', leo.index('<style id="leoLogo">')) + 8]
    estilo = estilo.replace('html body #hud .appTabs{grid-template-columns:repeat(4,minmax(0,1fr))!important}\n', '')
    estilo = estilo.replace('/* 27/11/2026: layout do Felyx com o Leo (logo Vitruviano no lugar do rosto; 4 abas) */',
                            '/* 04/12/2026: Leo feito do Felyx (logo Vitruviano no lugar do rosto; abas do Felyx) */')
    h = troca(h, '</head>', estilo + '\n</head>', 1, a)
    h = troca(h, 'felyx · vinci ai', 'leo · vinci ai', None, a)
    h = troca(h, '<section class="orbWrap" aria-label="Felyx">', '<section class="orbWrap" aria-label="Leo">', 1, a)
    h = troca(h, '<div class="face">\n          <img class="retrato" src="felyx-avatar-ombros-20261127.png" data-avatar-approved="20261127" alt="" aria-hidden="true">',
              '<div class="face"><div class="leoMarca" aria-hidden="true">\n            <div class="leo-media">\n'
              '              <img id="leoOficialPoster" src="animacao/aprovadas/01-icone-aprovado-vitruviano.png" alt="">\n'
              '            </div>\n          </div>\n'
              '          <img class="retrato" src="animacao/aprovadas/01-icone-aprovado-vitruviano.png" data-avatar-approved="leo" alt="" aria-hidden="true">', 1, a)
    h = troca(h, 'data-rotulo="Fale com o Felyx"', 'data-rotulo="Fale com o Leo"', 1, a)
    h = troca(h, 'data-tab-target="home" aria-selected="true">Felyx</button>', 'data-tab-target="home" aria-selected="true">Leo</button>', 1, a)
    h = troca(h, 'placeholder="senha do app Felyx"', 'placeholder="senha do app Leo"', 1, a)
    h = troca(h, "aparelho:'App · Félix GEN'", "aparelho:'App · Leo'", 1, a)
    h = troca(h, "aparelho: 'Felyx GEN'", "aparelho: 'Leo'", 1, a)
    h = troca(h, "VinciOnboarding.iniciar({ ia:'felyx'", "VinciOnboarding.iniciar({ ia:'leo'", 1, a)
    h = troca(h, "talkBtn.title = 'Fale com o Felyx'; talkBtn.setAttribute('aria-label', 'Fale com o Felyx');",
              "talkBtn.title = 'Fale com o Leo'; talkBtn.setAttribute('aria-label', 'Fale com o Leo');", 1, a)
    h = troca(h, "const QUEM = 'Felyx', vistos = {};", "const QUEM = 'Leo', vistos = {};", 1, a)
    h = troca(h, "aviso: 'Ninguém chamou o Félix. Não diga nada.'", "aviso: 'Ninguém chamou o Léo. Não diga nada.'", 1, a)
    h = troca(h, 'src="../vinci/pre-vps/ia-padrao.js" data-ia="felyx"', 'src="../vinci/pre-vps/ia-padrao.js" data-ia="leo"', 1, a)
    # quem chama: "Léo" (a transcrição pode escrever Léo, Leo, Léu)
    for prefixo in ['const CHAMA_FELIX = ', 'const SO_O_NOME = ']:
        velho = h[h.index(prefixo):h.index('\n', h.index(prefixo))]
        novo = leo[leo.index(prefixo):leo.index('\n', leo.index(prefixo))]
        h = troca(h, velho, novo, 1, a)
    # persona e voz do Leo, no lugar das linhas de identidade do Felyx; o resto do prompt é o do Felyx
    fi, ff = bloco_prompt(h)
    li, lf = bloco_prompt(leo)
    pf, pl = h[fi:ff].split('\n'), leo[li:lf].split('\n')
    if len(pf) != len(pl):
        sys.exit(f'prompt: Felyx tem {len(pf)} linhas e Leo {len(pl)}; conferir à mão')
    identidade = ('const VOICE', 'const SYSTEM', 'Personalidade:', 'Como chamar a pessoa:', 'Nomes:', 'Quem você é:', 'const OPENING')
    novas = []
    for x, y in zip(pf, pl):
        if x.startswith(identidade):
            novas.append(y)
        else:
            x = x.replace('"Boa pergunta, Chefe.', '"Boa pergunta.')
            x = x.replace('o engenheiro do Felyx', 'o engenheiro do Leo').replace('o Felyx nunca abre', 'o Léo nunca abre')
            novas.append(x)
    h = h[:fi] + '\n'.join(novas) + h[ff:]
    h = troca(h, "Canal interno e silencioso com o Claude (o engenheiro do Felyx)", "Canal interno e silencioso com o Claude (o engenheiro do Leo)", 1, a)
    h = h.replace('o rosto do Felyx', 'a tela do Leo')
    f.write_text(h, encoding='utf-8')

    # ---------- index.html (login e tela clássica) ----------
    f = DESTINO / 'index.html'
    h = f.read_text(encoding='utf-8')
    a = 'index.html'
    h = troca(h, '<title>Felyx AI Vinci</title>', '<title>Leo AI Vinci</title>', 1, a)
    h = troca(h, 'src="felyx-retrato.jpg" alt="Retrato do Felyx"', 'src="animacao/aprovadas/01-icone-aprovado-vitruviano.png" alt="Retrato do Leo"', 2, a)
    h = re.sub(r'Pronúncia do seu nome: Felyx se escreve com Y[^.]*?\(FÉ-lix[^)]*\);[^.]*\.', 'Pronúncia do seu nome: "Léo", com o E aberto.', h)
    h = re.sub(r'(com|para|ao|do) o Felyx\b', r'\1 o Leo', h)
    h = h.replace('O seu Félix', 'O seu Leo').replace('Félix', 'Léo')
    f.write_text(h, encoding='utf-8')

    # ---------- etapas Amazon e Google (house-import-ui.js) ----------
    f = DESTINO / 'house-import-ui.js'
    f.write_text(troca(f.read_text(encoding='utf-8'), 'o Felyx não vê suas senhas', 'o Leo não vê suas senhas', 1, 'house-import-ui.js'), encoding='utf-8')

    # ---------- manifest ----------
    f = DESTINO / 'manifest.json'
    f.write_text(f.read_text(encoding='utf-8').replace('"Felyx AI Vinci"', '"Leo AI Vinci"').replace('"short_name": "Felyx"', '"short_name": "Leo"'), encoding='utf-8')

    # textos visíveis (entre > e <) que ainda digam Felyx viram Leo
    for nome in ['full.html', 'index.html']:
        f = DESTINO / nome
        t = f.read_text(encoding='utf-8')
        t = re.sub(r'>[^<>{}]*\bFelyx\b[^<>{}]*<', lambda m: re.sub(r'\bFelyx\b', 'Leo', m.group(0)), t)
        t = t.replace('Memória de longo prazo do Felyx', 'Memória de longo prazo do Leo')
        f.write_text(t, encoding='utf-8')

    # conferência: nada visível com "Felyx" sobrando nas telas principais
    for nome in ['full.html', 'index.html']:
        t = (DESTINO / nome).read_text(encoding='utf-8')
        sobras = [m.group(0) for m in re.finditer(r'>[^<>{}]*\bFelyx\b[^<>{}]*<', t)]
        print(nome, 'textos visíveis com Felyx:', sobras[:10])
    print('ok:', DESTINO)


if __name__ == '__main__':
    main()
