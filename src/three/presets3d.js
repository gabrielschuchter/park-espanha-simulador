// Modelos 3D dos itens dos presets de apartamento (src/data/catalogo-presets.js).
// Mesmas convenções de mobiliario.js: origem no centro da projeção no piso, frente em +z, y = altura, metros.
// Partes com `parte(..., { grupo: 'portas' })` abrem no "Simular uso".
import * as THREE from 'three';
import { mat, add, B, cyl, lampMat, parte } from './helpers3d.js';

const MAD = (c) => c && c !== '#f1efea' && c !== '#ffffff' && c !== '#f4f4f4';
const frente = (c) => (MAD(c) ? mat('madeira', c) : mat('laca', c));

// Cama box baú: base alta fechada que levanta inteira (colchão junto) sobre pistões.
function camaBau(g, it) {
  const { w, d, h, cor, cor2 } = it;
  const base = mat('tecido', cor2 || '#6f6a64'), roupa = mat('tecido', cor), branco = mat('tecido', '#f4f2ee');
  const cab = 0.08, hb = 1.05, hBase = 0.36, pe = 0.03;
  // cabeceira estofada em gomos
  B(g, w + 0.04, hb, cab, base, 0, 0, -d / 2 + cab / 2, 0.02);
  const ng = Math.max(2, Math.round(w / 0.42));
  for (let i = 0; i < ng; i++) B(g, (w + 0.02) / ng - 0.012, hb - 0.42, 0.03, base, -w / 2 + ((w + 0.02) / ng) * (i + 0.5), 0.40, -d / 2 + cab + 0.012, 0.012);
  const dl = d - cab;
  // caixa do baú (interior claro com objetos guardados)
  for (const s of [-1, 1]) B(g, 0.03, hBase - pe, dl, base, s * (w / 2 - 0.015), pe, cab / 2, 0.006);
  B(g, w, hBase - pe, 0.03, base, 0, pe, d / 2 - 0.015, 0.006);
  B(g, w - 0.06, 0.012, dl - 0.04, mat('laca', '#ece7de'), 0, pe + 0.02, cab / 2, 0);
  for (let i = 0; i < 3; i++) B(g, 0.36, 0.14, 0.28, mat('tecido', ['#c9bfae', '#7d8461', '#3f5f6b'][i]), -w * 0.3 + i * w * 0.3, pe + 0.035, cab / 2 + (i - 1) * 0.35, 0.03);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, 0.05, pe, 0.05, mat('madeira', '#3b2a1e'), sx * (w / 2 - 0.06), 0, sz * (dl / 2 - 0.06) + cab / 2, 0.004);
  // tampa articulada no pé da cabeceira: estrado + colchão + roupa de cama
  const tampa = new THREE.Group(); tampa.position.set(0, hBase, -d / 2 + cab);
  B(tampa, w, 0.03, dl, base, 0, 0, dl / 2, 0.006);
  B(tampa, w - 0.03, h - hBase - 0.08, dl - 0.03, branco, 0, 0.03, dl / 2, 0.05);
  B(tampa, w + 0.03, 0.05, dl * 0.66, roupa, 0, h - hBase - 0.06, dl - dl * 0.33 - 0.01, 0.025);
  B(tampa, w + 0.035, h - hBase - 0.03, 0.035, roupa, 0, 0.0, dl + 0.002, 0.015);
  const np = w > 1.1 ? 2 : 1, pw = Math.min(0.62, (w - 0.12) / np);
  for (let i = 0; i < np; i++) {
    const x = np === 1 ? 0 : (i === 0 ? -1 : 1) * (pw / 2 + 0.03);
    const p = B(tampa, pw, 0.12, 0.40, branco, x, h - hBase - 0.06, 0.26, 0.06); p.rotation.x = -0.25;
  }
  parte(g, tampa, { grupo: 'portas', r: [-0.62, 0, 0] });
  g.add(tampa);
}

// Mesa de escritório: tampo, estrutura metálica em pórtico e calha de cabos (livre embaixo para as pernas).
function mesaEsc(g, it) {
  const { w, d, h, cor, cor2 } = it;
  const tampo = frente(cor), met = mat('metal', cor2 || '#2b2b2b');
  const tt = 0.025;
  B(g, w, tt, d, tampo, 0, h - tt, 0, 0.006);
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.06);
    B(g, 0.05, h - tt, 0.05, met, x, 0, 0, 0.004);
    B(g, 0.05, 0.03, d - 0.08, met, x, 0, 0, 0.004);
    B(g, 0.05, 0.03, d - 0.12, met, x, h - tt - 0.03, 0, 0.004);
  }
  B(g, w - 0.18, 0.03, 0.03, met, 0, h - tt - 0.05, -d / 2 + 0.06, 0.004);
  B(g, w * 0.6, 0.06, 0.10, met, 0, h - tt - 0.10, -d / 2 + 0.10, 0.004); // calha de cabos
}

// Estante grande: grade de nichos quadrados em cima (com livros e objetos) e portas que abrem embaixo.
function estanteNichos(g, it, c) {
  const { w, d, h, cor } = it, cfg = c.cfg || {};
  const m = frente(cor), int = MAD(cor) ? mat('madeira', cor) : mat('laca', '#ece7de');
  const t = 0.022, pl = 0.06, hP = Math.min(cfg.hPortas ?? 0.80, h * 0.5);
  B(g, w - 0.03, pl, d - 0.05, mat('laca', '#2b2b2d'), 0, 0, -0.015, 0);
  for (const s of [-1, 1]) B(g, t, h - pl, d, m, s * (w / 2 - t / 2), pl, 0, 0.003);
  B(g, w, t, d, m, 0, h - t, 0, 0.003);
  B(g, w - 2 * t, t, d, m, 0, pl, 0, 0);
  B(g, w - 2 * t, h - pl, 0.01, int, 0, pl, -d / 2 + 0.005, 0);
  // portas embaixo
  const yP = pl + t, alt = hP - t, nP = Math.max(2, Math.round(w / 0.5));
  const pw = (w - 2 * t) / nP;
  B(g, w - 2 * t, t, d, m, 0, yP + alt, 0, 0);
  for (let i = 1; i < nP; i++) if (i % 2 === 0) B(g, t, alt, d - 0.03, int, -w / 2 + t + pw * i, yP, -0.015, 0);
  for (let i = 0; i < nP; i++) {
    const esq = i % 2 === 0;
    const hx = esq ? -w / 2 + t + pw * i + 0.002 : -w / 2 + t + pw * (i + 1) - 0.002;
    const pv = new THREE.Group(); pv.position.set(hx, yP, d / 2 - 0.01);
    B(pv, pw - 0.006, alt - 0.006, 0.018, m, esq ? pw / 2 : -pw / 2, 0.003, 0, 0.003);
    B(pv, 0.012, 0.12, 0.02, mat('metal', '#2b2b2b'), esq ? pw - 0.04 : -pw + 0.04, alt - 0.18, 0.018, 0.003);
    parte(g, pv, { grupo: 'portas', r: [0, esq ? -1.7 : 1.7, 0] });
    g.add(pv);
  }
  // grade de nichos
  const y0 = yP + alt + t, hN = h - t - y0;
  const nc = Math.max(2, Math.round((w - 2 * t) / 0.36)), nl = Math.max(2, Math.round(hN / 0.36));
  const cw = (w - 2 * t) / nc, ch = hN / nl;
  for (let i = 1; i < nc; i++) B(g, t, hN, d - 0.02, int, -w / 2 + t + cw * i, y0, -0.01, 0);
  for (let j = 1; j < nl; j++) B(g, w - 2 * t, t, d - 0.02, int, 0, y0 + ch * j - t / 2, -0.01, 0);
  const cores = ['#7d8461', '#b46a4c', '#e8e3da', '#3f5f6b', '#d1a54a', '#8c8c92', '#6e4a31', '#2f2e2c'];
  for (let i = 0; i < nc; i++) for (let j = 0; j < nl; j++) {
    const x0 = -w / 2 + t + cw * i, yb = y0 + ch * j + (j ? t / 2 : 0), k = (i * 7 + j * 3) % 5;
    if (!cfg.livros || k === 4) continue; // alguns nichos ficam livres
    if (k === 3) { cyl(g, 0.06, 0.05, Math.min(0.2, ch - 0.06), mat('laca', cores[(i + j) % 8]), x0 + cw / 2, yb, 0, 16); continue; }
    const nb = Math.floor((cw - 0.06) / 0.034);
    for (let b = 0; b < nb; b++) {
      const bh = Math.min(ch - 0.05, 0.20 + ((b * 5 + i) % 4) * 0.025);
      B(g, 0.03, bh, Math.min(0.22, d - 0.08), mat('laca', cores[(b + i * 2 + j) % 8]), x0 + 0.04 + b * 0.034, yb, 0.0, 0.002);
    }
  }
}

// Mesa com banco baú: o banco encosta na parede, o tampo se apoia sobre ele e desliza para fora.
// Fechada, ocupa só a profundidade do banco mais o tampo; no "Simular uso" a mesa sai e a tampa do baú abre.
function mesaBancoBau(g, it) {
  const { w, d, h, cor, cor2 } = it;
  const mad = frente(cor), estofo = mat('tecido', cor2 || '#6f6a64'), met = mat('metal', '#2b2b2b');
  const db = 0.42, hb = 0.45;
  const zB = -d / 2 + db / 2;
  // banco baú
  B(g, w, hb - 0.06, db, mad, 0, 0, zB, 0.01);
  B(g, w - 0.04, 0.012, db - 0.04, mat('laca', '#ece7de'), 0, 0.05, zB, 0);
  const tampa = new THREE.Group(); tampa.position.set(0, hb - 0.06, -d / 2);
  B(tampa, w, 0.025, db, mad, 0, 0, db / 2, 0.006);
  B(tampa, w - 0.04, 0.035, db - 0.04, estofo, 0, 0.025, db / 2, 0.015);
  parte(g, tampa, { grupo: 'portas', r: [-1.2, 0, 0], de: 0.5 });
  g.add(tampa);
  B(g, w, 0.40, 0.05, estofo, 0, hb, -d / 2 + 0.025, 0.02); // encosto na parede
  // mesa que encaixa no banco (pernas só do lado de fora, trilho apoiado no banco)
  const dm = d - 0.12;
  const mesa = new THREE.Group(); mesa.position.set(0, 0, d / 2 - dm / 2);
  B(mesa, w, 0.03, dm, mad, 0, h - 0.03, 0, 0.006);
  for (const s of [-1, 1]) {
    B(mesa, 0.04, h - 0.03, 0.04, met, s * (w / 2 - 0.05), 0, dm / 2 - 0.05, 0.004);
    B(mesa, 0.03, 0.03, dm - 0.08, met, s * (w / 2 - 0.05), h - 0.06, 0, 0.003);
  }
  parte(g, mesa, { grupo: 'portas', d: [0, 0, 0.40] });
  g.add(mesa);
}

// Ventilador de teto com luminária central; origem no ponto mais baixo, topo no forro.
function ventTeto(g, it) {
  const { w, h, cor } = it;
  const m = MAD(cor) ? mat('madeira', cor) : mat('laca', cor), met = mat('metal', '#d6d4cf');
  cyl(g, 0.07, 0.07, 0.04, met, 0, h - 0.04, 0, 20);
  cyl(g, 0.012, 0.012, h - 0.16, met, 0, 0.12, 0, 8);
  cyl(g, 0.11, 0.09, 0.09, met, 0, 0.05, 0, 24);
  const bulbo = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lampMat(g)); bulbo.position.y = 0.05; g.add(bulbo);
  const r = w / 2;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const p = add(g, new THREE.BoxGeometry(r - 0.12, 0.008, 0.13), m, Math.cos(a) * (r / 2 + 0.05), 0.11, Math.sin(a) * (r / 2 + 0.05));
    p.rotation.y = -a; p.rotation.x = 0.08;
  }
}

// Ventilador de coluna ou de mesa: base, haste, motor e grade.
function ventilador(g, it, c) {
  const { w, h, cor } = it, mesa = c.cfg?.k === 'mesa';
  const m = mat('laca', cor), grade = mat('metal', mesa ? '#b9bcc0' : '#3a3a3a');
  const rg = mesa ? w * 0.5 : w * 0.48, yc = h - rg;
  cyl(g, mesa ? w * 0.36 : w * 0.45, mesa ? w * 0.4 : w * 0.48, 0.04, m, 0, 0, 0, 28);
  cyl(g, 0.016, 0.016, yc - 0.04, m, 0, 0.04, 0, 10);
  const mot = cyl(g, 0.07, 0.07, 0.13, m, 0, 0, 0, 18); mot.rotation.x = Math.PI / 2; mot.position.set(0, yc, -0.05);
  const anel = new THREE.Mesh(new THREE.TorusGeometry(rg - 0.01, 0.008, 6, 40), grade); anel.position.set(0, yc, 0.04); g.add(anel);
  for (let i = 0; i < 8; i++) {
    const raio = add(g, new THREE.BoxGeometry(0.004, rg * 2 - 0.02, 0.004), grade, 0, yc, 0.045); raio.rotation.z = (i / 8) * Math.PI;
  }
  for (let i = 0; i < 3; i++) {
    const p = add(g, new THREE.BoxGeometry(rg * 0.8, 0.12, 0.006), mat('laca', '#dfe6e9'), 0, yc, 0.02); p.rotation.z = (i / 3) * Math.PI * 2; p.geometry.translate(rg * 0.4, 0, 0);
  }
}

// Itens do cachorro e um cachorro de referência de escala.
function pet(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k;
  if (k === 'cama') {
    const f = mat('tecido', cor), alm = mat('tecido', '#e8e3da');
    B(g, w, 0.06, d, f, 0, 0, 0, 0.03);
    B(g, w - 0.14, 0.06, d - 0.14, alm, 0, 0.05, 0.02, 0.04);
    B(g, w, h - 0.04, 0.09, f, 0, 0.04, -d / 2 + 0.045, 0.04);
    for (const s of [-1, 1]) B(g, 0.09, h - 0.06, d - 0.06, f, s * (w / 2 - 0.045), 0.04, 0.02, 0.04);
  } else if (k === 'comedouro') {
    const md = mat('madeira', cor), inox = mat('inox');
    B(g, w, 0.03, d, md, 0, h - 0.03, 0, 0.006);
    for (const s of [-1, 1]) { B(g, 0.025, h - 0.03, d, md, s * (w / 2 - 0.0125), 0, 0, 0.004); cyl(g, 0.085, 0.065, 0.06, inox, s * w * 0.24, h - 0.045, 0, 20); }
    add(g, new THREE.CylinderGeometry(0.07, 0.07, 0.01, 20), mat('laca', '#7fb2c8'), w * 0.24, h - 0.005, 0);
  } else if (k === 'tapete') {
    B(g, w, Math.max(h, 0.008), d, mat('tecido', cor), 0, 0, 0, 0.01).castShadow = false;
    B(g, w - 0.06, 0.002, d - 0.06, mat('tecido', '#e8e3da'), 0, Math.max(h, 0.008), 0, 0).castShadow = false;
  } else if (k === 'cachorro') {
    const pelo = mat('tecido', cor), esc = mat('tecido', '#5a4030');
    const hp = h * 0.45, cl = d * 0.55;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.03, 0.028, hp, pelo, sx * w * 0.28, 0, sz * cl * 0.38, 10);
    const corpo = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), pelo); corpo.scale.set(w * 0.48, h * 0.2, cl * 0.6); corpo.position.set(0, hp + h * 0.12, 0); corpo.castShadow = true; g.add(corpo);
    const cab = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 12), pelo); cab.position.set(0, h - 0.10, d / 2 - 0.13); cab.castShadow = true; g.add(cab);
    const foc = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), pelo); foc.scale.set(0.8, 0.7, 1.2); foc.position.set(0, h - 0.13, d / 2 - 0.05); g.add(foc);
    const nar = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), mat('laca', '#1a1a1a')); nar.position.set(0, h - 0.12, d / 2 - 0.0); g.add(nar);
    for (const s of [-1, 1]) {
      const o = B(g, 0.05, 0.09, 0.02, esc, s * 0.06, h - 0.12, d / 2 - 0.15, 0.01); o.rotation.z = s * 0.25;
      const olho = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), mat('laca', '#111')); olho.position.set(s * 0.032, h - 0.085, d / 2 - 0.07); g.add(olho);
    }
    const rabo = cyl(g, 0.014, 0.008, 0.18, pelo, 0, hp + h * 0.15, -cl * 0.6, 8); rabo.rotation.x = -0.7;
  } else B(g, w, h, d, mat('laca', cor), 0, 0, 0, 0.01);
}

// Periféricos de escritório.
function escritorioP(g, it, c) {
  const { w, d, h, cor } = it, k = c.cfg?.k;
  const m = mat('laca', cor);
  if (k === 'pc') {
    B(g, w, h, d, m, 0, 0, 0, 0.008);
    B(g, 0.004, h - 0.06, d - 0.08, mat('vidro'), w / 2, 0.03, 0, 0).castShadow = false;
    B(g, 0.003, h - 0.10, d - 0.12, lampMat(g, '#9fd3ff'), w / 2 - 0.006, 0.05, 0, 0).castShadow = false;
    cyl(g, 0.006, 0.006, 0.004, mat('laca', '#6cc4ff'), 0, h, d / 2 - 0.05, 10);
  } else if (k === 'teclado') {
    B(g, w, h * 0.5, d, m, 0, 0, 0, 0.006);
    const nx = 14, nz = 4;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) B(g, w / nx - 0.006, h * 0.4, d / (nz + 1) - 0.006, mat('laca', '#36363b'), -w / 2 + (w / nx) * (i + 0.5), h * 0.5, -d / 2 + (d / (nz + 1)) * (j + 0.75), 0.002);
  } else if (k === 'mouse') {
    const mo = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), m); mo.scale.set(w / 2, h, d / 2); mo.castShadow = true; g.add(mo);
  } else if (k === 'mousepad') {
    B(g, w, Math.max(h, 0.003), d, mat('tecido', cor), 0, 0, 0, 0.004).castShadow = false;
  } else B(g, w, h, d, m, 0, 0, 0, 0.01);
}

export const presets3d = { camaBau, mesaEsc, estanteNichos, mesaBancoBau, ventTeto, ventilador, pet, escritorioP };
