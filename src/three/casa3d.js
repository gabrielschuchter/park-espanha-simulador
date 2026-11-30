// Modelos 3D do catálogo de quarto, climatização, pet, banheiro, serviço e organização (src/data/catalogo-casa.js).
// Mesmo contrato dos demais construtores: origem no centro da projeção no piso, x = largura, z = profundidade
// (frente em +z, fundo/parede em -z), y = altura a partir da base da peça. Metros.
// Peças que abrem (baú, gavetas, cama de parede, bicama) usam `parte` com grupo 'portas', e por isso entram em
// "Simular uso" e no cartão do móvel sem nenhuma mudança na interface.
import { THREE, mat, add, B, cyl, parte, lampMat, pernas } from './helpers3d.js';

const MAD = (c) => c && c !== '#f1efea' && c !== '#ffffff' && c !== '#f4f4f4';
const frente = (cor, paleta) => (paleta === 'madeira' && MAD(cor) ? mat('madeira', cor) : mat('laca', cor));
const ROUPA = ['#3f5f6b', '#b46a4c', '#e8e3da', '#7d8461', '#2f2e2c', '#d1a54a'];
const PI = Math.PI;

function tubo(g, r, len, m, x, y, z, eixo = 'x', seg = 10) {
  const t = add(g, new THREE.CylinderGeometry(r, r, len, seg), m, x, y, z);
  if (eixo === 'x') t.rotation.z = PI / 2; else if (eixo === 'z') t.rotation.x = PI / 2;
  return t;
}
function grade(g, w, h, z, y0, m, passo = 0.012, esp = 0.004) {
  const n = Math.max(2, Math.floor(h / passo));
  for (let i = 0; i < n; i++) B(g, w, esp, 0.004, m, 0, y0 + i * (h / n), z, 0);
}

// ---------------------------------------------------------------- camas
// cfg.base: 'bau' | 'gav' | 'bicama' | 'plataforma' | 'box'; cfg.cab: 'estofada' | 'lisa' | 'nenhuma'; cfg.gav: gavetas por lado
function colchaoERoupa(g, w, d, y, roupaCor, hc = 0.24, cabOff = 0) {
  const branco = mat('tecido', '#f4f2ee'), roupa = mat('tecido', roupaCor);
  const dd = d - cabOff;
  B(g, w - 0.02, hc, dd - 0.02, branco, 0, y, cabOff / 2, 0.05);
  B(g, w + 0.02, 0.05, dd * 0.66, roupa, 0, y + hc - 0.02, d / 2 - dd * 0.33 - 0.01, 0.025);
  B(g, w + 0.03, hc - 0.06, 0.035, roupa, 0, y + 0.03, d / 2 + 0.002, 0.015);
  const np = w > 1.1 ? 2 : 1, pw = Math.min(0.62, (w - 0.12) / np);
  for (let i = 0; i < np; i++) {
    const x = np === 1 ? 0 : (i === 0 ? -1 : 1) * (pw / 2 + 0.03);
    const p = B(g, pw, 0.12, 0.40, branco, x, y + hc - 0.02, -d / 2 + cabOff + 0.26, 0.06); p.rotation.x = -0.25;
  }
}
export function camaQ(g, it, c) {
  const { w, d, h, cor, cor2 } = it, cfg = c.cfg || {};
  const base = cfg.base || 'box', cabT = cfg.cab ?? 'estofada';
  const corBase = cor2 || '#6f6a64';
  const mb = base === 'gav' || base === 'plataforma' || base === 'bicama' ? frente(corBase, 'madeira') : mat('tecido', corBase);
  const cab = cabT === 'nenhuma' ? 0 : 0.07;
  const hc = base === 'plataforma' ? 0.20 : 0.24;
  const hb = Math.max(0.12, h - hc);
  const dz = cab / 2, dd = d - cab;
  // cabeceira
  if (cabT === 'estofada') {
    const hcab = cfg.hCab || 1.10;
    B(g, w + 0.04, hcab, cab, mat('tecido', corBase), 0, 0, -d / 2 + cab / 2, 0.02);
    const n = Math.max(2, Math.round(w / 0.42));
    for (let i = 0; i < n; i++) B(g, (w + 0.02) / n - 0.012, hcab - hb - 0.16, 0.03, mat('tecido', corBase), -w / 2 + (w / n) * (i + 0.5), hb + 0.08, -d / 2 + cab + 0.01, 0.03);
  } else if (cabT === 'lisa') {
    B(g, w + 0.04, cfg.hCab || 0.95, cab, frente(corBase, 'madeira'), 0, 0, -d / 2 + cab / 2, 0.01);
  }
  if (base === 'bau') {
    // caixa do baú com fundo e laterais; a tampa (estrado + colchão) levanta pelos pés com pistões
    const t = 0.03, yI = 0.06;
    B(g, w, 0.06, dd, mb, 0, 0, dz, 0.01);
    for (const s of [-1, 1]) B(g, t, hb - 0.06, dd, mb, s * (w / 2 - t / 2), 0.06, dz, 0.01);
    for (const s of [-1, 1]) B(g, w - 2 * t, hb - 0.06, t, mb, 0, 0.06, dz + s * (dd / 2 - t / 2), 0.01);
    B(g, w - 2 * t, 0.006, dd - 2 * t, mat('laca', '#3a3836'), 0, yI, dz, 0);
    // o que se guarda no baú
    const nb = Math.max(2, Math.floor((w - 0.1) / 0.42));
    for (let i = 0; i < nb; i++) B(g, (w - 0.12) / nb - 0.04, 0.16 + (i % 2) * 0.06, dd * 0.42, mat('tecido', ROUPA[(i + 2) % 6]), -w / 2 + 0.06 + ((w - 0.12) / nb) * (i + 0.5), yI, dz + (i % 2 ? 0.25 : -0.2), 0.02);
    const tampa = new THREE.Group(); tampa.position.set(0, hb, -d / 2 + cab);
    B(tampa, w - 0.01, 0.03, dd - 0.01, mb, 0, 0, dd / 2, 0.006);
    const sub = new THREE.Group(); colchaoERoupa(sub, w, dd, 0.03, cor, hc - 0.03); sub.position.z = dd / 2; tampa.add(sub);
    parte(g, tampa, { grupo: 'portas', r: [-0.62, 0, 0] });
    g.add(tampa);
    for (const s of [-1, 1]) { const p = cyl(g, 0.01, 0.01, 0.42, mat('metal', '#888'), s * (w / 2 - 0.06), 0.1, -d / 2 + cab + 0.3, 8); p.visible = false; }
    return;
  }
  if (base === 'gav' || base === 'bicama') {
    const t = 0.02;
    B(g, w, hb, dd, mb, 0, 0, dz, 0.008);
    if (base === 'gav') {
      const ng = cfg.gav || 2, lados = cfg.lados || [-1, 1];
      const gd = Math.min(0.55, (dd - 0.1) / ng - 0.02), gh = hb - 0.08;
      for (const s of lados) for (let i = 0; i < ng; i++) {
        const zc = -d / 2 + cab + 0.12 + (dd - 0.2) / ng * (i + 0.5);
        const gv = new THREE.Group(); gv.position.set(s * (w / 2), 0.04, zc);
        B(gv, 0.018, gh, gd, mb, s * -0.004, 0, 0, 0.004);
        B(gv, 0.38, gh - 0.04, gd - 0.04, mat('laca', '#ece7de'), s * -0.2, 0.01, 0, 0);
        B(gv, 0.02, 0.012, Math.min(0.16, gd * 0.5), mat('metal', '#2b2b2b'), s * 0.01, gh - 0.04, 0, 0.003);
        B(gv, 0.30, 0.08, gd - 0.1, mat('tecido', ROUPA[(i + 1 + (s > 0 ? 2 : 0)) % 6]), s * -0.2, 0.03, 0, 0.01);
        parte(g, gv, { grupo: 'portas', d: [s * 0.34, 0, 0], de: i * 0.05 });
        g.add(gv);
      }
    } else {
      // bicama: cama auxiliar que sai pela lateral
      const aux = new THREE.Group(); aux.position.set(0, 0.03, dz);
      B(aux, w - 0.06, 0.14, dd - 0.06, mb, 0, 0, 0, 0.006);
      B(aux, w - 0.1, 0.12, dd - 0.1, mat('tecido', '#f4f2ee'), 0, 0.14, 0, 0.04);
      B(aux, w - 0.1, 0.02, (dd - 0.1) * 0.6, mat('tecido', '#c9bfae'), 0, 0.26, (dd - 0.1) * 0.2, 0.01);
      for (const sz of [-1, 1]) cyl(aux, 0.025, 0.025, 0.03, mat('laca', '#2b2b2b'), 0, -0.03, sz * (dd / 2 - 0.1), 10).rotation.z = PI / 2;
      parte(g, aux, { grupo: 'portas', d: [w + 0.02, 0, 0] });
      g.add(aux);
      B(g, 0.02, 0.012, 0.3, mat('metal', '#2b2b2b'), w / 2 + 0.005, 0.12, dz, 0.003);
      void t;
    }
    colchaoERoupa(g, w, d, hb, cor, hc, cab);
    return;
  }
  if (base === 'plataforma') {
    const ext = 0.10;
    B(g, w + 0.0, hb, dd, mb, 0, 0, dz, 0.01);
    B(g, w - 0.1, 0.04, dd - 0.1, mat('laca', '#2b2b2b'), 0, 0, dz, 0);
    colchaoERoupa(g, w - 2 * ext, d - ext, hb, cor, hc, cab);
    return;
  }
  // box simples com pés
  pernas(g, w - 0.08, dd - 0.08, 0.06, mat('madeira', '#3b2a1e'), 0.04, 0.02);
  B(g, w, hb - 0.06, dd, mb, 0, 0.06, dz, 0.02);
  colchaoERoupa(g, w, d, hb, cor, hc, cab);
}

// Cama de parede (articulada): fechada é um armário raso; aberta deita para a frente (+z)
export function camaParede(g, it, c) {
  const { w, d, h, cor, cor2 } = it;
  const fr = frente(cor2 || '#f1efea', 'madeira'), int = mat('laca', '#ece7de');
  const t = 0.025, piv = 0.18, L = Math.min(h - piv - 0.04, (c.cfg?.comp || 1.98));
  for (const s of [-1, 1]) B(g, t, h, d, fr, s * (w / 2 - t / 2), 0, 0, 0.004);
  B(g, w, t, d, fr, 0, h - t, 0, 0.004);
  B(g, w - 2 * t, h - t, 0.012, int, 0, 0, -d / 2 + 0.006, 0);
  B(g, w - 2 * t, 0.08, d - 0.02, mat('laca', '#2b2b2d'), 0, 0, 0, 0);
  const cama = new THREE.Group(); cama.position.set(0, piv, d / 2 - 0.05);
  const pw = w - 2 * t - 0.01;
  B(cama, pw, L, 0.03, fr, 0, 0, 0, 0.004); // painel que fica à vista fechado
  B(cama, 0.05, 0.012, 0.02, mat('metal', '#2b2b2b'), 0, L - 0.14, 0.02, 0.003);
  const col = new THREE.Group(); colchaoERoupa(col, pw - 0.04, L - 0.02, 0, cor, 0.20);
  col.rotation.x = -PI / 2; col.position.set(0, L / 2, -0.015); cama.add(col);
  // pés da cabeceira: fechados ficam deitados na face do painel e descem quando a cama abre
  for (const s of [-1, 1]) {
    const pe = new THREE.Group(); pe.position.set(s * (pw / 2 - 0.06), L - 0.02, 0.03);
    B(pe, 0.04, piv + 0.02, 0.025, mat('metal', '#2b2b2b'), 0, -(piv + 0.02), 0, 0.004);
    parte(g, pe, { grupo: 'portas', r: [-PI / 2, 0, 0] }); cama.add(pe);
  }
  parte(g, cama, { grupo: 'portas', r: [PI / 2, 0, 0] });
  g.add(cama);
}

// Cama suspensa (loft) com escrivaninha embaixo
export function camaLoft(g, it, c) {
  const { w, d, h, cor, cor2 } = it, m = mat('metal', cor2 || '#2b2b2b');
  const yb = h - 0.42;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, 0.05, h, 0.05, m, sx * (w / 2 - 0.025), 0, sz * (d / 2 - 0.025), 0.004);
  for (const sz of [-1, 1]) B(g, w, 0.06, 0.04, m, 0, yb, sz * (d / 2 - 0.02), 0.004);
  for (const sx of [-1, 1]) B(g, 0.04, 0.06, d, m, sx * (w / 2 - 0.02), yb, 0, 0.004);
  B(g, w - 0.08, 0.02, d - 0.08, mat('madeira', '#c9a77c'), 0, yb + 0.04, 0, 0.003);
  colchaoERoupa(g, w - 0.08, d - 0.1, yb + 0.06, cor, 0.16);
  // guarda-corpo
  for (const sz of [-1, 1]) B(g, w - 0.06, 0.03, 0.03, m, 0, h - 0.03, sz * (d / 2 - 0.02), 0.004);
  B(g, 0.03, 0.03, d * 0.55, m, w / 2 - 0.02, h - 0.03, -d * 0.2, 0.004);
  // escada na frente direita
  for (let i = 0; i < 5; i++) B(g, 0.30, 0.025, 0.04, m, w / 2 - 0.2, 0.30 + i * (yb - 0.3) / 4.5, d / 2 + 0.0, 0.004);
  for (const s of [-1, 1]) B(g, 0.03, yb + 0.05, 0.03, m, w / 2 - 0.2 + s * 0.15, 0, d / 2, 0.004);
  // escrivaninha embaixo, na lateral do fundo
  if (c.cfg?.mesa !== false) {
    B(g, w - 0.12, 0.03, 0.55, mat('madeira', '#c9a77c'), 0, 0.73, -d / 2 + 0.35, 0.006);
    B(g, 0.40, 0.55, 0.45, mat('laca', '#f1efea'), -w / 2 + 0.28, 0.0, -d / 2 + 0.35, 0.006);
    B(g, 0.45, 0.28, 0.02, mat('laca', '#17171a'), 0.1, 0.76, -d / 2 + 0.12, 0.004);
  }
}

// ---------------------------------------------------------------- cabeceiras de parede
// cfg.k: 'nichos' | 'estofada' | 'painel' (painel com criados-mudos acoplados) | 'ripada'
export function cabeceiraQ(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k || 'nichos';
  const m = frente(cor, c.paleta), int = mat('laca', '#ece7de');
  if (k === 'nichos') {
    const t = 0.02, yN = h - 0.32;
    B(g, w, h, 0.015, m, 0, 0, -d / 2 + 0.008, 0.003);
    B(g, w, t, d, m, 0, yN, 0, 0.003); B(g, w, t, d, m, 0, h - t, 0, 0.003);
    for (const s of [-1, 1]) B(g, t, h, d, m, s * (w / 2 - t / 2), 0, 0, 0.003);
    const n = Math.max(3, Math.round(w / 0.45));
    for (let i = 1; i < n; i++) B(g, t, h - yN - t, d - 0.01, m, -w / 2 + (w / n) * i, yN + t, 0, 0.002);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w / n) * (i + 0.5);
      if (i % 2 === 0) for (let b = 0; b < 5; b++) B(g, 0.025, 0.16 + (b % 3) * 0.03, d * 0.75, mat('laca', ROUPA[(b + i) % 6]), x - 0.08 + b * 0.03, yN + t, 0, 0.002);
      else cyl(g, 0.04, 0.035, 0.12, mat('ceramica'), x, yN + t, 0, 14);
    }
    // painel estofado na faixa da cama
    B(g, w - 0.06, yN - 0.42, 0.04, mat('tecido', '#c9bfae'), 0, 0.40, -d / 2 + 0.035, 0.02);
    return;
  }
  if (k === 'estofada') {
    const n = Math.max(2, Math.round(w / 0.40));
    B(g, w, h, 0.02, mat('laca', '#2b2723'), 0, 0, -d / 2 + 0.01, 0.003);
    for (let i = 0; i < n; i++) B(g, w / n - 0.012, h - 0.02, d - 0.02, mat('tecido', cor), -w / 2 + (w / n) * (i + 0.5), 0.01, 0.01, 0.03);
    return;
  }
  if (k === 'ripada') {
    B(g, w, h, 0.015, m, 0, 0, -d / 2 + 0.008, 0.003);
    const n = Math.floor(w / 0.06);
    for (let i = 0; i < n; i++) B(g, 0.035, h, d - 0.015, m, -w / 2 + 0.03 + i * (w - 0.06) / (n - 1), 0, 0.008, 0.003);
    return;
  }
  // painel com criados acoplados: painel alto, prateleira superior e dois criados suspensos com gaveta
  B(g, w, h, 0.02, m, 0, 0, -d / 2 + 0.01, 0.003);
  B(g, w, 0.025, d, m, 0, h - 0.025, 0, 0.003);
  const cw = 0.45;
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - cw / 2);
    B(g, cw, 0.18, d - 0.02, m, x, 0.42, 0.01, 0.004);
    const gv = new THREE.Group(); gv.position.set(x, 0.42, 0);
    B(gv, cw - 0.02, 0.12, 0.018, frente('#2f2e2c', 'madeira'), 0, 0.03, d / 2 - 0.005, 0.003);
    B(gv, cw - 0.06, 0.09, d - 0.08, int, 0, 0.04, 0, 0);
    parte(g, gv, { grupo: 'portas', d: [0, 0, 0.22] }); g.add(gv);
  }
  B(g, w - 2 * cw - 0.04, h - 0.56, 0.035, mat('tecido', '#c9bfae'), 0, 0.42, -d / 2 + 0.035, 0.02);
}

// ---------------------------------------------------------------- penteadeira
export function penteadeira(g, it, c) {
  const { w, d, h, cor } = it, m = frente(cor, c.paleta), susp = c.cfg?.k === 'suspensa';
  const yT = susp ? 0.12 : 0.74, tw = 0.03;
  if (!susp) pernas(g, w - 0.04, d - 0.04, yT, mat('madeira', '#3b2a1e'), 0.03, 0.016);
  B(g, w, tw, d, m, 0, yT, 0, 0.004);
  const gv = new THREE.Group(); gv.position.set(0, yT - 0.10, 0);
  B(gv, w * 0.5, 0.09, 0.018, m, 0, 0, d / 2 - 0.006, 0.003);
  B(gv, w * 0.46, 0.07, d - 0.06, mat('laca', '#ece7de'), 0, 0.01, -0.01, 0);
  parte(g, gv, { grupo: 'portas', d: [0, 0, 0.25] }); g.add(gv);
  B(g, w * 0.52, 0.1, d - 0.02, m, 0, yT - 0.11, -0.01, 0.003);
  const em = Math.min(0.75, h - yT - 0.1), ew = Math.min(w - 0.1, 0.6);
  B(g, ew + 0.04, em + 0.04, 0.02, mat('laca', '#2b2723'), 0, yT + tw + 0.06, -d / 2 + 0.012, 0.01);
  add(g, new THREE.PlaneGeometry(ew, em), mat('espelho'), 0, yT + tw + 0.08 + em / 2, -d / 2 + 0.024);
  for (let i = 0; i < 3; i++) cyl(g, 0.02, 0.02, 0.08 + i * 0.03, mat('laca', ['#d1a54a', '#e8e3da', '#b46a4c'][i]), w * 0.25 + i * 0.05, yT + tw, 0, 12);
}

// ---------------------------------------------------------------- closet aberto e organizadores de piso
// closet: módulos verticais com cabideiro, prateleiras e gaveteiro; cfg.mods = ['cab', 'prat', 'gav', 'sap']
export function closetQ(g, it, c) {
  const { w, d, h, cor } = it, m = frente(cor, c.paleta), t = 0.02;
  const mods = c.cfg?.mods || ['cab', 'prat', 'cab'];
  const mw = (w - t) / mods.length;
  B(g, w, t, d, m, 0, h - t, 0, 0.003);
  B(g, w, 0.06, d - 0.04, mat('laca', '#2b2b2d'), 0, 0, -0.01, 0);
  for (let i = 0; i <= mods.length; i++) B(g, t, h - t, d, m, -w / 2 + t / 2 + mw * i, 0, 0, 0.003);
  mods.forEach((k, i) => {
    const cx = -w / 2 + t + mw * (i + 0.5) - t / 2, iw = mw - t;
    B(g, iw, t, d - 0.02, m, cx, h - 0.40, 0, 0.002);
    for (let b = 0; b < 3; b++) B(g, iw * 0.25, 0.22, d * 0.6, mat('tecido', ROUPA[(b + i) % 6]), cx - iw * 0.3 + b * iw * 0.3, h - 0.38, 0, 0.01);
    if (k === 'cab' || k === 'cab2') {
      const ys = k === 'cab2' ? [h - 0.48, h - 1.38] : [h - 0.48];
      for (const yy of ys) {
        tubo(g, 0.012, iw - 0.02, mat('metal', '#b9bcc0'), cx, yy, 0, 'x', 8);
        const n = Math.floor((iw - 0.08) / 0.065);
        for (let q = 0; q < n; q++) B(g, 0.028, (k === 'cab2' ? 0.75 : 1.0) - (q % 3) * 0.08, Math.min(0.42, d - 0.06), mat('tecido', ROUPA[(q + i) % 6]), cx - iw / 2 + 0.06 + q * 0.065, yy - (k === 'cab2' ? 0.78 : 1.02) + (q % 3) * 0.08, 0, 0.004);
      }
    } else if (k === 'prat') {
      const np = 5;
      for (let q = 1; q < np; q++) {
        const yy = 0.06 + ((h - 0.46) / np) * q;
        B(g, iw, t, d - 0.02, m, cx, yy, 0, 0.002);
        B(g, iw - 0.12, 0.1 + (q % 2) * 0.05, d * 0.6, mat('tecido', ROUPA[(q + i * 2) % 6]), cx, yy + t, 0, 0.01);
      }
    } else if (k === 'gav') {
      const ng = 4, gh = 0.20;
      for (let q = 0; q < ng; q++) {
        const gv = new THREE.Group(); gv.position.set(cx, 0.07 + q * (gh + 0.005), 0);
        B(gv, iw - 0.004, gh, 0.018, m, 0, 0, d / 2 - 0.01, 0.003);
        B(gv, iw - 0.03, gh - 0.04, d - 0.06, mat('laca', '#ece7de'), 0, 0.02, -0.01, 0);
        parte(g, gv, { grupo: 'portas', d: [0, 0, 0.35], de: q * 0.05 }); g.add(gv);
      }
      for (let q = 0; q < 3; q++) B(g, iw, t, d - 0.02, m, cx, 0.95 + q * ((h - 1.4) / 3), 0, 0.002);
    } else if (k === 'sap') {
      for (let q = 0; q < 6; q++) {
        const yy = 0.08 + q * 0.24, s = B(g, iw, t, d - 0.04, m, cx, yy, 0, 0.002); s.rotation.x = 0.12;
        for (let p = 0; p < Math.floor(iw / 0.2); p++) B(g, 0.09, 0.08, 0.26, mat('laca', ROUPA[(p + q) % 6]), cx - iw / 2 + 0.1 + p * 0.2, yy + 0.02, 0, 0.02);
      }
    }
  });
}

// ---------------------------------------------------------------- organização
// cfg.k: 'cabideiroPe' | 'mancebo' | 'pegboard' | 'painelEntrada' | 'estanteEscada' | 'cubos' | 'caixaCama'
//        'sapateiraAberta' | 'sapateiraGiratoria' | 'bancoSapateira' | 'araraSapateira' | 'prateleiraCanto' | 'puffBau'
export function orgQ(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k, m = frente(cor, c.paleta), met = mat('metal', cor);
  switch (k) {
    case 'cabideiroPe': {
      const mm = mat('madeira', cor);
      cyl(g, w * 0.32, w * 0.36, 0.03, mm, 0, 0, 0, 24);
      cyl(g, 0.018, 0.022, h - 0.03, mm, 0, 0.03, 0, 10);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2, y = h - 0.08 - (i % 2) * 0.22;
        const b = cyl(g, 0.008, 0.008, 0.16, mm, Math.cos(a) * 0.06, y - 0.04, Math.sin(a) * 0.06, 6); b.rotation.z = Math.cos(a) * 0.9; b.rotation.x = -Math.sin(a) * 0.9;
      }
      B(g, 0.32, 0.55, 0.06, mat('tecido', '#7d8461'), 0.12, h - 0.75, 0.04, 0.02).rotation.z = 0.08;
      cyl(g, 0.12, 0.1, 0.3, mat('tecido', '#b46a4c'), -0.1, h - 0.62, -0.05, 12);
      break;
    }
    case 'mancebo': {
      const mm = mat('madeira', cor);
      for (const s of [-1, 1]) { const p = B(g, 0.03, h, 0.03, mm, s * (w / 2 - 0.04), 0, 0, 0.004); p.rotation.z = s * 0.06; }
      B(g, w - 0.06, 0.025, d * 0.8, mm, 0, 0.18, 0, 0.004);
      tubo(g, 0.014, w - 0.06, mm, 0, h - 0.05, 0, 'x');
      B(g, w - 0.1, 0.40, 0.05, mat('tecido', '#3f5f6b'), 0, h - 0.47, 0, 0.01);
      for (const sx of [-0.12, 0.12]) B(g, 0.1, 0.08, 0.26, mat('laca', '#2f2e2c'), sx, 0.205, 0, 0.02);
      break;
    }
    case 'pegboard': {
      // chapa de 2 cm no fundo; ganchos, prateleira e objetos ocupam o resto da profundidade
      const zb = -d / 2 + 0.02, pd = Math.max(0.06, d - 0.03);
      B(g, w, h, 0.02, m, 0, 0, -d / 2 + 0.01, 0.003);
      const fu = mat('laca', '#2b2723');
      for (let x = -w / 2 + 0.04; x < w / 2 - 0.02; x += 0.05) for (let y = 0.04; y < h - 0.02; y += 0.05) {
        const f = add(g, new THREE.CircleGeometry(0.006, 6), fu, x, y, zb + 0.001); f.castShadow = false;
      }
      B(g, w * 0.45, 0.015, pd, mat('madeira', '#a5774b'), -w * 0.2, h * 0.55, zb + pd / 2, 0.003);
      for (let i = 0; i < 3; i++) cyl(g, 0.03, 0.03, 0.08, mat('laca', ROUPA[i]), -w * 0.32 + i * 0.08, h * 0.55 + 0.015, zb + pd / 2, 10);
      for (let i = 0; i < 3; i++) B(g, 0.01, 0.06, pd * 0.6, mat('metal', '#b9bcc0'), w * 0.15 + i * 0.1, h * 0.3, zb + pd * 0.3, 0.002);
      B(g, 0.22, 0.03, 0.02, mat('laca', '#d1a54a'), w * 0.25, h * 0.22, zb + pd * 0.6, 0.004);
      break;
    }
    case 'painelEntrada': {
      B(g, w, h, 0.02, m, 0, 0, -d / 2 + 0.01, 0.003);
      add(g, new THREE.PlaneGeometry(w * 0.55, h * 0.6), mat('espelho'), -w * 0.18, h * 0.62, -d / 2 + 0.021);
      B(g, w * 0.35, 0.02, d - 0.02, m, w * 0.3, h * 0.55, 0.01, 0.003);
      cyl(g, 0.05, 0.04, 0.03, mat('ceramica'), w * 0.3, h * 0.55 + 0.02, 0.01, 14);
      for (let i = 0; i < 4; i++) cyl(g, 0.007, 0.007, 0.05, mat('metal', '#2b2b2b'), -w * 0.38 + i * w * 0.18, h * 0.18, -d / 2 + 0.045, 6).rotation.x = PI / 2;
      for (let i = 0; i < 2; i++) B(g, 0.02, 0.06, 0.004, mat('metal', '#d1a54a'), -w * 0.38 + i * w * 0.18, h * 0.1, -d / 2 + 0.06, 0.002);
      break;
    }
    case 'estanteEscada': {
      const mm = mat('madeira', cor);
      for (const s of [-1, 1]) { const p = B(g, 0.035, h, 0.04, mm, s * (w / 2 - 0.02), 0, 0, 0.004); p.rotation.x = -Math.atan2(d - 0.06, h); p.position.z = 0; }
      const n = 5;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), y = 0.05 + t * (h - 0.15), dd = (d - 0.05) * (1 - t * 0.75), z = d / 2 - dd / 2 - (d - dd) * 0.0 - t * (d * 0.62);
        B(g, w - 0.06, 0.02, Math.max(0.12, dd), mm, 0, y, z, 0.003);
        if (i % 2 === 0) for (let b = 0; b < 4; b++) B(g, 0.03, 0.2, 0.14, mat('laca', ROUPA[(b + i) % 6]), -w / 3 + b * 0.035, y + 0.02, z, 0.002);
        else cyl(g, 0.05, 0.04, 0.12, mat('laca', '#e8e3da'), w * 0.2, y + 0.02, z, 12);
      }
      break;
    }
    case 'cubos': {
      const nx = c.cfg?.nx || 2, ny = c.cfg?.ny || 2, t = 0.03;
      const cw = (w - t) / nx, ch = (h - t) / ny;
      for (let i = 0; i <= nx; i++) B(g, t, h, d, m, -w / 2 + t / 2 + cw * i, 0, 0, 0.003);
      for (let j = 0; j <= ny; j++) B(g, w, t, d, m, 0, ch * j, 0, 0.003);
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const x = -w / 2 + t + cw * (i + 0.5) - t / 2, y = ch * j + t, q = (i + j * 3) % 4;
        if (q === 0) B(g, cw - t - 0.02, ch - t - 0.03, d - 0.04, mat('tecido', ROUPA[(i + j) % 6]), x, y, 0.01, 0.02);
        else if (q === 1) for (let b = 0; b < 6; b++) B(g, 0.03, ch * 0.7 - (b % 3) * 0.03, d * 0.75, mat('laca', ROUPA[(b + i) % 6]), x - 0.1 + b * 0.035, y, 0, 0.002);
        else if (q === 2) cyl(g, 0.06, 0.05, ch * 0.4, mat('ceramica'), x, y, 0, 14);
      }
      break;
    }
    case 'caixaCama': {
      B(g, w, h - 0.03, d, mat('laca', '#dfe3e6'), 0, 0.03, 0, 0.01);
      B(g, w - 0.04, 0.012, d - 0.04, new THREE.MeshStandardMaterial({ color: '#cfe0ea', transparent: true, opacity: 0.55, roughness: 0.2 }), 0, h - 0.01, 0, 0.003).castShadow = false;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.015, 0.015, 0.03, mat('laca', '#2b2b2b'), sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.06), 8);
      for (let b = 0; b < 3; b++) B(g, w * 0.28, h * 0.5, d * 0.7, mat('tecido', ROUPA[b]), -w * 0.3 + b * w * 0.3, 0.04, 0, 0.02);
      break;
    }
    case 'sapateiraAberta': {
      const n = Math.max(3, Math.round(h / 0.18)), t = 0.02;
      for (const s of [-1, 1]) B(g, t, h, d, m, s * (w / 2 - t / 2), 0, 0, 0.003);
      for (let i = 0; i < n; i++) {
        const y = 0.03 + i * (h - 0.05) / (n - 1);
        B(g, w - 2 * t, t, d, m, 0, y, 0, 0.002);
        if (i < n - 1) for (let p = 0; p < Math.floor((w - 0.05) / 0.2); p++) B(g, 0.09, 0.09, d * 0.85, mat('laca', ROUPA[(p + i) % 6]), -w / 2 + 0.12 + p * 0.2, y + t, 0, 0.02);
      }
      break;
    }
    case 'sapateiraGiratoria': {
      const r = w / 2;
      cyl(g, r * 0.6, r * 0.7, 0.04, met, 0, 0, 0, 24);
      cyl(g, 0.02, 0.02, h, met, 0, 0, 0, 10);
      const n = Math.max(4, Math.round(h / 0.24));
      for (let i = 0; i < n; i++) {
        const y = 0.1 + i * (h - 0.15) / (n - 1);
        const disc = cyl(g, r, r, 0.012, met, 0, y, 0, 28); disc.castShadow = true;
        for (let p = 0; p < 5; p++) { const a = (p / 5) * PI * 2 + i; B(g, 0.08, 0.08, 0.22, mat('laca', ROUPA[(p + i) % 6]), Math.cos(a) * r * 0.62, y + 0.012, Math.sin(a) * r * 0.62, 0.02).rotation.y = -a + PI / 2; }
      }
      break;
    }
    case 'bancoSapateira': {
      const mm = frente(cor, c.paleta);
      for (const s of [-1, 1]) B(g, 0.03, h - 0.06, d, mm, s * (w / 2 - 0.015), 0, 0, 0.004);
      B(g, w, 0.03, d, mm, 0, h - 0.09, 0, 0.004);
      B(g, w - 0.04, 0.06, d - 0.02, mat('tecido', '#c9bfae'), 0, h - 0.06, 0, 0.02);
      B(g, w - 0.06, 0.02, d - 0.02, mm, 0, 0.18, 0, 0.003);
      for (let p = 0; p < Math.floor((w - 0.06) / 0.2); p++) { B(g, 0.09, 0.09, d * 0.8, mat('laca', ROUPA[p % 6]), -w / 2 + 0.13 + p * 0.2, 0.2, 0, 0.02); B(g, 0.09, 0.08, d * 0.8, mat('laca', ROUPA[(p + 3) % 6]), -w / 2 + 0.13 + p * 0.2, 0.0, 0, 0.02); }
      break;
    }
    case 'araraSapateira': {
      for (const s of [-1, 1]) B(g, 0.03, h, 0.03, met, s * (w / 2 - 0.02), 0, 0, 0.004);
      tubo(g, 0.012, w - 0.04, met, 0, h - 0.04, 0, 'x', 8);
      for (const y of [0.1, 0.32]) B(g, w - 0.05, 0.02, d, mat('madeira', '#c9a77c'), 0, y, 0, 0.003);
      for (let i = 0; i < Math.floor((w - 0.1) / 0.07); i++) B(g, 0.03, 0.6 + (i % 3) * 0.08, 0.35, mat('tecido', ROUPA[i % 6]), -w / 2 + 0.08 + i * 0.065, h - 0.1 - 0.6 - (i % 3) * 0.08, 0, 0.006);
      for (let p = 0; p < Math.floor((w - 0.06) / 0.2); p++) B(g, 0.09, 0.09, 0.26, mat('laca', ROUPA[(p + 2) % 6]), -w / 2 + 0.13 + p * 0.2, 0.12, 0, 0.02);
      break;
    }
    case 'prateleiraCanto': {
      // três prateleiras triangulares; o canto fica no fundo esquerdo (-x, -z)
      const sh = new THREE.Shape(); sh.moveTo(-w / 2, -d / 2); sh.lineTo(w / 2, -d / 2); sh.quadraticCurveTo(w * 0.1, d * 0.1, -w / 2, d / 2); sh.lineTo(-w / 2, -d / 2);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false });
      for (let i = 0; i < 3; i++) { const p = add(g, geo, m, 0, i * (h - 0.02) / 2, 0); p.rotation.x = PI / 2; p.position.y = i * (h - 0.02) / 2 + 0.02; }
      cyl(g, 0.04, 0.035, 0.12, mat('ceramica'), -w * 0.25, 0.02, -d * 0.25, 12);
      break;
    }
    case 'puffBau': {
      const f = mat('tecido', cor);
      cyl(g, w / 2, w / 2, h - 0.08, f, 0, 0, 0, 28).scale.z = d / w;
      const tp = new THREE.Group(); tp.position.set(0, h - 0.08, -d / 2);
      cyl(tp, w / 2 + 0.005, w / 2 + 0.005, 0.08, f, 0, 0, d / 2, 28).scale.z = d / w;
      parte(g, tp, { grupo: 'portas', r: [-1.4, 0, 0] }); g.add(tp);
      break;
    }
    default: B(g, w, h, d, m, 0, 0, 0, 0.01);
  }
}

// ---------------------------------------------------------------- espelhos
// cfg.k: 'pe' (de chão, apoiado na parede) | 'organico' | 'camarim' | 'joias' (armário porta-joias de pé) | 'porta' | 'led' | 'ledRedondo'
export function espelhoQ(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k || 'pe';
  if (k === 'pe') {
    const q = new THREE.Group(); const fr = mat('madeira', cor);
    B(q, w, h, 0.03, fr, 0, 0, 0, 0.008);
    add(q, new THREE.PlaneGeometry(w - 0.06, h - 0.06), mat('espelho'), 0, h / 2, 0.016);
    q.rotation.x = -Math.atan2(d - 0.05, h); q.position.z = d / 2 - 0.03; g.add(q);
    return;
  }
  if (k === 'organico') {
    const sh = new THREE.Shape(), pts = 28;
    for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * PI * 2, rr = 1 + 0.08 * Math.sin(a * 3 + 1) + 0.05 * Math.cos(a * 2);
      const x = Math.cos(a) * (w / 2) * rr * 0.95, y = Math.sin(a) * (h / 2) * rr * 0.95;
      if (i === 0) sh.moveTo(x, y); else sh.lineTo(x, y);
    }
    const geo = new THREE.ShapeGeometry(sh);
    add(g, geo, mat('espelho'), 0, h / 2, d / 2 - 0.004);
    const fundo = add(g, new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false }), mat('laca', '#2b2723'), 0, h / 2, -d / 2); fundo.scale.set(1.01, 1.01, 1);
    return;
  }
  if (k === 'led' || k === 'ledRedondo') {
    const glow = lampMat(g, '#fff6e6');
    if (k === 'ledRedondo') {
      const r = Math.min(w, h) / 2;
      const anel = new THREE.Mesh(new THREE.TorusGeometry(r - 0.01, 0.012, 8, 56), glow); anel.position.set(0, h / 2, d / 2 - 0.01); g.add(anel);
      add(g, new THREE.CircleGeometry(r - 0.02, 56), mat('espelho'), 0, h / 2, d / 2 - 0.006);
      const fu = add(g, new THREE.CylinderGeometry(r - 0.03, r - 0.03, d - 0.01, 40), mat('laca', '#2b2723'), 0, h / 2, -0.005); fu.rotation.x = PI / 2;
    } else {
      B(g, w, h, d - 0.01, mat('laca', '#2b2723'), 0, 0, -0.005, 0.004);
      for (const [bw, bh, x, y] of [[w - 0.02, 0.015, 0, h - 0.02], [w - 0.02, 0.015, 0, 0.005], [0.015, h - 0.02, -w / 2 + 0.008, 0.01], [0.015, h - 0.02, w / 2 - 0.008, 0.01]]) B(g, bw, bh, 0.005, glow, x, y, d / 2 - 0.004, 0).castShadow = false;
      add(g, new THREE.PlaneGeometry(w - 0.05, h - 0.05), mat('espelho'), 0, h / 2, d / 2 - 0.003);
    }
    return;
  }
  if (k === 'camarim') {
    B(g, w, h, d, mat('laca', cor), 0, 0, 0, 0.01);
    add(g, new THREE.PlaneGeometry(w - 0.12, h - 0.12), mat('espelho'), 0, h / 2, d / 2 + 0.001);
    const lm = lampMat(g, '#fff3dc'), n = Math.max(3, Math.round(h / 0.16));
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), lm); b.position.set(s * (w / 2 - 0.03), 0.06 + i * (h - 0.12) / (n - 1), d / 2 + 0.015); g.add(b); }
    return;
  }
  if (k === 'joias') {
    const fr = mat('madeira', cor);
    for (const sx of [-1, 1]) { const p = B(g, 0.03, h, 0.03, fr, sx * (w / 2 - 0.02), 0, -d / 2 + 0.12, 0.004); p.rotation.x = -0.12; }
    const cx = new THREE.Group(); cx.position.set(0, 0.25, 0); cx.rotation.x = -0.09; g.add(cx);
    const bh = h - 0.3;
    B(cx, w - 0.06, bh, 0.09, fr, 0, 0, -0.02, 0.006);
    B(cx, w - 0.1, bh - 0.06, 0.004, mat('tecido', '#6e2f3a'), 0, 0.03, 0.022, 0);
    for (let i = 0; i < 8; i++) cyl(cx, 0.004, 0.004, 0.03, mat('metal', '#d1a54a'), -w * 0.3 + (i % 4) * w * 0.2, bh * 0.55 + Math.floor(i / 4) * 0.2, 0.03, 6).rotation.x = PI / 2;
    const pv = new THREE.Group(); pv.position.set(-w / 2 + 0.03, 0, 0.03);
    B(pv, w - 0.06, bh, 0.02, fr, (w - 0.06) / 2, 0, 0, 0.004);
    add(pv, new THREE.PlaneGeometry(w - 0.1, bh - 0.04), mat('espelho'), (w - 0.06) / 2, bh / 2, 0.011);
    parte(g, pv, { grupo: 'portas', r: [0, -1.6, 0] }); cx.add(pv);
    return;
  }
  // porta: espelho fino de pendurar
  B(g, w, h, d, mat('metal', cor), 0, 0, 0, 0.004);
  add(g, new THREE.PlaneGeometry(w - 0.02, h - 0.02), mat('espelho'), 0, h / 2, d / 2 + 0.001);
}

// ---------------------------------------------------------------- persianas
export function persianaQ(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k || 'rolo';
  const pano = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.95, side: THREE.DoubleSide });
  tubo(g, 0.035, w, mat('laca', '#f1efea'), 0, h - 0.035, 0, 'x', 14);
  if (k === 'romana') {
    const n = 5, fh = (h - 0.1) / n;
    for (let i = 0; i < n; i++) { const p = B(g, w - 0.02, fh, 0.01, pano, 0, h - 0.1 - fh * (i + 1), 0, 0.004); p.rotation.x = i % 2 ? 0.08 : -0.08; }
  } else if (k === 'dv') {
    const n = Math.floor((h - 0.1) / 0.08);
    for (let i = 0; i < n; i++) B(g, w - 0.02, 0.05, 0.004, i % 2 ? pano : new THREE.MeshStandardMaterial({ color: cor, roughness: 0.9, transparent: true, opacity: 0.45, side: THREE.DoubleSide }), 0, h - 0.12 - (i + 1) * 0.08, 0, 0).castShadow = !!(i % 2);
  } else add(g, new THREE.PlaneGeometry(w - 0.02, h - 0.1), pano, 0, (h - 0.1) / 2, 0);
  B(g, w - 0.02, 0.02, 0.02, mat('laca', '#d8d4cc'), 0, 0, 0, 0.004);
  void d;
}

// ---------------------------------------------------------------- climatização
// cfg.k: 'split' | 'condensadora' | 'janela' | 'portatil' | 'pisoTeto' | 'cassete' | 'climatizador' | 'ventParede'
//        'circulador' | 'torre' | 'oleo' | 'termo' | 'desumidificador' | 'purificador' | 'umidificador' | 'exaustor' | 'gas'
function helice(g, r, y, z, cor, n = 5) {
  const pa = mat('laca', cor);
  for (let i = 0; i < n; i++) {
    const p = B(g, r * 0.42, r * 0.9, 0.004, pa, 0, 0, 0, 0.02);
    const grp = new THREE.Group(); grp.add(p); p.position.set(0, r * 0.05, 0); p.rotation.y = 0.35;
    grp.rotation.z = (i / n) * PI * 2; grp.position.set(0, y, z); g.add(grp);
  }
  cyl(g, r * 0.16, r * 0.16, 0.03, mat('laca', cor), 0, y, z, 16).rotation.x = PI / 2;
}
function gaiola(g, r, y, z, cor) {
  const m = mat('metal', cor);
  for (const rr of [r, r * 0.66, r * 0.33]) for (const dz of [-0.04, 0.04]) { const a = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.003, 4, 40), m); a.position.set(0, y, z + dz); g.add(a); }
  for (let i = 0; i < 12; i++) { const s = B(g, 0.003, r * 2, 0.003, m, 0, 0, 0, 0); const grp = new THREE.Group(); grp.add(s); s.position.y = 0; grp.rotation.z = (i / 12) * PI; grp.position.set(0, y, z + 0.04); g.add(grp); }
}
export function climaQ(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k || 'split';
  const corpo = mat('laca', cor), esc = mat('laca', '#2b2b2d'), cinza = mat('laca', '#cfcfcf');
  switch (k) {
    case 'split': {
      B(g, w, h, d, corpo, 0, 0, 0, Math.min(0.06, h / 3));
      B(g, w - 0.06, 0.035, 0.01, esc, 0, 0.02, d / 2 - 0.03, 0.004).rotation.x = -0.6;
      const al = B(g, w - 0.08, 0.008, 0.05, cinza, 0, 0.04, d / 2 - 0.02, 0.002); al.rotation.x = 0.3;
      B(g, w - 0.02, 0.004, 0.006, cinza, 0, h * 0.62, d / 2 + 0.001, 0);
      const led = B(g, 0.05, 0.012, 0.004, lampMat(g, '#bfe4ff'), w * 0.32, h * 0.45, d / 2 + 0.002, 0); led.castShadow = false;
      break;
    }
    case 'pisoTeto': {
      B(g, w, h, d, corpo, 0, 0, 0, 0.03);
      B(g, w - 0.1, 0.05, 0.01, esc, 0, 0.03, d / 2 + 0.001, 0.003);
      for (let i = 0; i < 6; i++) B(g, w - 0.14, 0.004, d - 0.1, cinza, 0, 0.02 + i * 0.008, 0, 0);
      break;
    }
    case 'cassete': {
      B(g, w, h * 0.6, d, mat('laca', '#e0e0e0'), 0, h * 0.4, 0, 0.004);
      B(g, w, h * 0.4, d, corpo, 0, 0, 0, 0.01);
      B(g, w * 0.5, 0.004, d * 0.5, mat('laca', '#d6d6d6'), 0, -0.002, 0, 0);
      for (const [x, z, ww, dd] of [[0, d * 0.38, w * 0.62, 0.05], [0, -d * 0.38, w * 0.62, 0.05], [w * 0.38, 0, 0.05, d * 0.62], [-w * 0.38, 0, 0.05, d * 0.62]]) B(g, ww, 0.004, dd, esc, x, -0.003, z, 0);
      break;
    }
    case 'condensadora': {
      B(g, w, h, d, corpo, 0, 0, 0, 0.008);
      const r = Math.min(h, w * 0.6) * 0.4;
      const fx = -w * 0.15;
      const grp = new THREE.Group(); grp.position.x = fx; g.add(grp);
      gaiola(grp, r, h / 2, d / 2 - 0.03, '#9a9a9a'); helice(grp, r * 0.9, h / 2, d / 2 - 0.06, '#5a5a5a', 3);
      B(g, w * 0.22, h * 0.5, 0.01, mat('laca', '#dcdcdc'), w * 0.36, h * 0.25, d / 2 + 0.001, 0.003);
      for (const s of [-1, 1]) B(g, 0.04, 0.03, d + 0.04, mat('laca', '#555'), s * (w / 2 - 0.08), 0, 0, 0.004);
      break;
    }
    case 'janela': {
      B(g, w, h, d, corpo, 0, 0, 0, 0.01);
      grade(g, w * 0.62, h - 0.08, d / 2 + 0.002, 0.04, cinza, 0.018);
      B(g, w * 0.28, h - 0.08, 0.006, mat('laca', '#e6e6e6'), w * 0.33, 0.04, d / 2 + 0.002, 0.003);
      for (let i = 0; i < 3; i++) cyl(g, 0.015, 0.015, 0.012, esc, w * 0.33, h * 0.35 + i * 0.07, d / 2 + 0.006, 12).rotation.x = PI / 2;
      break;
    }
    case 'portatil': {
      B(g, w, h, d, corpo, 0, 0, 0, 0.05);
      grade(g, w * 0.7, 0.18, d / 2 + 0.002, h - 0.26, cinza, 0.02);
      B(g, w * 0.6, 0.004, d * 0.6, esc, 0, h, 0, 0);
      B(g, w * 0.3, 0.05, 0.006, mat('laca', '#1d1f22'), 0, h - 0.07, d / 2 + 0.003, 0.004);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.02, 0.02, 0.02, esc, sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.06), 8);
      // saída do duto de ar quente (a mangueira vai até a janela e não entra na medida)
      cyl(g, 0.065, 0.065, 0.05, mat('laca', '#d9d9d9'), 0, h * 0.55, -d / 2 + 0.03, 16).rotation.x = PI / 2;
      break;
    }
    case 'climatizador': {
      B(g, w, h, d, corpo, 0, 0, 0, 0.04);
      B(g, w * 0.78, h * 0.45, 0.006, mat('laca', '#d8d2c4'), 0, h * 0.42, d / 2 + 0.002, 0.004);
      grade(g, w * 0.7, h * 0.13, d / 2 + 0.004, h * 0.78, esc, 0.016);
      B(g, w * 0.5, h * 0.1, 0.006, mat('laca', '#9fc7d8'), 0, 0.08, d / 2 + 0.002, 0.004);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.02, 0.02, 0.02, esc, sx * (w / 2 - 0.05), 0, sz * (d / 2 - 0.05), 8);
      break;
    }
    case 'ventParede': {
      const r = Math.min(w, h) / 2 - 0.01;
      B(g, 0.10, 0.10, 0.03, corpo, 0, h / 2 - 0.05, -d / 2 + 0.015, 0.01);
      B(g, 0.05, 0.05, d - 0.15, corpo, 0, h / 2 - 0.025, -d / 2 + (d - 0.15) / 2, 0.01);
      cyl(g, 0.06, 0.06, 0.12, corpo, 0, h / 2, -d / 2 + 0.16, 16).rotation.x = PI / 2;
      gaiola(g, r, h / 2, d / 2 - 0.06, cor === '#2b2b2b' ? '#3a3a3a' : '#e0e0e0'); helice(g, r * 0.85, h / 2, d / 2 - 0.06, '#7fb2c8');
      break;
    }
    case 'circulador': {
      const r = Math.min(w, h - 0.1) / 2 - 0.01;
      B(g, w * 0.7, 0.04, d, corpo, 0, 0, 0, 0.015);
      for (const s of [-1, 1]) B(g, 0.025, h * 0.45, 0.025, corpo, s * (r + 0.01), 0.03, 0, 0.004);
      const cab = new THREE.Group(); g.add(cab); cab.rotation.x = -0.15;
      cyl(cab, 0.06, 0.06, 0.12, corpo, 0, h - r - 0.01, -0.04, 16).rotation.x = PI / 2;
      gaiola(cab, r, h - r - 0.01, 0.06, '#3a3a3a'); helice(cab, r * 0.85, h - r - 0.01, 0.05, '#3a3a3a', 3);
      break;
    }
    case 'torre': {
      const r = w / 2;
      cyl(g, r, r * 1.05, 0.04, esc, 0, 0, 0, 28);
      const col = cyl(g, r * 0.62, r * 0.68, h - 0.06, corpo, 0, 0.04, 0, 24); col.scale.z = d / w;
      B(g, r * 0.6, h * 0.7, 0.006, esc, 0, h * 0.16, r * 0.62 * d / w + 0.002, 0.003);
      grade(g, r * 0.5, h * 0.68, r * 0.62 * d / w + 0.005, h * 0.17, cinza, 0.02);
      break;
    }
    case 'oleo': {
      const n = Math.max(5, Math.floor(w / 0.06));
      for (let i = 0; i < n; i++) B(g, 0.04, h - 0.1, d * 0.8, corpo, -w / 2 + 0.03 + i * (w - 0.06) / (n - 1), 0.08, 0, 0.015);
      B(g, w * 0.95, 0.03, 0.03, corpo, 0, h * 0.5, 0, 0.004);
      for (const s of [-1, 1]) { B(g, 0.06, 0.03, d, esc, s * (w / 2 - 0.08), 0.03, 0, 0.004); cyl(g, 0.025, 0.025, 0.02, esc, s * (w / 2 - 0.08), 0.0, d / 2 - 0.03, 8).rotation.z = PI / 2; }
      B(g, 0.08, 0.1, d * 0.6, mat('laca', '#ddd'), w / 2 - 0.02, h - 0.2, 0, 0.01);
      break;
    }
    case 'termo': {
      B(g, w, h, d, corpo, 0, 0, 0, 0.02);
      grade(g, w * 0.7, h * 0.55, d / 2 + 0.002, h * 0.12, esc, 0.014);
      cyl(g, 0.018, 0.018, 0.015, esc, w * 0.25, h * 0.82, d / 2 + 0.006, 12).rotation.x = PI / 2;
      break;
    }
    case 'desumidificador': {
      B(g, w, h, d, corpo, 0, 0, 0, 0.03);
      B(g, w * 0.8, 0.004, d * 0.6, esc, 0, h, 0, 0);
      B(g, w * 0.9, h * 0.35, 0.006, mat('laca', '#b9d5e0'), 0, 0.04, d / 2 + 0.002, 0.004);
      B(g, w * 0.4, 0.04, 0.006, mat('laca', '#1d1f22'), 0, h * 0.8, d / 2 + 0.003, 0.003);
      break;
    }
    case 'purificador': {
      const col = cyl(g, w / 2, w / 2, h - 0.06, corpo, 0, 0, 0, 32); col.scale.z = d / w;
      const t = cyl(g, w / 2 - 0.01, w / 2 - 0.01, 0.06, mat('laca', '#d6d6d6'), 0, h - 0.06, 0, 32); t.scale.z = d / w;
      for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; B(g, 0.006, h * 0.55, 0.004, mat('laca', '#cfcfcf'), Math.cos(a) * w / 2, 0.06, Math.sin(a) * d / 2, 0).rotation.y = -a; }
      break;
    }
    case 'umidificador': {
      const pts = [[0, 0], [w * 0.45, 0], [w * 0.5, h * 0.15], [w * 0.45, h * 0.7], [w * 0.22, h * 0.95], [0.01, h]].map(([x, y]) => new THREE.Vector2(x, y));
      add(g, new THREE.LatheGeometry(pts, 28), corpo, 0, 0, 0);
      B(g, w * 0.4, h * 0.3, 0.004, new THREE.MeshStandardMaterial({ color: '#9fc7d8', transparent: true, opacity: 0.6 }), 0, h * 0.15, w * 0.46, 0).castShadow = false;
      cyl(g, 0.012, 0.012, 0.01, mat('laca', '#9a9a9a'), 0, h - 0.008, 0, 10);
      break;
    }
    case 'exaustor': {
      B(g, w, h, d, corpo, 0, 0, 0, 0.006);
      for (let i = 0; i < 6; i++) B(g, w - 0.04, 0.003, 0.012, mat('laca', '#bdbdbd'), 0, -0.002, -d / 2 + 0.03 + i * (d - 0.06) / 5, 0);
      break;
    }
    case 'gas': {
      // canos de água e gás embaixo (10 cm), corpo e chaminé em cima (10 cm)
      const hb = h - 0.2;
      B(g, w, hb, d, corpo, 0, 0.10, 0, 0.012);
      B(g, w * 0.5, hb * 0.18, 0.006, mat('laca', '#1d1f22'), 0, 0.10 + hb * 0.62, d / 2 + 0.002, 0.004);
      add(g, new THREE.CircleGeometry(0.025, 16), lampMat(g, '#5bb7ff'), 0, 0.10 + hb * 0.4, d / 2 + 0.003);
      for (const s of [-1, 0, 1]) cyl(g, 0.01, 0.01, 0.10, mat('metal', '#b9bcc0'), s * 0.08, 0, 0, 8);
      cyl(g, 0.05, 0.05, 0.10, mat('metal', '#b9bcc0'), 0, h - 0.10, -d / 2 + 0.07, 12);
      break;
    }
    default: B(g, w, h, d, corpo, 0, 0, 0, 0.02);
  }
}

// ---------------------------------------------------------------- pet (cachorro)
// cfg.k: 'casinha' | 'iglu' | 'transporte' | 'cercado' | 'portao' | 'fonte' | 'comedouroElevado' | 'racao' | 'escada'
//        'rampa' | 'suspensa' | 'movelToca' | 'mesaToca' | 'sanitario' | 'colchonete' | 'brinquedos' | 'guias' | 'armarioPet'
function tigela(g, x, y, z, r = 0.075, cor = '#b9bcc0', racao = true) {
  const pts = [[0, 0], [r * 0.7, 0], [r, r * 0.55], [r * 0.92, r * 0.6]].map(([a, b]) => new THREE.Vector2(a, b));
  const b = add(g, new THREE.LatheGeometry(pts, 24), new THREE.MeshStandardMaterial({ color: cor, roughness: 0.3, metalness: cor === '#b9bcc0' ? 0.8 : 0, side: THREE.DoubleSide }), x, y, z);
  if (racao) cyl(g, r * 0.8, r * 0.8, 0.01, mat('laca', '#8a5a33'), x, y + r * 0.35, z, 16);
  return b;
}
export function petQ(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k;
  const m = mat('laca', cor), mad = mat('madeira', cor), esc = mat('laca', '#1f1d1b');
  const almofada = (x, y, z, ww, dd, corA = '#c9bfae') => B(g, ww, 0.07, dd, mat('tecido', corA), x, y, z, 0.03);
  switch (k) {
    case 'casinha': {
      const hp = h * 0.62, t = 0.02;
      B(g, w, 0.04, d, mad, 0, 0, 0, 0.004);
      for (const s of [-1, 1]) B(g, t, hp, d, mad, s * (w / 2 - t / 2), 0.04, 0, 0.003);
      B(g, w - 2 * t, hp, t, mad, 0, 0.04, -d / 2 + t / 2, 0.003);
      // frente com porta em arco
      const fw = w - 2 * t, sh = new THREE.Shape(); sh.moveTo(-fw / 2, 0); sh.lineTo(fw / 2, 0); sh.lineTo(fw / 2, hp); sh.lineTo(-fw / 2, hp); sh.lineTo(-fw / 2, 0);
      const pw = Math.min(0.34, fw * 0.55), ph = hp * 0.78, furo = new THREE.Path();
      furo.moveTo(-pw / 2, 0); furo.lineTo(-pw / 2, ph - pw / 2); furo.absarc(0, ph - pw / 2, pw / 2, PI, 0, true); furo.lineTo(pw / 2, 0); furo.lineTo(-pw / 2, 0); sh.holes.push(furo);
      add(g, new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }), mad, 0, 0.04, d / 2 - t);
      // telhado de duas águas
      const hr = h - hp - 0.04, ang = Math.atan2(hr, w / 2), L = Math.hypot(w / 2, hr) + 0.05;
      for (const s of [-1, 1]) { const tl = B(g, L, 0.025, d + 0.08, mat('laca', '#7a4a32'), 0, 0, 0, 0.004); tl.rotation.z = -s * ang; tl.position.set(s * (w / 4), 0.04 + hp + hr / 2, 0); }
      for (const z of [-d / 2 + 0.01, d / 2 - 0.01]) {
        const tri = new THREE.Shape(); tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0, hr); tri.lineTo(-w / 2, 0);
        add(g, new THREE.ExtrudeGeometry(tri, { depth: t, bevelEnabled: false }), mad, 0, 0.04 + hp, z - t / 2);
      }
      almofada(0, 0.04, 0, w - 0.08, d - 0.08, '#b46a4c');
      break;
    }
    case 'iglu': {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 14, 0, PI * 2, 0, PI / 2), new THREE.MeshStandardMaterial({ color: cor, roughness: 0.9, side: THREE.DoubleSide }));
      dome.scale.set(w, h * 2, d); dome.castShadow = true; g.add(dome);
      const porta = new THREE.Mesh(new THREE.CircleGeometry(Math.min(w, h) * 0.32, 24, 0, PI), esc); porta.position.set(0, 0.0, d / 2 + 0.004); porta.scale.y = 1.15; g.add(porta);
      almofada(0, 0, 0, w * 0.7, d * 0.7);
      break;
    }
    case 'transporte': {
      B(g, w, h * 0.5, d, m, 0, 0, 0, 0.04);
      B(g, w, h * 0.45, d, m, 0, h * 0.5, 0, 0.05);
      B(g, w + 0.01, 0.02, d + 0.01, mat('laca', '#6a6a6a'), 0, h * 0.48, 0, 0.005);
      const gm = mat('metal', '#9a9a9a');
      for (let i = 0; i < 7; i++) B(g, 0.006, h * 0.6, 0.006, gm, -w * 0.34 + i * w * 0.113, h * 0.18, d / 2 + 0.004, 0);
      for (const y of [h * 0.18, h * 0.78]) B(g, w * 0.72, 0.012, 0.012, gm, 0, y, d / 2 + 0.004, 0.003);
      for (let i = 0; i < 4; i++) B(g, 0.04, h * 0.05, 0.006, esc, -w / 2 + 0.001, h * 0.6, -d * 0.3 + i * d * 0.2, 0).rotation.y = PI / 2;
      B(g, w * 0.32, 0.035, 0.04, mat('laca', '#6a6a6a'), 0, h - 0.035, 0, 0.012);
      break;
    }
    case 'cercado': {
      const gm = mat('metal', cor), t = 0.015;
      const lado = (x, z, len, rotY) => {
        const p = new THREE.Group(); p.position.set(x, 0, z); p.rotation.y = rotY; g.add(p);
        B(p, len, t, t, gm, 0, 0.02, 0, 0.003); B(p, len, t, t, gm, 0, h - t, 0, 0.003);
        const n = Math.floor(len / 0.07);
        for (let i = 0; i <= n; i++) B(p, 0.008, h - 0.02, 0.008, gm, -len / 2 + i * len / n, 0.02, 0, 0);
      };
      lado(0, -d / 2, w, 0); lado(0, d / 2, w, 0); lado(-w / 2, 0, d, PI / 2); lado(w / 2, 0, d, PI / 2);
      B(g, w - 0.04, 0.008, d - 0.04, mat('laca', '#cfe0c9'), 0, 0, 0, 0.002);
      almofada(-w / 4, 0.008, 0, w * 0.4, d * 0.6);
      tigela(g, w * 0.3, 0.008, -d * 0.25, 0.07);
      break;
    }
    case 'portao': {
      const gm = mat('laca', cor);
      for (const s of [-1, 1]) B(g, 0.03, h, d, gm, s * (w / 2 - 0.015), 0, 0, 0.004);
      for (const y of [0.03, h - 0.03]) B(g, w - 0.06, 0.025, 0.02, gm, 0, y - 0.012, 0, 0.004);
      const n = Math.floor((w - 0.06) / 0.06);
      for (let i = 1; i < n; i++) B(g, 0.012, h - 0.06, 0.012, gm, -w / 2 + 0.03 + i * (w - 0.06) / n, 0.03, 0, 0);
      break;
    }
    case 'fonte': {
      cyl(g, w / 2, w / 2 * 0.9, h * 0.75, m, 0, 0, 0, 28).scale.z = d / w;
      cyl(g, w / 2 - 0.015, w / 2 - 0.015, 0.006, new THREE.MeshStandardMaterial({ color: '#8cc6dc', roughness: 0.05, transparent: true, opacity: 0.8 }), 0, h * 0.72, 0, 28).scale.z = d / w;
      cyl(g, 0.03, 0.04, h * 0.25, mat('laca', '#e8e8e8'), 0, h * 0.75, 0, 16);
      break;
    }
    case 'comedouroElevado': {
      const tm = mad;
      B(g, w, 0.03, d, tm, 0, h - 0.06, 0, 0.004);
      for (const s of [-1, 1]) B(g, 0.03, h - 0.06, d, tm, s * (w / 2 - 0.015), 0, 0, 0.004);
      for (const s of [-1, 1]) tigela(g, s * w * 0.24, h - 0.05, 0, Math.min(0.085, w * 0.2), '#b9bcc0', s < 0);
      break;
    }
    case 'racao': {
      B(g, w, h - 0.05, d, new THREE.MeshStandardMaterial({ color: cor, roughness: 0.3, transparent: true, opacity: 0.75 }), 0, 0, 0, 0.02);
      B(g, w - 0.03, (h - 0.05) * 0.6, d - 0.03, mat('laca', '#8a5a33'), 0, 0.01, 0, 0.02);
      B(g, w + 0.006, 0.05, d + 0.006, mat('laca', '#2b2b2b'), 0, h - 0.05, 0, 0.01);
      for (const sz of [-1, 1]) cyl(g, 0.02, 0.02, 0.02, mat('laca', '#2b2b2b'), w / 2 - 0.04, 0, sz * (d / 2 - 0.05), 8).rotation.z = PI / 2;
      break;
    }
    case 'escada': {
      const n = c.cfg?.n || 3, f = mat('tecido', cor);
      for (let i = 0; i < n; i++) B(g, w, h * (i + 1) / n, d / n, f, 0, 0, d / 2 - (d / n) * (i + 0.5), 0.02);
      break;
    }
    case 'rampa': {
      const f = mat('tecido', cor), L = Math.hypot(d, h);
      const r = B(g, w - 0.04, 0.04, L - 0.04, f, 0, 0, 0, 0.01); r.rotation.x = Math.atan2(h, d); r.position.set(0, h / 2 + 0.005, 0);
      for (const s of [-1, 1]) { const lat = B(g, 0.02, 0.06, L, mad, s * (w / 2 + 0.01), 0, 0, 0.003); lat.rotation.x = r.rotation.x; lat.position.set(s * (w / 2 - 0.01), h / 2 + 0.01, 0); }
      B(g, w, h, 0.03, mad, 0, 0, -d / 2 + 0.015, 0.003);
      break;
    }
    case 'suspensa': {
      const gm = mat('metal', '#2b2b2b');
      for (const s of [-1, 1]) { tubo(g, 0.012, d, gm, s * (w / 2 - 0.012), h - 0.02, 0, 'z'); tubo(g, 0.012, w, gm, 0, h - 0.02, s * (d / 2 - 0.012), 'x'); }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.012, 0.015, h - 0.02, gm, sx * (w / 2 - 0.04), 0, sz * (d / 2 - 0.04), 8);
      B(g, w - 0.03, 0.006, d - 0.03, mat('tecido', cor), 0, h - 0.025, 0, 0.003);
      break;
    }
    case 'movelToca': {
      // aparador com toca para o cachorro em um lado e portas no outro
      const fr = frente(cor, 'madeira'), int = mat('laca', '#ece7de'), t = 0.02, tw = w * 0.5;
      B(g, w, t, d, fr, 0, h - t, 0, 0.003); B(g, w, t, d, fr, 0, 0, 0, 0.003);
      for (const s of [-1, 1]) B(g, t, h - 2 * t, d, fr, s * (w / 2 - t / 2), t, 0, 0.003);
      B(g, t, h - 2 * t, d, fr, -w / 2 + tw, t, 0, 0.003);
      B(g, w - 2 * t, h - 2 * t, 0.01, int, 0, t, -d / 2 + 0.005, 0);
      // frente da toca com abertura em arco
      const sh = new THREE.Shape(), fw = tw - t, fh = h - 2 * t; sh.moveTo(-fw / 2, 0); sh.lineTo(fw / 2, 0); sh.lineTo(fw / 2, fh); sh.lineTo(-fw / 2, fh); sh.lineTo(-fw / 2, 0);
      const pw = fw * 0.66, ph = fh * 0.82, fu = new THREE.Path(); fu.moveTo(-pw / 2, 0); fu.lineTo(-pw / 2, ph - pw / 2); fu.absarc(0, ph - pw / 2, pw / 2, PI, 0, true); fu.lineTo(pw / 2, 0); fu.lineTo(-pw / 2, 0); sh.holes.push(fu);
      add(g, new THREE.ExtrudeGeometry(sh, { depth: 0.018, bevelEnabled: false }), fr, -w / 2 + t / 2 + fw / 2, t, d / 2 - 0.018);
      almofada(-w / 2 + tw / 2, t, -0.01, fw - 0.05, d - 0.08, '#b46a4c');
      const ow = w - tw - t;
      for (let i = 0; i < 2; i++) {
        const left = i === 0, hx = -w / 2 + tw + t / 2 + (left ? 0 : ow), pw2 = ow / 2 - 0.004;
        const pv = new THREE.Group(); pv.position.set(hx, t, d / 2 - 0.01);
        B(pv, pw2, fh, 0.018, fr, left ? pw2 / 2 : -pw2 / 2, 0, 0, 0.003);
        B(pv, 0.012, 0.12, 0.018, mat('metal', '#2b2b2b'), left ? pw2 - 0.03 : -pw2 + 0.03, fh / 2, 0.012, 0.003);
        parte(g, pv, { grupo: 'portas', r: [0, left ? -1.7 : 1.7, 0] }); g.add(pv);
      }
      B(g, ow - 0.02, 0.016, d - 0.04, int, -w / 2 + tw + t / 2 + ow / 2, h / 2, 0, 0);
      break;
    }
    case 'mesaToca': {
      const fr = mat('madeira', cor), gm = mat('metal', '#2b2b2b');
      B(g, w, 0.03, d, fr, 0, h - 0.03, 0, 0.004);
      B(g, w, 0.02, d, fr, 0, 0, 0, 0.003);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, 0.03, h - 0.05, 0.03, fr, sx * (w / 2 - 0.015), 0.02, sz * (d / 2 - 0.015), 0.003);
      const lado = (x, z, len, ry) => { const p = new THREE.Group(); p.position.set(x, 0.02, z); p.rotation.y = ry; g.add(p); const n = Math.floor(len / 0.06); for (let i = 1; i < n; i++) B(p, 0.01, h - 0.07, 0.01, gm, -len / 2 + i * len / n, 0, 0, 0); };
      lado(0, -d / 2 + 0.015, w, 0); lado(-w / 2 + 0.015, 0, d, PI / 2); lado(w / 2 - 0.015, 0, d, PI / 2);
      const pv = new THREE.Group(); pv.position.set(-w / 2 + 0.03, 0.02, d / 2 - 0.015);
      const n = Math.floor((w - 0.06) / 0.06); for (let i = 1; i < n; i++) B(pv, 0.01, h - 0.07, 0.01, gm, i * (w - 0.06) / n, 0, 0, 0);
      B(pv, w - 0.06, 0.02, 0.012, gm, (w - 0.06) / 2, h * 0.5, 0, 0);
      parte(g, pv, { grupo: 'portas', r: [0, -1.6, 0] }); g.add(pv);
      almofada(0, 0.02, 0, w - 0.1, d - 0.1, '#7d8461');
      break;
    }
    case 'sanitario': {
      B(g, w, h, d, m, 0, 0, 0, 0.01);
      B(g, w - 0.06, 0.004, d - 0.06, mat('tecido', '#f4f2ee'), 0, h - 0.012, 0, 0);
      const gm = mat('laca', '#cfcfcf');
      for (let i = 0; i < Math.floor(w / 0.04); i++) B(g, 0.01, 0.006, d - 0.05, gm, -w / 2 + 0.03 + i * 0.04, h - 0.006, 0, 0);
      cyl(g, 0.015, 0.02, 0.22, gm, w / 2 - 0.08, h, -d / 2 + 0.08, 10);
      break;
    }
    case 'colchonete': {
      B(g, w, h, d, mat('tecido', cor), 0, 0, 0, Math.min(0.05, h / 2.2));
      B(g, w - 0.06, 0.012, d - 0.06, mat('tecido', '#e8e3da'), 0, h - 0.004, 0, 0.004);
      break;
    }
    case 'brinquedos': {
      const cesta = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w * 0.44, h, 24, 1, true), new THREE.MeshStandardMaterial({ color: cor, roughness: 0.95, side: THREE.DoubleSide })); cesta.scale.z = d / w; cesta.position.y = h / 2; cesta.castShadow = true; g.add(cesta);
      cyl(g, w * 0.44, w * 0.44, 0.015, mat('laca', cor), 0, 0, 0, 20).scale.z = d / w;
      const bolas = ['#d1a54a', '#b46a4c', '#3f5f6b', '#7d8461'];
      for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), mat('laca', bolas[i])); b.position.set((i - 1.5) * 0.05, h - 0.01, (i % 2 - 0.5) * 0.05); g.add(b); }
      const osso = B(g, 0.14, 0.03, 0.03, mat('laca', '#f4f2ee'), 0.04, h, 0.02, 0.012); osso.rotation.z = 0.5;
      break;
    }
    case 'guias': {
      B(g, w, h, d, mad, 0, 0, 0, 0.004);
      for (let i = 0; i < 3; i++) {
        const x = -w / 2 + 0.08 + i * (w - 0.16) / 2;
        tubo(g, 0.006, 0.05, mat('metal', '#2b2b2b'), x, h * 0.75, d / 2 + 0.02, 'z', 6);
        const guia = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.006, 6, 18, PI * 1.6), mat('laca', ['#b46a4c', '#3f5f6b', '#d1a54a'][i])); guia.position.set(x, h * 0.75 - 0.05, d / 2 + 0.03); guia.rotation.z = PI * 1.2; g.add(guia);
      }
      break;
    }
    case 'armarioPet': {
      const fr = frente(cor, 'madeira'), int = mat('laca', '#ece7de'), t = 0.018;
      B(g, w, t, d, fr, 0, h - t, 0, 0.003); B(g, w, t, d, fr, 0, 0, 0, 0.003);
      for (const s of [-1, 1]) B(g, t, h - 2 * t, d, fr, s * (w / 2 - t / 2), t, 0, 0.003);
      B(g, w - 2 * t, h - 2 * t, 0.008, int, 0, t, -d / 2 + 0.004, 0);
      B(g, w - 2 * t, t, d - 0.02, int, 0, h * 0.55, 0, 0);
      // nicho de baixo: porta-ração e tigelas; de cima: guias e brinquedos atrás da porta
      B(g, w * 0.4, h * 0.38, d * 0.6, new THREE.MeshStandardMaterial({ color: '#f4f2ee', transparent: true, opacity: 0.8 }), -w * 0.2, t, 0, 0.02);
      tigela(g, w * 0.22, t, 0.02, 0.07);
      const pv = new THREE.Group(); pv.position.set(-w / 2 + 0.003, h * 0.55 + t, d / 2 - 0.009);
      const ph = h * 0.45 - 2 * t;
      B(pv, w - 0.006, ph, 0.018, fr, (w - 0.006) / 2, 0, 0, 0.003);
      B(pv, 0.012, 0.12, 0.018, mat('metal', '#2b2b2b'), w - 0.04, ph / 2 - 0.06, 0.012, 0.003);
      parte(g, pv, { grupo: 'portas', r: [0, -1.7, 0] }); g.add(pv);
      break;
    }
    default: B(g, w, h, d, m, 0, 0, 0, 0.01);
  }
}

// ---------------------------------------------------------------- serviço
// cfg.k: 'varalTeto' | 'varalParede' | 'varalTorre' | 'tabua' | 'tabuaParede' | 'aspirador' | 'robo' | 'escada'
//        'escadaAberta' | 'vassouras' | 'carrinhoFresta' | 'reciclagem' | 'cestoDuplo' | 'aramada'
export function servQ(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k;
  const met = mat('metal', cor), al = mat('metal', '#c9ccd0'), esc = mat('laca', '#2b2b2b');
  switch (k) {
    case 'varalTeto': {
      // origem embaixo; suportes sobem até o forro
      for (const s of [-1, 1]) { B(g, 0.05, 0.04, d, mat('laca', '#f1efea'), s * (w / 2 - 0.025), h - 0.04, 0, 0.006); B(g, 0.02, h - 0.04, 0.02, mat('laca', '#f1efea'), s * (w / 2 - 0.025), 0, 0, 0.003); B(g, 0.04, 0.025, d, mat('laca', '#f1efea'), s * (w / 2 - 0.025), 0, 0, 0.006); }
      const n = 6;
      for (let i = 0; i < n; i++) tubo(g, 0.009, w, al, 0, 0.012, -d / 2 + 0.03 + i * (d - 0.06) / (n - 1), 'x', 8);
      for (let i = 0; i < 4; i++) B(g, 0.30, 0.45, 0.005, mat('tecido', ROUPA[i]), -w / 2 + 0.25 + i * (w - 0.4) / 3, -0.44, -d / 2 + 0.05 + i * (d - 0.1) / 3, 0.002).castShadow = false;
      break;
    }
    case 'varalParede': {
      for (const s of [-1, 1]) B(g, 0.04, h, 0.03, mat('laca', '#f1efea'), s * (w / 2 - 0.02), 0, -d / 2 + 0.015, 0.006);
      for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const a = B(g, 0.015, 0.015, d / 4 * 1.3, al, s * (w / 2 - 0.02), h * 0.55 + (j % 2 ? 0.05 : -0.05), -d / 2 + d / 8 + j * d / 4, 0.003); a.rotation.x = j % 2 ? 0.4 : -0.4; }
      for (let i = 0; i < 5; i++) tubo(g, 0.008, w - 0.04, al, 0, h * 0.6, -d / 2 + 0.12 + i * (d - 0.14) / 4, 'x', 8);
      for (let i = 0; i < 3; i++) B(g, 0.30, h * 0.55, 0.005, mat('tecido', ROUPA[i + 2]), -w * 0.3 + i * w * 0.3, h * 0.04, -d / 2 + 0.2 + i * 0.12, 0.002).castShadow = false;
      break;
    }
    case 'varalTorre': {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, 0.02, h, 0.02, al, sx * (w / 2 - 0.01), 0, sz * (d / 2 - 0.01), 0.003);
      for (const y of [0.4, 0.9, 1.4].filter((y) => y < h)) for (let i = 0; i < 6; i++) tubo(g, 0.006, w, al, 0, y, -d / 2 + 0.02 + i * (d - 0.04) / 5, 'x', 6);
      for (let i = 0; i < 3; i++) B(g, 0.26, 0.32, 0.004, mat('tecido', ROUPA[i]), -0.1 + i * 0.1, Math.min(h, 1.4) - 0.32, -d / 2 + 0.1 + i * 0.12, 0.002).castShadow = false;
      break;
    }
    case 'tabua': {
      const sh = new THREE.Shape(); sh.moveTo(-w / 2, -d / 2); sh.lineTo(w / 2 - d * 0.6, -d / 2); sh.quadraticCurveTo(w / 2, -d * 0.2, w / 2, 0); sh.quadraticCurveTo(w / 2, d * 0.2, w / 2 - d * 0.6, d / 2); sh.lineTo(-w / 2, d / 2); sh.lineTo(-w / 2, -d / 2);
      const tp = add(g, new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }), mat('tecido', cor), 0, h, 0); tp.rotation.x = PI / 2;
      for (const s of [-1, 1]) { const p = B(g, 0.025, Math.hypot(h, w * 0.4), 0.025, al, 0, 0, 0, 0.004); p.rotation.z = s * Math.atan2(w * 0.4, h); p.position.set(0, h / 2, s * (d / 2 - 0.06)); const grp = new THREE.Group(); g.add(grp); grp.add(p); }
      for (const s of [-1, 1]) B(g, 0.04, 0.02, d - 0.06, esc, s * w * 0.2, 0, 0, 0.004);
      break;
    }
    case 'tabuaParede': {
      const fr = frente(cor, c.paleta);
      B(g, w, h, 0.02, fr, 0, 0, -d / 2 + 0.01, 0.003);
      for (const s of [-1, 1]) B(g, 0.02, h, d, fr, s * (w / 2 - 0.01), 0, 0, 0.003);
      B(g, w, 0.02, d, fr, 0, 0, 0, 0.003); B(g, w, 0.02, d, fr, 0, h - 0.02, 0, 0.003);
      const pv = new THREE.Group(); pv.position.set(0, 0.85, d / 2 - 0.01);
      B(pv, w - 0.06, h - 0.9, 0.025, mat('tecido', '#d8d4cc'), 0, 0, -0.015, 0.006);
      B(pv, w - 0.01, h - 0.88, 0.018, fr, 0, 0, 0.004, 0.003);
      parte(g, pv, { grupo: 'portas', r: [PI / 2, 0, 0] }); g.add(pv);
      B(g, 0.08, 0.1, 0.06, mat('laca', '#3f5f6b'), 0, 0.35, 0, 0.01);
      break;
    }
    case 'aspirador': {
      B(g, w, 0.04, d * 0.6, esc, 0, 0, -d * 0.2, 0.01);
      B(g, 0.06, h - 0.1, 0.04, esc, 0, 0.04, -d / 2 + 0.04, 0.004);
      const corpo = cyl(g, 0.05, 0.05, 0.3, mat('laca', cor), 0, h * 0.45, -d / 2 + 0.1, 16); corpo.rotation.x = 0.1;
      tubo(g, 0.014, 0.75, al, 0, 0.42, -d / 2 + 0.06 + 0.06, 'y');
      B(g, 0.26, 0.05, 0.08, mat('laca', cor), 0, 0.04, d * 0.15, 0.015);
      break;
    }
    case 'robo': {
      cyl(g, w / 2, w / 2, h, mat('laca', cor), 0, 0, 0, 36);
      cyl(g, w * 0.12, w * 0.12, 0.012, mat('laca', '#9a9a9a'), 0, h, -w * 0.15, 20);
      B(g, w * 0.6, 0.01, 0.02, esc, 0, h * 0.5, w / 2 - 0.02, 0.003);
      break;
    }
    case 'escada': {
      const q = new THREE.Group(); q.rotation.x = -Math.atan2(d - 0.04, h); q.position.z = d / 2 - 0.03; g.add(q);
      for (const s of [-1, 1]) B(q, 0.03, h, 0.06, al, s * (w / 2 - 0.015), 0, 0, 0.004);
      for (let i = 0; i < 3; i++) B(q, w - 0.04, 0.03, 0.12, al, 0, 0.25 + i * 0.25, 0.05, 0.004);
      break;
    }
    case 'escadaAberta': {
      const ang = Math.atan2(d * 0.5, h);
      for (const sz of [-1, 1]) { const q = new THREE.Group(); g.add(q); q.rotation.x = -sz * ang; q.position.z = sz * (d / 2 - 0.03); for (const s of [-1, 1]) B(q, 0.03, h / Math.cos(ang), 0.05, al, s * (w / 2 - 0.015), 0, 0, 0.004); }
      for (let i = 0; i < 3; i++) { const y = 0.25 + i * 0.26, dd = (d - 0.1) * (1 - y / h); B(g, w - 0.06, 0.025, Math.max(0.12, dd * 0.6), al, 0, y, d * 0.12 * (1 - y / h), 0.004); }
      B(g, w - 0.02, 0.04, 0.24, mat('laca', cor), 0, h - 0.04, 0, 0.01);
      break;
    }
    case 'vassouras': {
      B(g, w, 0.05, 0.03, mat('laca', cor), 0, h - 0.12, -d / 2 + 0.015, 0.006);
      const cs = ['#3f5f6b', '#b46a4c', '#7d8461', '#d1a54a'];
      const n = Math.max(2, Math.floor(w / 0.12)), cab = Math.min(0.22, w / 2 - 0.02);
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + cab / 2 + i * (w - cab) / Math.max(1, n - 1);
        cyl(g, 0.011, 0.011, h - 0.2, mat('laca', cs[i % 4]), x, 0.12, -d / 2 + 0.045, 8);
        if (i % 2 === 0) B(g, cab, 0.08, 0.05, mat('laca', cs[(i + 1) % 4]), x, 0.04, -d / 2 + 0.045, 0.01); else B(g, cab, 0.04, 0.03, esc, x, 0.08, -d / 2 + 0.045, 0.005);
      }
      break;
    }
    case 'carrinhoFresta': {
      const n = 4;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, 0.012, h - 0.04, 0.012, mat('laca', cor), sx * (w / 2 - 0.006), 0.04, sz * (d / 2 - 0.006), 0);
      for (let i = 0; i < n; i++) {
        const y = 0.06 + i * (h - 0.1) / (n - 1);
        B(g, w, 0.01, d, mat('laca', cor), 0, y, 0, 0.002);
        for (const s of [-1, 1]) B(g, w, 0.03, 0.006, mat('laca', cor), 0, y, s * (d / 2 - 0.003), 0);
        if (i < n - 1) for (let p = 0; p < 3; p++) cyl(g, 0.035, 0.035, 0.15 - p * 0.02, mat('laca', ROUPA[(p + i) % 6]), 0, y + 0.01, -d / 2 + 0.08 + p * 0.13, 12);
      }
      for (const sz of [-1, 1]) cyl(g, 0.02, 0.02, 0.02, esc, 0, 0, sz * (d / 2 - 0.04), 8).rotation.z = PI / 2;
      break;
    }
    case 'reciclagem': {
      const cs = ['#2f6fb2', '#c0392b', '#d1a54a', '#3e8e41'], n = c.cfg?.n || 3, bw = (w - 0.02) / n;
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + 0.01 + bw * (i + 0.5);
        B(g, bw - 0.02, h - 0.05, d, mat('laca', '#e6e6e6'), x, 0, 0, 0.02);
        B(g, bw - 0.015, 0.05, d + 0.01, mat('laca', cs[i % 4]), x, h - 0.05, 0, 0.015);
      }
      break;
    }
    case 'cestoDuplo': {
      const f = mat('tecido', cor);
      for (const s of [-1, 1]) for (const z of [-1, 1]) B(g, w / 2 - 0.01, h - 0.04, 0.01, f, s * w / 4, 0.02, z * (d / 2 - 0.005), 0.002);
      for (const s of [-1, 0, 1]) B(g, 0.01, h - 0.04, d, f, s * (w / 2 - 0.005), 0.02, 0, 0.002);
      B(g, w, 0.02, d, f, 0, 0.02, 0, 0.002);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.008, 0.008, 0.02, met, sx * (w / 2 - 0.02), 0, sz * (d / 2 - 0.02), 6);
      B(g, w * 0.3, 0.12, d * 0.6, mat('tecido', '#3f5f6b'), -w * 0.25, h - 0.2, 0, 0.03);
      break;
    }
    case 'aramada': {
      for (let i = 0; i < Math.floor(w / 0.025); i++) B(g, 0.004, 0.004, d, al, -w / 2 + 0.012 + i * 0.025, h - 0.004, 0, 0);
      for (const z of [-d / 2 + 0.005, d / 2 - 0.005]) tubo(g, 0.004, w, al, 0, h - 0.002, z, 'x', 6);
      for (const s of [-1, 1]) B(g, 0.012, 0.03, d * 0.7, al, s * (w / 2 - 0.08), h - 0.034, -d * 0.15, 0.002);
      for (let i = 0; i < 3; i++) cyl(g, 0.045, 0.04, 0.2, mat('laca', ['#f4f4f4', '#3f5f6b', '#d1a54a'][i]), -w * 0.3 + i * w * 0.25, h, 0, 14);
      break;
    }
    default: B(g, w, h, d, met, 0, 0, 0, 0.01);
  }
}

// ---------------------------------------------------------------- banheiro
// cfg.k: 'nichoBox' | 'escadaToalha' | 'lixeiraPedal' | 'barra' | 'bancoBanho' | 'bandeja'
export function banhoQ(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k, inox = mat('inox');
  switch (k) {
    case 'nichoBox': {
      const m = mat('laca', cor), t = 0.015;
      B(g, w, t, d, m, 0, 0, 0, 0.002); B(g, w, t, d, m, 0, h - t, 0, 0.002);
      for (const s of [-1, 1]) B(g, t, h, d, m, s * (w / 2 - t / 2), 0, 0, 0.002);
      B(g, w, h, 0.006, mat('laca', '#cfc9bd'), 0, 0, -d / 2 + 0.003, 0);
      B(g, w - 0.03, 0.01, d - 0.01, m, 0, h * 0.5, 0, 0.002);
      for (let i = 0; i < 3; i++) cyl(g, 0.028, 0.028, 0.15 - i * 0.02, mat('laca', ['#f4f4f4', '#7d8461', '#3f5f6b'][i]), -w * 0.3 + i * w * 0.2, t, 0, 12);
      cyl(g, 0.035, 0.035, 0.09, mat('laca', '#e8e3da'), w * 0.2, h * 0.5 + 0.01, 0, 12);
      break;
    }
    case 'escadaToalha': {
      const q = new THREE.Group(); q.rotation.x = -Math.atan2(d - 0.05, h); q.position.z = d / 2 - 0.03; g.add(q);
      const mm = mat('madeira', cor);
      for (const s of [-1, 1]) B(q, 0.035, h, 0.025, mm, s * (w / 2 - 0.018), 0, 0, 0.004);
      for (let i = 0; i < 5; i++) tubo(q, 0.012, w - 0.03, mm, 0, 0.25 + i * (h - 0.4) / 4, 0, 'x', 8);
      for (let i = 0; i < 3; i++) B(q, w - 0.12, 0.45, 0.025, mat('tecido', ['#e8e3da', '#7d8461', '#c9bfae'][i]), 0, 0.25 + (i + 1) * (h - 0.4) / 4 - 0.45, 0.02, 0.008);
      break;
    }
    case 'lixeiraPedal': {
      cyl(g, w / 2, w / 2 * 0.95, h - 0.02, inox, 0, 0, 0, 24);
      cyl(g, w / 2 + 0.003, w / 2 + 0.003, 0.025, inox, 0, h - 0.025, 0, 24);
      B(g, 0.08, 0.012, 0.05, mat('laca', '#2b2b2b'), 0, 0.01, w / 2 + 0.02, 0.003);
      break;
    }
    case 'barra': {
      const m = mat('metal', cor);
      tubo(g, 0.016, w - 0.08, m, 0, h / 2, d / 2 - 0.02, 'x', 12);
      for (const s of [-1, 1]) { cyl(g, 0.035, 0.035, 0.01, m, s * (w / 2 - 0.035), h / 2, -d / 2 + 0.005, 16).rotation.x = PI / 2; tubo(g, 0.014, d - 0.03, m, s * (w / 2 - 0.035), h / 2, 0.0, 'z', 10); }
      break;
    }
    case 'bancoBanho': {
      B(g, w, 0.12, 0.03, mat('metal', '#b9bcc0'), 0, h - 0.2, -d / 2 + 0.015, 0.004);
      const as = new THREE.Group(); as.position.set(0, h - 0.04, -d / 2 + 0.03);
      B(as, w - 0.02, 0.04, d - 0.04, mat('laca', cor), 0, 0, (d - 0.04) / 2, 0.01);
      for (let i = 0; i < 6; i++) B(as, 0.012, 0.002, d - 0.08, mat('laca', '#cfcfcf'), -w / 2 + 0.06 + i * (w - 0.12) / 5, 0.04, (d - 0.04) / 2, 0);
      g.add(as);
      for (const s of [-1, 1]) { const p = B(g, 0.025, h - 0.06, 0.025, mat('metal', '#b9bcc0'), s * (w / 2 - 0.04), 0, d / 2 - 0.06, 0.004); void p; }
      break;
    }
    case 'bandeja': {
      B(g, w, 0.015, d, mat('laca', cor), 0, 0, 0, 0.005);
      cyl(g, 0.03, 0.03, 0.15, mat('laca', '#f4f4f4'), -w * 0.3, 0.015, 0, 12);
      cyl(g, 0.025, 0.025, 0.1, mat('vidro'), 0, 0.015, 0, 12).castShadow = false;
      for (let i = 0; i < 2; i++) cyl(g, 0.004, 0.004, 0.17, mat('laca', ['#3f5f6b', '#b46a4c'][i]), -0.006 + i * 0.012, 0.03, 0, 6).rotation.z = (i - 0.5) * 0.2;
      B(g, 0.08, 0.025, 0.05, mat('ceramica'), w * 0.3, 0.015, 0, 0.012);
      break;
    }
    default: B(g, w, h, d, mat('laca', cor), 0, 0, 0, 0.01);
  }
}

// ---------------------------------------------------------------- mapa
export const extraCasa = {
  camaQ, camaParede, camaLoft, cabeceiraQ, penteadeira, closetQ, orgQ, espelhoQ, persianaQ,
  climaQ, petQ, servQ, banhoQ,
};
