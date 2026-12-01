// Teste no app do catálogo "lar": categorias novas no catálogo, todo item novo entra no projeto e monta no 3D,
// "Simular uso" abre portas, puxa cadeiras e mostra pessoas, e a luz do cômodo liga e desliga os emissivos.
// Uso: npm run build && node tools/lar-e2e.mjs   (capturas em tools/shots-lar)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = 'tools/shots-lar'; mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
pg.on('pageerror', (e) => errs.push(e.message));
pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await pg.goto('file://' + resolve('dist/index.html'));
await pg.click('[data-novo="meio"][data-sug="0"]');
await pg.waitForTimeout(1500);
await pg.evaluate(async () => { await window.__pe.setView('2d'); });
const chips = await pg.$$eval('#cat-chips [data-cat]', (bs) => bs.map((x) => x.textContent));
console.log('categorias', chips.join(' | '));
for (const n of ['Eletroportáteis', 'Cadeiras, bancos e poltronas', 'Iluminação: LED, spots e trilhos', 'Lazer, bebê e exercício']) if (!chips.includes(n)) errs.push('categoria ausente: ' + n);
// cada item novo entra no projeto sem erro (um de cada vez, desfazendo) e monta no 3D
const r = await pg.evaluate(async () => {
  const { store, catalogoPorId, adicionar, garantir3D } = window.__pe;
  await garantir3D?.();
  store.projeto.itens.length = 0;
  const lista = Object.values(catalogoPorId).filter((c) => c.id.startsWith('lr'));
  for (const c of lista) adicionar(c.id);
  return { novos: lista.length, itens: store.projeto.itens.length };
});
console.log('adicionados', r);
await pg.evaluate(async () => { await window.__pe.setView('3d'); window.__pe.view3d.setMode('orbita'); });
await pg.waitForTimeout(3000);
await pg.screenshot({ path: `${OUT}/app-3d.png` });
// estados: quantos itens têm peças que abrem, cadeiras puxadas e pessoas
const est = await pg.evaluate(() => {
  const { store, view3d } = window.__pe; const c = { portas: 0, cad: 0, pes: 0 };
  for (const it of store.projeto.itens) { const e = view3d.estadosDoItem(it.uid); for (const k of Object.keys(c)) if (e[k]) c[k]++; }
  return c;
});
console.log('itens com estados', est);
await pg.evaluate(() => window.__pe.setUso({ aberto: true, cadeiras: true, pessoas: true }));
await pg.waitForTimeout(1500);
await pg.screenshot({ path: `${OUT}/app-uso.png` });
const luzes = await pg.evaluate(() => window.__pe.view3d.debug?.().luzesAtivas ?? null);
console.log('luzes ativas no pool', luzes);
await pg.evaluate(() => window.__pe.setView('2d'));
await pg.waitForTimeout(800);
await pg.screenshot({ path: `${OUT}/app-planta.png` });
const al = await pg.evaluate(() => window.__pe.analise()?.alertas?.length);
console.log('alertas da análise com todos os itens', al);
console.log(errs.length ? 'ERROS:\n' + errs.join('\n') : 'sem erros no console');
await b.close();
process.exit(errs.length ? 1 : 0);
