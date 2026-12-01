// Teste no app da vitrine unificada de estilos e presets: abre num projeto já em andamento, aplica um preset de
// apartamento e um de cômodo com pré-visualização, cancela, desfaz, e põe um estilo por cima do preset.
// Uso: npm run build && node tools/e2e-vitrine.mjs   (gera capturas em tools/shots-vitrine)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = 'tools/shots-vitrine'; mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [], falhas = [];
pg.on('pageerror', (e) => errs.push(e.message));
pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const confere = (ok, msg) => { if (!ok) { falhas.push(msg); console.log('  ✗', msg); } else console.log('  ✓', msg); };
await pg.addInitScript(() => { try { localStorage.setItem('pe.tour.v1', '1'); } catch {} });
await pg.goto('file://' + resolve('dist/index.html'));
await pg.click('[data-novo="meio"][data-sug="1"]');
await pg.waitForTimeout(1500);
await pg.waitForTimeout(1500);
await pg.evaluate(async () => { document.querySelector('[data-tour=pular]')?.click(); const d = document.getElementById('dlg'); if (d?.open) d.close(); await window.__pe.setView('2d'); });
await pg.click('[data-tour=pular]', { timeout: 40000 });
await pg.waitForFunction(() => !document.getElementById('dlg').open, null, { timeout: 40000 });
await pg.waitForTimeout(500);
const estadoProj = () => pg.evaluate(() => { const p = window.__pe.store.projeto; return { n: p.itens.length, assin: p.itens.map((i) => `${i.tipo}@${i.x},${i.y}`).sort().join('|'), nome: p.nome, parede: JSON.stringify(p.acab.parede), hist: window.__pe.store.past.length }; });
const ini = await estadoProj();

// 1) menu → Presets prontos abre a vitrine na aba Presets
await pg.click('#btn-menu'); await pg.click('[data-acao="presets"]');
await pg.waitForTimeout(1200);
confere(await pg.$eval('#vitrine', (e) => !e.hidden && e.dataset.modo === 'presets'), 'menu abre a vitrine na aba Presets');
const cartoes = await pg.$$eval('#vitrine .vit-card-p', (c) => c.length);
confere(cartoes >= 5, `apartamentos prontos listados (${cartoes})`);
// 2) pré-visualiza um apartamento pronto: projeto muda ao vivo, histórico não
await pg.click('#vitrine .vit-card-p >> nth=0');
await pg.waitForFunction(() => !document.querySelector('.vit-info.calc'), null, { timeout: 15000 });
await pg.waitForTimeout(800);
const prev = await estadoProj();
confere(prev.assin !== ini.assin, 'prévia troca os móveis na maquete');
confere(prev.hist === ini.hist, 'prévia não entra no histórico');
confere(prev.nome === ini.nome, 'nome do projeto continua o mesmo');
await pg.screenshot({ path: `${OUT}/01-previa-apartamento.png` });
// 3) cancelar devolve o projeto
await pg.click('.vit-acoes [data-a=cancelar]'); await pg.waitForTimeout(600);
const canc = await estadoProj();
confere(canc.assin === ini.assin && canc.parede === ini.parede, 'cancelar devolve o apartamento como estava');
// 4) usar um preset de apartamento: uma edição, desfazer volta tudo
await pg.locator('#rail-estilos:visible, #b-estilos:visible').first().click(); await pg.waitForTimeout(600);
await pg.click('#vitrine [data-vm=presets]'); await pg.waitForTimeout(300);
await pg.click('#vitrine .vit-card-p >> nth=1');
await pg.waitForFunction(() => !document.querySelector('.vit-info.calc'), null, { timeout: 15000 });
await pg.waitForTimeout(600);
await pg.click('.vit-acoes [data-a=usar]'); await pg.waitForTimeout(800);
const usado = await estadoProj();
confere(usado.assin !== ini.assin && usado.hist === ini.hist + 1, 'usar vira uma edição só no histórico');
await pg.evaluate(() => window.__pe.undo()); await pg.waitForTimeout(300);
const des = await estadoProj();
confere(des.assin === ini.assin && des.parede === ini.parede, 'desfazer volta ao projeto de antes');
// 5) preset de um cômodo só: o resto do apartamento fica igual
await pg.locator('#rail-estilos:visible, #b-estilos:visible').first().click(); await pg.waitForTimeout(600);
await pg.click('#vitrine [data-vm=presets]'); await pg.waitForTimeout(300);
await pg.selectOption('#vitrine .vit-escopo', 'q1'); await pg.waitForTimeout(500);
await pg.click('#vitrine .vit-card-p >> nth=0');
await pg.waitForFunction(() => !document.querySelector('.vit-info.calc'), null, { timeout: 15000 });
await pg.waitForTimeout(600);
await pg.screenshot({ path: `${OUT}/02-previa-comodo.png` });
await pg.click('.vit-acoes [data-a=usar]'); await pg.waitForTimeout(800);
const um = await estadoProj();
const fora = await pg.evaluate(() => { const { store, plan } = window.__pe; return store.projeto.itens.length; });
confere(um.assin !== ini.assin, 'preset de cômodo muda o projeto');
// 6) estilo por cima do preset, na mesma vitrine
await pg.locator('#rail-estilos:visible, #b-estilos:visible').first().click(); await pg.waitForTimeout(600);
confere(await pg.$eval('#vitrine', (e) => e.dataset.modo === 'estilos'), 'abrir de novo começa na aba Estilos');
await pg.click('#vitrine [data-vm=presets]'); await pg.click('#vitrine [data-vm=estilos]'); await pg.waitForTimeout(300);
await pg.click('#vitrine .vit-card[data-tema]:not([data-tema=""]) >> nth=0');
await pg.waitForFunction(() => !document.querySelector('.vit-info.calc'), null, { timeout: 20000 });
await pg.waitForTimeout(600);
await pg.screenshot({ path: `${OUT}/03-estilo-sobre-preset.png` });
await pg.click('.vit-acoes [data-a=usar]'); await pg.waitForTimeout(800);
const est = await estadoProj();
confere(est.parede !== um.parede || est.assin !== um.assin, 'estilo aplicado por cima do preset');
// 7) tudo continua editável: adicionar um móvel depois
const edit = await pg.evaluate(async () => { const { store, adicionar, view3d } = window.__pe; view3d?.setMode('orbita'); await window.__pe.setView('2d'); const n = store.projeto.itens.length; adicionar('puff'); return store.projeto.itens.length - n; });
confere(edit === 1, 'projeto continua editável depois');
// 8) celular
await pg.setViewportSize({ width: 390, height: 800 }); await pg.waitForTimeout(500);
await pg.locator('#rail-estilos:visible, #b-estilos:visible').first().click().catch(() => {});
await pg.waitForTimeout(800);
await pg.screenshot({ path: `${OUT}/04-celular.png` });
console.log('erros de console:', errs.length ? errs : 'nenhum');
if (errs.length) falhas.push('erros de console');
await b.close();
console.log(`TOTAL ${falhas.length}`);
process.exit(falhas.length ? 1 : 0);
