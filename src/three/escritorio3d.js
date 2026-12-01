// Modelos 3D paramétricos do escritório (mesas, cadeiras, estantes, equipamentos e acessórios).
// Mesma convenção dos demais construtores: origem no centro da projeção no piso, x = largura,
// z = profundidade (frente em +z), y = altura, tudo em metros. Cada construtor respeita a caixa
// L × P × A do item; o que abre (portas, gavetas, tampos rebatíveis) é registrado com `parte`.
import { THREE, mat, add, B, cyl, parte, lampMat } from './helpers3d.js';
import { armario, pessoaSentada } from './mobiliario.js';

const MAD = (c) => c && !['#f1efea', '#ffffff', '#f4f4f4', '#e9e9e9', '#2b2b2b', '#18181b', '#1c1c1c'].includes(c);
const matMov = (cor) => mat(MAD(cor) ? 'madeira' : 'laca', cor);
const PRETO = '#232326';

// ---------------------------------------------------------------- materiais próprios
const cacheM = new Map();
function m1(key, fn) { if (!cacheM.has(key)) cacheM.set(key, fn()); return cacheM.get(key); }
// tela ligada: azul-escuro com leve brilho próprio (não segue a cor da lâmpada do cômodo)
const matTela = () => m1('tela', () => new THREE.MeshStandardMaterial({ color: '#16202c', emissive: '#2a4a74', emissiveIntensity: 0.45, roughness: 0.2, metalness: 0.1 }));
const matTelaCurva = () => m1('telaCurva', () => { const m = matTela().clone(); m.side = THREE.BackSide; return m; });
const matRGB = (cor = '#7a5cff') => m1('rgb' + cor, () => new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 1.4, roughness: 0.4 }));
const matLed = () => m1('led', () => new THREE.MeshStandardMaterial({ color: '#9fe3a0', emissive: '#4cff6a', emissiveIntensity: 1.2 }));
const matBorracha = () => mat('laca', '#1a1a1c');
const matMesh = (cor) => m1('mesh' + cor, () => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.9, transparent: true, opacity: 0.82 }));

function texFuros() {
  return m1('texFuros', () => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128);
    x.fillStyle = '#3a3a3a';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(16 + i * 32, 16 + j * 32, 5, 0, Math.PI * 2); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

// ---------------------------------------------------------------- utilidades
// gera a peça num subgrupo e traz as partes articuladas para o grupo do móvel
function sub(g, fn, x = 0, y = 0, z = 0, ry = 0) {
  const s = new THREE.Group(); fn(s); s.position.set(x, y, z); s.rotation.y = ry; g.add(s);
  if (s.userData.partes) { (g.userData.partes ||= []).push(...s.userData.partes); delete s.userData.partes; }
  if (s.userData.emissivos) { (g.userData.emissivos ||= []).push(...s.userData.emissivos); delete s.userData.emissivos; }
  return s;
}
function rnd(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const LIVROS = ['#7d8461', '#b46a4c', '#e8e3da', '#3f5f6b', '#d1a54a', '#8c8c92', '#6e4a31', '#2f2e2c', '#a33b2f', '#c9bfae', '#4f6b5a', '#33415c'];

// Lote de caixas num InstancedMesh só (livros, teclas, furos): poucas chamadas de desenho mesmo em estantes grandes.
function lote(g, caixas, material) {
  if (!caixas.length) return null;
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, caixas.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), cor = new THREE.Color();
  caixas.forEach((b, i) => {
    e.set(0, 0, b.rz || 0); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(b.x, b.y, b.z), q, new THREE.Vector3(b.w, b.h, b.d));
    im.setMatrixAt(i, m4);
    if (b.cor) im.setColorAt(i, cor.set(b.cor));
  });
  im.castShadow = true; im.receiveShadow = true;
  g.add(im);
  return im;
}
// enche um vão com livros em pé (e às vezes uma pilha deitada); x0..x1 no eixo x, base y, profundidade disponível dd, centro z
function livrosNoVao(out, r, x0, x1, y, hMax, dd, z) {
  let x = x0 + 0.01;
  const pilha = r() < 0.25;
  if (pilha) {
    const pw = Math.min(0.26, (x1 - x0) * 0.45); let yy = y;
    for (let i = 0; i < 2 + Math.floor(r() * 4) && yy < y + hMax - 0.06; i++) {
      const hh = 0.025 + r() * 0.02; out.push({ x: x1 - pw / 2 - 0.02 + (r() - 0.5) * 0.02, y: yy + hh / 2, z, w: pw - r() * 0.04, h: hh, d: Math.min(dd, 0.2), cor: LIVROS[Math.floor(r() * LIVROS.length)] }); yy += hh;
    }
    x1 -= pw + 0.03;
  }
  while (x < x1 - 0.02) {
    const bw = 0.018 + r() * 0.03, bh = Math.min(hMax - 0.02, 0.17 + r() * 0.12), bd = Math.min(dd - 0.02, 0.14 + r() * 0.08);
    if (x + bw > x1) break;
    const tomb = r() < 0.06 && x + bw + 0.05 < x1;
    out.push({ x: x + bw / 2 + (tomb ? 0.03 : 0), y: y + bh / 2 + (tomb ? 0.004 : 0), z: z + (dd - bd) / 2 - 0.01, w: bw, h: bh, d: bd, cor: LIVROS[Math.floor(r() * LIVROS.length)], rz: tomb ? -0.18 : 0 });
    x += bw + 0.001 + (tomb ? 0.05 : 0);
    if (r() < 0.04) x += 0.04;
  }
}
// objeto decorativo pequeno para um nicho
function deco(g, r, x, y, z, hMax, wMax) {
  const k = Math.floor(r() * 5);
  if (k === 0) { // vaso com planta
    const vr = Math.min(0.06, wMax * 0.25); cyl(g, vr, vr * 0.8, Math.min(0.12, hMax * 0.4), mat('ceramica'), x, y, z, 16);
    const f = new THREE.Mesh(new THREE.SphereGeometry(vr * 1.5, 10, 8), mat('folha', '#4f7a45')); f.position.set(x, y + Math.min(0.12, hMax * 0.4) + vr * 1.1, z); f.scale.y = 0.9; f.castShadow = true; g.add(f);
  } else if (k === 1) { // caixa organizadora
    B(g, Math.min(0.3, wMax - 0.04), Math.min(0.2, hMax - 0.04), 0.24, mat('tecido', ['#c9bfae', '#6f6a64', '#7d8461'][Math.floor(r() * 3)]), x, y, z, 0.01);
  } else if (k === 2) { // porta-retratos
    const q = B(g, 0.13, 0.17, 0.015, mat('laca', '#2b2723'), x, y, z, 0.003); q.rotation.x = -0.12;
    add(g, new THREE.PlaneGeometry(0.1, 0.13), mat('quadro', '#d1a54a'), x, y + 0.085, z + 0.012).rotation.x = -0.12;
  } else if (k === 3) { // vaso cerâmico
    cyl(g, 0.035, 0.05, Math.min(0.2, hMax * 0.7), mat('laca', ['#b46a4c', '#e8e3da', '#3f5f6b'][Math.floor(r() * 3)]), x, y, z, 14);
  } else { // globo / esfera decorativa
    const s = new THREE.Mesh(new THREE.SphereGeometry(Math.min(0.07, hMax * 0.3), 16, 12), mat('laca', '#d1a54a')); s.position.set(x, y + Math.min(0.07, hMax * 0.3), z); s.castShadow = true; g.add(s);
  }
}
// barra reta entre dois pontos (pernas inclinadas, tripés, escadas)
function barra(g, a, b, t, m) {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), v = new THREE.Vector3().subVectors(Bv, A), L = v.length();
  const ms = new THREE.Mesh(new THREE.BoxGeometry(t, L, t), m);
  ms.position.copy(A).add(Bv).multiplyScalar(0.5);
  ms.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
  ms.castShadow = true; ms.receiveShadow = true; g.add(ms);
  return ms;
}
// meia esfera achatada (mouse, controle): ocupa 0..h
function casco(g, w, h, d, m, x = 0, y = 0, z = 0) {
  const ms = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), m);
  ms.scale.set(w, h * 2, d); ms.position.set(x, y, z); ms.castShadow = true; g.add(ms);
  return ms;
}
function rodizios(g, w, d, y = 0, n = 4) {
  const m = matBorracha();
  const pts = n === 4 ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : [];
  for (const [sx, sz] of pts) { const r = cyl(g, 0.022, 0.022, 0.03, m, sx * (w / 2 - 0.04), y + 0.022, sz * (d / 2 - 0.04), 12); r.rotation.z = Math.PI / 2; }
}
// base estrela de 5 pés com rodízios, raio r
function baseEstrela(g, r, cor = PRETO, cromo = false) {
  const m = cromo ? mat('inox') : mat('metal', cor);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = B(g, 0.035, 0.03, r - 0.02, m, Math.sin(a) * (r / 2), 0.055, Math.cos(a) * (r / 2), 0.008); arm.rotation.y = a;
    const roda = cyl(g, 0.025, 0.025, 0.035, matBorracha(), Math.sin(a) * (r - 0.03), 0.0, Math.cos(a) * (r - 0.03), 12); roda.rotation.z = Math.PI / 2; roda.rotation.y = a; roda.position.y = 0.025;
  }
  cyl(g, 0.045, 0.05, 0.05, m, 0, 0.05, 0, 14);
}
function tampoMesa(g, w, d, y, cor, t = 0.025, z = 0) { return B(g, w, t, d, matMov(cor), 0, y - t, z, 0.006); }

// ---------------------------------------------------------------- mesas
// cfg: base ('pernas' | 'metalU' | 'painel' | 'cavalete' | 'eletrica' | 'suspensa' | 'vidro'), gav ('esq' | 'dir'), nGav,
//      nicho ('esq' | 'dir'), calha, divisoria, gamer, alt (altura do tampo; padrão = h), cor2 (estrutura)
export function ofMesa(g, it, c) {
  const { w, d, h } = it, cfg = c.cfg || {};
  const cor = it.cor, cor2 = it.cor2 || c.cor2 || PRETO;
  const t = cfg.base === 'vidro' ? 0.012 : (cfg.tampo || 0.025), est = mat('metal', cor2);
  const base = cfg.base || 'pernas';
  const yT = h; // tampo no topo da caixa
  const lado = (s) => (s === 'esq' ? -1 : 1);
  const gW = cfg.gav ? 0.40 : 0, nW = cfg.nicho ? 0.32 : 0;
  // tampo
  if (base === 'vidro') { const tv = B(g, w, t, d, mat('vidro'), 0, yT - t, 0, 0.004); tv.castShadow = false; B(g, w - 0.02, 0.004, d - 0.02, mat('laca', '#e8f0f2'), 0, yT - t - 0.004, 0, 0); }
  else if (cfg.gamer) { B(g, w, t, d, mat('laca', '#1b1b1e'), 0, yT - t, 0, 0.008); B(g, w * 0.98, 0.003, d * 0.96, mat('laca', '#26262b'), 0, yT, 0, 0); B(g, w - 0.04, 0.008, 0.008, matRGB('#7a5cff'), 0, yT - t - 0.008, d / 2 - 0.01, 0); }
  else tampoMesa(g, w, d, yT, cor, t);
  const yB = yT - t;
  // lados ocupados por gaveteiro/nicho
  const ocup = { [-1]: 0, [1]: 0 };
  if (cfg.gav) ocup[lado(cfg.gav)] = gW;
  if (cfg.nicho) ocup[lado(cfg.nicho)] = nW;
  if (cfg.gav) {
    const xg = lado(cfg.gav) * (w / 2 - gW / 2), lt = 0.018;
    sub(g, (s) => armario(s, { w: gW - 2 * lt, d: d - 0.04, h: yB, cor }, { paleta: 'madeira', cfg: { k: 'base', semPlinto: true, comp: [['gav', null, cfg.nGav || 3]], puxador: cfg.puxador } }), xg, 0, 0);
    for (const s of [-1, 1]) B(g, lt, yB, d - 0.03, matMov(cor), xg + s * (gW / 2 - lt / 2), 0, 0, 0.002); // laterais na cor do tampo
  }
  if (cfg.nicho) {
    const x = lado(cfg.nicho) * (w / 2 - nW / 2), m = matMov(cor), tt = 0.018;
    for (const s of [-1, 1]) B(g, tt, yB, d - 0.04, m, x + s * (nW / 2 - tt / 2), 0, 0, 0.002);
    for (const y of [0.02, yB * 0.36, yB * 0.68]) B(g, nW - 2 * tt, tt, d - 0.06, m, x, y, 0, 0.002);
    const r = rnd(w * 1000 + 7), out = [];
    livrosNoVao(out, r, x - nW / 2 + tt, x + nW / 2 - tt, yB * 0.36 + tt, yB * 0.32 - tt, d - 0.06, 0);
    lote(g, out, mat('laca', '#ffffff'));
    B(g, nW - 0.06, yB * 0.28, 0.26, mat('tecido', '#c9bfae'), x, 0.04, 0.02, 0.01);
  }
  const xl = (s) => s * (w / 2) - s * (ocup[s] || 0); // borda livre de cada lado
  for (const s of [-1, 1]) {
    if (ocup[s]) continue;
    const xe = xl(s);
    if (base === 'pernas' || base === 'vidro') {
      for (const sz of [-1, 1]) B(g, 0.045, yB, 0.045, est, xe - s * 0.045, 0, sz * (d / 2 - 0.045), 0.004);
    } else if (base === 'metalU') {
      const x = xe - s * 0.06;
      for (const sz of [-1, 1]) B(g, 0.05, yB - 0.03, 0.03, est, x, 0.03, sz * (d / 2 - 0.08), 0.004);
      B(g, 0.06, 0.03, d - 0.06, est, x, 0, 0, 0.004);
      B(g, 0.05, 0.03, d - 0.1, est, x, yB - 0.03, 0, 0.004);
    } else if (base === 'painel') {
      B(g, 0.025, yB, d - 0.02, matMov(cor), xe - s * 0.0125, 0, 0, 0.003);
    } else if (base === 'cavalete') {
      const x = xe - s * 0.12, m = matMov(cfg.corCav || '#c9a77c');
      for (const sz of [-1, 1]) { const p = B(g, 0.04, yB / Math.cos(0.14), 0.04, m, x, 0, sz * 0.1, 0.004); p.rotation.x = sz * 0.14; p.position.z = sz * (0.1 + Math.tan(0.14) * yB / 2); }
      B(g, 0.04, 0.03, d * 0.55, m, x, yB * 0.45, 0, 0.004); B(g, 0.06, 0.03, d - 0.1, m, x, yB - 0.03, 0, 0.004);
    } else if (base === 'eletrica') {
      const x = xe - s * 0.08;
      B(g, 0.07, 0.03, d - 0.1, est, x, 0, 0, 0.006); // pé
      B(g, 0.075, yB * 0.5, 0.055, est, x, 0.03, 0, 0.006);
      B(g, 0.062, yB * 0.48, 0.045, mat('metal', '#3a3a3e'), x, 0.03 + yB * 0.5, 0, 0.006);
      B(g, 0.06, 0.035, d - 0.12, est, x, yB - 0.035, 0, 0.004);
    }
  }
  if (base === 'eletrica') {
    const xs = [xl(-1) + 0.08, xl(1) - 0.08];
    B(g, xs[1] - xs[0], 0.04, 0.05, est, (xs[0] + xs[1]) / 2, yB - 0.045, -d * 0.1, 0.004); // travessa
    B(g, 0.12, 0.02, 0.05, mat('laca', '#1a1a1c'), w / 2 - 0.2, yB - 0.02, d / 2 - 0.03, 0.006); // botoeira
    B(g, 0.03, 0.006, 0.004, matLed(), w / 2 - 0.2, yB - 0.016, d / 2 - 0.004, 0);
  } else if (base === 'pernas' || base === 'metalU' || base === 'vidro') {
    const x0 = xl(-1) - (ocup[-1] ? 0 : -0.06), x1 = xl(1) - (ocup[1] ? 0 : 0.06);
    B(g, x1 - x0, 0.06, 0.02, est, (x0 + x1) / 2, yB - 0.06, -d / 2 + 0.05, 0.003);
  } else if (base === 'painel') {
    const x0 = xl(-1), x1 = xl(1);
    B(g, x1 - x0 - 0.05, yB * 0.45, 0.018, matMov(cor), (x0 + x1) / 2, yB * 0.5, -d / 2 + 0.06, 0.003); // painel de fundo
  } else if (base === 'suspensa') {
    const hb = Math.min(0.2, yB);
    for (const s of [-1, 1]) B(g, 0.02, hb, d * 0.75, est, s * (w / 2 - 0.12), yB - hb, -d / 2 + d * 0.375, 0.003);
    B(g, w - 0.3, 0.07, d - 0.12, matMov(cor), 0, yB - 0.07, 0.0, 0.004); // gaveta rasa
    const gv = new THREE.Group(); gv.position.set(0, yB - 0.035, d / 2 - 0.055); B(gv, w * 0.4, 0.06, 0.016, matMov(cor), 0, -0.03, 0, 0.003); parte(g, gv, { grupo: 'portas', d: [0, 0, 0.25] }); g.add(gv);
  }
  if (cfg.calha) { // calha de cabos sob o tampo, com régua de tomadas
    const cw = Math.min(1.0, w - 0.5);
    B(g, cw, 0.012, 0.12, est, 0, yB - 0.13, -d / 2 + 0.1, 0.002);
    B(g, cw, 0.1, 0.01, est, 0, yB - 0.12, -d / 2 + 0.165, 0.002);
    B(g, 0.32, 0.04, 0.05, mat('laca', '#f4f4f4'), -cw * 0.2, yB - 0.118, -d / 2 + 0.1, 0.006);
    const pc = cyl(g, 0.03, 0.03, 0.004, mat('laca', '#1a1a1c'), w * 0.3, yB, -d / 2 + 0.07, 18); void pc; // passa-cabo
  }
  if (cfg.divisoria) {
    const p = B(g, w - 0.1, 0.36, 0.03, mat('tecido', cfg.corDiv || '#6f6a64'), 0, yT, 0, 0.01); void p;
    for (const s of [-1, 1]) B(g, 0.03, 0.04, 0.08, est, s * (w / 2 - 0.15), yT, 0, 0.003);
  }
  if (cfg.gamer) {
    const gn = B(g, 0.02, 0.06, 0.02, est, w / 2 - 0.03, yB - 0.09, d / 2 - 0.12, 0.003); void gn; // gancho do fone
    const sup = cyl(g, 0.045, 0.04, 0.07, est, -w / 2 + 0.06, yB - 0.08, d / 2 - 0.08, 16); void sup; // porta-copo
  }
}

// Mesa em L: braço principal com a largura toda (fundo) e retorno no lado escolhido até a frente.
// cfg: lado ('esq' | 'dir'), prof (profundidade do braço principal), ret (largura do retorno), base, gav
export function ofMesaL(g, it, c) {
  const { w, d, h } = it, cfg = c.cfg || {};
  const s = cfg.lado === 'esq' ? -1 : 1, p = cfg.prof || 0.6, r = cfg.ret || 0.5;
  const cor = it.cor, est = mat('metal', it.cor2 || c.cor2 || PRETO), t = 0.025, yB = h - t, mm = matMov(cor);
  B(g, w, t, p, mm, 0, yB, -d / 2 + p / 2, 0.006);
  B(g, r, t, d - p + 0.001, mm, s * (w / 2 - r / 2), yB, -d / 2 + p + (d - p) / 2, 0.006);
  const pernas = cfg.base === 'painel'
    ? null
    : [[-s * (w / 2 - 0.05), -d / 2 + 0.05], [-s * (w / 2 - 0.05), -d / 2 + p - 0.05], [s * (w / 2 - 0.05), -d / 2 + 0.05], [s * (w / 2 - 0.05), d / 2 - 0.05], [s * (w / 2 - r + 0.05), d / 2 - 0.05]];
  if (pernas) for (const [x, z] of pernas) B(g, 0.045, yB, 0.045, est, x, 0, z, 0.004);
  else {
    B(g, 0.025, yB, p - 0.02, mm, -s * (w / 2 - 0.0125), 0, -d / 2 + p / 2, 0.003);
    B(g, r - 0.02, yB, 0.025, mm, s * (w / 2 - r / 2), 0, d / 2 - 0.0125, 0.003);
    B(g, w - r - 0.05, yB * 0.45, 0.018, mm, -s * r / 2, yB * 0.5, -d / 2 + 0.03, 0.003);
  }
  if (cfg.gav) sub(g, (q) => armario(q, { w: 0.40, d: r - 0.06, h: yB, cor }, { paleta: 'madeira', cfg: { k: 'base', semPlinto: true, comp: [['gav', null, 3]] } }), s * (w / 2 - r / 2), 0, -d / 2 + p + 0.25, s * Math.PI / 2);
  if (cfg.calha) B(g, Math.min(1.0, w - r - 0.2), 0.1, 0.012, est, -s * r / 2, yB - 0.12, -d / 2 + 0.12, 0.002);
}

// Mesa de parede rebatível: armário raso com nichos; o tampo desce (estado "aberto") e vira mesa.
export function ofMesaParede(g, it, c) {
  const { w, d, h } = it, cfg = c.cfg || {};
  const yM = cfg.alt || 0.75, pc = 0.12, m = matMov(it.cor), tt = 0.018, H = h - yM;
  const zc = -d / 2 + pc / 2;
  B(g, w, tt, pc, m, 0, yM - 0.05, zc, 0.002); B(g, w, tt, pc, m, 0, h - tt, zc, 0.002);
  for (const s of [-1, 1]) B(g, tt, H + 0.05, pc, m, s * (w / 2 - tt / 2), yM - 0.05, zc, 0.002);
  B(g, w, H + 0.05, 0.008, mat('laca', '#ece7de'), 0, yM - 0.05, -d / 2 + 0.004, 0);
  B(g, w - 2 * tt, tt, pc - 0.01, m, 0, yM + H * 0.5, zc, 0.002);
  const out = []; const r = rnd(Math.round(w * 977));
  livrosNoVao(out, r, -w / 2 + tt, w * 0.1, yM + H * 0.5 + tt, H * 0.5 - 0.04, pc - 0.01, zc);
  lote(g, out, mat('laca', '#ffffff'));
  B(g, 0.2, 0.012, 0.05, mat('laca', '#f4f4f4'), w * 0.25, yM - 0.03, zc, 0.002); // tomada/régua interna
  // tampo articulado: fechado em pé (cobre o armário); aberto, horizontal com a profundidade toda
  const L = Math.min(d - pc, H + 0.03);
  const tp = new THREE.Group(); tp.position.set(0, yM - 0.05, -d / 2 + pc);
  B(tp, w - 0.004, L, 0.022, m, 0, 0, 0.011, 0.004);
  B(tp, w * 0.3, 0.012, 0.006, mat('metal', '#b9bcc0'), 0, L - 0.04, 0.024, 0.002);
  parte(g, tp, { grupo: 'portas', r: [Math.PI / 2, 0, 0] });
  // mãos-francesas articuladas sob o tampo: fechadas, rentes à parede; abertas, giram 90° e apoiam o tampo
  for (const s of [-1, 1]) {
    const mf = new THREE.Group(); mf.position.set(s * (w / 2 - 0.1), yM - 0.05, -d / 2 + 0.01); g.add(mf);
    const Lb = L * 0.8, ee = mat('metal', PRETO);
    B(mf, 0.02, 0.02, Lb, ee, 0, -0.02, Lb / 2, 0.003);
    B(mf, 0.02, 0.22, 0.02, ee, 0, -0.22, 0.01, 0.003);
    barra(mf, [0, -0.21, 0.02], [0, -0.02, Lb * 0.75], 0.016, ee);
    mf.rotation.y = -s * Math.PI / 2;
    parte(g, mf, { grupo: 'portas', r: [0, s * Math.PI / 2, 0], de: 0.2 });
  }
  g.add(tp);
}

// Cama de parede articulada com prateleira-escrivaninha que fica nivelada ao abrir.
export function ofCamaParede(g, it, c) {
  const { w, d, h } = it, cfg = c.cfg || {};
  const m = matMov(it.cor), tt = 0.025, pc = cfg.pc || 0.45, zc = -d / 2 + pc / 2;
  B(g, w, tt, pc, m, 0, h - tt, zc, 0.003);
  for (const s of [-1, 1]) B(g, tt, h, pc, m, s * (w / 2 - tt / 2), 0, zc, 0.003);
  B(g, w, h, 0.01, mat('laca', '#ece7de'), 0, 0, -d / 2 + 0.005, 0);
  const comp = Math.min(h - 0.08, cfg.comp || 1.98);
  const leito = new THREE.Group(); leito.position.set(0, 0.06, -d / 2 + pc);
  // frente do móvel fechado (fundo do estrado) com a prateleira
  B(leito, w - 2 * tt - 0.006, comp, 0.025, m, 0, 0, -0.03, 0.004);
  B(leito, w - 2 * tt - 0.05, comp - 0.05, 0.22, mat('tecido', '#e8e3da'), 0, 0.025, -0.16, 0.03); // colchão, recolhido
  B(leito, w - 2 * tt - 0.02, 0.18, 0.04, mat('tecido', '#c9bfae'), 0, comp - 0.22, -0.3, 0.03);
  const yP = (cfg.alt || 0.75) - 0.06;
  const prat = new THREE.Group(); prat.position.set(0, yP, -0.015);
  const pw = Math.min(w - 0.2, 1.2), pd = d - pc - 0.02;
  B(prat, pw, 0.025, pd, m, 0, 0, pd / 2, 0.004);
  for (const s of [-1, 1]) B(prat, 0.02, 0.12, 0.02, mat('metal', PRETO), s * (pw / 2 - 0.05), -0.12, 0.02, 0.003);
  leito.add(prat);
  parte(g, leito, { grupo: 'portas', r: [Math.PI / 2, 0, 0] });
  parte(g, prat, { grupo: 'portas', r: [-Math.PI / 2, 0, 0] });
  // pés que aparecem com a cama aberta
  for (const s of [-1, 1]) B(leito, 0.04, 0.04, 0.3, mat('metal', PRETO), s * (w / 2 - 0.12), comp - 0.04, -0.2, 0.004);
  g.add(leito);
  // nichos laterais rasos acima
  B(g, w - 2 * tt, tt, pc - 0.02, m, 0, comp + 0.07, zc, 0.002);
}

// ---------------------------------------------------------------- cadeiras
// cfg.tipo: 'ergo' | 'executiva' | 'secretaria' | 'gamer' | 'caixa' | 'banqueta' | 'sela' | 'ajoelhar' | 'bola' | 'fixa' | 'dobravel'
export function ofCadeira(g, it, c) {
  const { w, d, h } = it, cfg = c.cfg || {}, tipo = cfg.tipo || 'ergo';
  const cor = it.cor, cor2 = it.cor2 || c.cor2 || PRETO;
  const f = mat('tecido', cor), f2 = mat('tecido', cor2), est = mat('metal', PRETO);
  const r = Math.min(w, d) / 2;
  let seat = 0.47;
  const giro = ['ergo', 'executiva', 'secretaria', 'gamer', 'caixa', 'banqueta', 'sela'].includes(tipo);
  if (giro) baseEstrela(g, r, PRETO, tipo === 'executiva');
  if (tipo === 'ergo' || tipo === 'executiva' || tipo === 'secretaria') {
    seat = tipo === 'secretaria' ? 0.46 : 0.48;
    cyl(g, 0.025, 0.025, seat - 0.16, est, 0, 0.1, 0, 10);
    B(g, 0.22, 0.04, 0.2, est, 0, seat - 0.1, 0, 0.006);
    const sw = Math.min(w - 0.1, 0.5), sd = Math.min(d - 0.12, 0.48);
    B(g, sw, 0.07, sd, f, 0, seat - 0.07, 0.02, 0.03);
    const bh = h - seat - 0.04;
    const zb = -d / 2 + 0.1;
    if (tipo === 'ergo') {
      // encosto de tela com moldura, apoio lombar e de cabeça
      const fr = mat('laca', '#1f1f22'), th = cfg.cabeca ? bh - 0.26 : bh - 0.02;
      const enc = new THREE.Group(); enc.position.set(0, seat + 0.06, zb); enc.rotation.x = -0.1; g.add(enc);
      for (const s of [-1, 1]) B(enc, 0.03, th, 0.03, fr, s * (sw / 2 - 0.03), 0, 0, 0.008);
      B(enc, sw - 0.06, 0.03, 0.03, fr, 0, th - 0.03, 0, 0.008);
      B(enc, sw - 0.08, th - 0.05, 0.008, matMesh(cor), 0, 0.02, 0, 0.002);
      B(enc, sw - 0.16, 0.08, 0.035, f2, 0, th * 0.18, 0.02, 0.015); // lombar
      B(enc, 0.05, 0.1, 0.04, fr, 0, -0.08, -0.02, 0.006);
      if (cfg.cabeca) { B(enc, 0.03, 0.12, 0.02, fr, 0, th, -0.005, 0.004); B(enc, 0.28, 0.1, 0.05, matMesh(cor), 0, th + 0.1, 0.01, 0.02); }
    } else if (tipo === 'executiva') {
      const enc = B(g, sw - 0.02, bh, 0.1, f, 0, seat + 0.04, zb + 0.03, 0.04); enc.rotation.x = -0.1;
      for (let i = 1; i < 4; i++) { const l = B(g, sw - 0.06, 0.008, 0.012, f2, 0, seat + 0.04 + (bh / 4) * i, zb + 0.085, 0.002); l.rotation.x = -0.1; }
    } else {
      const enc = B(g, sw - 0.08, Math.min(0.32, bh), 0.05, f, 0, seat + 0.12, zb + 0.02, 0.025); enc.rotation.x = -0.06;
      B(g, 0.04, 0.16, 0.03, est, 0, seat - 0.04, zb + 0.0, 0.006);
    }
    if (cfg.bracos !== false && tipo !== 'secretaria') for (const s of [-1, 1]) {
      B(g, 0.03, 0.22, 0.03, est, s * (sw / 2 + 0.015), seat - 0.04, 0.0, 0.006);
      B(g, 0.07, 0.03, 0.24, matBorracha(), s * (sw / 2 + 0.015), seat + 0.18, 0.02, 0.012);
    }
  } else if (tipo === 'gamer') {
    seat = 0.49;
    cyl(g, 0.028, 0.028, seat - 0.16, est, 0, 0.1, 0, 10);
    B(g, 0.24, 0.04, 0.22, est, 0, seat - 0.1, 0, 0.006);
    const sw = Math.min(w - 0.12, 0.54), sd = Math.min(d - 0.14, 0.5);
    B(g, sw - 0.1, 0.08, sd, f, 0, seat - 0.08, 0.02, 0.03);
    for (const s of [-1, 1]) B(g, 0.07, 0.11, sd, f2, s * (sw / 2 - 0.035), seat - 0.08, 0.02, 0.03); // abas do assento
    const bh = h - seat - 0.03, zb = -d / 2 + 0.16;
    const enc = new THREE.Group(); enc.position.set(0, seat, zb); enc.rotation.x = -0.1; g.add(enc);
    B(enc, sw - 0.12, bh, 0.1, f, 0, 0, 0, 0.04);
    for (const s of [-1, 1]) { B(enc, 0.08, bh * 0.62, 0.15, f2, s * (sw / 2 - 0.05), 0.02, 0.02, 0.035); B(enc, 0.07, bh * 0.3, 0.12, f2, s * (sw / 2 - 0.09), bh * 0.66, 0.01, 0.03); }
    for (const s of [-1, 1]) B(enc, 0.05, 0.08, 0.012, mat('laca', '#121214'), s * 0.09, bh - 0.16, 0.052, 0.004); // vãos do cinto
    B(enc, 0.26, 0.11, 0.08, f2, 0, bh - 0.26, 0.08, 0.04); // almofada de pescoço
    B(enc, 0.3, 0.12, 0.08, f2, 0, 0.12, 0.08, 0.04); // lombar
    for (const s of [-1, 1]) { B(g, 0.035, 0.22, 0.04, est, s * (sw / 2 + 0.02), seat - 0.05, 0.0, 0.006); B(g, 0.08, 0.035, 0.26, matBorracha(), s * (sw / 2 + 0.02), seat + 0.17, 0.02, 0.012); }
  } else if (tipo === 'caixa') { // alta, para bancada
    seat = Math.min(0.75, h - 0.35);
    cyl(g, 0.025, 0.025, seat - 0.16, est, 0, 0.1, 0, 10);
    const anel = new THREE.Mesh(new THREE.TorusGeometry(r * 0.62, 0.012, 8, 32), mat('inox')); anel.rotation.x = Math.PI / 2; anel.position.y = 0.34; g.add(anel);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const b = B(g, 0.012, 0.012, r * 0.62, mat('inox'), Math.sin(a) * r * 0.31, 0.334, Math.cos(a) * r * 0.31, 0.003); b.rotation.y = a; }
    B(g, Math.min(w - 0.12, 0.46), 0.07, Math.min(d - 0.14, 0.44), f, 0, seat - 0.07, 0.02, 0.03);
    const enc = B(g, 0.38, Math.min(0.3, h - seat - 0.13), 0.05, f, 0, seat + 0.1, -d / 2 + 0.12, 0.025); enc.rotation.x = -0.06;
    B(g, 0.04, 0.14, 0.03, est, 0, seat - 0.04, -d / 2 + 0.11, 0.006);
  } else if (tipo === 'banqueta' || tipo === 'sela') {
    seat = h;
    cyl(g, 0.025, 0.025, seat - 0.16, est, 0, 0.1, 0, 10);
    if (tipo === 'sela') {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), f); s.scale.set(1.05, 0.35, 0.95); s.position.y = seat - 0.06; s.castShadow = true; g.add(s);
      B(g, 0.3, 0.05, 0.3, f, 0, seat - 0.09, 0, 0.02);
    } else cyl(g, 0.18, 0.18, 0.08, f, 0, seat - 0.08, 0, 24);
  } else if (tipo === 'ajoelhar') {
    const m = mat('madeira', cfg.madeira || '#c9a77c');
    seat = h * 0.55;
    for (const s of [-1, 1]) {
      const run = B(g, 0.03, 0.05, d - 0.02, m, s * (w / 2 - 0.03), 0, 0, 0.02); void run;
      const p1 = B(g, 0.03, seat, 0.04, m, s * (w / 2 - 0.03), 0.03, -d * 0.2, 0.006); p1.rotation.x = 0.25;
      const p2 = B(g, 0.03, 0.42, 0.04, m, s * (w / 2 - 0.03), 0.03, d * 0.18, 0.006); p2.rotation.x = -0.6;
    }
    const as = B(g, w - 0.06, 0.07, 0.32, f, 0, seat, -d * 0.18, 0.03); as.rotation.x = 0.28;
    const jo = B(g, w - 0.06, 0.07, 0.2, f, 0, 0.26, d * 0.3, 0.03); jo.rotation.x = 0.45;
  } else if (tipo === 'bola') {
    seat = h;
    const anel = new THREE.Mesh(new THREE.TorusGeometry(r * 0.7, 0.015, 8, 32), est); anel.rotation.x = Math.PI / 2; anel.position.y = 0.07; g.add(anel);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; const roda = cyl(g, 0.022, 0.022, 0.03, matBorracha(), Math.sin(a) * r * 0.7, 0.0, Math.cos(a) * r * 0.7, 10); roda.rotation.z = Math.PI / 2; roda.position.y = 0.022; }
    const bola = new THREE.Mesh(new THREE.SphereGeometry(Math.min(r, (h - 0.06) / 2), 28, 20), mat('laca', cor)); bola.position.y = 0.06 + Math.min(r, (h - 0.06) / 2); bola.castShadow = true; g.add(bola);
  } else if (tipo === 'fixa') { // aproximação: base trapézio contínua (balancim)
    seat = 0.46;
    const m = mat('metal', cfg.base || PRETO), sw = w - 0.06, sd = d - 0.1;
    for (const s of [-1, 1]) {
      B(g, 0.022, 0.022, sd, m, s * (sw / 2 - 0.02), 0, 0, 0.006);
      B(g, 0.022, seat - 0.02, 0.022, m, s * (sw / 2 - 0.02), 0, sd / 2 - 0.02, 0.006);
      B(g, 0.022, h - 0.02, 0.022, m, s * (sw / 2 - 0.02), 0, -sd / 2 + 0.02, 0.006);
      B(g, 0.022, 0.022, sd * 0.85, m, s * (sw / 2 - 0.02), seat + 0.2, -0.02, 0.006);
    }
    B(g, sw, 0.07, sd - 0.04, f, 0, seat - 0.05, 0.02, 0.025);
    B(g, sw - 0.06, h - seat - 0.16, 0.06, f, 0, seat + 0.12, -sd / 2 + 0.05, 0.025);
  } else if (tipo === 'dobravel') {
    seat = 0.45;
    const m = mat('metal', cfg.base || PRETO), sw = w - 0.04;
    for (const s of [-1, 1]) {
      const a = B(g, 0.02, h, 0.02, m, s * (sw / 2 - 0.01), 0, 0, 0.004); a.rotation.x = 0.16; a.position.z = -d * 0.12;
      const b = B(g, 0.02, seat + 0.02, 0.02, m, s * (sw / 2 - 0.03), 0, 0, 0.004); b.rotation.x = -0.36; b.position.z = d * 0.12;
    }
    B(g, sw - 0.04, 0.02, d * 0.72, mat('madeira', cor), 0, seat, 0.03, 0.006);
    B(g, sw - 0.04, 0.12, 0.02, mat('madeira', cor), 0, h - 0.18, -d / 2 + 0.06, 0.006);
  }
  if (cfg.pessoa !== false) pessoaSentada(g, g, 0, 0, tipo === 'ajoelhar' ? -0.06 : -0.02, seat, cfg.v ?? 4);
}

// ---------------------------------------------------------------- estantes
// Estante modular com nichos em grade em cima e fechamento embaixo.
// cfg: base (altura do fechamento, 0 = sem), baseTipo ('portas' | 'gav' | 'misto' | 'correr'), col (largura-alvo do nicho),
//      linha (altura-alvo do nicho), t (espessura), livros (0..1), caixas (0..1, cestos de tecido), deco, escada, led,
//      fundo (false = vazada), mesa: { de, ate, alt, prof } colunas onde entra um tampo de trabalho
export function ofEstante(g, it, c) {
  const { w, d, h } = it, cfg = c.cfg || {};
  const t = cfg.t || 0.025, m = matMov(it.cor), int = cfg.corInt ? matMov(cfg.corInt) : m;
  const pl = cfg.base ? (cfg.plinto ?? 0.06) : 0;
  const dE = cfg.mesa ? (cfg.dE || 0.36) : (cfg.escada ? d - 0.08 : d); // profundidade da estante
  const zE = -d / 2 + dE / 2;
  const nc = Math.max(1, Math.round((w - t) / (cfg.col || 0.4)));
  const cw = (w - t * (nc + 1)) / nc;
  const xCol = (i) => -w / 2 + t + i * (cw + t) + cw / 2;
  const r = rnd(Math.round(w * 1000 + h * 77 + d * 13));
  const livros = [];
  const dens = cfg.livros ?? 0.7;
  // carcaça
  const mesa = cfg.mesa;
  const naMesa = (i) => mesa && i >= mesa.de && i <= mesa.ate;
  const yLivre = mesa ? (mesa.livreAte || mesa.alt + 0.45) : 0;
  for (let i = 0; i <= nc; i++) {
    const meio = mesa && i > mesa.de && i <= mesa.ate; // divisória entre colunas da mesa: só acima do tampo
    const y0 = meio ? yLivre - t : pl;
    B(g, t, h - y0, dE, i === 0 || i === nc ? m : int, -w / 2 + t / 2 + i * (cw + t), y0, zE, 0.002);
  }
  if (pl) B(g, w - 0.02, pl, dE - 0.04, mat('laca', '#2b2b2d'), 0, 0, zE - 0.01, 0);
  B(g, w, t, dE, m, 0, h - t, zE, 0.002);
  B(g, w - 2 * t, t, dE, int, 0, pl, zE, 0.002);
  if (cfg.fundo !== false) B(g, w - 0.01, h - pl, 0.006, mat('laca', cfg.corFundo || '#ece7de'), 0, pl, -d / 2 + 0.003, 0);
  // base fechada
  const yb0 = pl + t, yb1 = cfg.base ? cfg.base : pl + t;
  if (cfg.base) {
    for (let i = 0; i < nc; i++) {
      if (naMesa(i)) continue;
      B(g, cw, t, dE - 0.01, int, xCol(i), yb1 - t, zE, 0.002); // tampo da base
    }
    const bt = cfg.baseTipo || 'portas';
    if (bt === 'correr') {
      const np = Math.max(2, Math.round(w / 0.9)), pw = (w - 2 * t) / np + 0.02;
      for (let i = 0; i < np; i++) {
        const pv = new THREE.Group(); pv.position.set(-w / 2 + t + pw / 2 + i * (pw - 0.02), yb0, dE / 2 + zE - 0.012 - (i % 2 ? 0.022 : 0));
        B(pv, pw, yb1 - yb0 - t, 0.018, m, 0, 0, 0, 0.004);
        B(pv, 0.012, 0.12, 0.012, mat('metal', '#b9bcc0'), (i % 2 ? -1 : 1) * (pw / 2 - 0.03), (yb1 - yb0) / 2 - 0.06, 0.012, 0.003);
        parte(g, pv, { grupo: 'portas', d: [(i % 2 ? -1 : 1) * Math.min(pw * 0.9, 0.6), 0, 0] }); g.add(pv);
      }
    } else for (let i = 0; i < nc; i++) {
      if (naMesa(i)) continue;
      const tipo = bt === 'misto' ? (i % 2 ? 'gav' : 'portas') : bt;
      const hgt = yb1 - t - yb0;
      sub(g, (q) => armario(q, { w: cw + 0.004, d: dE - 0.006, h: hgt + 0.002, cor: it.cor }, { paleta: c.paleta || 'madeira', cfg: { k: 'suspenso', comp: [[tipo, null, tipo === 'gav' ? Math.max(2, Math.round(hgt / 0.2)) : 1]], dobradica: i % 2 ? 'd' : 'e', puxador: cfg.puxador || 'barra', int: '#ece7de' } }), xCol(i), yb0 - 0.001, zE);
    }
  }
  // tampo de trabalho embutido
  if (mesa) {
    const x0 = xCol(mesa.de) - cw / 2, x1 = xCol(mesa.ate) + cw / 2, mw = x1 - x0;
    B(g, mw, 0.03, d - 0.01, m, (x0 + x1) / 2, mesa.alt - 0.03, 0, 0.004);
    B(g, mw, 0.012, 0.15, mat('metal', PRETO), (x0 + x1) / 2, mesa.alt - 0.15, -d / 2 + 0.1, 0.002); // calha
    B(g, mw, 0.3, 0.018, m, (x0 + x1) / 2, mesa.alt + 0.25, zE - dE / 2 + 0.02, 0.002);
  }
  // nichos
  for (let i = 0; i < nc; i++) {
    const y0 = naMesa(i) ? yLivre : yb1;
    const H = h - t - y0;
    if (H < 0.12) continue;
    const nr = Math.max(1, Math.round(H / (cfg.linha || 0.34)));
    const rh = (H - t * (nr - 1)) / nr;
    if (naMesa(i)) B(g, cw, t, dE, int, xCol(i), y0 - t, zE, 0.002);
    for (let j = 0; j < nr; j++) {
      const yy = y0 + j * (rh + t);
      if (j > 0) B(g, cw, t, dE - 0.005, int, xCol(i), yy - t, zE, 0.002);
      const roll = r();
      if (cfg.caixas && roll < cfg.caixas) {
        const bw = Math.min(cw - 0.02, 0.32), bh = Math.min(rh - 0.01, 0.32);
        B(g, bw, bh, Math.min(dE - 0.04, 0.32), mat('tecido', ['#c9bfae', '#6f6a64', '#7d8461', '#e8e3da'][Math.floor(r() * 4)]), xCol(i), yy, zE + 0.01, 0.015);
        B(g, 0.07, 0.025, 0.006, mat('laca', '#2b2723'), xCol(i), yy + bh * 0.72, zE + Math.min(dE - 0.04, 0.32) / 2 + 0.01, 0.004);
      } else if (roll < (cfg.caixas || 0) + dens * (1 - (cfg.caixas || 0))) {
        livrosNoVao(livros, r, xCol(i) - cw / 2, xCol(i) + cw / 2 - (r() < 0.35 && cw > 0.3 ? 0.12 : 0), yy, rh, dE - 0.02, zE);
      } else if (cfg.deco !== false && r() < 0.8) deco(g, r, xCol(i) + (r() - 0.5) * cw * 0.3, yy, zE + 0.02, rh, cw);
    }
  }
  lote(g, livros, mat('laca', '#ffffff'));
  if (cfg.led) for (let i = 0; i <= nc; i += Math.max(1, nc)) B(g, 0.008, h - yb1 - t, 0.008, lampMat(g, '#fff1d6'), -w / 2 + t + 0.006 + i * (cw + t) - (i === nc ? t + 0.012 : 0), yb1, zE + dE / 2 - 0.02, 0).castShadow = false;
  if (cfg.escada) { // trilho e escada deslizante
    const mm = mat('metal', PRETO);
    const tr = cyl(g, 0.012, 0.012, w - 0.1, mm, 0, h - 0.22, d / 2 - 0.03, 10); tr.rotation.z = Math.PI / 2; tr.position.y = h - 0.2;
    const esc = new THREE.Group(); esc.position.set(w * 0.25, 0, d / 2 - 0.03); g.add(esc);
    const L = h - 0.18, ang = Math.asin(Math.min(0.5, 0.06 / L));
    for (const s of [-1, 1]) { const b = B(esc, 0.03, L, 0.03, mat('madeira', '#a5774b'), s * 0.2, 0, 0, 0.006); b.rotation.x = -ang; }
    for (let k = 1; k < Math.floor(L / 0.3); k++) B(esc, 0.4, 0.025, 0.05, mat('madeira', '#a5774b'), 0, k * 0.3, -Math.sin(ang) * k * 0.3, 0.004);
    parte(g, esc, { grupo: 'portas', d: [-w * 0.45, 0, 0] });
  }
}

// Estante escada (encostada, prateleiras que diminuem para cima)
export function ofEstanteEscada(g, it) {
  const { w, d, h } = it, m = matMov(it.cor);
  const zF = d / 2 - 0.02, zT = -d / 2 + 0.02; // pé na frente, topo encostado na parede
  for (const s of [-1, 1]) barra(g, [s * (w / 2 - 0.02), 0.0, zF], [s * (w / 2 - 0.02), h - 0.01, zT], 0.035, m);
  const n = Math.max(3, Math.round(h / 0.38)), r = rnd(Math.round(w * 111)), out = [];
  for (let i = 0; i < n; i++) {
    const y = 0.05 + (i / n) * (h - 0.25);
    const zLeg = zF - (zF - zT) * (y / h), pd = zLeg + d / 2 - 0.02, zz = -d / 2 + pd / 2;
    B(g, w - 0.07, 0.02, pd, m, 0, y, zz, 0.003);
    const hd = Math.min(0.3, (h - 0.25) / n - 0.04);
    if (i % 2 === 0) livrosNoVao(out, r, -w / 2 + 0.06, w / 2 - 0.08, y + 0.02, hd, pd - 0.02, zz); else deco(g, r, 0, y + 0.02, zz, hd, w * 0.5);
  }
  lote(g, out, mat('laca', '#ffffff'));
}

// Gaveteiro, arquivo, rack ou armário de escritório: armário paramétrico com a carcaça na cor das frentes, com ou sem rodízios
export function ofGaveteiro(g, it, c) {
  const { w, d, h } = it, cfg = c.cfg || {};
  const hr = cfg.rodas === false ? 0 : 0.055, ha = cfg.almofada ? 0.05 : 0;
  sub(g, (q) => armario(q, { w, d, h: h - hr - ha, cor: it.cor }, { paleta: c.paleta || 'madeira', cfg: { k: cfg.k || 'suspenso', comp: cfg.comp || [['gav', null, 3]], puxador: cfg.puxador || 'barra', tampo: cfg.tampo, int: it.cor } }), 0, hr, 0); // carcaça na cor das frentes
  if (hr) rodizios(g, w, d, 0);
  if (cfg.chave) cyl(g, 0.008, 0.008, 0.012, mat('inox'), w / 2 - 0.05, h - 0.06, d / 2, 10).rotation.x = Math.PI / 2;
  if (cfg.almofada) B(g, w - 0.02, ha, d - 0.04, mat('tecido', cfg.almofada), 0, h - ha, 0, 0.02);
}

// Carrinho organizador de metal com 3 cestos
export function ofCarrinho(g, it) {
  const { w, d, h } = it, m = mat('metal', it.cor);
  const n = 3, hr = 0.06;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.008, 0.008, h - hr, m, sx * (w / 2 - 0.015), hr, sz * (d / 2 - 0.015), 8);
  for (let i = 0; i < n; i++) {
    const y = hr + 0.02 + i * ((h - hr - 0.12) / (n - 1));
    B(g, w - 0.02, 0.006, d - 0.02, m, 0, y, 0, 0.002);
    for (const sz of [-1, 1]) B(g, w - 0.02, 0.07, 0.006, m, 0, y, sz * (d / 2 - 0.012), 0.002);
    for (const sx of [-1, 1]) B(g, 0.006, 0.07, d - 0.02, m, sx * (w / 2 - 0.012), y, 0, 0.002);
    if (i < 2) B(g, w * 0.4, 0.06, d * 0.5, mat('laca', ['#3f5f6b', '#d1a54a'][i]), -w * 0.15, y + 0.006, 0, 0.006);
  }
  rodizios(g, w, d, 0);
}

// Prateleiras de parede empilhadas. cfg: n, suporte ('francesa' | 'invisivel' | 'trilho'), livros
export function ofPrateleira(g, it, c) {
  const { w, d, h } = it, cfg = c.cfg || {}, m = matMov(it.cor), est = mat('metal', cfg.corSup || PRETO);
  const n = cfg.n || 1, tt = cfg.esp || 0.025, r = rnd(Math.round(w * 313 + n)), out = [];
  const o = cfg.suporte === 'francesa' ? 0.15 : cfg.suporte === 'trilho' ? 0.02 : 0;
  const passo = n > 1 ? (h - tt - o) / (n - 1) : 0;
  if (cfg.suporte === 'trilho') for (const s of [-1, 1]) B(g, 0.016, h, 0.012, est, s * (w / 2 - 0.12), 0, -d / 2 + 0.006, 0.002);
  for (let i = 0; i < n; i++) {
    const y = n > 1 ? o + i * passo : h - tt;
    B(g, w, tt, d, m, 0, y, 0, 0.004);
    if (cfg.suporte === 'francesa' || cfg.suporte === 'trilho') for (const s of [-1, 1]) {
      B(g, 0.016, 0.016, d - 0.03, est, s * (w / 2 - 0.12), y - 0.016, 0.0, 0.002);
      if (cfg.suporte === 'francesa') { B(g, 0.016, 0.14, 0.012, est, s * (w / 2 - 0.12), y - 0.15, -d / 2 + 0.006, 0.002); const dg = B(g, 0.012, 0.17, 0.012, est, s * (w / 2 - 0.12), y - 0.15, -d / 2 + 0.06, 0.002); dg.rotation.x = 0.7; }
    }
    if (cfg.livros !== false && i < n - 1) {
      const hd = n > 1 ? Math.min(0.3, passo - tt - 0.02) : 0.25;
      if (r() < 0.75) livrosNoVao(out, r, -w / 2 + 0.03, w * 0.15, y + tt, hd, d - 0.02, 0);
      deco(g, r, w * 0.3, y + tt, 0, hd, 0.3);
    }
  }
  lote(g, out, mat('laca', '#ffffff'));
}

// Painel perfurado (pegboard) com ganchos e acessórios
export function ofPegboard(g, it) {
  const { w, d, h } = it;
  const tx = texFuros();
  const mm = new THREE.MeshStandardMaterial({ color: it.cor, roughness: 0.6, map: tx ? tx.clone() : null });
  if (mm.map) { mm.map.repeat.set(w / 0.1, h / 0.1); mm.map.needsUpdate = true; }
  B(g, w, h, 0.012, mm, 0, 0, -d / 2 + 0.03, 0.002);
  for (const s of [-1, 1]) B(g, 0.02, h - 0.04, 0.02, mat('laca', '#2b2b2d'), s * (w / 2 - 0.04), 0.02, -d / 2 + 0.012, 0);
  const z0 = -d / 2 + 0.036, est = mat('metal', PRETO);
  B(g, w * 0.42, 0.012, 0.11, est, -w * 0.22, h * 0.62, z0 + 0.055, 0.002); // prateleirinha
  for (let i = 0; i < 4; i++) B(g, 0.045, 0.16 + (i % 2) * 0.03, 0.09, mat('laca', LIVROS[i + 2]), -w * 0.38 + i * 0.05, h * 0.62 + 0.012, z0 + 0.05, 0.003);
  cyl(g, 0.04, 0.04, 0.09, mat('laca', '#d1a54a'), w * 0.25, h * 0.55, z0 + 0.045, 14); // copo de canetas
  for (let i = 0; i < 4; i++) cyl(g, 0.004, 0.004, 0.12, mat('laca', LIVROS[i]), w * 0.25 + (i - 1.5) * 0.012, h * 0.55 + 0.05, z0 + 0.045, 5);
  B(g, w * 0.3, 0.1, 0.1, mat('metal', '#2b2b2b'), w * 0.2, h * 0.25, z0 + 0.05, 0.004); // cestinho
  for (let i = 0; i < 3; i++) B(g, 0.006, 0.05, 0.05, est, -w * 0.3 + i * 0.08, h * 0.3, z0 + 0.025, 0.001); // ganchos
  B(g, 0.12, 0.16, 0.012, mat('quadro', '#3f5f6b'), -w * 0.25, h * 0.15, z0 + 0.006, 0.002);
  const tes = B(g, 0.015, 0.14, 0.008, mat('laca', '#b46a4c'), -w * 0.06, h * 0.2, z0 + 0.03, 0.002); tes.rotation.z = 0.2;
}

// Quadros de trabalho: branco, cortiça, vidro, feltro com letreiro, calendário, mapa
export function ofQuadro(g, it, c) {
  const { w, d, h } = it, k = c.cfg?.k || 'branco';
  const mold = k === 'vidro' ? null : mat('metal', k === 'cortica' ? '#a5774b' : '#b9bcc0');
  if (mold) B(g, w, h, d, mold, 0, 0, 0, 0.004);
  const z = d / 2 + 0.001;
  if (k === 'branco') {
    add(g, new THREE.PlaneGeometry(w - 0.03, h - 0.03), mat('laca', '#fbfbfa'), 0, h / 2, z);
    B(g, w * 0.5, 0.015, 0.04, mat('metal', '#b9bcc0'), 0, -0.01, d / 2 + 0.015, 0.003);
    for (let i = 0; i < 3; i++) cyl(g, 0.007, 0.007, 0.11, mat('laca', ['#2b2b2b', '#2a6fd8', '#c0392b'][i]), -w * 0.1 + i * 0.03, 0.006, d / 2 + 0.02, 8).rotation.z = Math.PI / 2;
    for (let i = 0; i < 5; i++) B(g, w * (0.2 + (i % 3) * 0.12), 0.006, 0.001, mat('laca', i === 2 ? '#2a6fd8' : '#4a4a4a'), -w * 0.18, h * (0.82 - i * 0.12), z + 0.001, 0);
  } else if (k === 'vidro') {
    B(g, w, h, d, new THREE.MeshStandardMaterial({ color: it.cor, roughness: 0.08, metalness: 0.1 }), 0, 0, 0, 0.004);
    for (const sx of [-1, 1]) for (const sy of [0.06, h - 0.06]) cyl(g, 0.012, 0.012, 0.02, mat('inox'), sx * (w / 2 - 0.05), sy - 0.012, d / 2 + 0.01, 12).rotation.x = Math.PI / 2;
  } else if (k === 'cortica') {
    add(g, new THREE.PlaneGeometry(w - 0.04, h - 0.04), new THREE.MeshStandardMaterial({ color: '#c49a6c', roughness: 0.95 }), 0, h / 2, z);
    const r = rnd(9);
    for (let i = 0; i < 7; i++) { const p = B(g, 0.07 + r() * 0.05, 0.07 + r() * 0.06, 0.002, mat('laca', ['#f7e27a', '#f4f4f4', '#9fd3e6', '#f2a7b5'][i % 4]), (r() - 0.5) * (w - 0.2), 0.05 + r() * (h - 0.2), z + 0.002, 0); p.rotation.z = (r() - 0.5) * 0.3; }
  } else if (k === 'feltro') {
    add(g, new THREE.PlaneGeometry(w - 0.03, h - 0.03), mat('tecido', it.cor), 0, h / 2, z);
    for (let l = 0; l < 4; l++) for (let i = 0; i < 6 + (l % 2) * 2; i++) B(g, 0.02, 0.03, 0.003, mat('laca', '#f4f4f4'), -w * 0.32 + i * 0.03, h * (0.75 - l * 0.16), z + 0.002, 0);
  } else if (k === 'calendario') {
    add(g, new THREE.PlaneGeometry(w - 0.03, h - 0.03), mat('laca', '#fbfbfa'), 0, h / 2, z);
    const cw = (w - 0.08) / 7, ch = (h - 0.16) / 5;
    for (let i = 0; i <= 7; i++) B(g, 0.003, h - 0.16, 0.001, mat('laca', '#8c8c92'), -w / 2 + 0.04 + i * cw, 0.04, z + 0.001, 0);
    for (let j = 0; j <= 5; j++) B(g, w - 0.08, 0.003, 0.001, mat('laca', '#8c8c92'), 0, 0.04 + j * ch, z + 0.001, 0);
    B(g, w - 0.08, 0.06, 0.001, mat('laca', '#3f5f6b'), 0, h - 0.1, z + 0.001, 0);
  } else if (k === 'mapa') {
    add(g, new THREE.PlaneGeometry(w - 0.04, h - 0.04), mat('quadro', '#9fc2d6'), 0, h / 2, z);
  }
}

// Biombo de painéis articulados
export function ofBiombo(g, it, c) {
  const { w, d, h } = it, n = c.cfg?.n || 3;
  const pw = w / n / Math.cos(0.35) * 0.98, m = c.cfg?.ripado ? mat('madeira', it.cor) : mat('tecido', it.cor), fr = mat('madeira', '#6e4a31');
  for (let i = 0; i < n; i++) {
    const p = new THREE.Group(); const x = -w / 2 + (w / n) * (i + 0.5);
    p.position.set(x, 0, (i % 2 ? 1 : -1) * Math.min(d / 2 - 0.02, Math.sin(0.35) * pw / 2) * 0); p.rotation.y = (i % 2 ? 1 : -1) * 0.35; g.add(p);
    B(p, pw, h - 0.04, 0.02, m, 0, 0.03, 0, 0.004);
    for (const s of [-1, 1]) B(p, 0.03, h, 0.03, fr, s * (pw / 2 - 0.015), 0, 0, 0.004);
    if (c.cfg?.ripado) for (let k = 0; k < Math.floor(pw / 0.05); k++) B(p, 0.025, h - 0.06, 0.03, fr, -pw / 2 + 0.04 + k * 0.05, 0.03, 0.01, 0.003);
  }
}

// Painéis acústicos de feltro (grade de placas ou hexágonos)
export function ofAcustico(g, it, c) {
  const { w, d, h } = it, k = c.cfg?.k || 'placas';
  const cores = c.cfg?.cores || [it.cor, '#6f6a64', '#c9bfae'];
  if (k === 'hex') {
    const r = c.cfg?.r || 0.15, dx = r * Math.sqrt(3), dy = r * 1.5;
    const geo = new THREE.CylinderGeometry(r * 0.97, r * 0.97, d, 6); geo.rotateX(Math.PI / 2); geo.rotateZ(Math.PI / 6);
    const nx = Math.floor((w - r) / dx), ny = Math.floor((h - r * 0.2) / dy);
    let i = 0;
    for (let j = 0; j < ny; j++) for (let q = 0; q < nx - (j % 2); q++) {
      const ms = new THREE.Mesh(geo, mat('tecido', cores[(i++ * 7 + j) % cores.length]));
      ms.position.set(-w / 2 + r * 0.9 + q * dx + (j % 2 ? dx / 2 : 0), r + j * dy, 0); ms.castShadow = true; g.add(ms);
    }
  } else {
    const nx = Math.max(1, Math.round(w / 0.5)), ny = Math.max(1, Math.round(h / 0.5)), pw = w / nx, ph = h / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) B(g, pw - 0.01, ph - 0.01, d, mat('tecido', cores[(i + j * 2) % cores.length]), -w / 2 + pw * (i + 0.5), j * ph + 0.005, 0, 0.008);
  }
}

// Persiana rolô (blackout ou tela solar)
export function ofPersiana(g, it, c) {
  const { w, d, h } = it, desc = c.cfg?.desce ?? 0.65;
  const tubo = cyl(g, d / 2, d / 2, w, mat('laca', '#f4f4f4'), 0, h - d, 0, 16); tubo.rotation.z = Math.PI / 2; tubo.position.y = h - d / 2;
  const L = (h - d) * desc;
  const tela = add(g, new THREE.PlaneGeometry(w - 0.04, L), new THREE.MeshStandardMaterial({ color: it.cor, roughness: 0.95, side: THREE.DoubleSide, transparent: !!c.cfg?.solar, opacity: c.cfg?.solar ? 0.75 : 1 }), 0, h - d - L / 2, 0.0);
  void tela;
  B(g, w - 0.03, 0.025, 0.02, mat('metal', '#b9bcc0'), 0, h - d - L - 0.025, 0, 0.004);
  cyl(g, 0.003, 0.003, h * 0.6, mat('laca', '#e9e9e9'), w / 2 - 0.04, h * 0.3, d / 2 - 0.01, 6);
}

// ---------------------------------------------------------------- equipamentos
// Monitor. cfg: n (1 a 3), curvo, retrato, pe ('base' | 'braco' | 'parede' | 'pedestal'), pol (para a proporção da tela)
export function ofMonitor(g, it, c) {
  const { w, d, h } = it, cfg = c.cfg || {};
  const n = cfg.n || 1, gap = 0.01, ang = n > 1 ? 0.22 : 0;
  const sw = (w - gap * (n - 1)) / n / (n > 1 ? 1.0 : 1);
  const asp = cfg.aspecto || (cfg.retrato ? 16 / 9 : 9 / 16);
  const sh = Math.min(h * (cfg.pe === 'parede' ? 1 : 0.72), sw * asp);
  const pe = cfg.pe || 'base', est = mat('metal', '#2b2b2e');
  const yTela = pe === 'parede' ? h - sh : h - sh;
  const zT = pe === 'parede' ? -d / 2 + 0.06 : (pe === 'braco' ? -d / 2 + 0.16 : -d / 2 + 0.05);
  const tela = (x, ry) => {
    const s = new THREE.Group(); s.position.set(x, yTela, zT); s.rotation.y = ry; g.add(s);
    if (cfg.curvo) {
      const R = sw * 1.1, th = sw / R;
      const geo = new THREE.CylinderGeometry(R, R, sh, 32, 1, true, Math.PI - th / 2, th);
      const corpo = new THREE.Mesh(geo, mat('laca', '#17171a')); corpo.position.set(0, sh / 2, R - 0.01); corpo.castShadow = true; s.add(corpo);
      const geo2 = new THREE.CylinderGeometry(R - 0.004, R - 0.004, sh - 0.02, 32, 1, true, Math.PI - (th * 0.985) / 2, th * 0.985);
      const tl = new THREE.Mesh(geo2, matTelaCurva()); tl.position.set(0, sh / 2, R - 0.01); s.add(tl);
      B(s, sw * 0.3, sh * 0.5, 0.05, mat('laca', '#17171a'), 0, sh * 0.25, -0.035, 0.01);
    } else {
      B(s, sw, sh, 0.022, mat('laca', '#17171a'), 0, 0, 0, 0.005);
      add(s, new THREE.PlaneGeometry(sw - 0.016, sh - 0.022), matTela(), 0, sh / 2 + 0.003, 0.0115);
      B(s, sw * 0.28, sh * 0.4, 0.03, mat('laca', '#1d1d20'), 0, sh * 0.3, -0.025, 0.01);
    }
  };
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2);
    const x = off * (sw + gap) * Math.cos(ang);
    tela(x, -Math.sign(off) * ang * (Math.abs(off) > 0 ? 1 : 0));
  }
  if (pe === 'base') {
    const zb = zT - 0.01;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (sw + gap);
      B(g, 0.04, yTela + sh * 0.3, 0.03, est, x, 0.012, zb - 0.03, 0.006);
      B(g, Math.min(0.26, sw * 0.5), 0.012, Math.min(0.2, d - 0.04), est, x, 0, zb + 0.02, 0.004);
    }
  } else if (pe === 'braco') {
    const xb = 0, zb = -d / 2 + 0.03;
    B(g, 0.06, 0.05, 0.06, est, xb, 0, zb, 0.006); // grampo
    cyl(g, 0.016, 0.016, yTela + sh * 0.5 - 0.02, est, xb, 0.02, zb, 10);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (sw + gap);
      const L = Math.hypot(x, zT - zb - 0.03);
      const a = B(g, 0.04, 0.03, L, est, x / 2, yTela + sh * 0.45, (zb + zT - 0.03) / 2, 0.008); a.rotation.y = Math.atan2(x, zT - zb);
    }
  } else if (pe === 'pedestal') {
    B(g, Math.min(w * 0.4, 0.5), 0.02, Math.min(d - 0.02, 0.35), est, 0, 0, 0, 0.006);
    B(g, 0.06, yTela + sh * 0.4, 0.04, est, 0, 0.02, zT - 0.04, 0.006);
  } else if (pe === 'parede') {
    B(g, 0.2, 0.2, 0.03, est, 0, yTela + sh * 0.3, -d / 2 + 0.015, 0.004);
  }
}

// Computador. cfg.tipo: 'mid' | 'full' | 'mini' | 'itx' | 'compacto' | 'aio'
export function ofPC(g, it, c) {
  const { w, d, h } = it, cfg = c.cfg || {}, tipo = cfg.tipo || 'mid';
  const corpo = mat('laca', it.cor), esc = mat('laca', '#121214');
  if (tipo === 'compacto') {
    B(g, w, h, d, mat('metal', it.cor), 0, 0, 0, Math.min(0.02, h / 2 - 0.002));
    B(g, w * 0.6, 0.003, 0.003, matLed(), 0, h * 0.25, d / 2, 0);
    return;
  }
  if (tipo === 'aio') { // tudo-em-um
    B(g, 0.2, 0.012, 0.16, mat('metal', '#b9bcc0'), 0, 0, 0, 0.004);
    const p = B(g, 0.12, h * 0.4, 0.02, mat('metal', '#b9bcc0'), 0, 0.012, -0.04, 0.004); p.rotation.x = -0.15;
    B(g, w, h * 0.7, 0.03, mat('metal', it.cor), 0, h * 0.3, -d / 2 + 0.05, 0.008);
    add(g, new THREE.PlaneGeometry(w - 0.03, h * 0.58), matTela(), 0, h * 0.3 + h * 0.39, -d / 2 + 0.066);
    return;
  }
  const pes = 0.02;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, 0.03, pes, 0.04, esc, sx * (w / 2 - 0.03), 0, sz * (d / 2 - 0.05), 0.004);
  B(g, w, h - pes, d, corpo, 0, pes, 0, 0.012);
  // frente com tela de ventilação e botão
  B(g, w - 0.02, h - pes - 0.04, 0.006, mat('laca', '#1b1b1e'), 0, pes + 0.02, d / 2, 0.003);
  cyl(g, 0.01, 0.01, 0.006, mat('laca', '#cfd3d6'), 0, h - 0.04, d / 2 + 0.004, 12).rotation.x = Math.PI / 2;
  if (cfg.vidro !== false && tipo !== 'mini') { // lateral de vidro com componentes e luz
    const xv = -w / 2 - 0.001;
    const v = add(g, new THREE.PlaneGeometry(d - 0.04, h - pes - 0.04), mat('vidro'), xv, pes + (h - pes) / 2, 0); v.rotation.y = -Math.PI / 2; v.castShadow = false;
    B(g, 0.004, h - pes - 0.06, d - 0.06, mat('laca', '#0b0b0d'), xv + 0.006, pes + 0.03, 0, 0); // placa-mãe (fundo)
    B(g, 0.03, 0.04, d * 0.6, mat('laca', '#2b2b2e'), xv + 0.05, pes + (h - pes) * 0.45, d * 0.05, 0.004); // placa de vídeo
    if (cfg.rgb) {
      for (let i = 0; i < 3; i++) { const fan = new THREE.Mesh(new THREE.TorusGeometry(Math.min(0.055, (h - 0.1) / 7), 0.006, 6, 24), matRGB(['#7a5cff', '#21d4fd', '#ff4fd8'][i])); fan.rotation.y = Math.PI / 2; fan.position.set(w / 2 - 0.025, pes + 0.08 + i * ((h - 0.16) / 3), d / 2 - 0.03); g.add(fan); }
      B(g, 0.003, 0.004, d - 0.06, matRGB('#21d4fd'), xv + 0.004, h - 0.04, 0, 0);
    }
    cyl(g, 0.035, 0.035, 0.03, mat('metal', '#3a3a3e'), xv + 0.03, pes + (h - pes) * 0.7, -d * 0.1, 18).rotation.z = Math.PI / 2; // cooler
  }
  if (tipo === 'mini' || tipo === 'itx') B(g, w * 0.6, 0.004, 0.004, matLed(), 0, h - 0.025, d / 2 + 0.003, 0);
}

// Notebook. cfg.suporte: null | 'elevado' | 'vertical' (fechado em dock)
export function ofNotebook(g, it, c) {
  const { w, d, h } = it, cfg = c.cfg || {};
  const al = mat('metal', it.cor);
  const nb = (q, nw, nd0, z0 = 0) => {
    const nd = nd0 / (1 + 0.94 * Math.sin(0.32)); // a tampa aberta inclina para trás: a pegada inclui essa folga
    q = sub(q, () => {}, 0, 0, z0 + nd0 / 2 - nd / 2);
    B(q, nw, 0.016, nd, al, 0, 0, 0, 0.004);
    B(q, nw * 0.88, 0.002, nd * 0.42, mat('laca', '#1f1f22'), 0, 0.016, -nd * 0.12, 0); // teclado
    B(q, nw * 0.32, 0.001, nd * 0.24, mat('laca', '#cfd2d6'), 0, 0.016, nd * 0.3, 0); // touchpad
    const lid = new THREE.Group(); lid.position.set(0, 0.016, -nd / 2 + 0.004); lid.rotation.x = -0.32; q.add(lid);
    B(lid, nw, nd * 0.94, 0.008, al, 0, 0, -0.004, 0.003);
    add(lid, new THREE.PlaneGeometry(nw - 0.024, nd * 0.94 - 0.024), matTela(), 0, nd * 0.47, 0.0005);
  };
  if (cfg.suporte === 'vertical') {
    B(g, Math.min(w, 0.12), 0.02, d, mat('metal', '#2b2b2e'), 0, 0, 0, 0.006);
    B(g, 0.022, h - 0.01, d * 0.9, al, 0, 0.012, 0, 0.004);
    return;
  }
  if (cfg.suporte === 'elevado') {
    const s = mat('metal', '#b9bcc0'), ys = h - 0.27;
    const pl = B(g, w * 0.92, 0.008, d * 0.85, s, 0, ys, 0, 0.004); pl.rotation.x = 0.35;
    for (const sx of [-1, 1]) { B(g, 0.03, ys, 0.04, s, sx * w * 0.3, 0, -d * 0.25, 0.004); B(g, 0.06, 0.008, d * 0.8, s, sx * w * 0.3, 0, 0, 0.003); }
    const q = new THREE.Group(); q.position.set(0, ys + 0.02, 0.0); q.rotation.x = 0.35; g.add(q); nb(q, w * 0.95, d * 0.8);
    return;
  }
  nb(g, w, d);
}

// Periféricos e acessórios pequenos. cfg.k define o objeto.
export function ofAcess(g, it, c) {
  const { w, d, h } = it, cor = it.cor, k = c.cfg?.k;
  const esc = mat('laca', '#1b1b1e'), corpo = mat('laca', cor), met = mat('metal', cor);
  const teclas = (x0, z0, cols, rows, kw, gapk, y, corK = '#2a2a2e') => {
    const out = [];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) out.push({ x: x0 + i * (kw + gapk) + kw / 2, y: y + 0.006, z: z0 + j * (kw + gapk) + kw / 2, w: kw, h: 0.012, d: kw, cor: corK });
    lote(g, out, mat('laca', '#ffffff'));
  };
  switch (k) {
    case 'teclado': {
      const split = c.cfg?.split;
      if (split) {
        for (const s of [-1, 1]) { const p = B(g, w * 0.46, h * 0.7, d, corpo, s * w * 0.27, 0, 0, 0.008); p.rotation.y = -s * 0.12; }
        return;
      }
      B(g, w, h * 0.55, d, corpo, 0, 0, 0, 0.006);
      const kw = 0.016, gk = 0.0025, cols = Math.floor((w - 0.02) / (kw + gk)), rows = Math.max(4, Math.floor((d - 0.02) / (kw + gk)));
      teclas(-w / 2 + (w - cols * (kw + gk)) / 2, -d / 2 + (d - rows * (kw + gk)) / 2, cols, rows, kw, gk, h * 0.55, c.cfg?.corTecla || '#2a2a2e');
      if (c.cfg?.rgb) B(g, w - 0.006, 0.003, d - 0.006, matRGB('#21d4fd'), 0, h * 0.55 - 0.002, 0, 0);
      break;
    }
    case 'mouse': {
      casco(g, c.cfg?.vertical ? w * 0.85 : w, h, d, corpo);
      if (c.cfg?.vertical) B(g, 0.006, h * 0.8, d * 0.7, esc, w * 0.3, 0, 0, 0.002);
      if (c.cfg?.trackball) { const rr = Math.min(w, d) * 0.26, b = new THREE.Mesh(new THREE.SphereGeometry(rr, 16, 12), mat('laca', '#c0392b')); b.position.set(-w * 0.15, h - rr, d * 0.05); g.add(b); }
      if (c.cfg?.rgb) { const l = B(g, 0.004, 0.003, d * 0.6, matRGB('#ff4fd8'), 0, h * 0.95, 0, 0); void l; }
      break;
    }
    case 'deskmat': {
      B(g, w, Math.max(h, 0.003), d, mat('tecido', cor), 0, 0, 0, 0.002).castShadow = false;
      if (c.cfg?.rgb) B(g, w + 0.004, 0.002, d + 0.004, matRGB('#7a5cff'), 0, 0, 0, 0).castShadow = false;
      break;
    }
    case 'divisoria': { B(g, w, h, d, mat('tecido', cor), 0, 0, 0, 0.008); for (const sx of [-1, 1]) B(g, 0.03, 0.05, 0.08 > d ? d : 0.08, mat('metal', '#2b2b2e'), sx * (w / 2 - 0.15), 0, 0, 0.003); break; }
    case 'apoio-punho': B(g, w, h, d, mat('tecido', cor), 0, 0, 0, Math.min(h / 2 - 0.001, 0.012)); break;
    case 'kit': { // teclado e mouse sem fio
      const t = new THREE.Group(); g.add(t); t.position.x = -w * 0.12;
      B(t, w * 0.72, 0.012, d * 0.8, corpo, 0, 0, 0, 0.005);
      const out = []; const cols = Math.floor(w * 0.72 / 0.019), rows = 5;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) out.push({ x: -w * 0.36 + 0.01 + i * 0.019, y: 0.016, z: -d * 0.32 + j * 0.019, w: 0.016, h: 0.006, d: 0.016, cor: '#e9e9e9' });
      lote(t, out, mat('laca', '#ffffff'));
      casco(g, 0.06, h, 0.1, corpo, w / 2 - 0.035, 0, 0);
      break;
    }
    case 'webcam': {
      B(g, 0.05, 0.01, 0.06, esc, 0, 0, 0, 0.003); const cam = B(g, w, h - 0.012, 0.035, esc, 0, 0.012, 0.01, 0.012); void cam;
      const lente = cyl(g, 0.014, 0.014, 0.004, mat('tela'), 0, 0.012 + (h - 0.012) / 2, 0.03, 16); lente.rotation.x = Math.PI / 2;
      break;
    }
    case 'microfone': { // de mesa com braço articulado: grampo no fundo, cotovelo alto e microfone na frente
      const est = mat('metal', '#2b2b2e');
      const p0 = [-w / 2 + 0.03, 0.05, -d / 2 + 0.03], p1 = [-w * 0.1, h - 0.02, -d * 0.2], p2 = [w / 2 - 0.05, h - 0.12, d / 2 - 0.06];
      B(g, 0.05, 0.05, 0.05, est, p0[0], 0, p0[2], 0.006);
      barra(g, p0, p1, 0.018, est); barra(g, p1, p2, 0.018, est);
      barra(g, [p0[0], 0.06, p0[2] + 0.02], [p1[0], h - 0.05, p1[2] + 0.02], 0.006, est);
      cyl(g, 0.026, 0.026, 0.15, mat('metal', cor), p2[0], p2[1] - 0.2, p2[2], 16);
      cyl(g, 0.008, 0.008, 0.06, est, p2[0], p2[1] - 0.06, p2[2], 8);
      break;
    }
    case 'microfone-mesa': {
      cyl(g, w * 0.45, w * 0.5, 0.015, esc, 0, 0, 0, 18); cyl(g, 0.006, 0.006, h * 0.35, mat('inox'), 0, 0.015, 0, 8);
      cyl(g, w * 0.32, w * 0.32, h * 0.55, mat('metal', cor), 0, h * 0.45, 0, 18);
      break;
    }
    case 'caixa': { // caixa de som de mesa (uma; o par são duas peças, uma de cada lado do monitor)
      B(g, w, h, d, corpo, 0, 0, 0, 0.008);
      for (const [y, rr] of [[h * 0.7, w * 0.24], [h * 0.32, w * 0.36]]) { const cone = cyl(g, rr, rr, 0.006, esc, 0, y, d / 2, 18); cone.rotation.x = Math.PI / 2; }
      break;
    }
    case 'caixas': { // par de caixas de som de mesa
      for (const s of [-1, 1]) {
        const x = s * (w / 2 - 0.05), cw = Math.min(0.1, w * 0.2);
        B(g, cw, h, d, corpo, x, 0, 0, 0.008);
        for (const [y, r] of [[h * 0.68, cw * 0.28], [h * 0.3, cw * 0.38]]) { const cone = cyl(g, r, r, 0.006, esc, x, y, d / 2, 18); cone.rotation.x = Math.PI / 2; }
      }
      break;
    }
    case 'soundbar': {
      B(g, w, h, d, corpo, 0, 0, 0, Math.min(h / 2 - 0.001, 0.012));
      B(g, w - 0.02, h * 0.7, 0.002, mat('tecido', '#2f2e2c'), 0, h * 0.15, d / 2, 0);
      break;
    }
    case 'subwoofer': {
      B(g, w, h, d, corpo, 0, 0, 0, 0.012);
      const cone = cyl(g, Math.min(w, h) * 0.36, Math.min(w, h) * 0.36, 0.01, esc, 0, h / 2, d / 2, 28); cone.rotation.x = Math.PI / 2;
      break;
    }
    case 'headset': { // fone no suporte
      cyl(g, Math.min(w, d) * 0.42, Math.min(w, d) * 0.46, 0.014, esc, 0, 0, 0, 18); cyl(g, 0.01, 0.01, h - 0.06, mat('metal', '#2b2b2e'), 0, 0.014, 0, 8);
      B(g, w * 0.75, 0.025, 0.04, esc, 0, h - 0.06, 0, 0.01);
      const arco = new THREE.Mesh(new THREE.TorusGeometry(w * 0.38, 0.012, 8, 24, Math.PI), corpo); arco.position.set(0, h - 0.11, 0); arco.castShadow = true; g.add(arco);
      for (const s of [-1, 1]) { const cp = cyl(g, 0.045, 0.045, 0.035, corpo, s * w * 0.38, h - 0.2, 0, 18); cp.rotation.z = Math.PI / 2; }
      break;
    }
    case 'lightbar': { // barra de luz sobre o monitor
      const b = cyl(g, h * 0.45, h * 0.45, w, mat('metal', '#2b2b2e'), 0, 0, 0, 14); b.rotation.z = Math.PI / 2; b.position.y = h * 0.6;
      B(g, w * 0.92, 0.006, 0.012, lampMat(g, '#fff6e6'), 0, h * 0.6 - h * 0.45 - 0.004, 0.0, 0).castShadow = false;
      B(g, 0.03, h * 0.3, d, mat('metal', '#2b2b2e'), 0, 0, 0, 0.003);
      break;
    }
    case 'ringlight': {
      const est = mat('metal', '#2b2b2e'), R = Math.min(w, 0.36) / 2 - 0.02, yA = h - 2 * R - 0.05;
      for (let i = 0; i < 3; i++) { const an = (i / 3) * Math.PI * 2; barra(g, [Math.sin(an) * (Math.min(w, d) / 2 - 0.02), 0.0, Math.cos(an) * (Math.min(w, d) / 2 - 0.02)], [0, 0.55, 0], 0.015, est); }
      cyl(g, 0.012, 0.012, yA - 0.55, est, 0, 0.55, 0, 8);
      const anel = new THREE.Mesh(new THREE.TorusGeometry(R, 0.022, 10, 40), lampMat(g, '#fffaf2')); anel.position.set(0, h - R - 0.025, 0); g.add(anel);
      break;
    }
    case 'impressora': case 'multifuncional': case 'laser': {
      B(g, w, h * 0.82, d, corpo, 0, 0, 0, 0.012);
      B(g, w - 0.04, h * 0.18, d * 0.7, k === 'multifuncional' ? mat('laca', '#3a3a3e') : corpo, 0, h * 0.82, -d * 0.12, 0.006); // tampa / scanner
      B(g, w * 0.7, 0.012, 0.12, mat('laca', '#f4f4f4'), 0, h * 0.3, d / 2 - 0.065, 0.003); // bandeja de saída
      if (k !== 'laser') B(g, w * 0.55, h * 0.17, 0.004, mat('laca', '#f4f4f4'), 0, h * 0.82, -d / 2 + 0.02, 0); // papel
      B(g, 0.05, 0.02, 0.003, matLed(), w / 2 - 0.06, h * 0.7, d / 2 + 0.001, 0);
      break;
    }
    case 'scanner': { B(g, w, h, d, corpo, 0, 0, 0, 0.008); B(g, w - 0.02, 0.002, d - 0.02, mat('vidro'), 0, h, 0, 0); break; }
    case 'nobreak': {
      B(g, w, h, d, corpo, 0, 0, 0, 0.01);
      B(g, w * 0.7, h * 0.12, 0.003, mat('tela'), 0, h * 0.7, d / 2 + 0.001, 0);
      cyl(g, 0.012, 0.012, 0.006, matLed(), 0, h * 0.5, d / 2 + 0.002, 12).rotation.x = Math.PI / 2;
      break;
    }
    case 'roteador': {
      B(g, w, h * 0.25, d, corpo, 0, 0, 0, 0.012);
      for (let i = 0; i < (c.cfg?.antenas ?? 4); i++) { const a = B(g, 0.012, h * 0.75, 0.006, corpo, -w * 0.38 + i * (w * 0.76 / Math.max(1, (c.cfg?.antenas ?? 4) - 1)), h * 0.25, -d / 2 + 0.01, 0.003); a.rotation.z = (i - 1.5) * 0.15; }
      for (let i = 0; i < 4; i++) B(g, 0.008, 0.003, 0.003, matLed(), -w * 0.25 + i * 0.03, h * 0.18, d / 2 + 0.001, 0);
      break;
    }
    case 'mesh': { cyl(g, w / 2, w / 2, h, corpo, 0, 0, 0, 24); cyl(g, 0.01, 0.01, 0.003, matLed(), 0, h, 0, 8); break; }
    case 'modem': { B(g, w, h, d, corpo, 0, 0, 0, 0.008); for (let i = 0; i < 4; i++) B(g, 0.003, 0.008, 0.003, matLed(), -w * 0.3 + i * 0.02, h * 0.8, d / 2 + 0.001, 0); break; }
    case 'switch': { B(g, w, h, d, met, 0, 0, 0, 0.004); for (let i = 0; i < 8; i++) B(g, 0.014, 0.011, 0.003, esc, -w * 0.35 + i * 0.02, h * 0.3, d / 2 + 0.001, 0); break; }
    case 'nas': { B(g, w, h, d, esc, 0, 0, 0, 0.008); for (let i = 0; i < Math.max(2, Math.round(w / 0.05)); i++) B(g, 0.032, h - 0.04, 0.004, mat('laca', '#2f2f33'), -w / 2 + 0.025 + i * 0.045, 0.02, d / 2 + 0.001, 0.002); break; }
    case 'hd': { B(g, w, h, d, corpo, 0, 0, 0, Math.min(0.006, h / 2 - 0.001)); break; }
    case 'regua': { B(g, w, h, d, corpo, 0, 0, 0, 0.006); for (let i = 0; i < Math.round(w / 0.07); i++) cyl(g, 0.015, 0.015, 0.003, mat('laca', '#cfd3d6'), -w / 2 + 0.05 + i * 0.065, h, 0, 14); B(g, 0.02, 0.008, 0.02, mat('laca', '#c0392b'), w / 2 - 0.02, h, 0, 0.003); break; }
    case 'hub': { B(g, w, h, d, met, 0, 0, 0, 0.004); for (let i = 0; i < 4; i++) B(g, 0.012, 0.004, 0.003, esc, -w * 0.3 + i * 0.022, h / 2, d / 2 + 0.001, 0); break; }
    case 'dock': { B(g, w, h, d, met, 0, 0, 0, 0.006); B(g, 0.01, 0.004, 0.003, matLed(), w * 0.35, h / 2, d / 2 + 0.001, 0); break; }
    case 'carregador': { B(g, Math.min(0.075, w - 0.01), 0.009, d - 0.01, esc, 0, h - 0.009, 0, 0.004); cyl(g, w / 2, w / 2, h - 0.009, esc, 0, 0, 0, 24); break; }
    case 'tablet': { // tablet no suporte inclinado
      B(g, w * 0.6, 0.008, d * 0.7, mat('metal', '#b9bcc0'), 0, 0, 0, 0.003);
      const t = new THREE.Group(); t.position.set(0, 0.01, d * 0.1); t.rotation.x = -0.35; g.add(t);
      B(t, w, h * 0.92, 0.007, met, 0, 0, 0, 0.006); add(t, new THREE.PlaneGeometry(w - 0.012, h * 0.92 - 0.012), matTela(), 0, h * 0.46, 0.0036);
      break;
    }
    case 'celular': {
      B(g, w, 0.01, d * 0.6, esc, 0, 0, 0, 0.004);
      const p = new THREE.Group(); p.position.set(0, 0.01, 0); p.rotation.x = -0.3; g.add(p);
      B(p, w * 0.95, h - 0.02, 0.009, esc, 0, 0, 0, 0.006); add(p, new THREE.PlaneGeometry(w * 0.85, h - 0.04), matTela(), 0, (h - 0.02) / 2, 0.0046);
      break;
    }
    case 'console': { B(g, w, h, d, corpo, 0, 0, 0, 0.02); B(g, w * 0.1, h * 0.9, d + 0.004, esc, 0, h * 0.05, 0, 0.004); break; }
    case 'controle': {
      casco(g, w, h, d, corpo);
      break;
    }
    case 'caneca': { cyl(g, w * 0.42, w * 0.38, h, corpo, -w * 0.08, 0, 0, 18); const al = new THREE.Mesh(new THREE.TorusGeometry(h * 0.25, 0.006, 6, 16), corpo); al.position.set(w * 0.33, h * 0.5, 0); g.add(al); break; }
    case 'garrafa': { cyl(g, w / 2, w / 2, h * 0.85, corpo, 0, 0, 0, 16); cyl(g, w * 0.4, w * 0.45, h * 0.15, esc, 0, h * 0.85, 0, 16); break; }
    case 'canetas': {
      cyl(g, w / 2, w / 2, h * 0.65, corpo, 0, 0, 0, 16);
      for (let i = 0; i < 6; i++) { const a = i * 1.1; const p = cyl(g, 0.004, 0.004, h * 0.6, mat('laca', LIVROS[i]), Math.cos(a) * w * 0.2, h * 0.4, Math.sin(a) * w * 0.2, 6); p.rotation.z = Math.cos(a) * 0.15; }
      break;
    }
    case 'organizador': { // bandejas e porta-objetos
      B(g, w, 0.012, d, corpo, 0, 0, 0, 0.004);
      B(g, w * 0.45, h * 0.6, d * 0.9, corpo, -w * 0.25, 0, 0, 0.004);
      B(g, w * 0.4, h, d * 0.4, corpo, w * 0.27, 0, -d * 0.25, 0.004);
      for (let i = 0; i < 4; i++) B(g, 0.08, 0.008, 0.06, mat('laca', ['#f7e27a', '#9fd3e6', '#f2a7b5', '#f4f4f4'][i]), w * 0.27, h * 0.15 + i * 0.008, d * 0.25, 0.002);
      break;
    }
    case 'documentos': { // porta-documentos vertical (revisteiro)
      for (let i = 0; i < 3; i++) { B(g, w / 3 - 0.006, h - i * 0.03, d, corpo, -w / 3 + i * (w / 3), 0, 0, 0.003); B(g, w / 3 - 0.02, h * 0.85 - i * 0.03, d * 0.85, mat('laca', ['#f4f4f4', '#d1a54a', '#3f5f6b'][i]), -w / 3 + i * (w / 3), 0.01, 0, 0.002); }
      break;
    }
    case 'bandeja': { for (let i = 0; i < 3; i++) { B(g, w, 0.008, d, corpo, 0, i * (h / 3), 0, 0.003); B(g, w * 0.9, 0.012, d * 0.9, mat('laca', '#f4f4f4'), 0, i * (h / 3) + 0.008, 0, 0.001); } for (const s of [-1, 1]) B(g, 0.01, h, 0.01, met, s * (w / 2 - 0.01), 0, -d / 2 + 0.01, 0.002); break; }
    case 'livros': { const out = []; const r = rnd(Math.round(w * 999 + h * 7)); livrosNoVao(out, r, -w / 2, w / 2, 0, h, d, 0); lote(g, out, mat('laca', '#ffffff')); for (const s of [-1, 1]) B(g, 0.012, h * 0.7, d * 0.8, met, s * (w / 2 - 0.006), 0, 0, 0.003); break; }
    case 'globo': { cyl(g, w * 0.35, w * 0.4, 0.02, mat('madeira', '#6e4a31'), 0, 0, 0, 18); cyl(g, 0.01, 0.01, h * 0.25, mat('metal', '#c9a05a'), 0, 0.02, 0, 8); const gl = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, h * 0.75) / 2, 24, 18), mat('quadro', '#3f5f6b')); gl.position.y = h - Math.min(w, h * 0.75) / 2; gl.castShadow = true; g.add(gl); break; }
    case 'caderno': { B(g, w, h, d, mat('laca', cor), 0, 0, 0, 0.002); B(g, w * 0.96, h * 0.8, d * 0.98, mat('laca', '#f6f4f0'), 0.003, h * 0.1, 0, 0.001); break; }
    case 'calculadora': { B(g, w, h, d, esc, 0, 0, 0, 0.004); B(g, w * 0.8, 0.002, d * 0.2, mat('laca', '#9aa29a'), 0, h, -d * 0.3, 0); break; }
    case 'fragmentadora': { B(g, w, h * 0.82, d, corpo, 0, 0, 0, 0.01); B(g, w + 0.006, h * 0.18, d + 0.006, esc, 0, h * 0.82, 0, 0.01); B(g, w * 0.6, 0.004, 0.006, mat('laca', '#000000'), 0, h, 0, 0); break; }
    case 'lixeira': { const l = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w * 0.42, h, 24, 1, true), new THREE.MeshStandardMaterial({ color: cor, roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide })); l.position.y = h / 2; l.castShadow = true; g.add(l); cyl(g, w * 0.42, w * 0.42, 0.01, met, 0, 0, 0, 20); break; }
    case 'cofre': { B(g, w, h, d, met, 0, 0, 0, 0.008); B(g, w * 0.3, h * 0.12, 0.004, mat('tela'), 0, h * 0.6, d / 2 + 0.001, 0); cyl(g, 0.02, 0.02, 0.02, mat('inox'), w * 0.25, h * 0.4, d / 2, 14).rotation.x = Math.PI / 2; break; }
    case 'apoio-pes': { const p = B(g, w, 0.025, d, mat('laca', '#2b2b2e'), 0, h - 0.05, 0, 0.008); p.rotation.x = -0.2; for (const s of [-1, 1]) B(g, 0.03, h - 0.04, 0.03, mat('metal', '#2b2b2e'), s * (w / 2 - 0.05), 0, 0, 0.004); B(g, w - 0.04, 0.02, d * 0.6, mat('metal', '#2b2b2e'), 0, 0, 0, 0.004); break; }
    case 'tapete-cadeira': { const t = B(g, w, Math.max(h, 0.003), d, new THREE.MeshStandardMaterial({ color: cor, roughness: 0.15, transparent: true, opacity: 0.45, depthWrite: false }), 0, 0, 0, 0.002); t.castShadow = false; break; }
    case 'calha': { B(g, w, 0.012, d, met, 0, 0, 0, 0.002); B(g, w, h, 0.01, met, 0, 0, d / 2 - 0.005, 0.002); B(g, w * 0.4, 0.04, 0.05, mat('laca', '#f4f4f4'), -w * 0.2, 0.012, -0.01, 0.006); break; }
    case 'espiral': { const n = Math.max(3, Math.round(h / 0.1)); for (let i = 0; i < n; i++) { const a = new THREE.Mesh(new THREE.TorusGeometry(w / 2, 0.008, 6, 18), corpo); a.rotation.x = Math.PI / 2 + (i % 2 ? 0.25 : -0.25); a.position.y = 0.03 + i * (h - 0.06) / (n - 1); g.add(a); } cyl(g, w / 2, w / 2, 0.012, corpo, 0, 0, 0, 18); break; }
    case 'suporte-cpu': { B(g, w, 0.025, d, met, 0, 0.03, 0, 0.004); for (const s of [-1, 1]) B(g, 0.012, h - 0.03, d * 0.9, met, s * (w / 2 - 0.006), 0.03, 0, 0.003); rodizios(g, w, d, 0); break; }
    case 'suporte-monitor': { // prateleira de monitor com gaveta
      B(g, w, 0.018, d, mat(MAD(cor) ? 'madeira' : 'laca', cor), 0, h - 0.018, 0, 0.004);
      for (const s of [-1, 1]) B(g, 0.03, h - 0.018, d - 0.02, mat(MAD(cor) ? 'madeira' : 'laca', cor), s * (w / 2 - 0.015), 0, 0, 0.003);
      if (c.cfg?.gaveta) { const gv = new THREE.Group(); gv.position.set(0, 0, 0); B(gv, w * 0.5, h * 0.45, d - 0.04, mat('laca', '#2b2b2e'), 0, 0.004, 0, 0.004); parte(g, gv, { grupo: 'portas', d: [0, 0, d * 0.6] }); g.add(gv); }
      break;
    }
    case 'bandeja-teclado': { // trilho sob o tampo, bandeja corre para fora
      for (const s of [-1, 1]) B(g, 0.03, h, d, mat('metal', '#2b2b2e'), s * (w / 2 - 0.015), 0, 0, 0.003);
      const bj = new THREE.Group(); B(bj, w - 0.08, 0.015, d - 0.02, mat('laca', '#2b2b2e'), 0, 0, 0, 0.004); g.add(bj);
      parte(g, bj, { grupo: 'portas', d: [0, 0, 0.22] });
      break;
    }
    case 'caixa-nicho': { // cesto de tecido para nicho de 33 cm
      B(g, w, h, d, mat('tecido', cor), 0, 0, 0, 0.012);
      B(g, 0.08, 0.025, 0.006, mat('laca', '#2b2723'), 0, h * 0.72, d / 2, 0.004);
      break;
    }
    case 'arquivo-caixa': { B(g, w, h, d, mat('laca', cor), 0, 0, 0, 0.004); cyl(g, 0.015, 0.015, 0.004, mat('laca', '#f4f4f4'), 0, h * 0.75, d / 2, 12).rotation.x = Math.PI / 2; break; }
    case 'cabideiro': { cyl(g, w * 0.4, w * 0.45, 0.02, met, 0, 0, 0, 18); cyl(g, 0.014, 0.014, h - 0.02, met, 0, 0.02, 0, 10); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; const b = B(g, 0.012, 0.012, w * 0.35, met, Math.sin(a) * w * 0.15, h - 0.12, Math.cos(a) * w * 0.15, 0.003); b.rotation.y = a; b.rotation.x = -0.4; } B(g, 0.32, 0.5, 0.05, mat('tecido', '#3f5f6b'), w * 0.05, h - 0.7, w * 0.2, 0.02); break; }
    case 'purificador': { B(g, w, h, d, corpo, 0, 0, 0, 0.03); B(g, w * 0.8, 0.004, d * 0.8, esc, 0, h, 0, 0); break; }
    case 'cafeteira-capsula': { B(g, w, h * 0.12, d, corpo, 0, 0, 0, 0.006); B(g, w, h * 0.88, d * 0.35, corpo, 0, h * 0.12, -d * 0.32, 0.01); B(g, w * 0.9, h * 0.2, d * 0.6, corpo, 0, h * 0.8, 0.02, 0.01); cyl(g, 0.03, 0.028, 0.08, mat('ceramica'), 0, h * 0.12, d * 0.12, 14); break; }
    default: B(g, w, h, d, corpo, 0, 0, 0, 0.006);
  }
}

// Luminárias do escritório. cfg.k: 'barra' (LED de mesa) | 'linear' (pendente) | 'arco' (de piso) | 'leitura' (arandela articulada)
export function ofLuz(g, it, c) {
  const { w, d, h } = it, k = c.cfg?.k, m = mat('metal', it.cor);
  if (k === 'barra') {
    B(g, 0.16, 0.02, 0.16, m, 0, 0, 0, 0.006);
    cyl(g, 0.01, 0.01, h - 0.04, m, -0.0, 0.02, 0, 8);
    const br = B(g, w, 0.02, 0.04, m, w / 2 - 0.04, h - 0.025, 0.0, 0.006); br.position.x = 0;
    B(g, w - 0.02, 0.004, 0.03, lampMat(g, '#fff6e6'), 0, h - 0.029, 0, 0).castShadow = false;
  } else if (k === 'linear') {
    for (const s of [-1, 1]) cyl(g, 0.0015, 0.0015, h - 0.06, mat('metal', '#888'), s * (w / 2 - 0.1), 0.06, 0, 4);
    B(g, w, 0.05, d, m, 0, 0, 0, 0.006);
    B(g, w - 0.02, 0.004, d - 0.015, lampMat(g, '#fff6e6'), 0, -0.002, 0, 0).castShadow = false;
    for (const s of [-1, 1]) B(g, 0.08, 0.012, d, m, s * (w / 2 - 0.1), h - 0.012, 0, 0.003); // canoplas
  } else if (k === 'arco') {
    const x0 = -w / 2 + 0.15, R = (w - 0.32) / 2, yP = h - 0.55, kY = 0.53 / R;
    B(g, 0.3, 0.05, Math.min(0.3, d), mat('ceramica'), x0, 0, 0, 0.01);
    cyl(g, 0.012, 0.012, yP - 0.05, m, x0, 0.05, 0, 8);
    const arco = new THREE.Mesh(new THREE.TorusGeometry(R, 0.012, 8, 40, Math.PI), m); arco.position.set(x0 + R, yP, 0); arco.scale.y = kY; arco.castShadow = true; g.add(arco);
    cyl(g, 0.05, 0.16, 0.18, m, x0 + 2 * R, yP - 0.18, 0, 24);
    disco(g, 0.15, 0.004, lampMat(g), x0 + 2 * R, yP - 0.184, 0);
  } else if (k === 'leitura') {
    B(g, 0.1, 0.14, 0.02, m, 0, 0, -d / 2 + 0.01, 0.004);
    const b = B(g, 0.015, 0.015, d - 0.08, m, 0, 0.08, -d / 2 + (d - 0.08) / 2 + 0.02, 0.003); void b;
    const cab = cyl(g, 0.035, 0.05, 0.09, m, 0, 0.0, d / 2 - 0.06, 18); cab.position.y = 0.04;
    disco(g, 0.046, 0.004, lampMat(g), 0, 0.036, d / 2 - 0.06);
  }
  void h;
}
function disco(g, r, h, m, x, y0, z) { const q = cyl(g, r, r, h, m, x, y0, z, 24); q.castShadow = false; return q; }

// Mesa lateral em C (entra embaixo do sofá ou da cama para apoiar o notebook)
export function ofMesaC(g, it) {
  const { w, d, h } = it, m = matMov(it.cor), est = mat('metal', it.cor2 || PRETO);
  B(g, w, 0.018, d, m, 0, h - 0.018, 0, 0.005);
  B(g, w, 0.018, d, est, 0, 0, 0, 0.005);
  for (const s of [-1, 1]) B(g, 0.025, h - 0.02, 0.025, est, s * (w / 2 - 0.03), 0.01, -d / 2 + 0.03, 0.004);
}

// ---------------------------------------------------------------- símbolos da planta (SVG). Devolve null para modelos de outros arquivos.
export function simboloEscritorio(c, it, { R, Ln, C, f2 }) {
  const { w, d } = it, hw = w / 2, hd = d / 2, cfg = c.cfg || {};
  switch (c.modelo) {
    case 'ofMesa': {
      let s = R(-hw, -hd, w, d, 'mv-body', 0.01);
      if (cfg.gav) { const x = cfg.gav === 'esq' ? -hw : hw - 0.4; s += R(x, -hd + 0.02, 0.4, d - 0.04, 'mv-line') + Ln(x + 0.03, hd - 0.05, x + 0.37, hd - 0.05); }
      if (cfg.nicho) { const x = cfg.nicho === 'esq' ? -hw : hw - 0.32; s += R(x, -hd + 0.02, 0.32, d - 0.04, 'mv-line'); }
      if (cfg.divisoria) s += Ln(-hw + 0.05, 0, hw - 0.05, 0, 'mv-line');
      return s;
    }
    case 'ofMesaL': {
      const sg = cfg.lado === 'esq' ? -1 : 1, p = cfg.prof || 0.6, r = cfg.ret || 0.5;
      const xr = sg > 0 ? hw - r : -hw + r;
      return `<path d="M${f2(-hw)} ${f2(-hd)} H${f2(hw)} V${f2(sg > 0 ? hd : -hd + p)} ${sg > 0 ? `H${f2(xr)} V${f2(-hd + p)} H${f2(-hw)}` : `H${f2(xr)} V${f2(hd)} H${f2(-hw)}`} Z" class="mv-body" />`;
    }
    case 'ofMesaParede': return R(-hw, -hd, w, 0.12, 'mv-body') + R(-hw, -hd + 0.12, w, d - 0.12, 'mv-body tracejado');
    case 'ofCamaParede': return R(-hw, -hd, w, cfg.pc || 0.45, 'mv-body') + R(-hw + 0.04, -hd + (cfg.pc || 0.45), w - 0.08, d - (cfg.pc || 0.45), 'mv-body tracejado') + Ln(-hw, -hd, hw, -hd + (cfg.pc || 0.45), 'mv-line fina');
    case 'ofCadeira': {
      const r = Math.min(hw, hd);
      if (cfg.tipo === 'bola' || cfg.tipo === 'banqueta' || cfg.tipo === 'sela') return C(0, 0, r * 0.9);
      return C(0, 0.02, r * 0.85, 'mv-line fina') + R(-hw + 0.08, -hd + 0.06, w - 0.16, d - 0.14, 'mv-body', 0.05) + R(-hw + 0.08, -hd, w - 0.16, 0.07, 'mv-dark', 0.03);
    }
    case 'ofEstante': case 'ofEstanteEscada': {
      const dE = cfg.mesa ? (cfg.dE || 0.36) : d;
      let s = R(-hw, -hd, w, dE, 'mv-body');
      const nc = Math.max(1, Math.round(w / (cfg.col || 0.4)));
      for (let i = 1; i < nc; i++) s += Ln(-hw + (w / nc) * i, -hd, -hw + (w / nc) * i, -hd + dE, 'mv-line fina');
      if (cfg.mesa) { const ncc = nc; const x0 = -hw + (w / ncc) * cfg.mesa.de, x1 = -hw + (w / ncc) * (cfg.mesa.ate + 1); s += R(x0, -hd, x1 - x0, d, 'mv-body'); }
      return s;
    }
    case 'ofGaveteiro': return R(-hw, -hd, w, d) + Ln(-hw + 0.03, hd - 0.04, hw - 0.03, hd - 0.04) + Ln(-hw + 0.03, hd - 0.08, hw - 0.03, hd - 0.08);
    case 'ofCarrinho': return R(-hw, -hd, w, d, 'mv-body', 0.02) + R(-hw + 0.03, -hd + 0.03, w - 0.06, d - 0.06, 'mv-line fina');
    case 'ofPrateleira': case 'ofPegboard': case 'ofQuadro': case 'ofAcustico': case 'ofPersiana':
      return R(-hw, -hd, w, Math.max(d, 0.03), 'mv-dark' + (it.elev >= 1.0 ? ' tracejado' : ''));
    case 'ofBiombo': { const n = cfg.n || 3; let p = `M${f2(-hw)} 0`; for (let i = 1; i <= n; i++) p += ` L${f2(-hw + (w / n) * i)} ${f2(i % 2 ? hd * 0.7 : -hd * 0.7)}`; return `<path d="${p}" class="mv-line" />`; }
    case 'ofMonitor': case 'ofNotebook': case 'ofPC': case 'ofAcess':
      return R(-hw, -hd, w, Math.max(d, 0.02), 'mv-body' + (it.elev >= 0.5 ? ' tracejado' : ''), 0.01);
    case 'ofLuz': return cfg.k === 'arco' ? C(-hw + 0.15, 0, 0.15, 'mv-body') + C(hw - 0.17, 0, 0.17, 'mv-luz') : R(-hw, -hd, w, Math.max(d, 0.03), 'mv-luz', 0.02);
    case 'ofMesaC': return R(-hw, -hd, w, d, 'mv-body', 0.02) + Ln(-hw + 0.03, -hd + 0.03, hw - 0.03, -hd + 0.03, 'mv-line');
    default: return null;
  }
}

export const escritorio = {
  ofMesa, ofMesaL, ofMesaParede, ofCamaParede, ofCadeira, ofEstante, ofEstanteEscada, ofGaveteiro, ofCarrinho, ofPrateleira,
  ofPegboard, ofQuadro, ofBiombo, ofAcustico, ofPersiana, ofMonitor, ofPC, ofNotebook, ofAcess, ofLuz, ofMesaC,
};
