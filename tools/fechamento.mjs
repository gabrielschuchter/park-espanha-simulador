// Conferência visual do fechamento da varanda de serviço: um quadro por tipo, fechado e aberto, no Passeio,
// e a mira/cartão de edição respondendo ao vão. Uso: npm run build && node tools/fechamento.mjs [saida] [tipologia]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL = 'file://' + path.resolve('dist/index.html');
const OUT = process.argv[2] || 'tools/shots-fech', TIP = process.argv[3] || 'meio';
fs.mkdirSync(OUT, { recursive: true });
const TIPOS = ['aberto', 'rede', 'tela', 'correr', 'cortina', 'camarao', 'abrir', 'pivotante', 'maximar', 'veneziana', 'misto', 'fixo'];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 900, height: 600 } });
const errs = [];
pg.on('pageerror', (e) => errs.push(String(e)));
pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await pg.addInitScript(() => { try { localStorage.setItem('pe.tour.v1', '1'); } catch (e) { /* */ } });
await pg.goto(URL);
await pg.click(`[data-novo="${TIP}"][data-sug="1"]`);
await pg.waitForFunction(() => document.querySelector('#carregando').hidden === true, null, { timeout: 90000 });
await pg.evaluate(() => { const d = document.querySelector('#dlg'); if (d?.open) d.close(); });
await pg.evaluate(() => window.__pe.view3d.irPara('serv')); await pg.waitForTimeout(3000);
await pg.evaluate(() => { const d = document.querySelector('#dlg'); if (d?.open) d.close(); });
await pg.click('[data-int="editar"]'); await pg.waitForTimeout(300);
const chave = await pg.evaluate(() => 'fech-' + window.__pe.plan.tip.walls.find((q) => q.guarda).id);
console.log('pos', JSON.stringify(await pg.evaluate(() => window.__pe.view3d.posicao())));
await pg.evaluate(() => window.__pe.view3d.olhar(0, 0.12)); await pg.waitForTimeout(800);
console.log('pos', JSON.stringify(await pg.evaluate(() => window.__pe.view3d.posicao())));
let falhas = 0;
for (const t of TIPOS) {
  for (const pos of ['aberto', 'rede', 'fixo'].includes(t) ? ['fechado'] : ['fechado', 'aberto']) {
    await pg.evaluate(([k, t, pos]) => window.__pe.setFixo(k, { tipo: t, posicao: pos, rede: t === 'correr' && pos === 'aberto' }), [chave, t, pos]);
    await pg.waitForTimeout(400);
    const mira = await pg.evaluate(() => window.__pe.view3d.miraInfo());
    if (mira?.kind !== 'fechamento') { falhas++; console.log('  mira não achou o fechamento:', t, pos, JSON.stringify(mira)); }
    await pg.screenshot({ path: `${OUT}/${TIP}-${t}-${pos}.png` });
    console.log(t, pos, mira?.nome);
  }
}
// cartão de edição pela mira
await pg.evaluate(() => window.__pe.editarAlvo(window.__pe.view3d.miraInfo()));
await pg.waitForTimeout(400);
const cartao = await pg.evaluate(() => [document.querySelector('#cartao-tit')?.textContent, document.querySelectorAll('#cartao-corpo [data-k="tipo"]').length]);
console.log('cartão', cartao); if (cartao[0] !== 'Fechamento da varanda' || cartao[1] !== TIPOS.length) falhas++;
await pg.click('#cartao-corpo [data-k="tipo"][data-v="camarao"]'); await pg.waitForTimeout(300);
const tipo = await pg.evaluate((k) => window.__pe.store.projeto.fix[k]?.tipo, chave);
console.log('clique no chip →', tipo); if (tipo !== 'camarao') falhas++;
await pg.screenshot({ path: `${OUT}/${TIP}-cartao.png` });
await pg.evaluate(() => window.__pe.undo()); await pg.waitForTimeout(300);
console.log('desfazer →', await pg.evaluate((k) => window.__pe.store.projeto.fix[k]?.tipo, chave));
await pg.evaluate((k) => window.__pe.setFixo(k, { tipo: 'cortina', posicao: 'meio' }), chave);
await pg.evaluate(() => { window.__pe.view3d.setMode('orbita'); }); await pg.waitForTimeout(1500);
await pg.screenshot({ path: `${OUT}/${TIP}-maquete.png` });
await pg.evaluate(() => window.__pe.setView('2d')); await pg.waitForTimeout(800);
const linha = await pg.evaluate(() => document.querySelectorAll('.fech-2d').length);
console.log('linhas na planta', linha); if (linha !== 1) falhas++;
console.log('erros', errs); if (errs.length) falhas++;
await b.close();
console.log(falhas ? `FALHAS ${falhas}` : 'OK');
process.exit(falhas ? 1 : 0);
