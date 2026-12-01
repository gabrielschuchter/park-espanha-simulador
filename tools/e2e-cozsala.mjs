// Teste no app da ampliação de cozinha e sala: categoria nova no catálogo, cada item novo entra no projeto
// sem erro, aparece na planta e no 3D, e abre ou desliza com "Simular uso". Gera capturas em tools/shots-cozsala.
// Uso: npm run build && node tools/e2e-cozsala.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = 'tools/shots-cozsala'; mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
pg.on('pageerror', (e) => errs.push(e.message));
pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await pg.goto('file://' + resolve('dist/index.html'));
await pg.click('[data-novo="meio"][data-sug="0"]');
await pg.waitForTimeout(1500);
await pg.evaluate(async () => { await window.__pe.setView('2d'); });
const r = await pg.evaluate(async () => {
  const { store, catalogoPorId, adicionar } = window.__pe;
  const novos = Object.values(catalogoPorId).filter((c) => c.cat !== 'meu');
  const ids = ['mesabaul', 'mesabaureta', 'sofacama', 'hometv180', 'balcooktop', 'coifapiramide', 'estantecubos', 'puffbau', 'mesaabativel', 'carrinhoaramado'];
  const antes = store.projeto.itens.length;
  for (const id of ids) adicionar(id);
  return { total: novos.length, antes, depois: store.projeto.itens.length };
});
console.log('itens adicionados', r);
// catálogo: chip da categoria nova
const chips = await pg.$$eval('#cat-chips [data-cat]', (bs) => bs.map((x) => x.textContent));
console.log('categorias', chips.join(' | '));
if (!chips.includes('Cozinha: organização')) errs.push('categoria Cozinha: organização ausente');
// todos os itens novos montam no 3D do app (adiciona e remove em lote)
const n3d = await pg.evaluate(async () => {
  const { store, catalogoPorId, adicionar, garantir3D } = window.__pe;
  await garantir3D?.();
  store.projeto.itens.length = 0;
  let ok = 0;
  const lista = Object.values(catalogoPorId).filter((c) => c.modelo.startsWith('cs') || ['cozorg'].includes(c.cat));
  for (const c of lista) { adicionar(c.id); ok++; }
  return { ok, itens: store.projeto.itens.length };
});
console.log('montados no app', n3d);
const al = await pg.evaluate(() => window.__pe.analise()?.alertas?.length);
console.log('alertas da análise com todos os itens', al);
await pg.evaluate(async () => { await window.__pe.setView('3d'); window.__pe.view3d.setMode('orbita'); });
await pg.waitForTimeout(2500);
await pg.screenshot({ path: `${OUT}/app-3d.png` });
// simular uso: abre portas, desliza mesas
await pg.evaluate(() => window.__pe.setUso({ aberto: true, cadeiras: true }));
await pg.waitForTimeout(1200);
await pg.screenshot({ path: `${OUT}/app-uso.png` });
// planta
await pg.evaluate(() => window.__pe.setView('2d'));
await pg.waitForTimeout(800);
await pg.screenshot({ path: `${OUT}/app-planta.png` });
// catálogo aberto na categoria nova
console.log(errs.length ? 'ERROS:\n' + errs.join('\n') : 'sem erros no console');
await b.close();
process.exit(errs.length ? 1 : 0);
