// Galeria do catálogo em PNG (versão Node de galeria.py): node tools/galeria-lar.mjs <cat1,cat2> [estado 0|1] [pasta]
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // pré-instalado globalmente ou via npm i -D playwright
const [cats = 'escmesa', est = '0', out = 'tools/shots-lar'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const srv = spawn('npx', ['vite', '--port', '5199', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 3500));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const pg = await b.newPage({ viewport: { width: 1600, height: 1100 } });
  pg.on('pageerror', (e) => console.log('ERR', e.message));
  pg.on('console', (m) => { if (m.type() === 'error') console.log('LOG', m.text()); });
  for (const c of cats.split(',')) {
    let n = 1;
    for (let k = 0; k < n; k++) {
      await pg.goto(`http://localhost:5199/tools/galeria-lar/index.html?cat=${c}&estado=${est}&pg=${k}`);
      await pg.waitForFunction('window.__ok === true', null, { timeout: 120000 });
      n = Math.ceil((await pg.evaluate('window.__n')) / 12);
      await pg.screenshot({ path: `${out}/${c}-e${est}-${k}.png`, fullPage: true });
      console.log('ok', c, k + 1, '/', n);
    }
  }
} finally { await b.close(); srv.kill(); }
