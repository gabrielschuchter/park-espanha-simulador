// Modelos 3D dos itens de src/data/catalogo-lar.js: eletrodomésticos, eletroportáteis, mesas, cadeiras e poltronas,
// luminárias (lustres, pendentes, plafons, arandelas, abajures, LED, spots e trilhos), lazer, exercício e bebê.
// Convenção dos demais construtores: origem no centro da projeção no piso, x = largura, z = profundidade
// (frente em +z), y = altura, metros. Cada modelo cabe na caixa L × P × A do item. Item de teto encosta o topo em y = h;
// item de parede encosta o fundo em z = -d/2. O que abre (portas, tampas, mesa que estende, tela que desce,
// esteira que desdobra) entra com `parte` no grupo 'portas'; pessoas sentadas no grupo 'pes'.
// As partes que brilham usam um único lampMat por peça, que acende e apaga com a luz do cômodo.
import { THREE, mat, add, B, cyl, parte, lampMat } from './helpers3d.js';
import { pessoaSentada } from './mobiliario.js';

const PI = Math.PI;
const CLAROS = ['#f1efea', '#ffffff', '#f4f4f4', '#e9e9e9', '#f4f2ee', '#ece8e1'];
const ehMadeira = (c) => c && !CLAROS.includes(c) && !['#2b2b2b', '#18181b', '#1c1c1c', '#2f2e2c'].includes(c);

// ---------------------------------------------------------------- materiais próprios (cache)
const cache = new Map();
const m1 = (k, fn) => { if (!cache.has(k)) cache.set(k, fn()); return cache.get(k); };
const matMarmore = (cor = '#ece8e1') => m1('marm' + cor, () => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.18, metalness: 0.02 }));
const matVidroCor = (cor, op = 0.35) => m1('vc' + cor + op, () => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.08, transparent: true, opacity: op, depthWrite: false }));
const matAcrilico = () => m1('acr', () => new THREE.MeshPhysicalMaterial({ color: '#e8f2f6', roughness: 0.04, transparent: true, opacity: 0.32, depthWrite: false }));
const matPalha = (cor) => m1('palha' + cor, () => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.95, side: THREE.DoubleSide }));
const matDuplo = (kind, cor) => m1('dd' + kind + cor, () => { const m = mat(kind, cor).clone(); m.side = THREE.DoubleSide; return m; });
const matNeon = (cor) => m1('neon' + cor, () => new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 1.6, roughness: 0.4 }));
const matTelaLig = () => m1('telaLig', () => new THREE.MeshStandardMaterial({ color: '#16202c', emissive: '#2a4a74', emissiveIntensity: 0.35, roughness: 0.2 }));
const borracha = () => mat('laca', '#1a1a1c');
const corpo = (cor) => mat(ehMadeira(cor) ? 'madeira' : 'laca', cor);

// ---------------------------------------------------------------- utilidades geométricas
function esfera(g, r, m, x, y, z, sx = 1, sy = 1, sz = 1, seg = 16) {
  const s = add(g, new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.6)), m, x, y, z);
  s.scale.set(sx, sy, sz); return s;
}
function aro(g, R, r, m, x, y, z, rx = PI / 2, seg = 32) {
  const t = add(g, new THREE.TorusGeometry(R, r, 6, seg), m, x, y, z); t.rotation.x = rx; return t;
}
// haste (cilindro) entre dois pontos
function haste(g, a, b, r, m, seg = 8) {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), dir = Bv.clone().sub(A), L = dir.length();
  const mesh = add(g, new THREE.CylinderGeometry(r, r, L, seg), m, 0, 0, 0);
  mesh.position.copy(A).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}
// sólido de perfil em planta (pts = [x, z]) extrudado de y0 até y0 + h
function prisma(g, pts, y0, h, m) {
  const s = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  const mesh = add(g, new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }), m, 0, y0, 0);
  mesh.rotation.x = -PI / 2; return mesh;
}
// sólido de revolução: pts = [raio, y]
function torno(g, pts, m, x = 0, y = 0, z = 0, seg = 32) {
  return add(g, new THREE.LatheGeometry(pts.map(([r, yy]) => new THREE.Vector2(Math.max(0.0005, r), yy)), seg), m, x, y, z);
}
// grupo-eixo (dobradiça ou trilho) já preso ao grupo do móvel
function eixo(g, x, y, z) { const p = new THREE.Group(); p.position.set(x, y, z); g.add(p); return p; }
// cilindro deitado ao longo de x, com o centro em (x, yc, z)
function cilX(g, r, len, m, x, yc, z, seg = 12) { const c = add(g, new THREE.CylinderGeometry(r, r, len, seg), m, x, yc, z); c.rotation.z = PI / 2; return c; }
// muitas cópias da mesma geometria numa chamada de desenho
function lote(g, geo, m, pos) {
  if (!pos.length) return null;
  const im = new THREE.InstancedMesh(geo, m, pos.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  pos.forEach((p, i) => { e.set(p.rx || 0, p.ry || 0, p.rz || 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(p.s || 1, p.sy || p.s || 1, p.s || 1)); im.setMatrixAt(i, m4); });
  im.castShadow = true; g.add(im); return im;
}
// rodapé de teto: canopla (base presa no forro) e cabo até yb
function canopla(g, h, yb, m, r = 0.055) {
  cyl(g, r, r * 0.85, 0.025, m, 0, h - 0.025, 0, 20);
  if (h - 0.025 > yb) cyl(g, 0.0035, 0.0035, h - 0.025 - yb, mat('laca', '#1c1c1c'), 0, yb, 0, 6).castShadow = false;
}
const lampada = (g, lm, x, y, z, r = 0.03) => esfera(g, r, lm, x, y, z, 1, 1.15, 1, 12);

// ================================================================== refrigeração
function lrRefrig(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k;
  const m = mat('laca', cor), inox = mat('inox'), int = mat('laca', '#eceef0');
  if (k === 'bebedouro') {
    B(g, w, h * 0.62, d, m, 0, 0, 0, 0.02);
    B(g, w * 0.7, 0.10, 0.04, mat('laca', '#cfd3d6'), 0, h * 0.38, d / 2 - 0.02, 0.01);
    for (const s of [-1, 1]) B(g, 0.025, 0.05, 0.04, mat('laca', s < 0 ? '#3d7bd6' : '#d64a3d'), s * 0.05, h * 0.47, d / 2 - 0.025, 0.006);
    const rg = Math.min(w, d) * 0.45;
    torno(g, [[0.02, 0], [rg, 0.02], [rg, h * 0.3], [rg * 0.92, h * 0.34], [0.03, h * 0.37], [0.025, h * 0.38]], matVidroCor('#7fb9e6', 0.45), 0, h * 0.62, 0, 24);
    return;
  }
  const retro = k === 'retro', t = 0.03, dc = d - 0.05, pe = retro ? 0.10 : 0.02;
  if (retro) for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.012, 0.009, pe, inox, sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.08), 8);
  // carcaça oca
  for (const s of [-1, 1]) B(g, t, h - pe, dc, m, s * (w / 2 - t / 2), pe, -d / 2 + dc / 2, retro ? 0.012 : 0.006);
  B(g, w - 2 * t, t, dc, m, 0, h - t, -d / 2 + dc / 2, retro ? 0.012 : 0); B(g, w - 2 * t, t, dc, m, 0, pe, -d / 2 + dc / 2, 0);
  B(g, w - 2 * t, h - pe - 2 * t, 0.02, k === 'retro' ? int : mat('laca', '#1d1f22'), 0, pe + t, -d / 2 + 0.01, 0);
  const ih = h - pe - 2 * t, y0 = pe + t;
  if (k === 'adega') {
    const pos = [];
    for (let r = 0; r < 6; r++) for (let i = 0; i < 5; i++) pos.push({ x: -w / 2 + t + 0.035 + i * ((w - 2 * t - 0.07) / 4), y: y0 + 0.05 + r * (ih - 0.08) / 5.4, z: 0, rx: PI / 2 });
    lote(g, new THREE.CylinderGeometry(0.036, 0.036, dc * 0.8, 10), mat('laca', '#3a1e22'), pos);
  } else if (k === 'vidro') {
    const pos = [];
    for (let r = 0; r < 4; r++) {
      B(g, w - 2 * t - 0.01, 0.008, dc - 0.06, mat('metal', '#777'), 0, y0 + r * ih / 4, -0.02, 0.002).castShadow = false;
      for (let i = 0; i < 6; i++) pos.push({ x: -w / 2 + t + 0.04 + i * ((w - 2 * t - 0.08) / 5), y: y0 + r * ih / 4 + 0.07, z: -0.04 + (i % 2) * 0.08 });
    }
    lote(g, new THREE.CylinderGeometry(0.028, 0.03, 0.13, 10), mat('laca', '#c9a05a'), pos);
  } else {
    B(g, w - 2 * t - 0.04, 0.008, dc - 0.08, mat('vidro'), 0, y0 + ih * 0.5, -0.02, 0.002).castShadow = false;
    B(g, 0.10, 0.18, 0.08, mat('laca', '#b46a4c'), -w * 0.18, y0 + ih * 0.5 + 0.01, -0.06, 0.01);
  }
  // porta (dobradiça à direita)
  const pv = eixo(g, w / 2, pe, d / 2 - 0.022);
  const ph = h - pe - 0.004;
  if (k === 'retro') {
    B(pv, w - 0.004, ph, 0.045, m, -w / 2, 0, 0, 0.03);
    B(pv, 0.03, 0.18, 0.04, inox, -w + 0.06, ph * 0.55, 0.035, 0.01);
    B(pv, w * 0.5, 0.03, 0.006, inox, -w / 2, ph * 0.85, 0.024, 0.004);
  } else {
    const fr = mat('laca', '#18181b'), fw = 0.045;
    B(pv, w - 0.004, fw, 0.045, fr, -w / 2, 0, 0, 0.006); B(pv, w - 0.004, fw, 0.045, fr, -w / 2, ph - fw, 0, 0.006);
    for (const x of [-fw / 2, -w + fw / 2]) B(pv, fw, ph, 0.045, fr, x, 0, 0, 0.006);
    B(pv, w - 2 * fw, ph - 2 * fw, 0.012, matVidroCor('#5a6b72', 0.3), -w / 2, fw, 0, 0.002).castShadow = false;
    B(pv, 0.02, ph * 0.45, 0.03, inox, -w + 0.07, ph * 0.3, 0.035, 0.008);
  }
  parte(g, pv, { grupo: 'portas', r: [0, 1.9, 0] });
}

// ================================================================== fogões de 5 e 6 bocas
function lrFogao(g, it, c) {
  const { w, d, h, cor } = it, cfg = c.cfg || {}, emb = !!cfg.embutir, n = cfg.bocas || 6;
  const m = mat('laca', cor), preto = mat('laca', '#141414'), inox = mat('inox');
  const pe = emb ? 0.02 : 0.08, t = 0.02;
  if (!emb) for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, 0.05, pe, 0.05, mat('laca', '#333'), sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.07), 0.004);
  else B(g, w - 0.04, pe, d - 0.04, preto, 0, 0, 0, 0);
  for (const s of [-1, 1]) B(g, t, h - pe - 0.03, d, m, s * (w / 2 - t / 2), pe, 0, 0.004);
  B(g, w - 2 * t, h - pe - 0.03, 0.02, m, 0, pe, -d / 2 + 0.01, 0); B(g, w - 2 * t, t, d, m, 0, pe, 0, 0);
  B(g, w - 2 * t - 0.02, h - pe - 0.2, d - 0.12, mat('laca', '#1a1a1c'), 0, pe + 0.03, -0.04, 0);
  B(g, w - 0.02, 0.12, 0.03, m, 0, h - 0.15, d / 2 - 0.015, 0.004);
  B(g, w, 0.03, d, emb ? mat('laca', '#101114') : inox, 0, h - 0.03, 0, 0.004);
  const cols = n >= 6 ? 3 : 3, rows = 2;
  let k = 0;
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols && k < n; i++, k++) {
    const x = (i - (cols - 1) / 2) * (w / cols) * 0.95, z = (r - 0.5) * d * 0.42, rr = n === 5 && k === 1 ? 0.06 : 0.045;
    cyl(g, rr, rr, 0.012, preto, x, h - 0.012, z, 16); cyl(g, rr * 0.5, rr * 0.5, 0.018, mat('metal', '#3a3a3a'), x, h - 0.012, z, 12);
    if (!emb) { B(g, w / cols * 0.9, 0.012, 0.012, preto, x, h - 0.002, z, 0.002); B(g, 0.012, 0.012, d * 0.38, preto, x, h - 0.002, z, 0.002); }
  }
  if (n === 5) { cyl(g, 0.045, 0.045, 0.012, preto, 0, h - 0.012, 0, 16); }
  for (let i = 0; i < n; i++) cyl(g, 0.016, 0.016, 0.02, inox, -w / 2 + 0.07 + i * ((w - 0.14) / Math.max(1, n - 1)), h - 0.09, d / 2 + 0.002, 10).rotation.x = PI / 2;
  // porta do forno (dobradiça embaixo)
  const pv = eixo(g, 0, pe + 0.03, d / 2 - 0.03), ph = h - pe - 0.21;
  B(pv, w - 0.03, ph, 0.025, m, 0, 0, 0, 0.006);
  B(pv, w * 0.7, ph * 0.55, 0.006, mat('tela'), 0, ph * 0.22, 0.013, 0.002);
  B(pv, w * 0.7, 0.02, 0.025, inox, 0, ph - 0.05, 0.022, 0.006);
  parte(g, pv, { grupo: 'portas', r: [1.45, 0, 0] });
}

// ================================================================== outros grandes
function lrEletroG(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k, m = mat('laca', cor), inox = mat('inox');
  if (k === 'coifaTeto') {
    B(g, w, h - 0.02, d, inox, 0, 0, 0, 0.01);
    B(g, w + 0.0, 0.02, d, mat('laca', '#f4f2ee'), 0, h - 0.02, 0, 0);
    B(g, w - 0.06, 0.006, d - 0.06, mat('metal', '#8d9196'), 0, -0.002, 0, 0.002);
    const lm = lampMat(g); for (const s of [-1, 1]) cyl(g, 0.025, 0.025, 0.004, lm, s * w * 0.3, -0.004, 0, 14);
  } else if (k === 'bafo') {
    const r = Math.min(w, d) / 2 - 0.02, yc = h - r - 0.02;
    for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + PI / 6; haste(g, [Math.cos(a) * r * 0.45, yc - r * 0.5, Math.sin(a) * r * 0.45], [Math.cos(a) * (w / 2 - 0.04), 0.01, Math.sin(a) * (d / 2 - 0.04)], 0.012, m); }
    B(g, 0.06, 0.14, 0.04, mat('laca', '#333'), 0, yc - r * 0.15, r + 0.02, 0.01).castShadow = false;
    add(g, new THREE.SphereGeometry(r, 24, 12, 0, PI * 2, PI / 2, PI / 2), matDuplo('laca', cor), 0, yc, 0);
    aro(g, r * 0.6, 0.006, mat('metal', '#777'), 0, yc - r * 0.82, 0);
    const pv = eixo(g, 0, yc, -r);
    add(pv, new THREE.SphereGeometry(r, 24, 10, 0, PI * 2, 0, PI / 2), matDuplo('laca', cor), 0, 0, r);
    B(pv, 0.1, 0.03, 0.03, mat('madeira', '#6e4a31'), 0, r + 0.005, r, 0.008);
    parte(g, pv, { grupo: 'portas', r: [-1.6, 0, 0] });
  } else if (k === 'boiler') {
    const r = Math.min(w, d) / 2 - 0.005;
    cyl(g, r, r, h - 0.06, m, 0, 0.03, -d / 2 + r + 0.005, 28);
    torno(g, [[0.001, 0], [r * 0.7, 0.005], [r, 0.03]], m, 0, h - 0.03, -d / 2 + r + 0.005, 28);
    torno(g, [[r, 0], [r * 0.7, 0.025], [0.001, 0.03]], m, 0, 0, -d / 2 + r + 0.005, 28).rotation.x = 0;
    for (const s of [-1, 1]) cyl(g, 0.012, 0.012, 0.06, mat('metal', '#b87333'), s * 0.08, -0.0, -d / 2 + r, 8);
    B(g, 0.08, 0.05, 0.015, mat('tela'), 0, h * 0.5, -d / 2 + 2 * r - 0.003, 0.004);
  } else if (k === 'passagem') {
    B(g, w, h, d, m, 0, 0, 0, 0.02);
    B(g, w * 0.6, 0.05, 0.006, mat('tela'), 0, h * 0.62, d / 2, 0.004);
    cyl(g, 0.018, 0.018, 0.01, inox, 0, h * 0.35, d / 2, 12).rotation.x = PI / 2;
  } else if (k === 'centrifuga') {
    B(g, w, h - 0.02, d, m, 0, 0, 0, 0.04);
    B(g, w * 0.7, 0.05, 0.01, mat('laca', '#cfd3d6'), 0, h - 0.12, d / 2, 0.004);
    const pv = eixo(g, 0, h - 0.02, -d / 2 + 0.03);
    cyl(pv, w * 0.42, w * 0.42, 0.02, mat('laca', '#dfe3e6'), 0, 0, d / 2 - 0.03, 24);
    parte(g, pv, { grupo: 'portas', r: [-1.5, 0, 0] });
  } else B(g, w, h, d, m, 0, 0, 0, 0.01);
}

// ================================================================== eletroportáteis
function lrPeq(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k;
  const m = mat('laca', cor), inox = mat('inox'), preto = mat('laca', '#18181b'), vidro = mat('vidro');
  const tampa = (y, hh, ww = w, dd = d, ang = -1.3, r = 0.03) => {
    const pv = eixo(g, 0, y, -dd / 2 + 0.01);
    B(pv, ww, hh, dd - 0.01, m, 0, 0, dd / 2 - 0.005, r);
    parte(g, pv, { grupo: 'portas', r: [ang, 0, 0] }); return pv;
  };
  const portaFrente = (y0, ph, pw, x = 0, cor2 = null) => {
    const pv = eixo(g, x, y0, d / 2 - 0.006);
    B(pv, pw, ph, 0.012, cor2 ? mat('laca', cor2) : mat('tela'), 0, 0, 0, 0.004);
    B(pv, pw * 0.6, 0.014, 0.02, inox, 0, ph - 0.03, 0.012, 0.004);
    parte(g, pv, { grupo: 'portas', r: [1.45, 0, 0] });
  };
  switch (k) {
    case 'mixer':
      cyl(g, w * 0.42, w * 0.42, 0.012, preto, 0, 0, 0, 16);
      cyl(g, w * 0.38, w * 0.32, h * 0.42, vidro, 0, 0.012, 0, 16).castShadow = false;
      cyl(g, 0.012, 0.012, h * 0.3, inox, 0, h * 0.2, 0, 8);
      cyl(g, 0.026, 0.03, h * 0.5, m, 0, h * 0.5, 0, 14);
      break;
    case 'batedeiraMao':
      torno(g, [[0.001, 0], [w * 0.22, 0.005], [w * 0.38, h * 0.32], [w * 0.4, h * 0.34]], matDuplo('laca', '#f4f2ee'), 0, 0, d * 0.1, 24);
      B(g, w * 0.55, h * 0.22, d * 0.4, m, 0, h * 0.72, -d * 0.1, 0.03);
      B(g, w * 0.14, h * 0.2, d * 0.14, m, w * 0.1, h * 0.8, -d * 0.32, 0.02);
      for (const s of [-1, 1]) cyl(g, 0.006, 0.006, h * 0.4, inox, s * 0.02, h * 0.36, d * 0.05, 6);
      break;
    case 'espremedor':
      cyl(g, w / 2, w * 0.45, h * 0.45, m, 0, 0, 0, 20);
      cyl(g, w * 0.46, w * 0.4, h * 0.2, vidro, 0, h * 0.45, 0, 20).castShadow = false;
      torno(g, [[0.04, 0], [0.03, 0.05], [0.004, h * 0.3]], m, 0, h * 0.62, 0, 12);
      break;
    case 'centrifSuco':
      B(g, w, h * 0.45, d * 0.7, m, 0, 0, -d * 0.15, 0.03);
      cyl(g, w * 0.4, w * 0.42, h * 0.3, vidro, 0, h * 0.45, -d * 0.15, 20).castShadow = false;
      cyl(g, 0.035, 0.035, h * 0.25, preto, 0, h * 0.75, -d * 0.15, 14);
      cyl(g, w * 0.2, w * 0.2, h * 0.3, vidro, w * 0.05, 0, d * 0.32, 14).castShadow = false;
      break;
    case 'blender':
      B(g, w * 0.9, h * 0.25, d * 0.9, m, 0, 0, 0, 0.03);
      torno(g, [[w * 0.3, 0], [w * 0.4, h * 0.5], [w * 0.44, h * 0.68]], matVidroCor('#dfe9ef', 0.3), 0, h * 0.25, 0, 4);
      B(g, w * 0.62, 0.02, d * 0.62, preto, 0, h - 0.02, 0, 0.01);
      break;
    case 'maqPao':
      B(g, w, h * 0.72, d, m, 0, 0, 0, 0.04);
      B(g, w * 0.5, 0.06, 0.01, mat('tela'), 0, h * 0.5, d / 2, 0.004);
      tampa(h * 0.72, h * 0.28 - 0.002, w, d, -1.4, 0.05);
      break;
    case 'sorveteira':
      cyl(g, w / 2, w / 2, h * 0.75, m, 0, 0, 0, 22);
      cyl(g, w * 0.4, w * 0.4, h * 0.25, preto, 0, h * 0.75, 0, 18);
      break;
    case 'fritadeira':
      B(g, w, h * 0.78, d, inox, 0, 0, 0, 0.02);
      for (const s of [-1, 1]) B(g, 0.03, 0.03, 0.08, preto, s * (w / 2 - 0.01), h * 0.55, 0, 0.01);
      tampa(h * 0.78, h * 0.22 - 0.002, w, d, -1.3, 0.02);
      break;
    case 'pipoqueira':
      B(g, w, h * 0.3, d, m, 0, 0, 0, 0.03);
      cyl(g, w * 0.4, w * 0.36, h * 0.6, matVidroCor('#f5f1e6', 0.4), 0, h * 0.3, 0, 18).castShadow = false;
      cyl(g, w * 0.42, w * 0.42, h * 0.1, m, 0, h * 0.9, 0, 18);
      break;
    case 'grill': case 'waffle':
      B(g, w * 0.92, h * 0.48, d - 0.06, m, 0, 0, -0.03, 0.03);
      B(g, 0.08, 0.025, 0.06, preto, 0, h * 0.4, d / 2 - 0.03, 0.01);
      tampa(h * 0.5, h * 0.48, w * 0.92, d - 0.06, -1.5, 0.03);
      break;
    case 'churrasqueira':
      B(g, w, h * 0.5, d, m, 0, 0, 0, 0.02);
      for (let i = 0; i < 9; i++) B(g, 0.006, 0.006, d * 0.8, inox, -w * 0.4 + i * w * 0.1, h * 0.5, 0, 0.002);
      for (const s of [-1, 1]) B(g, 0.03, h * 0.5, 0.05, preto, s * (w / 2 - 0.02), h * 0.5, 0, 0.01);
      break;
    case 'forno': case 'pizza':
      B(g, w, h, d, m, 0, 0, 0, 0.015);
      B(g, w * 0.66, h * 0.72, d - 0.04, mat('laca', '#1a1a1c'), -w * 0.14, h * 0.12, 0.0, 0.004);
      for (let i = 0; i < 3; i++) cyl(g, 0.016, 0.016, 0.014, inox, w * 0.37, h * (0.75 - i * 0.22), d / 2 + 0.006, 10).rotation.x = PI / 2;
      portaFrente(h * 0.1, h * 0.76, w * 0.68, -w * 0.14);
      break;
    case 'fogareiro':
      B(g, w, h * 0.7, d, m, 0, 0, 0, 0.01);
      for (const s of [-1, 1]) { cyl(g, 0.085, 0.085, h * 0.3, mat('metal', '#3a3a3a'), s * w * 0.24, h * 0.7, -0.02, 18); aro(g, 0.06, 0.006, mat('metal', '#777'), s * w * 0.24, h * 0.98, -0.02); }
      for (const s of [-1, 1]) cyl(g, 0.012, 0.012, 0.012, inox, s * 0.04, h * 0.35, d / 2, 8).rotation.x = PI / 2;
      break;
    case 'moedor':
      B(g, w, h * 0.45, d * 0.7, m, 0, 0, -d * 0.15, 0.02);
      cyl(g, w * 0.38, w * 0.3, h * 0.55, matVidroCor('#6e4a31', 0.55), 0, h * 0.45, -d * 0.15, 16).castShadow = false;
      cyl(g, w * 0.3, w * 0.3, h * 0.12, vidro, 0, 0, d * 0.3, 14).castShadow = false;
      break;
    case 'balanca':
      B(g, w, h, d, inox, 0, 0, 0, 0.012);
      B(g, w * 0.3, 0.004, 0.04, mat('tela'), 0, h, d * 0.36, 0.002);
      break;
    case 'seladora':
      B(g, w, h * 0.55, d, m, 0, 0, 0, 0.02);
      tampa(h * 0.55, h * 0.45 - 0.002, w, d, -1.2, 0.02);
      break;
    case 'chopeira':
      B(g, w, h * 0.12, d, inox, 0, 0, 0, 0.01);
      cyl(g, w * 0.42, w * 0.42, h * 0.7, mat('metal', '#9ea3a8'), 0, h * 0.12, -d * 0.12, 22);
      B(g, 0.06, h * 0.25, 0.06, inox, 0, h * 0.75, d * 0.2, 0.01);
      cyl(g, 0.012, 0.012, 0.05, preto, 0, h * 0.88, d * 0.2, 8);
      break;
    case 'gelo':
      B(g, w, h, d, m, 0, 0, 0, 0.02);
      B(g, w * 0.7, h * 0.4, 0.01, mat('vidro'), 0, h * 0.4, d / 2, 0.004).castShadow = false;
      tampa(h - 0.003, 0.003, w * 0.8, d * 0.6, -1.4, 0.001);
      break;
    case 'desidratador':
      for (let i = 0; i < 5; i++) cyl(g, w / 2, w / 2, h / 5 - 0.006, i === 4 ? m : matVidroCor('#d8d2c5', 0.6), 0, i * h / 5, 0, 24);
      break;
    case 'slowCooker':
      cyl(g, w / 2, w * 0.46, h * 0.7, m, 0, 0, 0, 24).scale.z = d / w;
      add(g, new THREE.SphereGeometry(w * 0.44, 20, 8, 0, PI * 2, 0, PI / 2), vidro, 0, h * 0.7, 0).scale.set(1, (h * 0.3) / (w * 0.44), d / w);
      for (const s of [-1, 1]) B(g, 0.04, 0.025, 0.06, preto, s * (w / 2 - 0.02), h * 0.55, 0, 0.008);
      break;
    case 'ferro':
      prisma(g, [[-w / 2, -d / 2], [w * 0.2, -d / 2], [w / 2, 0], [w * 0.2, d / 2], [-w / 2, d / 2]], 0, h * 0.25, inox);
      prisma(g, [[-w / 2 + 0.01, -d * 0.4], [w * 0.15, -d * 0.4], [w * 0.4, 0], [w * 0.15, d * 0.4], [-w / 2 + 0.01, d * 0.4]], h * 0.25, h * 0.3, m);
      B(g, w * 0.55, 0.035, 0.035, m, -w * 0.08, h - 0.035, 0, 0.012);
      B(g, 0.03, h * 0.45, 0.03, m, -w * 0.33, h * 0.5, 0, 0.01);
      break;
    case 'costura':
      B(g, w, h * 0.2, d, m, 0, 0, 0, 0.02);
      B(g, w * 0.22, h * 0.8, d * 0.9, m, w * 0.39, 0, 0, 0.02);
      B(g, w * 0.8, h * 0.25, d * 0.85, m, 0, h * 0.75, 0, 0.03);
      B(g, w * 0.16, h * 0.4, d * 0.6, m, -w * 0.36, h * 0.38, 0, 0.02);
      cyl(g, 0.004, 0.004, h * 0.2, inox, -w * 0.36, h * 0.2, 0, 6);
      cyl(g, 0.045, 0.045, 0.03, preto, w / 2 - 0.015, h * 0.82, 0, 16).rotation.z = PI / 2;
      break;
    case 'vaporizador':
      B(g, w, 0.28, d, m, 0, 0, 0, 0.04);
      cyl(g, w * 0.3, w * 0.3, 0.2, matVidroCor('#bcd8ea', 0.45), -w * 0.15, 0.04, 0, 16).castShadow = false;
      cyl(g, 0.012, 0.012, h - 0.5, inox, w * 0.2, 0.28, -0.05, 8);
      B(g, w * 0.85, 0.02, 0.02, inox, 0, h - 0.22, -0.05, 0.006);
      B(g, 0.07, 0.18, 0.07, m, w * 0.2, h - 0.2, 0.05, 0.02);
      aro(g, 0.05, 0.008, preto, w * 0.12, 0.3, 0.06, 0, 16);
      break;
    case 'aspBarril':
      torno(g, [[0.001, 0.04], [w / 2 - 0.02, 0.04], [w / 2, 0.08], [w / 2 - 0.01, h * 0.72], [w * 0.3, h * 0.8], [0.001, h * 0.8]], m, 0, 0, 0, 28);
      for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; esfera(g, 0.02, preto, Math.cos(a) * w * 0.38, 0.02, Math.sin(a) * w * 0.38); }
      B(g, 0.15, 0.04, 0.04, preto, 0, h * 0.8, 0, 0.015);
      aro(g, 0.07, 0.012, preto, 0, h * 0.9, -d * 0.1, 0.2, 20);
      break;
    case 'lavadora':
      B(g, w * 0.9, h * 0.45, d * 0.8, m, 0, 0.06, 0, 0.04);
      for (const s of [-1, 1]) { cyl(g, 0.06, 0.06, 0.03, preto, s * (w / 2 - 0.02), 0.045, -d * 0.2, 16).rotation.z = PI / 2; }
      B(g, 0.025, h * 0.45, 0.025, preto, 0, h * 0.5, -d * 0.35, 0.008);
      B(g, w * 0.5, 0.03, 0.03, preto, 0, h - 0.03, -d * 0.35, 0.01);
      aro(g, 0.09, 0.008, preto, w * 0.1, h * 0.3, d * 0.38, 0, 16);
      break;
    case 'secador':
      B(g, w * 0.95, h * 0.5, 0.02, mat('laca', '#dcd8d0'), 0, h * 0.4, -d / 2 + 0.01, 0.006);
      cyl(g, w * 0.42, w * 0.38, d * 0.75, m, 0, h * 0.6, 0.0, 14).rotation.x = PI / 2;
      B(g, 0.035, h * 0.5, 0.035, m, 0, 0, d * 0.05, 0.012);
      break;
    case 'radio':
      B(g, w, h, d, m, 0, 0, 0, 0.015);
      B(g, w * 0.5, h * 0.45, 0.004, matNeon('#e85b3a'), -w * 0.18, h * 0.3, d / 2, 0.002);
      break;
    case 'speaker':
      cyl(g, w / 2, w / 2, h * 0.92, mat('tecido', cor), 0, 0, 0, 24);
      cyl(g, w / 2, w / 2, h * 0.08, preto, 0, h * 0.92, 0, 24);
      aro(g, w * 0.3, 0.003, matNeon('#47b3ff'), 0, h + 0.001, 0);
      break;
    case 'roteador':
      B(g, w, h * 0.18, d, m, 0, 0, 0, 0.02);
      for (let i = 0; i < 4; i++) { const a = haste(g, [-w * 0.36 + i * w * 0.24, h * 0.15, -d * 0.4], [-w * 0.36 + i * w * 0.24 + (i - 1.5) * 0.02, h - 0.005, -d * 0.45], 0.006, m); void a; }
      for (let i = 0; i < 5; i++) esfera(g, 0.003, matNeon('#4cff6a'), -w * 0.3 + i * 0.03, h * 0.1, d / 2, 1, 1, 1, 6);
      break;
    default: B(g, w, h, d, m, 0, 0, 0, 0.01);
  }
}

// ================================================================== mesas
function tampoMat(cfg, cor) {
  if (cfg.tampo === 'vidro') return matVidroCor('#cfe3e8', 0.38);
  if (cfg.tampo === 'marmore') return matMarmore(cor);
  if (cfg.tampo === 'laca') return mat('laca', cor);
  return corpo(cor);
}
function lrMesa(g, it, c) {
  const { w, d, h, cor, cor2 } = it, cfg = c.cfg || {}, forma = cfg.forma || 'ret', base = cfg.base || 'pernas';
  const tm = tampoMat(cfg, cor), pm = ['xMetal', 'maoFrancesa', 'aro', 'dobravel'].includes(base) || ['#2b2b2b', '#2f2e2c'].includes(cor2) ? mat('metal', cor2) : corpo(cor2 || cor);
  const et = cfg.tampo === 'marmore' ? 0.025 : cfg.tampo === 'vidro' ? 0.012 : 0.03, yt = h - et;
  const ext = cfg.ext || 0;
  // tampo (com extensão, as duas metades correm e a folha central sobe)
  if (forma === 'duo') {
    const r1 = Math.min(d / 2, w * 0.32), r2 = Math.min(d / 2 * 0.78, w * 0.24);
    const p1 = [-w / 2 + r1, -d / 2 + r1], p2 = [w / 2 - r2, d / 2 - r2];
    cyl(g, r1, r1, et, tm, p1[0], yt, p1[1], 36); cyl(g, r2, r2, et, tm, p2[0], h * 0.78 - et, p2[1], 32);
    for (const [p, r, hh] of [[p1, r1, yt], [p2, r2, h * 0.78 - et]]) {
      aro(g, r * 0.8, 0.008, pm, p[0], 0.01, p[1]);
      for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; cyl(g, 0.008, 0.008, hh, pm, p[0] + Math.cos(a) * r * 0.8, 0, p[1] + Math.sin(a) * r * 0.8, 6); }
    }
    return;
  }
  if (forma === 'tri') prisma(g, [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2]], yt, et, tm);
  else if (forma === 'org') {
    const pts = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * PI * 2, k = 1 + 0.07 * Math.sin(3 * a + 0.6) + 0.04 * Math.cos(2 * a); pts.push([Math.cos(a) * k, Math.sin(a) * k]); }
    const mx = Math.max(...pts.map((p) => Math.abs(p[0]))), mz = Math.max(...pts.map((p) => Math.abs(p[1])));
    prisma(g, pts.map(([x, z]) => [x / mx * w / 2, z / mz * d / 2]), yt, et, tm);
  } else if (ext) {
    const red = forma === 'red', fe = 0.002;
    for (const s of [-1, 1]) {
      const pv = eixo(g, 0, 0, 0);
      if (red) { const sg = add(pv, new THREE.CylinderGeometry(w / 2, w / 2, et, 36, 1, false, s > 0 ? 0 : PI, PI), tm, 0, yt + et / 2, 0); void sg; }
      else B(pv, w / 2 - fe, et, d, tm, s * (w / 4), yt, 0, 0.006);
      parte(g, pv, { grupo: 'portas', d: [s * ext / 2, 0, 0] });
    }
    const fo = eixo(g, 0, -0.04, 0);
    B(fo, ext - 0.004, et, red ? w * 0.98 : d - 0.004, tm, 0, yt, 0, 0.004);
    parte(g, fo, { grupo: 'portas', d: [0, 0.04, 0], de: 0.6 });
    B(g, Math.min(w * 0.5, ext + 0.1), 0.02, Math.min(d, w) * 0.5, mat('metal', '#777'), 0, yt - 0.06, 0, 0.004);
  } else if (forma === 'red') cyl(g, w / 2, w / 2, et, tm, 0, yt, 0, 40);
  else if (forma === 'ovl') { const o = cyl(g, w / 2, w / 2, et, tm, 0, yt, 0, 48); o.scale.z = d / w; }
  else B(g, w, et, d, tm, 0, yt, 0, cfg.tampo === 'vidro' ? 0.004 : 0.008);
  if (cfg.borda) { if (forma === 'red') aro(g, w / 2 - 0.008, 0.008, tm, 0, h - 0.004, 0); else for (const s of [-1, 1]) { B(g, w, 0.025, 0.012, tm, 0, yt, s * (d / 2 - 0.006), 0.003); B(g, 0.012, 0.025, d, tm, s * (w / 2 - 0.006), yt, 0, 0.003); } }
  const hp = yt;
  switch (base) {
    case 'tulipa': {
      const rb = Math.min(w, d) * 0.28;
      torno(g, [[rb, 0], [rb * 0.9, 0.03], [rb * 0.25, hp * 0.2], [0.05, hp * 0.6], [0.07, hp * 0.95], [Math.min(w, d) * 0.2, hp]], mat('laca', cor2 || '#f1efea'), 0, 0, 0, 32);
      break;
    }
    case 'pedestal2':
      for (const s of [-1, 1]) {
        const x = s * w * 0.24;
        torno(g, [[0.17, 0], [0.16, 0.03], [0.08, 0.08], [0.07, hp * 0.9], [0.12, hp]], corpo(cor2), x, 0, 0, 24).scale.z = Math.min(1, d / 0.5);
      }
      break;
    case 'trestle':
      for (const s of [-1, 1]) { const x = s * (w / 2 - 0.22); B(g, 0.08, hp, d * 0.72, pm, x, 0, 0, 0.006); }
      B(g, w - 0.5, 0.06, 0.05, pm, 0, hp - 0.1, 0, 0.006);
      break;
    case 'dobravel':
      for (const s of [-1, 1]) {
        haste(g, [s * (w / 2 - 0.08), 0.01, -d / 2 + 0.06], [s * (w / 2 - 0.08), hp, d / 2 - 0.06], 0.011, pm);
        haste(g, [s * (w / 2 - 0.08), 0.01, d / 2 - 0.06], [s * (w / 2 - 0.08), hp, -d / 2 + 0.06], 0.011, pm);
      }
      B(g, w - 0.16, 0.014, 0.014, pm, 0, hp * 0.5, 0, 0.004);
      break;
    case 'xMetal':
      for (const s of [-1, 1]) haste(g, [s * (w / 2 - 0.06), 0.01, 0], [-s * (w / 2 - 0.16), hp, 0], 0.012, pm);
      for (const s of [-1, 1]) haste(g, [0, 0.01, s * (d / 2 - 0.06)], [0, hp, -s * (d / 2 - 0.16)], 0.012, pm);
      break;
    case 'maoFrancesa':
      for (const s of [-1, 1]) {
        const x = s * (w / 2 - 0.15);
        B(g, 0.03, hp, 0.03, pm, x, 0, -d / 2 + 0.015, 0.004);
        B(g, 0.03, 0.03, d * 0.85, pm, x, hp - 0.03, -d / 2 + d * 0.425, 0.004);
        haste(g, [x, 0.02, -d / 2 + 0.03], [x, hp - 0.03, d * 0.3], 0.01, pm);
      }
      break;
    case 'pallet': {
      const tb = mat('madeira', cor);
      for (let i = 0; i < 3; i++) B(g, 0.1, hp - 0.1, d, tb, (i - 1) * (w / 2 - 0.05), 0.07, 0, 0.004);
      for (let i = 0; i < 7; i++) B(g, w, 0.02, d / 7 - 0.02, tb, 0, 0.07, -d / 2 + d / 14 + i * d / 7, 0.003);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cyl(g, 0.035, 0.035, 0.03, pm, sx * (w / 2 - 0.08), 0.02, sz * (d / 2 - 0.08), 12).rotation.z = PI / 2; B(g, 0.05, 0.04, 0.05, pm, sx * (w / 2 - 0.08), 0.03, sz * (d / 2 - 0.08), 0.004); }
      break;
    }
    case 'tripe':
      for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3 + PI / 2; haste(g, [Math.cos(a) * w * 0.42, 0.01, Math.sin(a) * d * 0.42], [Math.cos(a) * w * 0.18, hp, Math.sin(a) * d * 0.18], 0.012, pm); }
      break;
    default: {
      // quatro pés (ou três, na mesa de canto)
      const ins = forma === 'red' ? null : 0.06;
      const pts = forma === 'tri' ? [[-w / 2 + 0.05, -d / 2 + 0.05], [w / 2 - 0.08, -d / 2 + 0.05], [-w / 2 + 0.05, d / 2 - 0.08]]
        : forma === 'red' || forma === 'ovl' ? [0, 1, 2, 3].map((i) => [Math.cos(i * PI / 2 + PI / 4) * w * 0.33, Math.sin(i * PI / 2 + PI / 4) * d * 0.33])
          : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => [sx * (w / 2 - ins), sz * (d / 2 - ins)]);
      for (const [x, z] of pts) (cfg.pernaQuad ? B(g, 0.06, hp, 0.06, pm, x, 0, z, 0.004) : cyl(g, 0.022, 0.016, hp, pm, x, 0, z, 10));
      if (cfg.prateleira) B(g, w - 0.1, 0.012, d - 0.1, tm, 0, hp * 0.3, 0, 0.003);
    }
  }
}

// ================================================================== cadeiras, bancos e poltronas
function lrCad(g, it, c) {
  const { w, d, h, cor, cor2 } = it, cfg = c.cfg || {}, k = cfg.k;
  const tec = mat('tecido', cor), mad = mat('madeira', cor2 || cor), mt = mat('metal', ['#2b2b2b', '#2f2e2c'].includes(cor2) ? cor2 : '#2b2b2b');
  const seat = cfg.seat ?? 0.45;
  let s = seat, pes = 1;
  const quatroPes = (m, hp, insX = 0.04, insZ = 0.04, r = 0.014, spread = 0) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) haste(g, [sx * (w / 2 - insX), 0.004, sz * (d / 2 - insZ)], [sx * (w / 2 - insX - spread), hp, sz * (d / 2 - insZ - spread)], r, m);
  };
  const enc = (m, ww, hh, y0, z, ang = -0.12, esp = 0.03, r = 0.01) => { const e = B(g, ww, hh, esp, m, 0, y0, z, r); e.rotation.x = ang; return e; };
  switch (k) {
    case 'eiffel': case 'eiffelBraco': {
      const casca = mat('laca', cor), braco = k === 'eiffelBraco';
      s = 0.45;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) haste(g, [sx * (w / 2 - 0.05), 0.004, sz * (d / 2 - 0.05)], [sx * 0.1, s - 0.05, sz * 0.1], 0.011, mad);
      for (const sz of [-1, 1]) haste(g, [-w / 2 + 0.1, 0.18, sz * (d / 2 - 0.1)], [w / 2 - 0.1, 0.18, sz * (d / 2 - 0.1)], 0.003, mt);
      for (const sx of [-1, 1]) haste(g, [sx * (w / 2 - 0.1), 0.18, -d / 2 + 0.1], [sx * (w / 2 - 0.1), 0.18, d / 2 - 0.1], 0.003, mt);
      B(g, 0.2, 0.02, 0.2, mt, 0, s - 0.07, 0, 0.004);
      B(g, w - (braco ? 0.04 : 0.02), 0.04, d * 0.78, casca, 0, s - 0.05, d * 0.06, 0.02);
      enc(casca, w - (braco ? 0.04 : 0.04), h - s + 0.02, s - 0.04, -d / 2 + 0.05, -0.16, 0.025, 0.012);
      if (braco) for (const sx of [-1, 1]) { const a = B(g, 0.025, 0.2, d * 0.6, casca, sx * (w / 2 - 0.02), s - 0.03, -d * 0.12, 0.01); a.rotation.x = -0.1; }
      break;
    }
    case 'thonet': case 'palhinha': case 'ripada': case 'plastica': case 'tolix': case 'acrilico': case 'wishbone': case 'corda': case 'estofadaBraco': case 'capitone': {
      const m = k === 'acrilico' ? matAcrilico() : k === 'plastica' ? mat('laca', cor) : k === 'tolix' ? mat('metal', cor) : mad;
      s = k === 'estofadaBraco' || k === 'capitone' ? 0.47 : 0.45;
      if (k === 'thonet') {
        cyl(g, 0.21, 0.21, 0.035, m, 0, s - 0.035, 0.02, 28);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) haste(g, [sx * (w / 2 - 0.03), 0.004, sz * (d / 2 - 0.05)], [sx * 0.15, s - 0.03, 0.02 + sz * 0.13], 0.013, m);
        aro(g, 0.16, 0.006, m, 0, 0.2, 0.02);
        for (const sx of [-1, 1]) haste(g, [sx * 0.15, s - 0.03, -0.12], [sx * 0.15, h - 0.12, -d / 2 + 0.02], 0.012, m);
        const arc = add(g, new THREE.TorusGeometry(0.15, 0.012, 6, 20, PI), m, 0, h - 0.13, -d / 2 + 0.02); arc.rotation.x = -0.1;
        aro(g, 0.1, 0.008, m, 0, h - 0.3, -d / 2 + 0.05, 0.1, 20);
      } else if (k === 'tolix' || k === 'plastica' || k === 'acrilico') {
        quatroPes(m, s - 0.03, 0.03, 0.03, k === 'tolix' ? 0.012 : 0.018, 0.03);
        B(g, w - 0.04, 0.03, d - 0.08, m, 0, s - 0.03, 0.03, 0.02);
        enc(m, w - (k === 'acrilico' ? 0.02 : 0.06), h - s, s - 0.01, -d / 2 + 0.04, -0.14, 0.02, 0.02);
        if (k === 'plastica' || k === 'acrilico') for (const sx of [-1, 1]) B(g, 0.03, 0.03, d * 0.55, m, sx * (w / 2 - 0.02), s + 0.18, -0.02, 0.01);
        if (k === 'tolix') for (const sz of [-1, 1]) B(g, w - 0.12, 0.012, 0.012, m, 0, 0.12, sz * (d / 2 - 0.08), 0.003);
      } else if (k === 'estofadaBraco' || k === 'capitone') {
        quatroPes(mad, 0.2, 0.05, 0.05, 0.015, 0.01);
        B(g, w, s - 0.2, d - 0.05, tec, 0, 0.2, 0.02, 0.03);
        const e = B(g, w - (k === 'capitone' ? 0.02 : 0.06), h - 0.2, 0.08, tec, 0, 0.2, -d / 2 + 0.05, 0.03); e.rotation.x = -0.06;
        if (k === 'estofadaBraco') for (const sx of [-1, 1]) B(g, 0.07, 0.24, d - 0.12, tec, sx * (w / 2 - 0.035), s, 0.0, 0.03);
        if (k === 'capitone') { const pos = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) pos.push({ x: (i - 1) * 0.13 + (r % 2) * 0.06 - 0.03, y: s + 0.1 + r * 0.12, z: -d / 2 + 0.1, s: 1 }); lote(g, new THREE.SphereGeometry(0.008, 6, 4), mat('laca', '#22313a'), pos); }
      } else {
        // estrutura de madeira com assento e encosto
        for (const sx of [-1, 1]) { cyl(g, 0.016, 0.014, s, m, sx * (w / 2 - 0.035), 0, d / 2 - 0.05, 10); B(g, 0.03, h, 0.03, m, sx * (w / 2 - 0.035), 0, -d / 2 + 0.04, 0.006); }
        const assento = k === 'palhinha' ? matPalha('#d9c28f') : k === 'corda' ? mat('tecido', cor) : k === 'wishbone' ? matPalha('#d6c08c') : m;
        B(g, w - 0.02, 0.035, d - 0.06, k === 'palhinha' || k === 'wishbone' ? m : m, 0, s - 0.045, 0.01, 0.008);
        B(g, w - 0.08, 0.012, d - 0.12, assento, 0, s - 0.01, 0.01, 0.003);
        if (k === 'ripada') for (let i = 0; i < 5; i++) B(g, 0.04, h - s - 0.06, 0.018, m, -w * 0.3 + i * w * 0.15, s + 0.02, -d / 2 + 0.04, 0.004);
        if (k === 'palhinha') B(g, w - 0.1, h - s - 0.14, 0.01, assento, 0, s + 0.1, -d / 2 + 0.04, 0.003);
        if (k === 'corda') for (let i = 0; i < 6; i++) B(g, w - 0.08, 0.012, 0.012, assento, 0, s + 0.06 + i * 0.045, -d / 2 + 0.04, 0.004);
        if (k === 'wishbone') {
          const arc = add(g, new THREE.TorusGeometry(w / 2 - 0.035, 0.016, 6, 24, PI), m, 0, s + 0.12, -d / 2 + 0.04); arc.rotation.x = PI / 2; arc.scale.y = 0.55;
          haste(g, [0, s + 0.12, -d / 2 + 0.06], [-0.04, s, -d / 2 + 0.06], 0.012, m); haste(g, [0, s + 0.12, -d / 2 + 0.06], [0.04, s, -d / 2 + 0.06], 0.012, m);
        }
        B(g, w - 0.06, 0.06, 0.02, m, 0, h - 0.06, -d / 2 + 0.04, 0.006);
      }
      break;
    }
    case 'cantilever': {
      const p = mat('laca', cor);
      s = 0.45;
      for (const sx of [-1, 1]) {
        const x = sx * (w / 2 - 0.03);
        B(g, 0.025, 0.025, d - 0.06, p, x, 0, 0.0, 0.008);            // patins no piso
        B(g, 0.025, s - 0.03, 0.025, p, x, 0.02, d / 2 - 0.06, 0.008); // pé da frente
        B(g, 0.025, 0.025, d * 0.7, p, x, s - 0.05, 0.02, 0.008);      // barra sob o assento
      }
      B(g, w - 0.04, 0.03, d * 0.7, p, 0, s - 0.03, 0.02, 0.014);
      enc(p, w - 0.04, h - s + 0.02, s - 0.02, -d / 2 + 0.1, -0.2, 0.025, 0.014);
      break;
    }
    case 'rattan': case 'fio': {
      s = 0.42;
      const rm = k === 'rattan' ? matPalha(cor) : matDuplo('tecido', cor);
      const r = Math.min(w, d) / 2 - 0.01;
      if (k === 'fio') {
        for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; haste(g, [Math.cos(a) * r * 0.75, 0.004, Math.sin(a) * r * 0.75], [Math.cos(a) * r * 0.5, s - 0.08, Math.sin(a) * r * 0.5], 0.012, mt); }
        aro(g, r * 0.95, 0.012, mt, 0, h - 0.02, 0); aro(g, r * 0.5, 0.012, mt, 0, s - 0.08, 0);
        const fios = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * PI * 2; fios.push([Math.cos(a), Math.sin(a)]); }
        for (const [cx, sz] of fios) haste(g, [cx * r * 0.5, s - 0.08, sz * r * 0.5], [cx * r * 0.95, h - 0.02, sz * r * 0.95], 0.003, rm, 4);
        cyl(g, r * 0.55, r * 0.5, 0.06, mat('tecido', '#e8e3da'), 0, s - 0.08, 0, 20);
      } else {
        quatroPes(mad, 0.12, Math.min(w, d) * 0.25, Math.min(w, d) * 0.25, 0.014);
        const cuba = add(g, new THREE.CylinderGeometry(r, r * 0.8, h - 0.12, 24, 1, true, PI * 0.15, PI * 1.7), rm, 0, 0.12 + (h - 0.12) / 2, 0); cuba.rotation.y = PI / 2 + PI;
        cyl(g, r * 0.8, r * 0.8, s - 0.14, rm, 0, 0.12, 0, 22);
        cyl(g, r * 0.75, r * 0.75, 0.06, mat('tecido', cor2 || '#e8e3da'), 0, s - 0.04, 0.02, 22);
      }
      break;
    }
    case 'diretor': case 'praia': {
      const praia = k === 'praia';
      s = praia ? 0.36 : 0.45;
      for (const sx of [-1, 1]) {
        haste(g, [sx * (w / 2 - 0.02), 0.01, -d / 2 + 0.04], [sx * (w / 2 - 0.02), s, d / 2 - 0.04], 0.012, mad);
        haste(g, [sx * (w / 2 - 0.02), 0.01, d / 2 - 0.04], [sx * (w / 2 - 0.02), s, -d / 2 + 0.04], 0.012, mad);
        haste(g, [sx * (w / 2 - 0.02), s, d / 2 - 0.04], [sx * (w / 2 - 0.02), h - 0.01, -d / 2 + (praia ? 0.02 : 0.06)], 0.012, mad);
        if (!praia) B(g, 0.04, 0.025, d - 0.06, mad, sx * (w / 2 - 0.02), s + 0.2, 0, 0.006);
      }
      B(g, w - 0.06, 0.012, d * 0.6, tec, 0, s - 0.02, 0.02, 0.004);
      const pano = B(g, w - 0.06, (h - s) * (praia ? 1.05 : 0.6), 0.01, tec, 0, s + (praia ? 0.0 : (h - s) * 0.35), praia ? -0.02 : -d / 2 + 0.06, 0.003);
      pano.rotation.x = praia ? -0.55 : -0.05;
      break;
    }
    case 'balanco': {
      s = 0.42;
      for (const sx of [-1, 1]) {
        const RR = 0.9;
        for (let q = -6; q < 6; q++) { const t0 = q * 0.075, t1 = (q + 1) * 0.075; haste(g, [sx * (w / 2 - 0.04), 0.015 + RR - RR * Math.cos(t0), RR * Math.sin(t0) * 0.6], [sx * (w / 2 - 0.04), 0.015 + RR - RR * Math.cos(t1), RR * Math.sin(t1) * 0.6], 0.015, mad); }
        cyl(g, 0.016, 0.016, s - 0.08, mad, sx * (w / 2 - 0.04), 0.08, d * 0.2, 8);
        B(g, 0.03, h - 0.1, 0.03, mad, sx * (w / 2 - 0.04), 0.08, -d * 0.25, 0.006).rotation.x = -0.15;
        B(g, 0.05, 0.03, d * 0.5, mad, sx * (w / 2 - 0.04), s + 0.22, 0.0, 0.006);
      }
      B(g, w - 0.08, 0.04, d * 0.48, mad, 0, s - 0.04, 0.03, 0.006);
      const e = B(g, w - 0.1, h - s - 0.12, 0.03, mad, 0, s, -d * 0.24, 0.006); e.rotation.x = -0.2;
      B(g, w - 0.12, 0.05, d * 0.42, mat('tecido', '#c9bfae'), 0, s, 0.04, 0.02);
      break;
    }
    case 'giratoriaAlta': case 'bistroAlta': case 'tolixAlta': case 'mocho': {
      s = k === 'mocho' ? h : (cfg.seat || 0.75);
      const r = Math.min(w, d) / 2 - 0.01;
      if (k === 'giratoriaAlta') {
        cyl(g, r, r * 0.95, 0.02, mat('metal', '#b9bcc0'), 0, 0, 0, 24);
        cyl(g, 0.03, 0.03, s - 0.08, mat('metal', '#b9bcc0'), 0, 0.02, 0, 12);
        aro(g, r * 0.7, 0.01, mat('metal', '#b9bcc0'), 0, 0.28, 0);
        cyl(g, r, r * 0.9, 0.08, tec, 0, s - 0.08, 0, 24);
        const e = B(g, w * 0.7, h - s - 0.05, 0.05, tec, 0, s + 0.03, -r + 0.03, 0.02); e.rotation.x = -0.1;
      } else if (k === 'tolixAlta') {
        const mm = mat('metal', cor);
        quatroPes(mm, s - 0.03, 0.03, 0.03, 0.012, 0.05);
        B(g, w - 0.1, 0.03, d - 0.12, mm, 0, s - 0.03, 0.02, 0.01);
        enc(mm, w - 0.14, h - s - 0.02, s + 0.02, -d / 2 + 0.06, -0.12, 0.02, 0.01);
        for (const sz of [-1, 1]) B(g, w - 0.1, 0.012, 0.012, mm, 0, 0.25, sz * (d / 2 - 0.07), 0.003);
      } else {
        const n = k === 'mocho' ? 3 : 4;
        cyl(g, r, r, 0.04, mad, 0, s - 0.04, 0, 24);
        for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + PI / 4; haste(g, [Math.cos(a) * (r - 0.02), 0.005, Math.sin(a) * (r - 0.02)], [Math.cos(a) * r * 0.55, s - 0.04, Math.sin(a) * r * 0.55], 0.014, mad); }
        if (k === 'bistroAlta') aro(g, r * 0.78, 0.008, mad, 0, s * 0.33, 0);
      }
      break;
    }
    case 'bancoRustico':
      s = h; pes = Math.max(1, Math.floor(w / 0.55));
      B(g, w, 0.06, d, mad, 0, h - 0.06, 0, 0.008);
      for (const sx of [-1, 1]) B(g, 0.06, h - 0.06, d - 0.06, mad, sx * (w / 2 - 0.16), 0, 0, 0.006);
      B(g, w - 0.4, 0.05, 0.04, mad, 0, 0.12, 0, 0.004);
      break;
    case 'pufeTrico':
      s = h;
      cyl(g, w / 2 - 0.01, w / 2 - 0.02, h - 0.02, tec, 0, 0.01, 0, 28);
      for (let i = 0; i < 5; i++) aro(g, w / 2 - 0.012, 0.012, tec, 0, 0.04 + i * (h - 0.08) / 4, 0, PI / 2, 28);
      break;
    case 'pufeGota':
      s = 0.4;
      torno(g, [[0.001, 0], [w * 0.42, 0.01], [w / 2 - 0.005, h * 0.2], [w * 0.44, h * 0.48], [w * 0.28, h * 0.8], [0.06, h * 0.98], [0.001, h]], tec, 0, 0, 0, 24).scale.z = d / w;
      break;
    case 'otomana':
      s = h;
      quatroPes(mad, 0.1, 0.05, 0.05, 0.013);
      B(g, w, h - 0.1, d, tec, 0, 0.1, 0, 0.05);
      break;
    case 'bergere': {
      s = 0.44;
      quatroPes(mad, 0.12, 0.06, 0.06, 0.016, 0.01);
      B(g, w - 0.04, s - 0.12, d - 0.12, tec, 0, 0.12, 0.04, 0.04);
      const e = B(g, w - 0.12, h - 0.12, 0.12, tec, 0, 0.12, -d / 2 + 0.07, 0.05); e.rotation.x = -0.08;
      for (const sx of [-1, 1]) {
        B(g, 0.1, 0.22, d - 0.16, tec, sx * (w / 2 - 0.05), s, 0.02, 0.04);
        const orelha = B(g, 0.08, h - s - 0.22, 0.26, tec, sx * (w / 2 - 0.08), s + 0.18, -d / 2 + 0.16, 0.04); orelha.rotation.y = sx * 0.2;
      }
      break;
    }
    case 'papasan': {
      s = 0.42;
      const r = Math.min(w, d) / 2 - 0.01;
      cyl(g, r * 0.45, r * 0.5, 0.26, matPalha(cor), 0, 0, 0, 24);
      const cuba = add(g, new THREE.SphereGeometry(r, 28, 12, 0, PI * 2, PI * 0.5, PI * 0.42), matPalha(cor), 0, h - 0.04, 0); cuba.scale.y = (h - 0.3) / r;
      cuba.position.y = h - 0.02;
      cyl(g, r * 0.85, r * 0.8, 0.1, mat('tecido', cor2 || '#e8e3da'), 0, s - 0.08, 0.04, 26);
      break;
    }
    case 'ovo': {
      s = 0.6;
      const r = 0.42;
      cyl(g, w / 2 - 0.02, w / 2 - 0.04, 0.04, mt, 0, 0, 0, 28);
      haste(g, [0.42, 0.04, 0], [0.42, 1.2, 0], 0.022, mt);
      haste(g, [0.42, 1.2, 0], [0, h - 0.02, 0], 0.02, mt);
      cyl(g, 0.004, 0.004, h - 0.04 - (0.25 + 2 * r * 0.95), mt, 0, 0.25 + 2 * r * 0.95, 0, 6);
      const casca = add(g, new THREE.SphereGeometry(r, 24, 16, PI * 0.15, PI * 1.7), matPalha(cor), 0, 0.25 + r, 0); casca.scale.y = 0.95; casca.rotation.y = -PI / 2 + PI;
      cyl(g, r * 0.8, r * 0.8, 0.08, mat('tecido', cor2 || '#e8e3da'), 0, s - 0.08, 0.02, 20);
      break;
    }
    case 'espreguicadeira': {
      s = 0.32; pes = 0;
      for (const sx of [-1, 1]) B(g, 0.04, 0.05, d, mad, sx * (w / 2 - 0.02), 0.18, 0, 0.006);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, 0.04, 0.18, 0.04, mad, sx * (w / 2 - 0.02), 0, sz * (d / 2 - 0.1), 0.004);
      B(g, w - 0.04, 0.07, d * 0.62, mat('tecido', cor2 || '#e8e3da'), 0, 0.23, d * 0.17, 0.02);
      const e = B(g, w - 0.04, 0.07, d * 0.4, mat('tecido', cor2 || '#e8e3da'), 0, 0, 0, 0.02);
      e.rotation.x = 0.85; e.position.set(0, 0.23 + Math.sin(0.85) * d * 0.2 + 0.02, -d / 2 + Math.cos(0.85) * d * 0.2 + 0.02);
      break;
    }
    default: B(g, w, h, d, tec, 0, 0, 0, 0.02);
  }
  for (let i = 0; i < pes; i++) {
    const x = pes === 1 ? 0 : -w / 2 + (w / pes) * (i + 0.5);
    pessoaSentada(g, g, x, 0, k === 'ovo' || k === 'papasan' ? 0.02 : -0.03, s, (i + 1) % 5, 0);
  }
}

// ================================================================== lustres
function lrLustre(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k;
  const m = mat('metal', cor), lm = lampMat(g), cab = mat('laca', '#1c1c1c');
  switch (k) {
    case 'sputnik': {
      const R = Math.min(w, d) / 2 - 0.035, yc = R + 0.035;
      canopla(g, h, yc, m);
      esfera(g, 0.05, m, 0, yc, 0);
      const dirs = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.5, 0.5], [-0.7, 0.5, -0.5], [0.5, -0.6, -0.6], [-0.5, -0.6, 0.6], [0.6, -0.4, 0.6], [-0.6, 0.3, 0.7], [0.3, 0.8, -0.5], [-0.2, -0.95, 0.1]];
      for (const v of dirs) { const L = Math.hypot(...v), u = v.map((x) => x / L); haste(g, [0, yc, 0], [u[0] * (R - 0.03), yc + u[1] * (R - 0.03), u[2] * (R - 0.03)], 0.006, m); lampada(g, lm, u[0] * R, yc + u[1] * R, u[2] * R, 0.03); }
      break;
    }
    case 'velas': {
      const R = Math.min(w, d) / 2 - 0.03, yb = h * 0.28;
      canopla(g, h, yb + 0.25, m);
      cyl(g, 0.02, 0.03, 0.3, m, 0, yb, 0, 12); esfera(g, 0.04, m, 0, yb, 0);
      for (let i = 0; i < 6; i++) {
        const a = i * PI / 3, x = Math.cos(a) * R, z = Math.sin(a) * R;
        haste(g, [0, yb + 0.05, 0], [x * 0.6, yb - 0.04, z * 0.6], 0.007, m); haste(g, [x * 0.6, yb - 0.04, z * 0.6], [x, yb + 0.06, z], 0.007, m);
        cyl(g, 0.03, 0.02, 0.02, m, x, yb + 0.06, z, 10); cyl(g, 0.012, 0.012, 0.09, mat('laca', '#f4f2ee'), x, yb + 0.08, z, 8);
        esfera(g, 0.012, lm, x, yb + 0.19, z, 1, 1.8, 1, 8);
      }
      break;
    }
    case 'cristalRet': case 'cascata': {
      const ret = k === 'cristalRet', yf = h - 0.12;
      canopla(g, h, yf, m, ret ? 0.06 : 0.05);
      if (ret) { B(g, w - 0.02, 0.03, d - 0.02, m, 0, yf - 0.03, 0, 0.004); for (let i = 0; i < 4; i++) lampada(g, lm, -w * 0.33 + i * w * 0.22, yf - 0.08, 0, 0.022); }
      const pos = [];
      const nivel = ret ? 1 : 4;
      for (let n = 0; n < nivel; n++) {
        const rr = (Math.min(w, d) / 2 - 0.02) * (1 - n * 0.2), ytop = yf - 0.04 - n * (h - 0.2) / 4.2;
        if (!ret) { aro(g, rr, 0.005, m, 0, ytop, 0); lampada(g, lm, 0, ytop - 0.08, 0, 0.025); }
        const cnt = ret ? 40 : Math.round(24 * (1 - n * 0.2));
        for (let i = 0; i < cnt; i++) {
          const x = ret ? -w / 2 + 0.03 + (i % 20) * ((w - 0.06) / 19) : Math.cos(i / cnt * PI * 2) * rr;
          const z = ret ? (i < 20 ? -d / 2 + 0.05 : d / 2 - 0.05) : Math.sin(i / cnt * PI * 2) * rr;
          const L = ret ? (h - 0.16) * (0.65 + 0.35 * Math.abs(Math.sin(i * 1.7))) : (h - 0.2) / 4.5;
          pos.push({ x, y: ytop - 0.01 - L / 2, z, s: 1, sy: L });
        }
      }
      lote(g, new THREE.CylinderGeometry(0.006, 0.006, 1, 5), matVidroCor('#e6f2f6', 0.55), pos);
      break;
    }
    case 'palha': case 'tambor': {
      const R = Math.min(w, d) / 2 - 0.01, hs = k === 'palha' ? h * 0.55 : h * 0.55;
      canopla(g, h, hs, m);
      const pm = k === 'palha' ? matPalha(cor) : matDuplo('tecido', cor);
      if (k === 'palha') torno(g, [[0.04, hs], [R * 0.55, hs * 0.92], [R * 0.9, hs * 0.55], [R, hs * 0.15], [R * 0.98, 0.0]], pm, 0, 0, 0, 36);
      else { add(g, new THREE.CylinderGeometry(R, R, hs, 36, 1, true), pm, 0, hs / 2, 0); cyl(g, R - 0.01, R - 0.01, 0.005, lm, 0, 0.01, 0, 32).castShadow = false; }
      for (let i = 0; i < 3; i++) lampada(g, lm, Math.cos(i * 2.1) * R * 0.25, hs * 0.45, Math.sin(i * 2.1) * R * 0.25, 0.035);
      break;
    }
    case 'bolhas': {
      const yf = h - 0.03;
      B(g, w * 0.6, 0.03, d * 0.4, m, 0, yf, 0, 0.006);
      const vid = matVidroCor('#e9eef0', 0.4);
      for (let i = 0; i < 15; i++) {
        const x = (((i * 37) % 15) / 14 - 0.5) * (w - 0.14), z = (((i * 11) % 7) / 6 - 0.5) * (d - 0.14), r = 0.05 + ((i * 7) % 3) * 0.012;
        const y = 0.06 + ((i * 13) % 9) / 8 * (h * 0.45);
        cyl(g, 0.002, 0.002, yf - y, cab, x, y, z, 4).castShadow = false;
        esfera(g, r, vid, x, y, z, 1, 1, 1, 14).castShadow = false;
        esfera(g, 0.012, lm, x, y, z, 1, 1, 1, 6);
      }
      break;
    }
    case 'aros': {
      const R = Math.min(w, d) / 2 - 0.02;
      canopla(g, h, h * 0.4, m);
      for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; haste(g, [0, h - 0.03, 0], [Math.cos(a) * R, h * 0.38, Math.sin(a) * R], 0.0025, cab, 4).castShadow = false; }
      aro(g, R, 0.014, m, 0, h * 0.38, 0); aro(g, R - 0.002, 0.006, lm, 0, h * 0.38 - 0.012, 0);
      const r2 = aro(g, R * 0.7, 0.014, m, 0, h * 0.25, 0); r2.rotation.x = PI / 2 + 0.3;
      const l2 = aro(g, R * 0.7 - 0.002, 0.006, lm, 0, h * 0.25 - 0.012, 0); l2.rotation.x = PI / 2 + 0.3;
      break;
    }
    case 'hastes': {
      const yb = h * 0.5;
      for (const s of [-1, 1]) cyl(g, 0.003, 0.003, h - yb, cab, s * (w / 2 - 0.15), yb, 0, 4).castShadow = false;
      for (const s of [-1, 1]) cyl(g, 0.04, 0.035, 0.02, m, s * (w / 2 - 0.15), h - 0.02, 0, 14);
      B(g, w - 0.02, 0.025, 0.025, m, 0, yb, 0, 0.006);
      for (let i = 0; i < 8; i++) { const x = -w / 2 + 0.06 + i * (w - 0.12) / 7, L = 0.12 + (i % 3) * 0.09; cyl(g, 0.004, 0.004, L, m, x, yb - L, (i % 2 ? 0.05 : -0.05), 6); lampada(g, lm, x, yb - L - 0.03, (i % 2 ? 0.05 : -0.05), 0.025); }
      break;
    }
    case 'gaiola': {
      const R = Math.min(w, d) / 2 - 0.02, hc = h * 0.6;
      canopla(g, h, hc, m);
      aro(g, R, 0.006, m, 0, 0.01, 0); aro(g, R * 0.45, 0.006, m, 0, hc, 0);
      for (let i = 0; i < 10; i++) { const a = i * PI / 5; haste(g, [Math.cos(a) * R, 0.01, Math.sin(a) * R], [Math.cos(a) * R * 0.45, hc, Math.sin(a) * R * 0.45], 0.004, m, 4); }
      lampada(g, lm, 0, hc * 0.45, 0, 0.06);
      break;
    }
    default: canopla(g, h, 0.1, m); lampada(g, lm, 0, 0.05, 0, 0.05);
  }
}

// ================================================================== pendentes
function lrPendente(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k;
  const m = mat('metal', cor), lm = lampMat(g), R = Math.min(w, d) / 2 - 0.005;
  if (k === 'parCil') {
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - 0.12), hs = 0.25;
      cyl(g, 0.04, 0.035, 0.02, m, x, h - 0.02, 0, 14);
      cyl(g, 0.003, 0.003, h - 0.02 - hs, mat('laca', '#1c1c1c'), x, hs, 0, 4).castShadow = false;
      add(g, new THREE.CylinderGeometry(0.07, 0.07, hs, 24, 1, true), matDuplo('metal', cor), x, hs / 2, 0);
      cyl(g, 0.065, 0.065, 0.004, lm, x, 0.02, 0, 20).castShadow = false;
    }
    return;
  }
  if (k === 'cascata5') {
    cyl(g, R * 0.6, R * 0.55, 0.03, m, 0, h - 0.03, 0, 24);
    for (let i = 0; i < 5; i++) {
      const a = i * 2 * PI / 5, x = Math.cos(a) * R * 0.55, z = Math.sin(a) * R * 0.55, y = 0.06 + i * (h * 0.11);
      cyl(g, 0.002, 0.002, h - 0.03 - y - 0.05, mat('laca', '#1c1c1c'), x, y + 0.05, z, 4).castShadow = false;
      cyl(g, 0.018, 0.018, 0.05, m, x, y + 0.04, z, 10); esfera(g, 0.04, lm, x, y, z, 1, 1.2, 1, 12);
    }
    return;
  }
  // canopla, cabo e cúpula na ponta de baixo
  const hs = { canelado: 0.24, cobre: 0.22, concreto: 0.22, gota: 0.3, lanterna: 0.32, papel: R * 2, bowl: 0.24, filamento: 0.16, macrame: 0.4, cabeceira: 0.22 }[k] || 0.25;
  canopla(g, h, hs, m, k === 'cabeceira' ? 0.04 : 0.05);
  switch (k) {
    case 'canelado': {
      const pos = []; for (let i = 0; i < 18; i++) { const a = i * PI / 9; pos.push({ x: Math.cos(a) * (R - 0.02), y: hs * 0.5 + 0.01, z: Math.sin(a) * (R - 0.02), ry: -a, s: 1 }); }
      torno(g, [[0.03, hs], [R * 0.6, hs * 0.92], [R - 0.01, hs * 0.55], [R - 0.012, 0.01]], matVidroCor('#efe6cf', 0.5), 0, 0, 0, 36).castShadow = false;
      lote(g, new THREE.BoxGeometry(0.012, hs * 0.85, 0.012), matVidroCor('#e2d8bd', 0.45), pos);
      lampada(g, lm, 0, hs * 0.5, 0, 0.04); break;
    }
    case 'cobre': case 'bowl': {
      const pm = matDuplo('metal', cor);
      torno(g, [[0.02, hs], [R * 0.2, hs * 0.96], [R * 0.75, hs * 0.55], [R, 0.0]], pm, 0, 0, 0, 40);
      cyl(g, R * 0.85, R * 0.85, 0.004, lm, 0, 0.02, 0, 28).castShadow = false; break;
    }
    case 'concreto':
      torno(g, [[0.02, hs], [R * 0.45, hs], [R * 0.6, hs * 0.5], [R, 0.0]], matDuplo('laca', cor), 0, 0, 0, 28);
      lampada(g, lm, 0, 0.05, 0, 0.035); break;
    case 'gota': {
      torno(g, [[0.001, hs], [R * 0.35, hs * 0.8], [R, hs * 0.3], [R * 0.85, hs * 0.07], [0.001, 0]], matVidroCor('#3a3a3c', 0.55), 0, 0, 0, 32).castShadow = false;
      lampada(g, lm, 0, hs * 0.35, 0, 0.035); break;
    }
    case 'lanterna': {
      aro(g, R, 0.006, m, 0, 0.01, 0); aro(g, R, 0.006, m, 0, hs - 0.03, 0);
      for (let i = 0; i < 8; i++) { const a = i * PI / 4; cyl(g, 0.004, 0.004, hs - 0.04, m, Math.cos(a) * R, 0.01, Math.sin(a) * R, 4); }
      cyl(g, R * 0.4, R, 0.04, m, 0, hs - 0.04, 0, 20); lampada(g, lm, 0, hs * 0.45, 0, 0.045); break;
    }
    case 'papel': {
      esfera(g, R, matVidroCor('#fbf8f0', 0.75), 0, R, 0, 1, 1, 1, 24).castShadow = false;
      for (let i = 1; i < 6; i++) aro(g, Math.sqrt(R * R - (R - i * R / 3) ** 2), 0.002, mat('laca', '#d8d0c0'), 0, i * R / 3, 0, PI / 2, 28);
      esfera(g, R * 0.5, lm, 0, R, 0, 1, 1, 1, 12).castShadow = false; break;
    }
    case 'filamento':
      cyl(g, 0.02, 0.02, 0.05, m, 0, hs - 0.05, 0, 12);
      torno(g, [[0.018, hs - 0.05], [R - 0.01, hs * 0.35], [R * 0.6, 0.02], [0.001, 0]], matVidroCor('#e8b46a', 0.4), 0, 0, 0, 20).castShadow = false;
      cyl(g, 0.002, 0.002, hs * 0.5, lm, 0, hs * 0.15, 0, 4); break;
    case 'macrame': {
      const pm = matPalha(cor);
      aro(g, R * 0.35, 0.008, mat('madeira', '#a5774b'), 0, hs - 0.02, 0);
      for (let i = 0; i < 16; i++) { const a = i * PI / 8; haste(g, [Math.cos(a) * R * 0.35, hs - 0.02, Math.sin(a) * R * 0.35], [Math.cos(a) * R, 0.06, Math.sin(a) * R], 0.006, pm, 4); }
      aro(g, R - 0.006, 0.008, pm, 0, 0.06, 0);
      lampada(g, lm, 0, hs * 0.35, 0, 0.045); break;
    }
    case 'cabeceira':
      cyl(g, R * 0.6, R, hs * 0.85, matDuplo('metal', cor), 0, 0.01, 0, 24);
      cyl(g, R * 0.95, R * 0.95, 0.004, lm, 0, 0.012, 0, 20).castShadow = false; break;
    default:
      cyl(g, R * 0.5, R, hs, m, 0, 0, 0, 24); cyl(g, R * 0.9, R * 0.9, 0.004, lm, 0, 0.004, 0, 20).castShadow = false;
  }
}

// ================================================================== plafons
function lrPlafon(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k, lm = lampMat(g), m = mat('laca', cor);
  const R = Math.min(w, d) / 2;
  switch (k) {
    case 'ledRed': cyl(g, R, R * 0.97, h * 0.6, m, 0, h * 0.4, 0, 40); cyl(g, R * 0.94, R * 0.94, h * 0.4, lm, 0, 0, 0, 40).castShadow = false; break;
    case 'ledQuad': case 'sensor':
      if (k === 'sensor') { cyl(g, R, R * 0.97, h * 0.6, m, 0, h * 0.4, 0, 32); cyl(g, R * 0.9, R * 0.9, h * 0.4, lm, 0, 0, 0, 32).castShadow = false; esfera(g, 0.02, mat('laca', '#dcdcdc'), 0, 0.02, 0, 1, 0.6, 1, 10); }
      else { B(g, w, h * 0.6, d, m, 0, h * 0.4, 0, 0.004); B(g, w - 0.02, h * 0.4, d - 0.02, lm, 0, 0, 0, 0.004).castShadow = false; }
      break;
    case 'tecido':
      cyl(g, 0.06, 0.06, 0.02, mat('metal', '#b9bcc0'), 0, h - 0.02, 0, 16);
      add(g, new THREE.CylinderGeometry(R - 0.005, R - 0.005, h - 0.02, 36, 1, true), matDuplo('tecido', cor), 0, (h - 0.02) / 2, 0);
      cyl(g, R - 0.01, R - 0.01, 0.004, lm, 0, 0.002, 0, 32).castShadow = false; break;
    case 'vidro':
      aro(g, R - 0.01, 0.01, mat('metal', cor), 0, h - 0.02, 0, PI / 2, 36);
      add(g, new THREE.SphereGeometry(R - 0.012, 28, 10, 0, PI * 2, PI / 2, PI / 2), mat('laca', '#fbfaf6'), 0, h - 0.02, 0).scale.y = (h - 0.02) / (R - 0.012);
      { const l = add(g, new THREE.SphereGeometry(R * 0.6, 16, 8, 0, PI * 2, PI / 2, PI / 2), lm, 0, h - 0.025, 0); l.scale.y = (h - 0.04) / (R * 0.6); l.castShadow = false; }
      break;
    case 'tartaruga':
      B(g, w, 0.03, d, mat('laca', cor), 0, h - 0.03, 0, 0.01);
      { const cp = add(g, new THREE.SphereGeometry(0.5, 20, 10, 0, PI * 2, PI / 2, PI / 2), matVidroCor('#f2efe6', 0.85), 0, h - 0.03, 0); cp.scale.set(w - 0.04, (h - 0.03) * 2, d - 0.04); }
      for (let i = 0; i < 3; i++) B(g, w - 0.04, 0.008, 0.01, mat('laca', cor), 0, h * 0.35, -d * 0.25 + i * d * 0.25, 0.003);
      esfera(g, 0.025, lm, 0, h * 0.5, 0, 1, 1, 1, 8); break;
    case 'ripado': {
      B(g, w, 0.02, d, mat('madeira', cor), 0, h - 0.02, 0, 0.004);
      for (let i = 0; i < 9; i++) B(g, w / 9 - 0.012, h - 0.04, d - 0.02, mat('madeira', cor), -w / 2 + w / 18 + i * w / 9, 0.02, 0, 0.003);
      B(g, w - 0.03, 0.006, d - 0.03, lm, 0, 0.006, 0, 0.002).castShadow = false;
      B(g, w, 0.02, d, mat('madeira', cor), 0, 0, 0, 0.004).visible = false;
      break;
    }
    case 'cristal': {
      cyl(g, R, R, 0.04, mat('metal', cor), 0, h - 0.04, 0, 32);
      const pos = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 18 - r * 4; i++) { const a = i / (18 - r * 4) * PI * 2, rr = (R - 0.03) * (1 - r * 0.28); pos.push({ x: Math.cos(a) * rr, y: h - 0.04 - (h - 0.06) / 2 * (0.6 + r * 0.25), z: Math.sin(a) * rr, s: 1, sy: (h - 0.06) * (0.55 + r * 0.22) }); }
      lote(g, new THREE.CylinderGeometry(0.007, 0.007, 1, 5), matVidroCor('#e6f2f6', 0.55), pos);
      lampada(g, lm, 0, h - 0.1, 0, 0.04); break;
    }
    default: cyl(g, R, R, h, m, 0, 0, 0, 28);
  }
}

// ================================================================== arandelas e luminárias de parede
function lrArandela(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k, m = mat('metal', cor), lm = lampMat(g);
  const zb = -d / 2, placa = (pw, ph, y0 = 0, pz = 0.015) => B(g, pw, ph, pz, m, 0, y0, zb + pz / 2, 0.004);
  switch (k) {
    case 'tubo': {
      const r = Math.min(w, d) / 2 - 0.002;
      placa(w * 0.8, h * 0.3, h * 0.55, 0.012);
      cyl(g, r, r, h, m, 0, 0, zb + d - r, 20);
      cyl(g, r - 0.004, r - 0.004, 0.004, lm, 0, -0.001, zb + d - r, 16).castShadow = false; break;
    }
    case 'globo': {
      placa(0.09, 0.12, h * 0.3, 0.02);
      B(g, 0.02, 0.02, d * 0.4, m, 0, h * 0.32, zb + d * 0.2, 0.004);
      const r = Math.min(w / 2, h / 2) - 0.005;
      esfera(g, r, matVidroCor('#f4eee0', 0.6), 0, h - r, zb + d - r, 1, 1, 1, 18).castShadow = false;
      esfera(g, r * 0.4, lm, 0, h - r, zb + d - r, 1, 1, 1, 10); break;
    }
    case 'meiaLua': {
      const cp = add(g, new THREE.CylinderGeometry(w / 2, w / 2, h, 28, 1, false, -PI / 2, PI), mat('laca', cor), 0, h / 2, zb); cp.scale.z = (d - 0.002) / (w / 2);
      B(g, w * 0.8, 0.004, d * 0.6, lm, 0, h - 0.004, zb + d * 0.32, 0.002).castShadow = false; break;
    }
    case 'barraEspelho':
      B(g, 0.06, 0.05, 0.012, m, 0, 0.005, zb + 0.006, 0.004);
      B(g, 0.02, 0.02, d - 0.04, m, 0, 0.02, zb + (d - 0.04) / 2, 0.004);
      B(g, w, h * 0.6, 0.04, m, 0, h * 0.2, zb + d - 0.02, 0.01);
      B(g, w - 0.02, 0.006, 0.03, lm, 0, h * 0.2 - 0.004, zb + d - 0.02, 0.002).castShadow = false; break;
    case 'tartaruga': case 'emergencia':
      B(g, w, h, 0.03, mat('laca', cor), 0, 0, zb + 0.015, 0.01);
      if (k === 'emergencia') { for (const s of [-1, 1]) B(g, w * 0.3, h * 0.6, d - 0.03, lm, s * w * 0.28, h * 0.2, zb + 0.03 + (d - 0.03) / 2, 0.006); B(g, 0.03, 0.01, 0.004, matNeon('#4cff6a'), 0, h * 0.4, zb + d, 0.002); }
      else { const cp = add(g, new THREE.SphereGeometry(0.5, 20, 10, 0, PI), matVidroCor('#f2efe6', 0.85), 0, h / 2, zb + 0.03); cp.scale.set(w - 0.04, h - 0.03, (d - 0.03) * 2); cp.castShadow = false; esfera(g, 0.02, lm, 0, h / 2, zb + 0.05, 1, 1, 1, 8); }
      break;
    case 'cupula': {
      placa(0.08, 0.1, h * 0.25, 0.02);
      haste(g, [0, h * 0.3, zb + 0.02], [0, h * 0.42, zb + d - w / 2], 0.006, mat('metal', '#c9a05a'));
      const R = w / 2 - 0.005;
      add(g, new THREE.CylinderGeometry(R * 0.7, R, h * 0.55, 28, 1, true), matDuplo('tecido', cor), 0, h * 0.42 + h * 0.275, zb + d - R);
      esfera(g, 0.03, lm, 0, h * 0.6, zb + d - R, 1, 1, 1, 10); break;
    }
    case 'gaiola': {
      placa(0.1, 0.1, h * 0.55, 0.02);
      B(g, 0.02, 0.02, d - w / 2, m, 0, h * 0.6, zb + (d - w / 2) / 2, 0.004);
      const R = w / 2 - 0.005, cz = zb + d - R;
      aro(g, R, 0.004, m, 0, 0.005, cz); aro(g, R, 0.004, m, 0, h * 0.62, cz);
      for (let i = 0; i < 8; i++) { const a = i * PI / 4; cyl(g, 0.003, 0.003, h * 0.62, m, Math.cos(a) * R, 0.005, cz + Math.sin(a) * R, 4); }
      lampada(g, lm, 0, h * 0.3, cz, 0.04); break;
    }
    case 'balizador':
      B(g, w, h, 0.02, m, 0, 0, zb + 0.01, 0.004);
      B(g, w * 0.8, h * 0.25, d - 0.02, m, 0, h * 0.55, zb + 0.02 + (d - 0.02) / 2, 0.004);
      B(g, w * 0.7, 0.004, d - 0.03, lm, 0, h * 0.55 - 0.004, zb + 0.02 + (d - 0.03) / 2, 0.002).castShadow = false; break;
    case 'braco': {
      placa(0.12, 0.12, h * 0.3, 0.02);
      haste(g, [0, h * 0.5, zb + 0.02], [0, h - 0.02, zb + d * 0.4], 0.008, m);
      haste(g, [0, h - 0.02, zb + d * 0.4], [0, h * 0.75, zb + d - w / 2], 0.008, m);
      const R = w / 2 - 0.005;
      torno(g, [[0.01, h * 0.75 - 0.02], [R * 0.4, h * 0.7], [R, h * 0.35]], matDuplo('metal', cor), 0, 0, zb + d - R, 24);
      cyl(g, R * 0.9, R * 0.9, 0.004, lm, 0, h * 0.35, zb + d - R, 18).castShadow = false; break;
    }
    case 'vela':
      placa(0.08, 0.14, h * 0.2, 0.02);
      for (const s of [-1, 1]) {
        haste(g, [0, h * 0.3, zb + 0.02], [s * (w / 2 - 0.03), h * 0.38, zb + d - 0.03], 0.007, m);
        cyl(g, 0.025, 0.018, 0.02, m, s * (w / 2 - 0.03), h * 0.38, zb + d - 0.03, 10);
        cyl(g, 0.01, 0.01, h * 0.35, mat('laca', '#f4f2ee'), s * (w / 2 - 0.03), h * 0.4, zb + d - 0.03, 8);
        esfera(g, 0.012, lm, s * (w / 2 - 0.03), h * 0.82, zb + d - 0.03, 1, 1.8, 1, 8);
      }
      break;
    case 'nuvem': {
      const pts = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * PI; pts.push([Math.cos(a) * w / 2, Math.sin(a) * h * (0.6 + 0.35 * Math.abs(Math.sin(a * 3)))]); }
      const s = new THREE.Shape(); s.moveTo(-w / 2, 0); pts.forEach(([x, y]) => s.lineTo(x, Math.min(h, y))); s.lineTo(w / 2, 0);
      const mesh = add(g, new THREE.ExtrudeGeometry(s, { depth: d - 0.01, bevelEnabled: false }), lm, 0, 0, zb + 0.005); void mesh;
      break;
    }
    case 'neon': {
      B(g, w, h, 0.006, matVidroCor('#ffffff', 0.15), 0, 0, zb + 0.003, 0.004).castShadow = false;
      const nm = matNeon(cor);
      const tracos = [[[-0.25, 0.2], [-0.25, 0.05], [-0.15, 0.2], [-0.15, 0.05]], [[-0.07, 0.05], [-0.07, 0.2], [0.03, 0.2], [0.03, 0.05], [-0.07, 0.05]], [[0.12, 0.05], [0.12, 0.2], [0.24, 0.05], [0.24, 0.2]]];
      for (const t of tracos) for (let i = 1; i < t.length; i++) haste(g, [t[i - 1][0] * w / 0.6, t[i - 1][1] * h / 0.25, zb + 0.016], [t[i][0] * w / 0.6, t[i][1] * h / 0.25, zb + 0.016], 0.006, nm, 6);
      void lm; break;
    }
    case 'cordao': {
      const n = Math.max(4, Math.round(w / 0.3));
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, y = (t) => h - 0.02 - Math.sin(PI * ((t * n) % 1)) * 0.0 - 0.12 * Math.sin(PI * t * 3) ** 2;
        haste(g, [-w / 2 + t0 * w, y(t0), zb + 0.05], [-w / 2 + t1 * w, y(t1), zb + 0.05], 0.003, mat('laca', '#1c1c1c'), 4).castShadow = false;
        const x = -w / 2 + (t0 + 0.5 / n) * w, yy = y(t0 + 0.5 / n);
        cyl(g, 0.012, 0.012, 0.03, m, x, yy - 0.04, zb + 0.05, 8);
        esfera(g, 0.025, lm, x, yy - 0.065, zb + 0.05, 1, 1.2, 1, 10);
      }
      for (const s of [-1, 1]) B(g, 0.02, 0.04, 0.03, m, s * (w / 2 - 0.01), h - 0.04, zb + 0.015, 0.004);
      break;
    }
    case 'noturna':
      B(g, w, h, d * 0.4, mat('laca', cor), 0, 0, zb + d * 0.2, 0.01);
      add(g, new THREE.SphereGeometry(w * 0.45, 14, 8, 0, PI * 2, 0, PI / 2), lm, 0, h * 0.5, zb + d * 0.4).rotation.x = PI / 2; break;
    default: placa(w, h); lampada(g, lm, 0, h / 2, 0, Math.min(w, h) * 0.3);
  }
}

// ================================================================== abajures
function lrAbajur(g, it, c) {
  const { w, h, cor } = it, k = c.cfg?.k, lm = lampMat(g), R = w / 2 - 0.005;
  switch (k) {
    case 'cogumelo':
      torno(g, [[R * 0.45, 0], [R * 0.4, 0.02], [R * 0.16, h * 0.15], [R * 0.16, h * 0.62]], mat('laca', cor), 0, 0, 0, 28);
      add(g, new THREE.SphereGeometry(R, 32, 12, 0, PI * 2, 0, PI / 2), mat('laca', cor), 0, h * 0.62, 0).scale.y = (h * 0.38) / R;
      cyl(g, R * 0.85, R * 0.85, 0.004, lm, 0, h * 0.62 - 0.002, 0, 24).castShadow = false; break;
    case 'ceramica':
      torno(g, [[0.06, 0], [R * 0.45, h * 0.08], [R * 0.55, h * 0.3], [R * 0.3, h * 0.5], [0.03, h * 0.55]], mat('ceramica'), 0, 0, 0, 28);
      add(g, new THREE.CylinderGeometry(R * 0.68, R, h * 0.42, 32, 1, true), matDuplo('tecido', cor), 0, h * 0.58 + h * 0.21, 0);
      esfera(g, 0.035, lm, 0, h * 0.72, 0, 1, 1, 1, 10); break;
    case 'bola':
      cyl(g, R * 0.5, R * 0.55, h * 0.12, mat('madeira', '#a5774b'), 0, 0, 0, 20);
      esfera(g, Math.min(R, (h * 0.88) / 2), matVidroCor('#fbf6ea', 0.8), 0, h * 0.12 + Math.min(R, (h * 0.88) / 2), 0, 1, 1, 1, 24).castShadow = false;
      esfera(g, 0.035, lm, 0, h * 0.5, 0, 1, 1, 1, 10); break;
    case 'tripe':
      for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; haste(g, [Math.cos(a) * R * 0.75, 0.005, Math.sin(a) * R * 0.75], [0, h * 0.55, 0], 0.008, mat('madeira', '#a5774b')); }
      add(g, new THREE.CylinderGeometry(R * 0.75, R, h * 0.42, 28, 1, true), matDuplo('tecido', cor), 0, h * 0.58, 0);
      esfera(g, 0.03, lm, 0, h * 0.6, 0, 1, 1, 1, 10); break;
    case 'portatil':
      cyl(g, R * 0.7, R * 0.75, 0.02, mat('metal', cor), 0, 0, 0, 20);
      cyl(g, 0.01, 0.01, h * 0.7, mat('metal', cor), 0, 0.02, 0, 8);
      add(g, new THREE.SphereGeometry(R, 24, 10, 0, PI * 2, 0, PI / 2), mat('metal', cor), 0, h * 0.72, 0).scale.y = (h * 0.28) / R;
      cyl(g, R * 0.85, R * 0.85, 0.004, lm, 0, h * 0.72 - 0.002, 0, 20).castShadow = false; break;
    default: cyl(g, R, R, h, mat('laca', cor), 0, 0, 0, 20);
  }
}

// ================================================================== luminárias de piso
function lrPiso(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k, lm = lampMat(g), R = Math.min(w, d) / 2 - 0.005;
  const mt = mat('metal', k === 'coluna' || k === 'torchere' ? cor : '#2b2b2b');
  switch (k) {
    case 'coluna':
      B(g, w * 0.9, 0.02, d * 0.9, mt, 0, 0, 0, 0.004);
      B(g, w * 0.5, h - 0.02, d * 0.5, mt, 0, 0.02, 0, 0.006);
      B(g, w * 0.2, h - 0.08, 0.01, matNeon('#9a7cff'), 0, 0.05, d * 0.25, 0.003); void lm; break;
    case 'papel':
      cyl(g, R * 0.5, R * 0.5, 0.02, mt, 0, 0, 0, 16);
      add(g, new THREE.CylinderGeometry(R, R, h - 0.02, 28, 1, true), matVidroCor('#fbf8f0', 0.78), 0, 0.02 + (h - 0.02) / 2, 0).castShadow = false;
      for (let i = 0; i < 7; i++) aro(g, R, 0.002, mat('laca', '#d8d0c0'), 0, 0.03 + i * (h - 0.04) / 6, 0, PI / 2, 28);
      cyl(g, 0.02, 0.02, h * 0.8, lm, 0, h * 0.1, 0, 8).castShadow = false; break;
    case 'cupula': case 'mesa':
      cyl(g, R * 0.6, R * 0.62, 0.025, mt, 0, 0, 0, 24);
      cyl(g, 0.012, 0.012, h * 0.7, mat('metal', '#c9a05a'), 0, 0.025, 0, 10);
      if (k === 'mesa') cyl(g, R * 0.75, R * 0.75, 0.02, mat('madeira', '#a5774b'), 0, h * 0.4, 0, 24);
      add(g, new THREE.CylinderGeometry(R * 0.75, R, h * 0.28, 32, 1, true), matDuplo('tecido', cor), 0, h * 0.72 + h * 0.14 - 0.01, 0);
      esfera(g, 0.035, lm, 0, h * 0.82, 0, 1, 1, 1, 10); break;
    case 'torchere':
      cyl(g, R * 0.8, R * 0.85, 0.025, mt, 0, 0, 0, 24);
      cyl(g, 0.012, 0.012, h - 0.12, mt, 0, 0.025, 0, 10);
      torno(g, [[0.015, 0], [R * 0.4, 0.04], [R, 0.1]], matDuplo('metal', cor), 0, h - 0.1, 0, 28);
      cyl(g, R * 0.85, R * 0.85, 0.004, lm, 0, h - 0.02, 0, 20).castShadow = false; break;
    case 'arvore': {
      cyl(g, R * 0.5, R * 0.55, 0.025, mt, 0, 0, 0, 24);
      cyl(g, 0.012, 0.012, h * 0.75, mt, 0, 0.025, 0, 10);
      for (let i = 0; i < 3; i++) {
        const a = i * 2 * PI / 3, x = Math.cos(a) * (R - 0.1), z = Math.sin(a) * (R - 0.1), y = h * (0.62 + i * 0.1);
        haste(g, [0, h * 0.5 + i * 0.08, 0], [x, y, z], 0.007, mt);
        add(g, new THREE.CylinderGeometry(0.06, 0.09, 0.14, 20, 1, true), matDuplo('tecido', cor), x, y + 0.03, z);
        esfera(g, 0.025, lm, x, y + 0.02, z, 1, 1, 1, 8);
      }
      break;
    }
    default: cyl(g, R, R, h, mt, 0, 0, 0, 20);
  }
}

// ================================================================== LED de sobrepor e fitas
function lrLed(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k, lm = lampMat(g), al = mat('metal', cor === '#f4f2ee' ? '#d8dadc' : cor);
  const fitaX = (x0, x1, y, z, r = 0.005) => B(g, Math.abs(x1 - x0), r, r, lm, (x0 + x1) / 2, y, z, 0.001);
  switch (k) {
    case 'perfil': case 'calha': case 'hermetica':
      B(g, w, h * 0.6, d, k === 'hermetica' ? mat('laca', '#dcdcdc') : al, 0, h * 0.4, 0, 0.004);
      if (k === 'calha') cilX(g, 0.013, w - 0.06, lm, 0, h * 0.5, 0, 10);
      else B(g, w - 0.01, h * 0.4, d * 0.8, k === 'hermetica' ? matVidroCor('#f3f3f3', 0.85) : lm, 0, 0, 0, 0.003).castShadow = false;
      if (k === 'hermetica') cilX(g, 0.012, w - 0.1, lm, 0, h * 0.25, 0, 8);
      break;
    case 'moldura': case 'perfilL': {
      const t = 0.04, L = k === 'perfilL';
      const barra = (x, z, ww, dd) => { B(g, ww, h * 0.6, dd, al, x, h * 0.4, z, 0.003); B(g, ww - 0.004, h * 0.4, dd * 0.7, lm, x, 0, z, 0.002).castShadow = false; };
      barra(0, -d / 2 + t / 2, w, t); barra(-w / 2 + t / 2, 0, t, d - 2 * t);
      if (!L) { barra(0, d / 2 - t / 2, w, t); barra(w / 2 - t / 2, 0, t, d - 2 * t); }
      else barra(-w / 2 + t / 2, d / 2 - t / 2, t, t);
      break;
    }
    case 'sanca':
      B(g, w, h, 0.02, mat('laca', '#f4f2ee'), 0, 0, -d / 2 + 0.01, 0.002);
      fitaX(-w / 2 + 0.01, w / 2 - 0.01, h * 0.5, -d / 2 + 0.03, 0.008); break;
    case 'contorno': {
      const z = -d / 2 + 0.006;
      fitaX(-w / 2, w / 2, 0, z, 0.008); fitaX(-w / 2, w / 2, h - 0.008, z, 0.008);
      for (const s of [-1, 1]) B(g, 0.008, h, 0.008, lm, s * (w / 2 - 0.004), 0, z, 0.001);
      break;
    }
    case 'contornoPiso':
      fitaX(-w / 2, w / 2, 0, -d / 2 + 0.005, 0.01); fitaX(-w / 2, w / 2, 0, d / 2 - 0.005, 0.01);
      for (const s of [-1, 1]) B(g, 0.01, 0.01, d, lm, s * (w / 2 - 0.005), 0, 0, 0.001);
      break;
    case 'fita': B(g, w, h * 0.5, d * 0.6, al, 0, h * 0.5, -d / 2 + d * 0.3, 0.001); fitaX(-w / 2 + 0.005, w / 2 - 0.005, 0, -d / 2 + d * 0.3, Math.min(h, 0.008)); break;
    case 'barra': B(g, w, h, d * 0.7, mat('laca', '#f4f2ee'), 0, 0, -d / 2 + d * 0.35, 0.004); B(g, w - 0.04, 0.004, d * 0.5, lm, 0, -0.001, -d / 2 + d * 0.35, 0.002); esfera(g, 0.006, mat('laca', '#222'), w / 2 - 0.03, h / 2, -d / 2 + d * 0.72, 1, 1, 1, 6); break;
    case 'painel': B(g, w, h * 0.6, d, al, 0, h * 0.4, 0, 0.004); B(g, w - 0.02, h * 0.4, d - 0.02, lm, 0, 0, 0, 0.003).castShadow = false; break;
    case 'painelRed': cyl(g, w / 2, w / 2, h * 0.4, al, 0, h * 0.6, 0, 32); cyl(g, w / 2 - 0.012, w / 2 - 0.012, h * 0.6, lm, 0, 0, 0, 32).castShadow = false; break;
    default: B(g, w, h, d, lm, 0, 0, 0, 0.002);
  }
}

// ================================================================== spots e trilhos
function spotCil(g, m, lm, x, y, z, hs = 0.12, r = 0.04, inc = 0) {
  const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.x = inc; g.add(p);
  cyl(p, r, r, hs, m, 0, -hs, 0, 18);
  cyl(p, r - 0.006, r - 0.006, 0.004, lm, 0, -hs - 0.001, 0, 14).castShadow = false;
  return p;
}
function lrSpot(g, it, c) {
  const { w, d, h, cor } = it, cfg = c.cfg || {}, k = cfg.k, m = mat('metal', cor), lm = lampMat(g);
  const trilho = (x0, x1, z, y) => B(g, Math.abs(x1 - x0), 0.035, 0.035, m, (x0 + x1) / 2, y, z, 0.004);
  switch (k) {
    case 'cilindro': B(g, 0.08, 0.008, 0.08, m, 0, h - 0.008, 0, 0.002); spotCil(g, m, lm, 0, h - 0.008, 0, h - 0.008, Math.min(w, d) / 2 - 0.002); break;
    case 'cilindro3': for (let i = -1; i <= 1; i++) { const x = i * (w / 2 - 0.06); B(g, 0.08, 0.008, 0.08, m, x, h - 0.008, 0, 0.002); spotCil(g, m, lm, x, h - 0.008, 0, h - 0.008, 0.045); } break;
    case 'direcionavel':
      B(g, w, 0.03, d * 0.7, m, 0, h - 0.03, 0, 0.006);
      for (const s of [-1, 1]) { const p = spotCil(g, m, lm, s * w * 0.25, h - 0.04, 0, 0.09, 0.035, s * 0.35); void p; }
      break;
    case 'quadradoDuplo':
      B(g, w, 0.008, d, m, 0, h - 0.008, 0, 0.002);
      for (const s of [-1, 1]) { B(g, w / 2 - 0.02, h - 0.012, d - 0.02, mat('laca', '#141414'), s * w / 4, 0.004, 0, 0.002); cyl(g, 0.025, 0.025, 0.004, lm, s * w / 4, 0.0, 0, 14).castShadow = false; }
      break;
    case 'kit6':
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = -w / 2 + 0.05 + i * (w - 0.1) / 2, z = -d / 2 + 0.05 + j * (d - 0.1); cyl(g, 0.045, 0.045, h, m, x, 0, z, 18); cyl(g, 0.03, 0.03, 0.004, lm, x, -0.001, z, 14).castShadow = false; }
      break;
    case 'trilho': case 'trilhoPend': case 'magnetico': {
      const yb = k === 'trilhoPend' ? 0.2 : h - 0.035;
      if (k === 'trilhoPend') { for (const s of [-1, 1]) cyl(g, 0.002, 0.002, h - yb - 0.035, mat('laca', '#1c1c1c'), s * (w / 2 - 0.1), yb + 0.035, 0, 4).castShadow = false; for (const s of [-1, 1]) cyl(g, 0.025, 0.025, 0.01, m, s * (w / 2 - 0.1), h - 0.01, 0, 10); }
      if (k === 'magnetico') { B(g, w, 0.04, d, m, 0, h - 0.04, 0, 0.003); B(g, w * 0.35, 0.006, d * 0.6, lm, w * 0.25, h - 0.046, 0, 0.002).castShadow = false; for (let i = 0; i < 3; i++) spotCil(g, m, lm, -w / 2 + 0.15 + i * 0.22, h - 0.04, 0, h - 0.05, 0.018); break; }
      trilho(-w / 2, w / 2, 0, yb);
      const n = cfg.n || 3;
      for (let i = 0; i < n; i++) { const x = -w / 2 + (w / n) * (i + 0.5); B(g, 0.03, 0.03, 0.03, m, x, yb - 0.03, 0, 0.004); spotCil(g, m, lm, x, yb - 0.03, 0, Math.min(0.09, yb - 0.035), 0.03, 0.3 * (i % 2 ? 1 : -1)); }
      break;
    }
    case 'trilhoL': {
      const yb = h - 0.035;
      trilho(-w / 2, w / 2, -d / 2 + 0.0175, yb);
      B(g, 0.035, 0.035, d - 0.035, m, -w / 2 + 0.0175, yb, 0.0175, 0.004);
      const n = cfg.n || 4;
      for (let i = 0; i < n; i++) { const ao = i < n / 2; const x = ao ? -w / 2 + 0.3 + i * 0.5 : -w / 2 + 0.0175, z = ao ? -d / 2 + 0.0175 : -d / 2 + 0.3 + (i - n / 2) * 0.4; B(g, 0.03, 0.03, 0.03, m, x, yb - 0.03, z, 0.004); spotCil(g, m, lm, x, yb - 0.03, z, 0.09, 0.03, 0.25); }
      break;
    }
    case 'garra':
      B(g, 0.04, 0.04, d, m, 0, 0, 0, 0.006);
      B(g, 0.04, 0.012, d * 0.7, m, 0, 0.06, -d * 0.15, 0.003);
      haste(g, [0, 0.07, d * 0.2], [0, h - 0.06, 0], 0.005, m);
      spotCil(g, m, lm, 0, h, 0, 0.06, 0.03, 0.6);
      break;
    default: cyl(g, w / 2, w / 2, h, m, 0, 0, 0, 16);
  }
}

// ================================================================== lazer, exercício e bebê
function lrLazer(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k, m = corpo(cor), mt = mat('metal', '#2b2b2b'), preto = mat('laca', '#18181b');
  const tec = mat('tecido', cor);
  switch (k) {
    case 'tvPedestal': {
      B(g, w * 0.5, 0.03, d * 0.9, mt, 0, 0, 0, 0.01);
      B(g, 0.06, h * 0.55, 0.06, mt, 0, 0.03, -d * 0.2, 0.008);
      const tvH = 0.71, y0 = h - tvH;
      B(g, w, tvH, 0.05, preto, 0, y0, -d * 0.2 + 0.05, 0.008);
      B(g, w - 0.02, tvH - 0.02, 0.004, matTelaLig(), 0, y0 + 0.01, -d * 0.2 + 0.077, 0.002);
      B(g, w * 0.4, 0.02, d * 0.5, mt, 0, h * 0.2, -d * 0.05, 0.004);
      break;
    }
    case 'projetor':
      B(g, 0.12, 0.01, 0.12, mt, 0, h - 0.01, 0, 0.003); cyl(g, 0.012, 0.012, h - 0.13, mt, 0, 0.12, 0, 8);
      B(g, w, 0.12, d, mat('laca', cor), 0, 0, 0, 0.02);
      cyl(g, 0.035, 0.035, 0.02, mat('vidro'), w * 0.2, 0.06, d / 2, 16).rotation.x = PI / 2;
      break;
    case 'tela': {
      // tela baixada: a caixa fica no forro (topo) e o pano desce até o fim da altura do item
      B(g, w, 0.10, d, mat('laca', cor), 0, h - 0.10, 0, 0.02);
      B(g, w - 0.10, h - 0.12, 0.004, mat('laca', '#f8f8f6'), 0, 0.02, 0.0, 0.001);
      B(g, w - 0.08, 0.02, 0.02, mt, 0, 0.0, 0, 0.004);
      break;
    }
    case 'console':
      B(g, w * 0.7, h, d, mat('laca', '#f4f4f4'), -w * 0.15, 0, 0, 0.01);
      B(g, w * 0.7 - 0.02, 0.006, d * 0.6, preto, -w * 0.15, h * 0.5, 0, 0.002);
      B(g, 0.15, 0.04, 0.1, preto, w / 2 - 0.08, 0, d * 0.15, 0.02);
      break;
    case 'caixaTorre': case 'subwoofer': case 'caixaFesta':
      B(g, w, h, d, m, 0, 0, 0, 0.012);
      for (const [y, r] of k === 'caixaTorre' ? [[0.86, 0.025], [0.7, 0.07], [0.45, 0.07], [0.2, 0.07]] : k === 'subwoofer' ? [[0.5, 0.13]] : [[0.72, 0.1], [0.32, 0.12]]) {
        cyl(g, Math.min(r, w * 0.42), Math.min(r, w * 0.42), 0.012, mat('laca', '#333'), 0, h * y, d / 2 - 0.004, 24).rotation.x = PI / 2;
        if (k === 'caixaFesta') aro(g, Math.min(r, w * 0.42) + 0.01, 0.004, matNeon('#b44dff'), 0, h * y, d / 2 + 0.004, 0, 24);
      }
      if (k === 'caixaFesta') B(g, w * 0.6, 0.03, 0.04, mt, 0, h - 0.03, 0, 0.01);
      break;
    case 'violao': {
      for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3 + PI / 2; haste(g, [Math.cos(a) * w * 0.4, 0.005, Math.sin(a) * d * 0.4], [0, 0.35, -d * 0.05], 0.008, mt); }
      const corpoV = new THREE.Group(); corpoV.position.set(0, 0.06, 0.03); corpoV.rotation.x = -0.18; g.add(corpoV);
      const cx = mat('madeira', cor);
      cyl(corpoV, 0.18, 0.18, 0.09, cx, 0, 0.2, 0, 28).rotation.x = PI / 2;
      cyl(corpoV, 0.14, 0.14, 0.09, cx, 0, 0.45, 0, 28).rotation.x = PI / 2;
      cyl(corpoV, 0.045, 0.045, 0.002, preto, 0, 0.36, 0.046, 16).rotation.x = PI / 2;
      B(corpoV, 0.05, 0.42, 0.025, mat('madeira', '#3b2a1e'), 0, 0.55, 0.01, 0.004);
      B(corpoV, 0.07, 0.15, 0.03, mat('madeira', '#3b2a1e'), 0, 0.95 - 0.06, 0.0, 0.006);
      break;
    }
    case 'piano': {
      B(g, w, 0.05, d, m, 0, h - 0.11, 0, 0.006);
      B(g, w, h - 0.06, 0.04, m, 0, 0.0, -d / 2 + 0.02, 0.006);
      for (const s of [-1, 1]) B(g, 0.04, h - 0.11, d - 0.04, m, s * (w / 2 - 0.02), 0, 0.02, 0.006);
      B(g, w - 0.1, 0.02, d * 0.4, mat('laca', '#f4f4f4'), 0, h - 0.13, d * 0.1, 0.002);
      for (let i = 0; i < 36; i++) B(g, 0.012, 0.014, d * 0.24, preto, -w / 2 + 0.08 + i * (w - 0.16) / 35, h - 0.11, 0.0, 0.002);
      const pv = eixo(g, 0, h - 0.06, -d / 2 + 0.06);
      B(pv, w - 0.08, 0.02, d * 0.5, m, 0, 0, d * 0.25, 0.004);
      parte(g, pv, { grupo: 'portas', r: [-1.4, 0, 0] });
      break;
    }
    case 'teclado':
      for (const s of [-1, 1]) haste(g, [-w * 0.3, 0.01, s * (d / 2 - 0.04)], [w * 0.3, h * 0.82, -s * (d / 2 - 0.12)], 0.013, mt), haste(g, [w * 0.3, 0.01, s * (d / 2 - 0.04)], [-w * 0.3, h * 0.82, -s * (d / 2 - 0.12)], 0.013, mt);
      B(g, w, h * 0.12, 0.32, preto, 0, h * 0.88, 0, 0.01);
      B(g, w - 0.12, 0.012, 0.13, mat('laca', '#f4f4f4'), 0, h - 0.012, 0.08, 0.002);
      break;
    case 'ergometrica':
      B(g, 0.08, 0.05, d * 0.9, mt, 0, 0, 0, 0.01); for (const s of [-1, 1]) B(g, w, 0.05, 0.06, mt, 0, 0, s * (d / 2 - 0.03), 0.01);
      haste(g, [0, 0.05, -d * 0.3], [0, 0.85, -d * 0.12], 0.025, m);
      haste(g, [0, 0.05, d * 0.3], [0, h - 0.15, d * 0.3], 0.025, m);
      B(g, 0.2, 0.06, 0.26, preto, 0, 0.85, -d * 0.12, 0.02);
      cyl(g, 0.2, 0.2, 0.06, m, 0, 0.32, 0.05, 24).rotation.z = PI / 2;
      B(g, w * 0.95, 0.03, 0.03, preto, 0, h - 0.15, d * 0.33, 0.01);
      B(g, 0.15, 0.1, 0.03, mat('tela'), 0, h - 0.1, d * 0.3, 0.008);
      break;
    case 'esteira': {
      // fechada: plataforma em pé; aberta: plataforma deitada para a frente (`frente` reserva o espaço)
      B(g, w, 0.06, d, mt, 0, 0, 0, 0.01);
      for (const s of [-1, 1]) B(g, 0.05, h - 0.06, 0.06, m, s * (w / 2 - 0.03), 0.06, -d / 2 + 0.06, 0.01);
      B(g, w, 0.12, 0.2, m, 0, h - 0.12, -d / 2 + 0.12, 0.02);
      B(g, 0.2, 0.08, 0.03, mat('tela'), 0, h - 0.06, -d / 2 + 0.2, 0.008);
      const pv = eixo(g, 0, 0.1, -d / 2 + 0.15);
      B(pv, w - 0.12, 1.22, 0.1, m, 0, 0, 0.05, 0.02);
      B(pv, w - 0.2, 1.17, 0.01, preto, 0, 0.02, 0.105, 0.003);
      parte(g, pv, { grupo: 'portas', r: [PI / 2 - 0.04, 0, 0], d: [0, -0.04, 0] });
      break;
    }
    case 'halteres':
      for (const s of [-1, 1]) haste(g, [s * (w / 2 - 0.04), 0.01, d * 0.3], [s * (w / 2 - 0.04), h - 0.05, -d * 0.2], 0.018, mt);
      for (let i = 0; i < 3; i++) {
        const y = 0.2 + i * 0.22, z = d * 0.2 - i * 0.16;
        B(g, w - 0.04, 0.02, 0.1, mt, 0, y, z, 0.004);
        for (const s of [-1, 1]) { cyl(g, 0.045 + i * 0.008, 0.045 + i * 0.008, 0.05, preto, s * 0.11, y + 0.05 + i * 0.008, z, 16).rotation.z = PI / 2; cyl(g, 0.045 + i * 0.008, 0.045 + i * 0.008, 0.05, preto, s * (w / 2 - 0.12), y + 0.05 + i * 0.008, z, 16).rotation.z = PI / 2; }
      }
      break;
    case 'yoga': B(g, w, h, d, tec, 0, 0, 0, 0.002); break;
    case 'saco':
      B(g, 0.14, 0.02, 0.14, mt, 0, h - 0.02, 0, 0.004);
      for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; haste(g, [0, h - 0.06, 0], [Math.cos(a) * 0.12, h - 0.4, Math.sin(a) * 0.12], 0.004, mt, 4); }
      cyl(g, Math.min(w, d) / 2 - 0.04, Math.min(w, d) / 2 - 0.04, h - 0.42, mat('laca', cor), 0, 0.02, 0, 24);
      break;
    case 'bike': {
      const parede = c.cfg?.parede, R = 0.33;
      const zc = parede ? 0 : 0.0, yr = parede ? h / 2 : R + 0.02;
      if (parede) { for (const s of [-1, 1]) { B(g, 0.06, 0.06, 0.04, mt, s * 0.25, h * 0.6, -d / 2 + 0.02, 0.006); B(g, 0.03, 0.03, d - 0.08, mt, s * 0.25, h * 0.62, -d / 2 + 0.04 + (d - 0.08) / 2, 0.004); } }
      else { B(g, 0.5, 0.03, d * 0.9, mt, -w / 2 + 0.3, 0, 0, 0.004); B(g, 0.04, 0.45, 0.04, mt, -w / 2 + 0.3, 0, 0, 0.004); }
      for (const s of [-1, 1]) { aro(g, R, 0.018, preto, s * (w / 2 - R - 0.01), yr, zc, 0, 32); aro(g, R * 0.9, 0.004, mat('metal', '#b9bcc0'), s * (w / 2 - R - 0.01), yr, zc, 0, 24); }
      const qm = mat('metal', cor), xs = -(w / 2 - R - 0.01), xf = w / 2 - R - 0.01;
      haste(g, [xs, yr, zc], [0, yr + 0.03, zc], 0.015, qm); haste(g, [0, yr + 0.03, zc], [xf - 0.08, yr + 0.38, zc], 0.016, qm);
      haste(g, [xs + 0.18, yr + 0.38, zc], [xf - 0.08, yr + 0.38, zc], 0.016, qm); haste(g, [xs, yr, zc], [xs + 0.18, yr + 0.38, zc], 0.013, qm);
      haste(g, [0, yr + 0.03, zc], [xs + 0.18, yr + 0.38, zc], 0.016, qm); haste(g, [xf, yr, zc], [xf - 0.1, yr + 0.5, zc], 0.016, qm);
      B(g, 0.06, 0.03, Math.min(0.42, d - 0.06), preto, xf - 0.1, Math.min(h, yr + 0.5) - 0.03, zc, 0.01);
      B(g, 0.22, 0.04, 0.1, preto, xs + 0.18, Math.min(h - 0.06, yr + 0.42), zc, 0.015);
      break;
    }
    case 'patinete':
      B(g, w * 0.8, 0.05, d * 0.35, preto, 0, 0.08, 0, 0.01);
      for (const s of [-1, 1]) { cyl(g, 0.08, 0.08, 0.05, preto, s * (w / 2 - 0.08), 0.055, 0, 20).rotation.x = PI / 2; }
      B(g, w * 0.9, 0.04, 0.04, mat('metal', '#777'), 0, h - 0.08, 0, 0.01);
      B(g, 0.04, 0.04, d - 0.02, preto, w / 2 - 0.1, h - 0.06, 0, 0.01);
      break;
    case 'rede': {
      const mm = mat('madeira', '#a5774b');
      for (const s of [-1, 1]) { haste(g, [s * (w / 2 - 0.02), h - 0.05, 0], [s * (w / 2 - 0.6), 0.02, 0], 0.03, mm); B(g, 0.08, 0.06, d - 0.04, mm, s * (w / 2 - 0.6), 0, 0, 0.01); }
      B(g, w - 1.1, 0.06, 0.08, mm, 0, 0.0, 0, 0.01);
      const curva = []; for (let i = 0; i <= 16; i++) { const t = i / 16, x = -w / 2 + 0.35 + t * (w - 0.7), y = h - 0.1 - Math.sin(t * PI) * (h - 0.55); curva.push([x, y]); }
      for (let i = 1; i < curva.length; i++) { const [x0, y0] = curva[i - 1], [x1, y1] = curva[i]; const seg = haste(g, [x0, y0, 0], [x1, y1, 0], 0.01, tec, 4); seg.scale.z = (d * 0.8) / 0.02; }
      pessoaSentada(g, g, 0, 0, 0.0, 0.48, 2, 0);
      break;
    }
    case 'trocador': {
      const pm = corpo(cor), hb = h - 0.12;
      B(g, w, 0.02, d, pm, 0, hb - 0.02, 0, 0.004); B(g, w, 0.06, d, pm, 0, 0, 0, 0.004);
      for (const s of [-1, 1]) B(g, 0.02, hb, d, pm, s * (w / 2 - 0.01), 0, 0, 0.004);
      B(g, w - 0.04, hb, 0.02, pm, 0, 0, -d / 2 + 0.01, 0);
      for (let i = 0; i < 3; i++) {
        const gh = (hb - 0.08) / 3, pv = eixo(g, 0, 0.06 + i * gh, 0);
        B(pv, w - 0.044, gh - 0.008, 0.02, pm, 0, 0.004, d / 2 - 0.01, 0.004);
        B(pv, w - 0.08, gh * 0.5, d - 0.06, mat('laca', '#ece7de'), 0, 0.01, 0, 0.003);
        B(pv, 0.14, 0.014, 0.02, mat('metal', '#b9bcc0'), 0, gh * 0.6, d / 2 + 0.008, 0.004);
        parte(g, pv, { grupo: 'portas', d: [0, 0, d * 0.6], de: i * 0.12 });
      }
      for (const s of [-1, 1]) B(g, 0.02, 0.12, d * 0.9, pm, s * (w * 0.3 - 0.01), hb, 0, 0.004);
      B(g, w * 0.6 - 0.02, 0.12, 0.02, pm, -w * 0.0, hb, -d / 2 + 0.03, 0.004);
      B(g, w * 0.58, 0.06, d * 0.84, mat('tecido', '#bcd8ea'), 0, hb, 0, 0.02);
      break;
    }
    case 'amamentacao': {
      const mm = mat('madeira', '#c9a77c'), dc = d * 0.72;
      for (const s of [-1, 1]) { B(g, 0.06, 0.6, dc - 0.1, mm, s * (w / 2 - 0.03), 0, -d / 2 + dc / 2, 0.02); }
      B(g, w - 0.12, 0.14, dc - 0.12, tec, 0, 0.3, -d / 2 + dc / 2 + 0.03, 0.04);
      const e = B(g, w - 0.12, h - 0.3, 0.12, tec, 0, 0.3, -d / 2 + 0.07, 0.04); e.rotation.x = -0.1;
      for (const s of [-1, 1]) B(g, 0.08, 0.06, dc - 0.14, tec, s * (w / 2 - 0.04), 0.6, -d / 2 + dc / 2, 0.02);
      B(g, w * 0.6, 0.32, d - dc - 0.03, tec, 0, 0.04, d / 2 - (d - dc - 0.03) / 2, 0.04);
      B(g, w * 0.6, 0.04, d - dc - 0.03, mm, 0, 0, d / 2 - (d - dc - 0.03) / 2, 0.01);
      pessoaSentada(g, g, 0, 0, -d / 2 + 0.4, 0.44, 3, 0);
      break;
    }
    case 'cadAlim': {
      const pm = mat('laca', cor);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) haste(g, [sx * (w / 2 - 0.03), 0.005, sz * (d / 2 - 0.03)], [sx * 0.15, 0.55, sz * 0.1], 0.014, mat('madeira', '#c9a77c'));
      B(g, 0.34, 0.2, 0.3, pm, 0, 0.55, 0, 0.04);
      B(g, 0.34, h - 0.75, 0.04, pm, 0, 0.75, -0.13, 0.02);
      B(g, 0.4, 0.03, 0.22, pm, 0, 0.82, 0.18, 0.012);
      B(g, 0.2, 0.03, 0.12, pm, 0, 0.3, 0.17, 0.008);
      break;
    }
    case 'carrinho': {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) aro(g, 0.09, 0.016, preto, sx * (w / 2 - 0.02), 0.106, sz * (d / 2 - 0.1), 0, 20).rotation.y = PI / 2;
      for (const sx of [-1, 1]) { haste(g, [sx * (w / 2 - 0.05), 0.1, d / 2 - 0.1], [sx * (w / 2 - 0.05), 0.45, 0.0], 0.012, mt); haste(g, [sx * (w / 2 - 0.05), 0.1, -d / 2 + 0.1], [sx * (w / 2 - 0.05), h - 0.02, -d / 2 + 0.04], 0.012, mt); }
      B(g, w - 0.04, 0.02, 0.03, preto, 0, h - 0.03, -d / 2 + 0.03, 0.008);
      B(g, w - 0.1, 0.28, d * 0.6, tec, 0, 0.42, 0.05, 0.06);
      const pv = eixo(g, 0, 0.68, -d * 0.18);
      add(pv, new THREE.SphereGeometry((w - 0.1) / 2, 20, 10, 0, PI, 0, PI / 2), matDuplo('tecido', cor), 0, 0, 0).rotation.set(0, -PI / 2, 0);
      parte(g, pv, { grupo: 'portas', r: [-1.1, 0, 0] });
      break;
    }
    case 'cercadinho': {
      const tela = matVidroCor('#9aa29a', 0.35);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.02, 0.02, h, mt, sx * (w / 2 - 0.02), 0, sz * (d / 2 - 0.02), 10);
      for (const s of [-1, 1]) { B(g, w, h - 0.08, 0.01, tela, 0, 0.06, s * (d / 2 - 0.02), 0.002).castShadow = false; B(g, 0.01, h - 0.08, d, tela, s * (w / 2 - 0.02), 0.06, 0, 0.002).castShadow = false; B(g, w, 0.03, 0.03, mat('tecido', cor), 0, h - 0.03, s * (d / 2 - 0.02), 0.01); B(g, 0.03, 0.03, d, mat('tecido', cor), s * (w / 2 - 0.02), h - 0.03, 0, 0.01); }
      B(g, w - 0.04, 0.05, d - 0.04, mat('tecido', '#e8e3da'), 0, 0.02, 0, 0.02);
      break;
    }
    case 'banheira':
      for (const s of [-1, 1]) { haste(g, [s * (w / 2 - 0.05), 0.005, -d / 2 + 0.04], [-s * (w / 2 - 0.1), h - 0.22, d / 2 - 0.06], 0.012, mt); haste(g, [s * (w / 2 - 0.05), 0.005, d / 2 - 0.04], [-s * (w / 2 - 0.1), h - 0.22, -d / 2 + 0.06], 0.012, mt); }
      torno(g, [[0.001, 0], [0.18, 0.01], [0.24, 0.2], [0.25, 0.22]], matDuplo('laca', cor), 0, h - 0.22, 0, 28).scale.set((w - 0.02) / 0.5, 1, (d - 0.02) / 0.5);
      break;
    case 'moises':
      for (const s of [-1, 1]) { haste(g, [-w / 2 + 0.02, 0.005, s * (d / 2 - 0.04)], [w / 2 - 0.04, h - 0.32, -s * (d / 2 - 0.15)], 0.012, mat('madeira', '#c9a77c')); haste(g, [w / 2 - 0.02, 0.005, s * (d / 2 - 0.04)], [-w / 2 + 0.04, h - 0.32, -s * (d / 2 - 0.15)], 0.012, mat('madeira', '#c9a77c')); }
      { const cs = add(g, new THREE.CylinderGeometry(0.5, 0.42, 0.3, 24, 1, true), matPalha('#c9a77c'), 0, h - 0.15, 0); cs.scale.set(w - 0.02, 1, d - 0.02); }
      B(g, w - 0.08, 0.06, d - 0.12, tec, 0, h - 0.28, 0, 0.02);
      break;
    case 'mesaInf': {
      const pm = corpo(cor), mm = mat('madeira', '#c9a77c'), ht = 0.48, td = 0.6;
      B(g, w, 0.025, td, pm, 0, ht - 0.025, 0, 0.008);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.018, 0.016, ht - 0.025, mm, sx * (w / 2 - 0.05), 0, sz * (td / 2 - 0.05), 8);
      for (const s of [-1, 1]) {
        const cg = new THREE.Group(); cg.position.set(0, 0, s * (td / 2 + 0.12)); cg.rotation.y = s > 0 ? PI : 0; g.add(cg);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(cg, 0.012, 0.012, 0.28, mm, sx * 0.11, 0, sz * 0.1, 8);
        B(cg, 0.26, 0.02, 0.24, mat('laca', s > 0 ? '#d1a54a' : '#7fb9e6'), 0, 0.28, 0, 0.006);
        B(cg, 0.26, 0.2, 0.02, mat('laca', s > 0 ? '#d1a54a' : '#7fb9e6'), 0, 0.33, -0.11, 0.006);
        parte(g, cg, { grupo: 'cad', d: [0, 0, s * 0.12] });
      }
      break;
    }
    case 'cabana': {
      const pano = matDuplo('tecido', cor), mm = mat('madeira', '#c9a77c'), ang = Math.atan2(w / 2, h - 0.02), L = Math.hypot(w / 2, h - 0.02);
      for (const sx of [-1, 1]) { haste(g, [sx * (w / 2 - 0.02), 0.005, d / 2 - 0.03], [sx * 0.02, h - 0.02, 0], 0.012, mm); haste(g, [sx * (w / 2 - 0.02), 0.005, -d / 2 + 0.03], [sx * 0.02, h - 0.02, 0], 0.012, mm); }
      for (const sx of [-1, 1]) {
        const pg = new THREE.Group(); pg.position.set(sx * w / 4, (h - 0.02) / 2 + 0.005, 0); pg.rotation.z = -sx * ang; g.add(pg);
        const p = add(pg, new THREE.PlaneGeometry(d - 0.04, L), pano, 0, 0, 0); p.rotation.y = PI / 2; p.castShadow = false;
      }
      B(g, w - 0.1, 0.03, d - 0.1, mat('tecido', '#d8cdb8'), 0, 0, 0, 0.01);
      break;
    }
    case 'bauBrinq': {
      const pm = corpo(cor);
      B(g, w, h - 0.03, d, pm, 0, 0, 0, 0.01);
      const cores = ['#d1a54a', '#7fb9e6', '#b46a4c'];
      for (let i = 0; i < 3; i++) esfera(g, 0.06, mat('laca', cores[i]), -w * 0.25 + i * w * 0.25, h - 0.06, 0, 1, 1, 1, 10);
      const pv = eixo(g, 0, h - 0.03, -d / 2 + 0.01);
      B(pv, w, 0.03, d - 0.01, pm, 0, 0, d / 2 - 0.005, 0.01);
      parte(g, pv, { grupo: 'portas', r: [-1.6, 0, 0] });
      break;
    }
    case 'estanteFrontal': {
      const pm = corpo(cor);
      for (const s of [-1, 1]) B(g, 0.02, h, d, pm, s * (w / 2 - 0.01), 0, 0, 0.004);
      B(g, w - 0.04, h, 0.012, pm, 0, 0, -d / 2 + 0.006, 0);
      const cores = ['#d1a54a', '#7fb9e6', '#b46a4c', '#7d8461', '#e8e3da'];
      for (let r = 0; r < 4; r++) {
        const y = 0.02 + r * (h - 0.04) / 4;
        B(g, w - 0.04, 0.015, d - 0.03, pm, 0, y, 0.0, 0.003);
        B(g, w - 0.04, 0.06, 0.012, pm, 0, y, d / 2 - 0.02, 0.003);
        for (let i = 0; i < 3; i++) { const l = B(g, 0.15, 0.17, 0.008, mat('laca', cores[(r + i) % 5]), -w * 0.3 + i * w * 0.3, y + 0.02, d / 2 - 0.035, 0.002); l.rotation.x = -0.12; }
      }
      break;
    }
    case 'montessori': {
      const mm = mat('madeira', cor), alt = 0.06;
      B(g, w - 0.04, 0.12, d - 0.04, mat('tecido', '#f4f2ee'), 0, alt, 0, 0.03);
      for (const s of [-1, 1]) B(g, w, 0.05, 0.04, mm, 0, 0, s * (d / 2 - 0.02), 0.004), B(g, 0.04, 0.05, d, mm, s * (w / 2 - 0.02), 0, 0, 0.004);
      for (const s of [-1, 1]) {
        const z = s * (d / 2 - 0.02);
        B(g, 0.04, h * 0.65, 0.04, mm, -w / 2 + 0.02, 0, z, 0.004); B(g, 0.04, h * 0.65, 0.04, mm, w / 2 - 0.02, 0, z, 0.004);
        haste(g, [-w / 2 + 0.02, h * 0.65, z], [0, h - 0.02, z], 0.02, mm); haste(g, [w / 2 - 0.02, h * 0.65, z], [0, h - 0.02, z], 0.02, mm);
      }
      B(g, 0.04, 0.04, d, mm, 0, h - 0.04, 0, 0.004);
      for (const s of [-1, 1]) B(g, 0.03, 0.03, d, mm, s * (w / 2 - 0.02), h * 0.65 - 0.03, 0, 0.004);
      B(g, 0.03, 0.18, d * 0.45, mm, w / 2 - 0.02, 0.05, -d * 0.2, 0.004);
      break;
    }
    default: B(g, w, h, d, m, 0, 0, 0, 0.01);
  }
}

export const lar3d = { lrRefrig, lrFogao, lrEletroG, lrPeq, lrMesa, lrCad, lrLustre, lrPendente, lrPlafon, lrArandela, lrAbajur, lrPiso, lrLed, lrSpot, lrLazer };

// ================================================================== símbolos da planta 2D
// Recebe os desenhadores de plan2d.js; devolve null para cair no retângulo padrão.
export function simboloLar(c, it, { R, Ln, C, f2 }) {
  const mod = c.modelo; if (!mod || !mod.startsWith('lr')) return null;
  const { w, d } = it, hw = w / 2, hd = d / 2, k = c.cfg?.k;
  const El = (cx, cy, rx, ry, cls = 'mv-body') => `<ellipse cx="${f2(cx)}" cy="${f2(cy)}" rx="${f2(rx)}" ry="${f2(ry)}" class="${cls}" />`;
  const Poly = (pts, cls = 'mv-body') => `<polygon points="${pts.map(([x, y]) => `${f2(x)},${f2(y)}`).join(' ')}" class="${cls}" />`;
  const r = Math.min(hw, hd);
  switch (mod) {
    case 'lrMesa': {
      const f = c.cfg?.forma;
      if (f === 'red') return C(0, 0, r) + (c.cfg?.ext ? Ln(0, -r, 0, r, 'mv-line fina') : '');
      if (f === 'ovl' || f === 'org') return El(0, 0, hw, hd);
      if (f === 'tri') return Poly([[-hw, -hd], [hw, -hd], [-hw, hd]]);
      if (f === 'duo') { const r1 = Math.min(hd, w * 0.32), r2 = Math.min(hd * 0.78, w * 0.24); return C(-hw + r1, -hd + r1, r1) + C(hw - r2, hd - r2, r2); }
      return R(-hw, -hd, w, d, 'mv-body', 0.01) + (c.cfg?.ext ? Ln(0, -hd, 0, hd, 'mv-line fina') : '') + (c.cfg?.tampo === 'vidro' ? Ln(-hw, -hd, hw, hd, 'mv-line fina') : '');
    }
    case 'lrCad': {
      if (['pufeTrico', 'pufeGota', 'papasan', 'ovo', 'fio', 'rattan', 'mocho', 'bistroAlta', 'giratoriaAlta', 'thonet'].includes(k)) return C(0, 0, r) + (['papasan', 'ovo', 'rattan', 'fio'].includes(k) ? C(0, 0, r * 0.7, 'mv-line') : '');
      if (k === 'bancoRustico' || k === 'otomana') return R(-hw, -hd, w, d, 'mv-body', 0.02);
      if (k === 'espreguicadeira') return R(-hw, -hd, w, d, 'mv-body', 0.03) + Ln(-hw, -hd + d * 0.38, hw, -hd + d * 0.38);
      return R(-hw, -hd, w, d, 'mv-body', 0.03) + R(-hw + 0.02, -hd, w - 0.04, Math.min(0.08, d * 0.18), 'mv-line');
    }
    case 'lrLustre': case 'lrPendente': case 'lrPlafon': case 'lrAbajur': case 'lrPiso':
      if (k === 'cristalRet' || k === 'hastes' || k === 'bolhas' || k === 'parCil' || k === 'ledQuad' || k === 'ripado' || k === 'tartaruga') return R(-hw, -hd, w, d, 'mv-luz', 0.02);
      return C(0, 0, r, 'mv-luz') + C(0, 0, r * 0.35, 'mv-line');
    case 'lrSpot': {
      if (k === 'kit6') { let s = R(-hw, -hd, w, d, 'mv-line fina'); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) s += C(-hw + 0.05 + i * (w - 0.1) / 2, -hd + 0.05 + j * (d - 0.1), 0.05, 'mv-luz'); return s; }
      if (k === 'trilhoL') return R(-hw, -hd, w, 0.04, 'mv-dark') + R(-hw, -hd, 0.04, d, 'mv-dark');
      if (k?.startsWith('trilho') || k === 'magnetico' || k === 'cilindro3') { const n = c.cfg?.n || 3; let s = R(-hw, -Math.max(hd, 0.02), w, Math.max(d, 0.04), 'mv-dark'); for (let i = 0; i < n; i++) s += C(-hw + (w / n) * (i + 0.5), 0, 0.04, 'mv-luz'); return s; }
      return C(0, 0, Math.max(r, 0.04), 'mv-luz');
    }
    case 'lrLed':
      if (k === 'moldura') return R(-hw, -hd, w, d, 'mv-line') + R(-hw + 0.04, -hd + 0.04, w - 0.08, d - 0.08, 'mv-line fina');
      if (k === 'perfilL') return R(-hw, -hd, w, 0.04, 'mv-luz') + R(-hw, -hd, 0.04, d, 'mv-luz');
      if (k === 'contornoPiso') return R(-hw, -hd, w, d, 'mv-line');
      return R(-hw, -Math.max(hd, 0.015), w, Math.max(d, 0.03), 'mv-luz');
    case 'lrArandela': return R(-hw, -hd, w, d, 'mv-luz', 0.01);
    case 'lrRefrig': case 'lrEletroG':
      if (k === 'bafo' || k === 'boiler') return C(0, 0, r) + C(0, 0, r * 0.6, 'mv-line');
      return R(-hw, -hd, w, d, 'mv-body', 0.01) + Ln(-hw, hd - 0.04, hw, hd - 0.04);
    case 'lrFogao': {
      let s = R(-hw, -hd, w, d, 'mv-body', 0.01); const n = c.cfg?.bocas || 6;
      for (let i = 0; i < n; i++) s += C((i % 3 - 1) * w * 0.3, (Math.floor(i / 3) - 0.5) * d * 0.42, 0.045, 'mv-line');
      return s;
    }
    case 'lrPeq':
      if (['mixer', 'espremedor', 'sorveteira', 'desidratador', 'speaker', 'aspBarril'].includes(k)) return C(0, 0, r);
      return R(-hw, -hd, w, d, 'mv-body', 0.01);
    case 'lrLazer':
      if (k === 'yoga') return R(-hw, -hd, w, d, 'mv-tapete');
      if (k === 'rede') return R(-hw, -hd, 0.08, d, 'mv-dark') + R(hw - 0.08, -hd, 0.08, d, 'mv-dark') + El(0, 0, hw - 0.35, hd * 0.6, 'mv-light');
      if (k === 'mesaInf') return R(-hw, -0.3, w, 0.6) + R(-0.13, -hd, 0.26, 0.22, 'mv-light') + R(-0.13, hd - 0.22, 0.26, 0.22, 'mv-light');
      if (k === 'saco' || k === 'violao') return C(0, 0, r * 0.8);
      if (k === 'cabana') return Poly([[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]]) + Ln(-hw, -hd, hw, hd) + Ln(hw, -hd, -hw, hd);
      if (k === 'esteira') return R(-hw, -hd, w, d) + R(-hw + 0.06, hd, w - 0.12, (c.frente || 1), 'mv-line fina');
      if (k === 'bike') return R(-hw, -0.03, w, 0.06, 'mv-dark') + Ln(-hw + 0.1, 0, hw - 0.1, 0);
      return R(-hw, -hd, w, d, 'mv-body', 0.01) + Ln(-hw, hd - Math.min(0.05, d * 0.2), hw, hd - Math.min(0.05, d * 0.2));
    default: return null;
  }
}
