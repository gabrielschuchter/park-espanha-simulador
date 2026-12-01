// Checagem de posição dos móveis: o personagem do modo Passeio consegue chegar a tudo, e cada peça de apoio
// (lixeira, cesto, banquinho, comedouro) fica encostada em parede ou em outro móvel, nunca solta na circulação?
// Usa os mesmos obstáculos e o mesmo raio do motor de Passeio (view3d.js), não os critérios de conforto de analysis.js.
// Usada por tools/posicao-check.mjs; não depende de DOM nem de three.
import { catalogoPorId } from './data/catalogo.js';
import { rectCorners, pointInPoly, bbox, localToPlan } from './geom.js';

export const RAIO_PASSEIO = 0.20; // = walk.raio em src/three/view3d.js
const CELL = 0.025;

const cat = (it) => catalogoPorId[it.tipo] || {};
const nome = (it) => it.nome || cat(it).nome || it.tipo;

// Peças de apoio que só fazem sentido encostadas: pelo id ou pela categoria do catálogo.
const ANCORADO_ID = /^(lixeira|oflixeira|cestoroupa|cesto2|cestoduplo|reciclagem|comedouro|fontepet|portaracao|banquinho|carrinhofresta|tabuapassar|sanitariopet)/;
const ANCORADO_CAT = new Set(['banheiro']);
export const ehAncorado = (it) => {
  const c = cat(it);
  if (c.parede || c.teto || c.livre || it.elev > 0.05) return false;
  if (c.modelo === 'tapete' || c.modelo === 'tapeteRedondo') return false;
  return ANCORADO_ID.test(it.tipo) || ANCORADO_CAT.has(c.cat);
};
export const FOLGA_ENCOSTO = 0.04; // m entre a peça e o que a segura

// Os mesmos obstáculos que o motor de Passeio usa (view3d.js, obstaculos()).
// Assentos (cadeira, banqueta, puff) se afastam com a mão: não contam para saber se dá para chegar a um móvel.
const ASSENTO = /^(cadeira|banqueta|of(cadeira|mocho|sela|bola|ajoelhar)|puff|ofpuffbau)/;
const MESA_CAT = new Set(['escmesa', 'trabalho', 'jantar']);
export const ehAssento = (it) => ASSENTO.test(it.tipo);
// Mesa, escrivaninha e penteadeira se usam sentado, na cadeira; não há "frente" a alcançar em pé.
export const ehMesaDeSentar = (it) => MESA_CAT.has(cat(it).cat) || /^(penteadeira|peninsula|bancada(alta|susp|dobravel))/.test(it.tipo);

export function obstaculosPasseio(plan, itens) {
  const L = [];
  for (const p of plan.pieces) if (!p.verga && p.z0 < 1.0) L.push(p.poly);
  for (const f of plan.fixos) if (f.h > 0.3 && !f.oculto) L.push(f.poly);
  const ent = plan.openings.find((o) => o.entrada); if (ent) L.push(ent.poly);
  for (const it of itens) if (!cat(it).livre && it.elev < 1.0 && it.h > 0.25) L.push(rectCorners(it));
  return L;
}

// Grade de distância ao obstáculo mais próximo (chamfer 3-4), em metros, dentro do apartamento.
export function mapaPasseio(plan, itens, { semAssentos = false } = {}) {
  const { x0, y0, x1, y1 } = plan.bb;
  const W = Math.ceil((x1 - x0) / CELL) + 1, H = Math.ceil((y1 - y0) / CELL) + 1;
  const dentro = new Uint8Array(W * H), bloq = new Uint8Array(W * H);
  const fill = (poly, arr) => {
    const b = bbox(poly);
    const i0 = Math.max(0, Math.floor((b.x0 - x0) / CELL)), i1 = Math.min(W - 1, Math.ceil((b.x1 - x0) / CELL));
    const j0 = Math.max(0, Math.floor((b.y0 - y0) / CELL)), j1 = Math.min(H - 1, Math.ceil((b.y1 - y0) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (pointInPoly(x0 + i * CELL, y0 + j * CELL, poly)) arr[j * W + i] = 1;
  };
  for (const r of plan.rooms) fill(r.poly, dentro);
  for (const o of plan.openings) if (o.porta) fill(o.poly, dentro);
  for (let k = 0; k < W * H; k++) if (!dentro[k]) bloq[k] = 1;
  for (const P of obstaculosPasseio(plan, semAssentos ? itens.filter((it) => !ehAssento(it)) : itens)) fill(P, bloq);
  const dist = new Float32Array(W * H);
  for (let k = 0; k < W * H; k++) dist[k] = bloq[k] ? 0 : 1e9;
  const a = CELL, b = CELL * Math.SQRT2;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i; if (!dist[k]) continue;
    let v = dist[k];
    if (i > 0) v = Math.min(v, dist[k - 1] + a);
    if (j > 0) { v = Math.min(v, dist[k - W] + a); if (i > 0) v = Math.min(v, dist[k - W - 1] + b); if (i < W - 1) v = Math.min(v, dist[k - W + 1] + b); }
    dist[k] = v;
  }
  for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) {
    const k = j * W + i; if (!dist[k]) continue;
    let v = dist[k];
    if (i < W - 1) v = Math.min(v, dist[k + 1] + a);
    if (j < H - 1) { v = Math.min(v, dist[k + W] + a); if (i < W - 1) v = Math.min(v, dist[k + W + 1] + b); if (i > 0) v = Math.min(v, dist[k + W - 1] + b); }
    dist[k] = v;
  }
  return { W, H, x0, y0, dist, dentro };
}

const idx = (m, [x, y]) => {
  const i = Math.round((x - m.x0) / CELL), j = Math.round((y - m.y0) / CELL);
  return i < 0 || j < 0 || i >= m.W || j >= m.H ? -1 : j * m.W + i;
};

// Células que o personagem (círculo de `raio`) alcança a partir de `partida` (pontos de plano, tenta cada um).
export function alcance(m, partida, raio = RAIO_PASSEIO) {
  const ok = (k) => m.dist[k] >= raio - CELL * 0.5;
  const perto = (pt, r = 0.35) => {
    const k0 = idx(m, pt); if (k0 < 0) return -1;
    const i0 = k0 % m.W, j0 = (k0 / m.W) | 0, n = Math.ceil(r / CELL);
    let best = -1, bd = Infinity;
    for (let dj = -n; dj <= n; dj++) for (let di = -n; di <= n; di++) {
      const i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= m.W || j >= m.H) continue;
      const k = j * m.W + i; if (!ok(k)) continue;
      const d = di * di + dj * dj; if (d < bd) { bd = d; best = k; }
    }
    return best;
  };
  const reach = new Uint8Array(m.W * m.H);
  const ini = partida.map((p) => perto(p)).find((k) => k >= 0) ?? -1;
  if (ini >= 0) {
    const q = [ini]; reach[ini] = 1;
    while (q.length) {
      const k = q.pop(), i = k % m.W;
      for (const n of [i > 0 ? k - 1 : -1, i < m.W - 1 ? k + 1 : -1, k - m.W, k + m.W]) {
        if (n >= 0 && n < m.W * m.H && !reach[n] && ok(n)) { reach[n] = 1; q.push(n); }
      }
    }
  }
  return { reach, perto, inicio: ini };
}

// Faixa à frente de uma peça (frente = +y local): `prof` metros além da borda, na largura da peça.
const faixaFrente = (o, prof, lado = 0) => {
  const hw = o.w / 2, hd = o.d / 2;
  const L = [[-hw, hd], [hw, hd], [hw, hd + prof], [-hw, hd + prof]];
  return L.map(([x, y]) => localToPlan({ ...o, rot: (o.rot || 0) + lado }, x, y));
};

// Onde alguém usa o que está no cômodo: frente de louças, pia, tanque e de móveis que pedem faixa livre.
// Cada uso é uma lista de faixas candidatas; basta o personagem alcançar uma delas. O box é aberto por qualquer
// lado (a construtora entrega todos com o mesmo giro), então tem as quatro.
export function pontosDeUso(plan, itens) {
  const out = [];
  const PROF = { vaso: 0.30, lavatorio: 0.30, bancada: 0.45, tanque: 0.35 };
  for (const f of plan.fixos) {
    if (f.oculto) continue;
    const rotulo = (f.nome || f.tipo).toLowerCase();
    if (f.tipo === 'box') out.push({ rotulo, faixas: [0, 90, 180, 270].map((g) => faixaFrente(g % 180 ? { ...f, w: f.d, d: f.w } : f, 0.30, g % 180 ? g - 90 : g)), fixo: f });
    else if (PROF[f.tipo]) out.push({ rotulo, faixas: [faixaFrente(f, PROF[f.tipo])], fixo: f });
  }
  for (const it of itens) {
    const c = cat(it);
    if (c.livre || c.teto || it.elev > 0.5 || !c.frente || it.semFrente) continue;
    if (c.parede && it.elev > 0.2) continue;
    if (ehMesaDeSentar(it) || ehAssento(it)) continue;
    out.push({ rotulo: nome(it).toLowerCase(), faixas: [faixaFrente(it, Math.min(c.frente, 0.5))], it });
  }
  return out;
}

// O personagem alcança algum ponto da faixa (varredura de 5 cm)?
export function faixaAlcancada(m, reach, faixa, raio = RAIO_PASSEIO) {
  const b = bbox(faixa);
  for (let y = b.y0; y <= b.y1; y += 0.05) for (let x = b.x0; x <= b.x1; x += 0.05) {
    if (!pointInPoly(x, y, faixa)) continue;
    const k = idx(m, [x, y]);
    if (k >= 0 && reach[k] && m.dist[k] >= raio - CELL * 0.5) return true;
  }
  return false;
}

// Distância entre dois polígonos convexos (0 se tocam ou se cruzam)
const dSeg = (p, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};
export function distPoligonos(A, B) {
  let m = Infinity;
  for (const [P, Q] of [[A, B], [B, A]]) for (const p of P) for (let i = 0; i < Q.length; i++) m = Math.min(m, dSeg(p, Q[i], Q[(i + 1) % Q.length]));
  return m;
}

// Folga até o que segura a peça: parede, peça da construtora ou outro móvel que ocupa a mesma altura.
export function folgaDeEncosto(plan, itens, it) {
  const P = rectCorners(it), z0 = it.elev, z1 = it.elev + it.h;
  let g = Infinity, em = null;
  const vale = (poly, nm) => { const d = distPoligonos(P, poly); if (d < g) { g = d; em = nm; } };
  for (const p of plan.pieces) if (!p.verga && p.z0 < z1 && p.z1 > z0) vale(p.poly, 'parede');
  for (const f of plan.fixos) if (!f.oculto && f.h > Math.max(0.05, z0)) vale(f.poly, (f.nome || f.tipo).toLowerCase());
  for (const o of itens) {
    if (o.uid === it.uid || cat(o).livre || cat(o).teto) continue;
    const mod = cat(o).modelo; if (mod === 'tapete' || mod === 'tapeteRedondo') continue;
    if (Math.min(z1, o.elev + o.h) - Math.max(z0, o.elev) <= 0.05) continue;
    vale(rectCorners(o), nome(o).toLowerCase());
  }
  return { folga: g, em };
}

// Resultado: lista de { tipo, uid?, msg }. Zero problemas é o esperado em todos os presets.
export function verificarPosicao(plan, itens) {
  const out = [];
  const add = (tipo, msg, it = null) => out.push({ tipo, uid: it?.uid ?? null, tipo_item: it?.tipo ?? null, msg });
  const m = mapaPasseio(plan, itens);
  const ent = plan.openings.find((o) => o.entrada);
  const partida = ent ? [ent.lados[1], ent.lados[0], ent.centro] : [plan.rooms[0].centro];
  const { reach, perto } = alcance(m, partida);

  // 1. cada cômodo tem uma área em que o personagem cabe e alcança
  for (const r of plan.rooms) {
    let n = 0;
    const b = bbox(r.poly);
    for (let y = b.y0; y <= b.y1; y += CELL * 2) for (let x = b.x0; x <= b.x1; x += CELL * 2) {
      const k = idx(m, [x, y]);
      if (k >= 0 && reach[k] && pointInPoly(x, y, r.poly)) n++;
    }
    if (n * (CELL * 2) ** 2 < 0.25) add('comodo', `${r.nome}: o personagem do modo Passeio não consegue entrar ou andar.`);
  }
  // 2. cada porta interna alcançável
  for (const o of plan.openings) {
    if (!o.porta || o.entrada || o.sem) continue;
    const k = perto(o.centro, 0.3);
    if (k < 0 || !reach[k]) add('porta', `${o.rotulo || 'Porta'}: o personagem não alcança a porta.`);
  }
  // 3. a frente de cada peça de uso
  const usos = pontosDeUso(plan, itens);
  const m2 = mapaPasseio(plan, itens, { semAssentos: true });
  const reach2 = alcance(m2, partida).reach;
  for (const u of usos) {
    if (!u.faixas.some((f) => faixaAlcancada(m2, reach2, f))) add('uso', `O personagem não chega à frente de ${u.rotulo}.`, u.it || null);
  }
  // 4. peças de apoio soltas
  for (const it of itens) {
    if (!ehAncorado(it)) continue;
    const { folga, em } = folgaDeEncosto(plan, itens, it);
    if (folga > FOLGA_ENCOSTO) add('solto', `${nome(it)} está solta, a ${Math.round(folga * 100)} cm de ${em || 'qualquer apoio'}; encoste em parede, louça ou móvel.`, it);
  }
  return out;
}
