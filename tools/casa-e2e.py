# Teste no app compilado: abre a planta Meio, coloca uma amostra do catálogo ampliado pela mesma função dos cartões,
# confere que cada item entrou com as medidas do catálogo, que a planta 2D e o 3D desenham sem erro, que portas e
# gavetas abrem em "Simular uso" e que as categorias novas aparecem no catálogo.  Rode `npm run build` antes.
# python3 tools/casa-e2e.py  → sai com 1 se algo falhar.
import os, sys
from playwright.sync_api import sync_playwright
URL = 'file://' + os.path.abspath('dist/index.html'); OUT = 'tools/shots-casa'; os.makedirs(OUT, exist_ok=True)
AMOSTRA = ['camabauking', 'camagavcasal', 'camaparedecasal', 'cabnichoscasal', 'criadosuspnicho', 'closet3', 'split12',
           'venttorre', 'aparadortoca', 'casinhap', 'fontepet', 'espelholed', 'varalteto', 'cubos2x4', 'sapateiraslim', 'pegboardorg']
falhas = []
with sync_playwright() as p:
    exe = os.environ.get('PW_CHROMIUM') or ('/opt/pw-browsers/chromium' if os.path.isfile('/opt/pw-browsers/chromium') else None)
    b = p.chromium.launch(executable_path=exe, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1440, 'height': 900})
    pg.on('pageerror', lambda e: falhas.append('ERR ' + str(e)))
    pg.on('console', lambda m: falhas.append('CONSOLE ' + m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    pg.add_init_script("try{localStorage.setItem('pe.tour.v1','1')}catch(e){}")
    pg.goto(URL); pg.wait_for_selector('[data-novo="meio"][data-sug="0"]'); pg.click('[data-novo="meio"][data-sug="0"]')
    pg.wait_for_function("document.querySelector('#carregando').hidden===true", timeout=120000)
    pg.wait_for_timeout(800); pg.evaluate("document.querySelector('[data-tour=pular]')?.click()")
    pg.evaluate("__pe.setView('2d')"); pg.wait_for_timeout(300)
    n0 = pg.evaluate("__pe.store.projeto.itens.length")
    for cid in AMOSTRA:
        # com ponto explícito (centro de um cômodo) o item entra direto, também no Passeio
        pg.evaluate("([id, k]) => { const rs = __pe.plan.rooms; __pe.adicionar(id, rs[k % rs.length].centro); }", [cid, AMOSTRA.index(cid)]); pg.wait_for_timeout(60)
    itens = pg.evaluate("__pe.store.projeto.itens.slice(%d).map(i => [i.tipo, i.w, i.d, i.h])" % n0)
    cat = pg.evaluate("Object.fromEntries(Object.values(__pe.catalogoPorId).map(c => [c.id, [c.w, c.d, c.h]]))")
    if [i[0] for i in itens] != AMOSTRA: falhas.append(f'itens colocados: {[i[0] for i in itens]}')
    for t, w, d, h in itens:
        if [w, d, h] != cat[t]: falhas.append(f'{t}: medidas {w, d, h} diferentes do catálogo {cat[t]}')
    # planta 2D: cada item novo tem símbolo
    sem = pg.evaluate("__pe.store.projeto.itens.slice(%d).filter(i => !document.querySelector(`[data-uid='${i.uid}'] .mv-body, [data-uid='${i.uid}'] .mv-dark, [data-uid='${i.uid}'] .mv-tapete, [data-uid='${i.uid}'] .mv-luz`)).map(i => i.tipo)" % n0)
    if sem: falhas.append(f'sem símbolo na planta: {sem}')
    pg.evaluate("__pe.setView('2d')"); pg.wait_for_timeout(400); pg.screenshot(path=f'{OUT}/app-planta.png')
    pg.evaluate("__pe.setView('3d')"); pg.wait_for_timeout(1500); pg.screenshot(path=f'{OUT}/app-3d.png')
    # simular uso: portas e gavetas dos itens novos abrem
    est = pg.evaluate("__pe.store.projeto.itens.slice(%d).map(i => [i.tipo, __pe.view3d.estadosDoItem?.(i.uid)?.portas ?? null])" % n0)
    abrem = [t for t, e in est if e]
    for t in ['camabauking', 'camagavcasal', 'camaparedecasal', 'aparadortoca', 'sapateiraslim']:
        if t not in abrem and any(e is not None for _, e in est): falhas.append(f'{t} não abre em Simular uso')
    # categorias novas no catálogo
    for c in ['clima', 'organiza', 'pet']:
        if not pg.locator(f'[data-cat="{c}"]').count(): falhas.append(f'categoria {c} não aparece no catálogo')
    an = pg.evaluate("__pe.analise()?.alertas?.filter(a => a.nivel === 'erro').length ?? 0")
    print('itens novos colocados:', len(itens), '· abrem:', len(abrem), '· erros de análise (colisões da amostra):', an)
    b.close()
print(f'{len(falhas)} falha(s)')
for f in falhas: print('  ', f)
sys.exit(1 if falhas else 0)
