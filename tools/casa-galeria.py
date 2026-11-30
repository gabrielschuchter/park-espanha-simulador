# Galeria de conferência do catálogo ampliado (src/data/catalogo-casa.js).
# python3 tools/casa-galeria.py [estado 0|1] [pasta]  → PNGs por página e relatório de medidas; sai com 1 se algo falhar.
import sys, subprocess, time, os, json
from playwright.sync_api import sync_playwright
est = sys.argv[1] if len(sys.argv) > 1 else '0'
out = sys.argv[2] if len(sys.argv) > 2 else 'tools/shots-casa'
os.makedirs(out, exist_ok=True)
srv = subprocess.Popen(['npx', 'vite', '--port', '5198', '--strictPort'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(3)
falhas = []
try:
    with sync_playwright() as p:
        exe = os.environ.get('PW_CHROMIUM') or ('/opt/pw-browsers/chromium' if os.path.isfile('/opt/pw-browsers/chromium') else None)
        b = p.chromium.launch(executable_path=exe, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = b.new_page(viewport={'width': 1240, 'height': 800})
        pg.on('pageerror', lambda e: falhas.append('ERR ' + str(e)))
        pg.on('console', lambda m: falhas.append('CONSOLE ' + m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        k, n = 0, 1
        while k < n:
            pg.goto(f'http://localhost:5198/tools/casa-galeria.html?cat=todos&estado={est}&pg={k}')
            pg.wait_for_function('window.__ok === true', timeout=120000)
            n = (pg.evaluate('window.__n') + 11) // 12
            for r in pg.evaluate('window.__relatorio'):
                if r.get('erro') or r.get('ruim'): falhas.append(json.dumps(r, ensure_ascii=False))
            pg.screenshot(path=f'{out}/casa-e{est}-{k:02d}.png', full_page=True)
            k += 1
        b.close()
finally:
    srv.terminate()
print(f'{n} páginas em {out}; {len(falhas)} falha(s)')
for f in falhas: print('  ', f)
sys.exit(1 if falhas else 0)
