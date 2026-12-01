// Confere os presets por cômodo (src/data/layouts/mod-*.js e os recortes dos presets inteiros): cada módulo é
// aplicado sobre cada preset inteiro da mesma planta e o apartamento resultante passa pelas mesmas checagens de
// tools/layouts-check.mjs (sobreposição, paredes, portas, faixas livres, passagens e a auditoria de harmonia.js).
// Também confere que cada peça do módulo fica dentro da zona dele. Termina com código 1 se houver problema.
// node tools/modulos-check.mjs [-v] [--svg dir] [id ou prefixo...]
import { writeFileSync, mkdirSync } from 'node:fs';
import { LAYOUTS, MODULOS, planoDe } from '../src/data/layouts.js';
import { catalogoPorId } from '../src/data/catalogo.js';
import { novoItem } from '../src/store.js';
import { ACAB_VAZIO } from '../src/data/acabamentos.js';
import { tetoY } from '../src/tetoGeo.js';
import { rectCorners } from '../src/geom.js';
import { analisar, circulacao } from '../src/analysis.js';
import { problemas, ehTeto, ehParede, ehTapete } from '../src/harmonia.js';
import { aplicarModulo, zonaDoItem } from '../src/data/layouts/modulos.js';

const args = process.argv.slice(2);
const verbose = args.includes('-v');
const iSvg = args.indexOf('--svg'), dirSvg = iSvg >= 0 ? args[iSvg + 1] : null;
const so = args.filter((a, i) => !a.startsWith("-") && !(iSvg >= 0 && i === iSvg + 1));
if (dirSvg) mkdirSync(dirSvg, { recursive: true });

function montar(plan, l) {
  const acab = { ...ACAB_VAZIO(), ...JSON.parse(JSON.stringify(l.acab || {})) };
  const itens = l.itens.map(([cat, p]) => { const it = novoItem(cat, p); if (catalogoPorId[cat].teto) it.elev = Math.round((tetoY(plan, acab, it.x, it.y) - it.h) * 1000) / 1000; return it; });
  return { itens, acab };
}

function desenhar(plan, itens, ruins, arq) {
  const bb = plan.bb, K = 110, pad = 0.4;
  const W = (bb.x1 - bb.x0 + 2 * pad) * K, H = (bb.y1 - bb.y0 + 2 * pad) * K;
  const T = ([x, y]) => `${((x - bb.x0 + pad) * K).toFixed(1)},${((y - bb.y0 + pad) * K).toFixed(1)}`;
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

let total = 0, n = 0;
const ids = new Set();
for (const m of MODULOS) {
  if (so.length && !so.some((p) => m.id.startsWith(p))) continue;
  const erros = [];
  if (ids.has(m.id)) erros.push(`id repetido`);
  ids.add(m.id);
  if (!m.nome || !m.resumo) erros.push('sem nome ou resumo');
  if (!m.tips?.length) erros.push('sem planta (tips)');
  for (const [cat] of m.itens) if (!catalogoPorId[cat]) erros.push(`item fora do catálogo: ${cat}`);
  if (erros.length) { console.log(`\n== ${m.id}`); for (const e of erros) console.log('   ', e); total += erros.length; continue; }
  for (const tip of m.tips) {
    const plan = planoDe(tip);
    for (const [cat, p] of m.itens) if (zonaDoItem(plan, p.x, p.y) !== m.zona) erros.push(`${tip}: ${cat} (${p.x}, ${p.y}) fora da zona ${m.zona}`);
    const bases = LAYOUTS.filter((l) => l.tipologia === tip && !l.zonas);
    let pior = null;
    for (const b of bases) {
      const proj = montar(plan, b);
      aplicarModulo(plan, proj, m, { novoItem, alturaTeto: (it) => Math.round((tetoY(plan, proj.acab, it.x, it.y) - it.h) * 1000) / 1000 });
      const al = analisar(plan, proj.itens).filter((a) => a.nivel !== 'info');
      const circ = Math.max(0, circulacao(plan, proj.itens).bloqueios.length - circulacao(plan, []).bloqueios.length);
      const pr = problemas(plan, proj.itens, proj.acab);
      const k = al.length + circ + pr.length;
      if (!pior || k > pior.k) pior = { k, b, al, circ, pr, proj };
      if (k && !verbose) break;
    }
    n++;
    const k = pior.k + erros.length;
    total += k;
    console.log(`${(m.id + ' @' + tip).padEnd(48)} itens ${String(m.itens.length).padStart(3)}  problemas ${k}${k ? `  <<< (sobre ${pior.b.id})` : ''}`);
    if (k) {
      for (const e of erros) console.log('     z', e);
      for (const a of pior.al) { const it = pior.proj.itens.find((i) => i.uid === a.uid); console.log('     !', a.msg, it ? `[${it.tipo} ${it.x},${it.y}]` : ''); }
      if (pior.circ) console.log('     circ: passagem fechada');
      for (const p of pior.pr) { const it = pior.proj.itens.find((i) => i.uid === p.uid); console.log('     h', p.tipo, '-', p.msg, it ? `[${it.x},${it.y}]` : ''); }
    }
    if (dirSvg) desenhar(plan, pior.proj.itens, new Set([...pior.al, ...pior.pr].map((p) => p.uid)), `${dirSvg}/${m.id.replace(/\//g, '_')}@${tip}.svg`);
    erros.length = 0;
  }
}
console.log(`\n${n} módulos conferidos. TOTAL`, total);
process.exit(total ? 1 : 0);
