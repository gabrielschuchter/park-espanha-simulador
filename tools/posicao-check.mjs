// Confere a posição dos móveis em todos os presets (apartamentos inteiros e combinações) e em cada módulo por
// cômodo aplicado sobre cada preset inteiro da mesma planta, com o critério do modo Passeio (src/posicao.js):
//  - o personagem (raio 20 cm, como em view3d.js) entra em todo cômodo, chega a toda porta e à frente de cada louça,
//    pia, tanque e móvel que pede faixa livre;
//  - lixeira, cesto, banquinho, comedouro e demais peças de apoio ficam encostados em parede, louça ou móvel.
// Termina com código 1 se houver problema.
// node tools/posicao-check.mjs [-v] [--svg dir [--todos]] [id ou prefixo...]  (--svg desenha só os projetos com problema; --todos desenha todos)
import { writeFileSync, mkdirSync } from 'node:fs';
import { LAYOUTS, MODULOS, planoDe } from '../src/data/layouts.js';
import { catalogoPorId } from '../src/data/catalogo.js';
import { montarLayout, novoItem } from '../src/store.js';
import { ACAB_VAZIO } from '../src/data/acabamentos.js';
import { tetoY } from '../src/tetoGeo.js';
import { rectCorners } from '../src/geom.js';
import { aplicarModulo } from '../src/data/layouts/modulos.js';
import { verificarPosicao, mapaPasseio, RAIO_PASSEIO } from '../src/posicao.js';

const args = process.argv.slice(2);
const verbose = args.includes('-v');
const iSvg = args.indexOf('--svg'), dirSvg = iSvg >= 0 ? args[iSvg + 1] : null;
const so = args.filter((a, i) => !a.startsWith('-') && !(iSvg >= 0 && i === iSvg + 1));
if (dirSvg) mkdirSync(dirSvg, { recursive: true });

function desenhar(plan, itens, ruins, arq) {
  const bb = plan.bb, K = 110, pad = 0.4;
  const W = (bb.x1 - bb.x0 + 2 * pad) * K, H = (bb.y1 - bb.y0 + 2 * pad) * K;
  const T = ([x, y]) => `${((x - bb.x0 + pad) * K).toFixed(1)},${((y - bb.y0 + pad) * K).toFixed(1)}`;
  const poly = (pts, st) => `<polygon points="${pts.map(T).join(' ')}" ${st}/>`;
  const m = mapaPasseio(plan, itens);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="sans-serif"><rect width="100%" height="100%" fill="#fff"/>`;
  for (const r of plan.rooms) s += poly(r.poly, 'fill="#f4f1ea" stroke="#ddd"');
  // onde o personagem não cabe (fica a menos de 20 cm de obstáculo) dentro dos cômodos
  for (let j = 0; j < m.H; j += 2) for (let i = 0; i < m.W; i += 2) {
    const k = j * m.W + i;
    if (m.dentro[k] && m.dist[k] < RAIO_PASSEIO) s += `<rect x="${((i * 0.025 + m.x0 - bb.x0 + pad) * K).toFixed(1)}" y="${((j * 0.025 + m.y0 - bb.y0 + pad) * K).toFixed(1)}" width="${(0.05 * K).toFixed(1)}" height="${(0.05 * K).toFixed(1)}" fill="#f99" fill-opacity="0.25"/>`;
  }
  for (const p of plan.pieces) s += poly(p.poly, p.verga ? 'fill="#bbb"' : p.sob ? 'fill="#8cc"' : 'fill="#333"');
  for (const o of plan.openings) if (o.sweep) s += poly(o.sweep, 'fill="none" stroke="#c96" stroke-dasharray="3 2"');
  for (const f of plan.fixos) s += poly(f.poly, 'fill="#cde" stroke="#68a"');
  for (const it of [...itens].sort((a, b) => a.elev - b.elev)) {
    const c = catalogoPorId[it.tipo] || {};
    const cor = ruins.has(it.uid) ? '#e33' : c.teto ? '#fc3' : c.parede ? '#39f' : '#3a3';
    s += poly(rectCorners(it), `fill="${cor}" fill-opacity="0.4" stroke="${cor}"`);
    const [x, y] = T([it.x, it.y]).split(',');
    s += `<text x="${x}" y="${y}" font-size="8" text-anchor="middle" fill="#000">${it.tipo}</text>`;
  }
  writeFileSync(arq, s + '</svg>');
}

let total = 0, n = 0;
const relatar = (nome, plan, itens, prob, extra = '') => {
  n++; total += prob.length;
  console.log(`${nome.padEnd(56)} itens ${String(itens.length).padStart(3)}  problemas ${prob.length}${prob.length ? '  <<<' + extra : ''}`);
  if (prob.length) for (const p of prob) { const it = itens.find((i) => i.uid === p.uid); console.log('     !', p.tipo, '-', p.msg, it ? `[${it.tipo} ${it.x},${it.y}]` : ''); }
  if (dirSvg && (prob.length || args.includes('--todos'))) desenhar(plan, itens, new Set(prob.map((p) => p.uid)), `${dirSvg}/${nome.replace(/[\/ ]/g, '_')}.svg`);
};

// 1. apartamentos inteiros e combinações
for (const l of LAYOUTS) {
  if (so.length && !so.some((p) => l.id.startsWith(p))) continue;
  const plan = planoDe(l.tipologia), { itens } = montarLayout(l.id);
  relatar(`${l.id} @${l.tipologia}`, plan, itens, verificarPosicao(plan, itens));
}
// 2. cada módulo sobre cada preset inteiro da planta
const inteiros = LAYOUTS.filter((l) => !l.zonas);
for (const mod of MODULOS) {
  if (so.length && !so.some((p) => mod.id.startsWith(p))) continue;
  for (const tip of mod.tips) {
    const plan = planoDe(tip);
    let pior = null;
    for (const b of inteiros.filter((l) => l.tipologia === tip)) {
      const acab = { ...ACAB_VAZIO(), ...JSON.parse(JSON.stringify(b.acab || {})) };
      const proj = { acab, itens: b.itens.map(([c, p]) => { const it = novoItem(c, p); if (catalogoPorId[c].teto) it.elev = Math.round((tetoY(plan, acab, it.x, it.y) - it.h) * 1000) / 1000; return it; }) };
      aplicarModulo(plan, proj, mod, { novoItem, alturaTeto: (it) => Math.round((tetoY(plan, proj.acab, it.x, it.y) - it.h) * 1000) / 1000 });
      const prob = verificarPosicao(plan, proj.itens);
      if (!pior || prob.length > pior.prob.length) pior = { prob, proj, b };
      if (prob.length && !verbose) break;
    }
    relatar(`${mod.id} @${tip}`, plan, pior.proj.itens, pior.prob, `  (sobre ${pior.b.id})`);
  }
}
console.log(`\n${n} projetos conferidos. TOTAL`, total);
process.exit(total ? 1 : 0);
