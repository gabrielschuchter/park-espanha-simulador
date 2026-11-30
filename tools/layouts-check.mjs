// Confere cada preset de apartamento (src/data/layouts.js) na planta dele: item desconhecido, fora do
// apartamento, sobreposto, atravessando parede, bloqueando porta, sem faixa livre (analysis.js), passagem
// fechada (circulacao) e a auditoria estrita de composição (harmonia.js). Termina com código 1 se houver problema.
// node tools/layouts-check.mjs [-v] [--svg dir] [--arquivo src/data/layouts/x.js] [id...]
// --arquivo confere só os presets exportados por esse módulo (antes de registrá-los em src/data/layouts.js).
import { writeFileSync, mkdirSync } from 'node:fs';
import { LAYOUTS as REGISTRADOS } from '../src/data/layouts.js';
import { pathToFileURL } from 'node:url';
import { catalogoPorId } from '../src/data/catalogo.js';
import { tipologiaPorId } from '../src/data/tipologias.js';
import { preparePlan, rectCorners } from '../src/geom.js';
import { montarLayout as montarRegistrado, novoItem } from '../src/store.js';
import { ACAB_VAZIO } from '../src/data/acabamentos.js';
import { tetoY } from '../src/tetoGeo.js';
import { analisar, circulacao } from '../src/analysis.js';
import { problemas, ehTeto, ehParede, ehTapete } from '../src/harmonia.js';

const args = process.argv.slice(2);
const verbose = args.includes('-v');
const iSvg = args.indexOf('--svg'), dirSvg = iSvg >= 0 ? args[iSvg + 1] : null;
const iArq = args.indexOf('--arquivo');
const so = args.filter((a, i) => !a.startsWith('-') && i !== iSvg + 1 && i !== iArq + 1);
const LAYOUTS = iArq >= 0 ? Object.values(await import(pathToFileURL(args[iArq + 1]).href)).filter((l) => l && Array.isArray(l.itens)) : REGISTRADOS;

function desenhar(plan, itens, ruins, arq) {
  const bb = plan.bb, S = 110, pad = 0.4;
  const W = (bb.x1 - bb.x0 + 2 * pad) * S, H = (bb.y1 - bb.y0 + 2 * pad) * S;
  const T = ([x, y]) => `${((x - bb.x0 + pad) * S).toFixed(1)},${((y - bb.y0 + pad) * S).toFixed(1)}`;
  const poly = (pts, st) => `<polygon points="${pts.map(T).join(' ')}" ${st}/>`;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="sans-serif"><rect width="100%" height="100%" fill="#fff"/>`;
  for (const r of plan.rooms) s += poly(r.poly, 'fill="#f4f1ea" stroke="#ddd"');
  for (const p of plan.pieces) s += poly(p.poly, p.verga ? 'fill="#bbb"' : p.sob ? 'fill="#8cc"' : 'fill="#333"');
  for (const o of plan.openings) if (o.sweep) s += poly(o.sweep, 'fill="none" stroke="#c96" stroke-dasharray="3 2"');
  for (const f of plan.fixos) s += poly(f.poly, 'fill="#cde" stroke="#68a"');
  const ordem = [...itens].sort((a, b) => (ehTapete(a) ? -1 : 0) - (ehTapete(b) ? -1 : 0) || a.elev - b.elev);
  for (const it of ordem) {
    const cor = ruins.has(it.uid) ? '#e33' : ehTeto(it) ? '#fc3' : ehParede(it) ? '#39f' : ehTapete(it) ? '#dcc8a8' : '#3a3';
    s += poly(rectCorners(it), `fill="${cor}" fill-opacity="${ehTeto(it) ? 0.25 : 0.45}" stroke="${cor}"`);
    const [x, y] = T([it.x, it.y]).split(',');
    s += `<text x="${x}" y="${y}" font-size="8" text-anchor="middle" fill="#000">${it.tipo}</text>`;
  }
  writeFileSync(arq, s + '</svg>');
}

function montarAvulso(l, plan) {
  const acab = { ...ACAB_VAZIO(), ...JSON.parse(JSON.stringify(l.acab || {})) };
  const itens = l.itens.map(([cat, p]) => { const it = novoItem(cat, p); if (catalogoPorId[cat].teto) it.elev = Math.round((tetoY(plan, acab, it.x, it.y) - it.h) * 1000) / 1000; return it; });
  return { itens, acab };
}

let total = 0;
if (dirSvg) mkdirSync(dirSvg, { recursive: true });
const ids = new Set();
for (const l of LAYOUTS) {
  if (so.length && !so.includes(l.id)) continue;
  const erros = [];
  if (ids.has(l.id)) erros.push(`id repetido: ${l.id}`);
  ids.add(l.id);
  const tip = tipologiaPorId(l.tipologia);
  if (!tip) { console.log(`${l.id}: tipologia desconhecida ${l.tipologia}`); total++; continue; }
  for (const [cat] of l.itens) if (!catalogoPorId[cat]) erros.push(`item fora do catálogo: ${cat}`);
  if (erros.length) { console.log(`\n== ${l.id}`); for (const e of erros) console.log('   ', e); total += erros.length; continue; }
  const plan = preparePlan(tip);
  const { itens, acab } = iArq >= 0 ? montarAvulso(l, plan) : montarRegistrado(l.id);
  const al = analisar(plan, itens).filter((a) => a.nivel !== 'info');
  const c = circulacao(plan, itens), c0 = circulacao(plan, []);
  const circ = c.bloqueios.length - c0.bloqueios.length;
  const pr = problemas(plan, itens, acab).filter((p) => !(l.toleraHarmonia || []).includes(p.tipo));
  const n = al.length + Math.max(0, circ) + pr.length;
  total += n;
  console.log(`${l.id.padEnd(34)} ${tip.nome.padEnd(5)} itens ${String(itens.length).padStart(3)}  avisos ${al.length}  passagens fechadas ${Math.max(0, circ)}  auditoria ${pr.length}${n ? '  <<<' : ''}`);
  if (verbose || n) {
    for (const a of al) console.log('     !', a.nivel, a.msg);
    if (circ > 0) console.log('     circ', c.bloqueios.map((b) => b.rotulo).join(', '));
    for (const p of pr) { const it = itens.find((i) => i.uid === p.uid); console.log('     h', p.tipo, '-', p.msg, it ? `[${it.tipo} ${it.x},${it.y}]` : ''); }
  }
  if (dirSvg) desenhar(plan, itens, new Set([...al, ...pr].map((p) => p.uid)), `${dirSvg}/${l.id}.svg`);
}
console.log('\nTOTAL', total);
process.exit(total ? 1 : 0);
