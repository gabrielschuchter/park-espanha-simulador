// Fotografa a galeria da ampliação de cozinha e sala (fechado e em uso).
// Uso: node tools/galeria-cozsala.mjs [estado 0|1] [pasta]   (Playwright + servidor do Vite na porta 5198)
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const est = process.argv[2] || '0', out = process.argv[3] || 'tools/shots-cozsala';
mkdirSync(out, { recursive: true });
const srv = spawn('npx', ['vite', '--port', '5198', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 3000));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  pg.on('pageerror', (e) => console.log('ERR', e.message));
  pg.on('console', (m) => { if (m.type() === 'error') console.log('LOG', m.text()); });
  for (let k = 0, n = 1; k < n; k++) {
    await pg.goto(`http://localhost:5198/tools/galeria-cozsala/index.html?estado=${est}&pg=${k}`);
    await pg.waitForFunction('window.__ok === true', null, { timeout: 120000 });
    n = Math.ceil((await pg.evaluate('window.__n')) / 16);
    await pg.screenshot({ path: `${out}/e${est}-${String(k).padStart(2, '0')}.png`, fullPage: true });
  }
} finally { await b.close(); srv.kill(); }
