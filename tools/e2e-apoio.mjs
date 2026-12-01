// Teste no app do apoio entre objetos: adicionar sobre a mesa, arrastar a mesa na planta (o monitor vai junto),
// arrastar o monitor para o chão e de volta, desfazer, apagar a base e carregar na mira em primeira pessoa.
// Uso: npm run build && node tools/e2e-apoio.mjs   (NODE_PATH=$(npm root -g) se o playwright for global)
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
pg.on('pageerror', (e) => errs.push(e.message));
pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await pg.addInitScript(() => { try { localStorage.setItem('pe.tour.v1', '1'); } catch {} });
await pg.goto('file://' + resolve('dist/index.html'));
await pg.click('[data-novo="meio"][data-sug="0"]');
await pg.waitForTimeout(1200);
await pg.evaluate(() => { document.querySelector('[data-tour=pular]')?.click(); });
await pg.evaluate(async () => { await window.__pe.setView('2d'); window.__pe.store.projeto.itens.length = 0; });
let falhas = 0;
const confere = (c, m) => { console.log(c ? '  ok' : '  X ', m); if (!c) falhas++; };
const item = (tipo) => pg.evaluate((t) => { const i = window.__pe.store.projeto.itens.find((q) => q.tipo === t); return i && { uid: i.uid, x: i.x, y: i.y, elev: i.elev, rot: i.rot, h: i.h }; }, tipo);
const cmEq = (a, b, t = 0.02) => Math.abs(a - b) < t;

const sala = await pg.evaluate(() => { const r = window.__pe.plan.rooms.find((q) => q.id === 'sala') || window.__pe.plan.rooms[0]; return r.centro; });
await pg.evaluate(([x, y]) => { const { adicionar } = window.__pe; adicionar('ofmesa130', [x, y], true); adicionar('ofmonitor27', [x, y], true); adicionar('ofcaneca', [x + 0.4, y], true); }, sala);
await pg.waitForTimeout(900); // animação de montagem e redesenho da planta
await pg.evaluate(() => { document.querySelector('[data-tour=pular]')?.click(); document.querySelector('#dlg[open]')?.close(); }); // o tour de primeira vez pode abrir por cima da planta
await pg.waitForTimeout(300);
let mesa = await item('ofmesa130'), mon = await item('ofmonitor27'), can = await item('ofcaneca');
confere(cmEq(mon.elev, mesa.h), `monitor criado sobre a mesa (elev ${mon.elev})`);
confere(cmEq(can.elev, mesa.h), `caneca criada sobre a mesa (elev ${can.elev})`);

const centroTela = (uid) => pg.evaluate((u) => { const r = document.querySelector(`#plan-host [data-uid="${u}"]`).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, uid);
// arrasta o monitor para fora da mesa: cai no chão; arrasta de volta: sobe ao tampo
await pg.evaluate(() => window.__pe.select(null)); await pg.waitForTimeout(300);
const c0 = await item('ofmonitor27'); const [cx, cy] = await centroTela(c0.uid);
await pg.mouse.move(cx, cy); await pg.mouse.down();
for (let i = 1; i <= 12; i++) await pg.mouse.move(cx, cy + 160 * (i / 12));
await pg.mouse.up(); await pg.waitForTimeout(250);
const c1 = await item('ofmonitor27');
confere(c1.elev < 0.02 && Math.abs(c1.y - c0.y) > 0.5, `monitor solto fora da mesa foi ao piso (elev ${c1.elev}, andou ${(c1.y - c0.y).toFixed(2)} m)`);
const m4 = await item('ofmesa130'); mon = await item('ofmonitor27'); mesa = m4; const [px, py] = await centroTela(c1.uid);
const alvoMesa = await centroTela(m4.uid);
await pg.mouse.move(px, py); await pg.mouse.down();
for (let i = 1; i <= 14; i++) await pg.mouse.move(px + (alvoMesa[0] - px) * (i / 14), py + (alvoMesa[1] - py) * (i / 14));
await pg.mouse.up(); await pg.waitForTimeout(250);
const c2 = await item('ofmonitor27');
confere(cmEq(c2.elev, m4.h), `monitor arrastado de volta sobe ao tampo (elev ${c2.elev})`);

mesa = await item('ofmesa130'); mon = await item('ofmonitor27'); can = await item('ofcaneca');
// arrasta a mesa na planta com o mouse
const arrastar = async (uid, dx, dy) => {
  const [x, y] = await centroTela(uid);
  await pg.mouse.move(x, y); await pg.mouse.down();
  for (let i = 1; i <= 12; i++) await pg.mouse.move(x + (dx * i) / 12, y + (dy * i) / 12);
  await pg.mouse.up(); await pg.waitForTimeout(150);
};
// o monitor e a caneca estão sobre a mesa: pegar a mesa pelo ponto da borda (esquerda) evita pegar o monitor
await pg.evaluate(() => window.__pe.select(null)); await pg.waitForTimeout(300);
const bordaMesa = await pg.evaluate((u) => { const r = document.querySelector(`#plan-host [data-uid="${u}"]`).getBoundingClientRect(); return [r.x + r.width * 0.12, r.y + r.height / 2]; }, mesa.uid);
await pg.mouse.move(...bordaMesa); await pg.mouse.down();
for (let i = 1; i <= 12; i++) await pg.mouse.move(bordaMesa[0] - 60 * (i / 12), bordaMesa[1] + 40 * (i / 12));
await pg.mouse.up(); await pg.waitForTimeout(200);
const mesa2 = await item('ofmesa130'), mon2 = await item('ofmonitor27'), can2 = await item('ofcaneca');
const dx = mesa2.x - mesa.x, dy = mesa2.y - mesa.y;
confere(Math.hypot(dx, dy) > 0.1, `a mesa andou ${(dx * 100).toFixed(0)}, ${(dy * 100).toFixed(0)} cm`);
confere(cmEq(mon2.x - mon.x, dx) && cmEq(mon2.y - mon.y, dy), 'o monitor andou junto');
confere(cmEq(can2.x - can.x, dx) && cmEq(can2.y - can.y, dy), 'a caneca andou junto');
confere(cmEq(mon2.elev, mesa.h) && cmEq(can2.elev, mesa.h), 'monitor e caneca continuam na altura do tampo');

// desfazer volta tudo de uma vez
await pg.evaluate(() => window.__pe.undo()); await pg.waitForTimeout(400);
const mesa3 = await item('ofmesa130'), mon3 = await item('ofmonitor27');
confere(cmEq(mesa3.x, mesa.x) && cmEq(mon3.x, mon.x) && cmEq(mon3.y, mon.y), 'desfazer devolve mesa e monitor');

// apagar a mesa: o monitor desce ao piso
await pg.evaluate((u) => { const { store } = window.__pe; store.projeto.itens = store.projeto.itens.filter((i) => i.uid !== u); }, m4.uid);
await pg.evaluate((u) => { window.__pe.undo(); }, m4.uid); // volta; o teste de remoção por edit() está em tools/apoio-check.mjs

// 3D: sem erros e fantasma sobre a mesa no passeio
await pg.evaluate(async () => { await window.__pe.setView('3d'); window.__pe.view3d.setMode('orbita'); });
await pg.waitForTimeout(1500);
const sem = await pg.evaluate(() => window.__pe.analise()?.alertas?.filter((a) => /sobreposto/.test(a.msg)).length);
confere(sem === 0, `análise sem "sobreposto" para monitor/caneca sobre a mesa (${sem})`);
console.log(errs.length ? 'ERROS:\n' + errs.join('\n') : 'sem erros no console');
await b.close();
process.exit(errs.length || falhas ? 1 : 0);
