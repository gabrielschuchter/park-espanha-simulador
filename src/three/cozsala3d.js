// Modelos 3D da ampliação de cozinha, sala e jantar (src/data/catalogo-cozsala.js).
// Mesmas convenções dos outros construtores: origem no centro da projeção no piso, x = largura,
// z = profundidade (frente em +z), y = altura, metros. Peças móveis usam `parte`:
//   grupo 'portas' = "Portas e gavetas abertas" (tampas de baú, tampos abatíveis, gavetas);
//   grupo 'cad'    = "Cadeiras puxadas" (mesa que sai do banco, extensões, assento retrátil).
import { THREE, mat, add, B, cyl, parte, lampMat } from './helpers3d.js';
import { armario as armarioBase, cadeiraGrupo, cooktopTopo } from './mobiliario.js';

const PI = Math.PI;
const BRANCOS = new Set(['#f1efea', '#ffffff', '#f4f4f4']);
const mad = (cor) => (BRANCOS.has(cor) ? mat('laca', cor) : mat('madeira', cor)); // branco é laca, não madeira
const laca = (cor) => mat('laca', cor);
const preto = () => mat('laca', '#18181b');
const inox = () => mat('inox');
const verdes = ['#3f6b38', '#52803f', '#2f5530', '#5f8a48', '#6b9a52'];

// Constrói num subgrupo e repassa peças móveis e emissivos ao grupo do item.
function sub(g, y = 0) {
  const s = new THREE.Group(); s.position.y = y; g.add(s);
  return s;
}
function herdar(g, s) {
  if (s.userData.partes) (g.userData.partes ||= []).push(...s.userData.partes);
  if (s.userData.emissivos) (g.userData.emissivos ||= []).push(...s.userData.emissivos);
}
function roda(g, x, z, m) {
  const r = cyl(g, 0.025, 0.025, 0.022, m, x, 0.004, z, 12); r.rotation.z = PI / 2; r.position.y = 0.025;
  B(g, 0.02, 0.02, 0.02, mat('metal', '#888'), x, 0.045, z, 0.002);
}
function pesPalito(g, w, d, hp, m, inset = 0.06) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const p = cyl(g, 0.016, 0.011, hp, m, sx * (w / 2 - inset), 0, sz * (d / 2 - inset), 8);
    p.rotation.z = sx * 0.08; p.rotation.x = -sz * 0.08;
  }
}
function livros(g, x0, y, z, larg, n = 6, prof = 0.16) {
  const cs = ['#7d8461', '#b46a4c', '#e8e3da', '#3f5f6b', '#d1a54a', '#8c8c92', '#6e4a31'];
  let x = x0;
  for (let i = 0; i < n && x < x0 + larg - 0.03; i++) {
    const e = 0.025 + (i % 3) * 0.008, hh = 0.17 + ((i * 7) % 5) * 0.012;
    B(g, e, hh, prof, laca(cs[i % cs.length]), x + e / 2, y, z, 0.002); x += e + 0.003;
  }
}
function almofada(g, w, h, d, m, x, y, z, rx = 0) {
  const a = B(g, w, h, d, m, x, y, z, Math.min(0.04, d / 2 - 0.002)); a.rotation.x = rx; return a;
}

// Assento estofado simples (base, braços, encosto, almofadas), devolve a altura do assento.
function sofaBase(g, w, d, h, cor, { braco = 0.16, pe = 0.10, enc = 0.20, sh = 0.44, semEncosto = false, almofadas = true } = {}) {
  const f = mat('tecido', cor), dk = mad('#3b2a1e');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.02, 0.016, pe, dk, sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.06), 8);
  B(g, w, sh - pe - 0.12, d, f, 0, pe, 0, 0.03);
  if (braco > 0) for (const s of [-1, 1]) B(g, braco, 0.64 - pe, d, f, s * (w / 2 - braco / 2), pe, 0, 0.05);
  if (!semEncosto) B(g, w - 2 * braco + (braco ? 0.02 : 0), h - pe, enc, f, 0, pe, -d / 2 + enc / 2, 0.05);
  const n = w - 2 * braco > 1.7 ? 3 : 2, cw = (w - 2 * braco) / n;
  if (almofadas) for (let i = 0; i < n; i++) {
    const x = -w / 2 + braco + cw * (i + 0.5);
    B(g, cw - 0.015, 0.14, d - (semEncosto ? 0.02 : enc) - 0.03, f, x, sh - 0.12, semEncosto ? 0 : enc / 2 + 0.005, 0.05);
    if (!semEncosto) almofada(g, cw - 0.03, h - sh - 0.05, 0.16, f, x, sh, -d / 2 + enc + 0.07, -0.12);
  }
  return sh;
}

// Banco baú: caixa com tampa(s) que abrem para trás e almofada solta.
function bancoBau(g, w, d, h, corM, corT, x = 0, z = 0, ry = 0, almofadaTampa = true) {
  const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s);
  const m = mad(corM), int = laca('#e6e0d6');
  const hc = h - (almofadaTampa ? 0.09 : 0.03);
  const t = 0.018;
  B(s, w, 0.06, d - 0.04, laca('#2b2b2d'), 0, 0, -0.01, 0);
  for (const sx of [-1, 1]) B(s, t, hc - 0.06, d, m, sx * (w / 2 - t / 2), 0.06, 0, 0.003);
  B(s, w - 2 * t, hc - 0.06, t, m, 0, 0.06, d / 2 - t / 2, 0.003);
  B(s, w - 2 * t, hc - 0.06, t, m, 0, 0.06, -d / 2 + t / 2, 0.003);
  B(s, w - 2 * t, 0.012, d - 2 * t, int, 0, 0.08, 0, 0);
  // objetos guardados
  for (let i = 0; i < Math.floor(w / 0.35); i++) B(s, 0.26, 0.14, d * 0.55, laca(['#c9bfae', '#7d8461', '#3f5f6b'][i % 3]), -w / 2 + 0.2 + i * 0.35, 0.092, 0, 0.02);
  const nt = Math.max(1, Math.round(w / 0.7)), tw = w / nt;
  for (let i = 0; i < nt; i++) {
    const pv = new THREE.Group(); pv.position.set(-w / 2 + tw * (i + 0.5), hc, -d / 2);
    B(pv, tw - 0.006, 0.03, d, m, 0, 0, d / 2, 0.004);
    if (almofadaTampa) B(pv, tw - 0.03, 0.06, d - 0.04, mat('tecido', corT), 0, 0.03, d / 2, 0.025);
    parte(g, pv, { grupo: 'portas', r: [-1.45, 0, 0], de: 0.45 + i * 0.05 });
    s.add(pv);
  }
  return s;
}

function tampoMesa(g, w, d, cor, y, x = 0, z = 0, esp = 0.03) { return B(g, w, esp, d, mad(cor), x, y - esp, z, 0.006); }

export const cozsala3d = {
  // Armário com rodízios ou pés palito (o corpo é o armário paramétrico).
  csArmario(g, it, c) {
    const cfg = c.cfg || {};
    if (!cfg.rodas && !cfg.pes) return armarioBase(g, it, c);
    const hp = cfg.rodas ? 0.07 : 0.14;
    const s = sub(g, hp);
    armarioBase(s, { ...it, h: it.h - hp }, c);
    herdar(g, s);
    const m = cfg.rodas ? laca('#2b2b2d') : mad('#3b2a1e');
    if (cfg.rodas) for (const sx of [-1, 1]) for (const sz of [-1, 1]) roda(g, sx * (it.w / 2 - 0.05), sz * (it.d / 2 - 0.05), m);
    else pesPalito(g, it.w, it.d, hp, m, 0.05);
  },

  // ------------------------------------------------------------ mesa que desliza sobre o banco baú
  // Fechada: o tampo cobre o banco encostado na parede (pegada w × d). Em uso ("Cadeiras puxadas"),
  // a mesa desliza para frente sobre trilhos, e as tampas do banco abrem com "Portas abertas".
  csMesaBau(g, it, c) {
    const { w, d, h, cor, cor2 } = it, cfg = c.cfg || {};
    const bd = 0.42, bh = 0.45;
    bancoBau(g, cfg.l ? w : w, bd, bh, cor, cor2 || '#c9bfae', 0, -d / 2 + bd / 2);
    let x0 = -w / 2, larg = w;
    if (cfg.l) {
      const lz = d - bd;
      bancoBau(g, lz, bd, bh, cor, cor2 || '#c9bfae', -w / 2 + bd / 2, -d / 2 + bd + lz / 2, PI / 2);
      x0 = -w / 2 + bd + 0.03; larg = w - bd - 0.03;
    }
    // mesa: tampo + pés em U que passam por fora do banco
    const td = Math.min(0.75, d - 0.02), tw = larg - 0.04;
    const mesa = new THREE.Group(); mesa.position.set(x0 + larg / 2, 0, -d / 2 + td / 2 + 0.01);
    tampoMesa(mesa, tw, td, cor, h);
    const pm = mat('metal', '#2b2b2b');
    for (const sx of [-1, 1]) {
      B(mesa, 0.04, h - 0.03, 0.04, pm, sx * (tw / 2 - 0.04), 0, td / 2 - 0.05, 0.004);
      B(mesa, 0.04, 0.03, td - 0.1, pm, sx * (tw / 2 - 0.04), h - 0.06, 0, 0.004);
    }
    B(mesa, tw - 0.12, 0.03, 0.03, pm, 0, h - 0.08, td / 2 - 0.05, 0.004);
    parte(g, mesa, { grupo: 'cad', d: [0, 0, cfg.l ? 0.45 : 0.55] });
    g.add(mesa);
    // trilhos fixos no banco
    for (const sx of [-1, 1]) B(g, 0.02, 0.02, bd, pm, x0 + larg / 2 + sx * (tw / 2 - 0.04), bh - 0.02, -d / 2 + bd / 2, 0.002);
    if (cfg.cadeiras) {
      const n = cfg.cadeiras;
      for (let i = 0; i < n; i++) {
        const ch = cadeiraGrupo('madeira', '#2f2e2c'); ch.rotation.y = PI;
        const p = new THREE.Group(); p.add(ch); p.position.set(x0 + larg / 2 + (n === 1 ? 0 : (i - (n - 1) / 2) * 0.55), 0, d / 2 - 0.24);
        parte(g, p, { grupo: 'cad', d: [0, 0, 0.60] });
        g.add(p);
      }
    }
  },

  // ------------------------------------------------------------ mesa (ou bancada) abatível de parede
  csMesaParede(g, it, c) {
    const { w, d, h, cor } = it, cfg = c.cfg || {};
    const m = mad(cor), alt = cfg.alt || 0.76, td = cfg.tampo || 0.55;
    const z0 = -d / 2;
    if (cfg.nicho) {
      // armário raso: fechado, o tampo vira a porta inferior; aberto, nichos com objetos
      const t = 0.018;
      for (const sx of [-1, 1]) B(g, t, h - 0.35, d, m, sx * (w / 2 - t / 2), 0.35, 0, 0.003);
      B(g, w, t, d, m, 0, h - t, 0, 0.003); B(g, w, t, d, m, 0, 0.35, 0, 0.003);
      B(g, w, h - 0.35, 0.01, laca('#e6e0d6'), 0, 0.35, z0 + 0.005, 0);
      B(g, w - 2 * t, t, d - 0.02, m, 0, alt + 0.33, 0, 0.002);
      livros(g, -w / 2 + 0.05, alt + 0.35, 0, w * 0.5, 7, d * 0.7);
      B(g, 0.12, 0.1, 0.12, laca('#e8e3da'), w * 0.25, alt + 0.35, 0, 0.02);
      for (const sx of [-1, 1]) B(g, 0.03, 0.35, 0.03, mat('metal', '#2b2b2b'), sx * (w / 2 - 0.03), 0, z0 + 0.04, 0.004);
    } else {
      B(g, w, 0.10, 0.025, m, 0, alt - 0.12, z0 + 0.0125, 0.004);
    }
    const pv = new THREE.Group(); pv.position.set(0, alt, cfg.nicho ? d / 2 : z0 + 0.045);
    B(pv, w - 0.01, 0.025, td, m, 0, -0.025, td / 2, 0.004);
    if (cfg.nicho) {
      // secretária: fechado, o tampo sobe e cobre os nichos; aberto, deita para a frente
      pv.rotation.x = -PI / 2;
      parte(g, pv, { grupo: 'portas', r: [PI / 2, 0, 0] });
      g.add(pv);
      return;
    }
    // fechado, o tampo pende rente à parede; aberto, fica na horizontal sobre duas mãos-francesas que giram
    pv.rotation.x = PI / 2;
    parte(g, pv, { grupo: 'portas', r: [-PI / 2, 0, 0] });
    g.add(pv);
    const mf = mat('metal', '#2b2b2b'), len = td * 0.8;
    for (const sx of [-1, 1]) {
      const br = new THREE.Group(); br.position.set(sx * (w / 2 - 0.1), alt - 0.025, z0 + 0.012);
      B(br, 0.02, 0.02, len, mf, 0, -0.02, len / 2, 0.003);
      const dg = B(br, 0.02, 0.02, len * 0.95, mf, 0, -0.2, len * 0.42, 0.003); dg.rotation.x = 0.42;
      br.rotation.y = -sx * PI / 2;
      parte(g, br, { grupo: 'portas', r: [0, sx * PI / 2, 0], de: 0.4 });
      g.add(br);
    }
  },

  // Tampo fixo em mão-francesa (bancada suspensa, prateleira, suporte de micro-ondas).
  csTampo(g, it, c) {
    const { w, d, h, cor } = it, cfg = c.cfg || {};
    const m = c.paleta === 'metal' ? mat('metal', cor) : mad(cor);
    B(g, w, h, d, m, 0, 0, 0, 0.004);
    const mf = mat('metal', '#2b2b2b');
    for (const sx of [-1, 1]) {
      const x = sx * (w / 2 - Math.min(0.12, w * 0.15));
      B(g, 0.025, Math.min(0.22, d * 0.6), 0.02, mf, x, -Math.min(0.22, d * 0.6), -d / 2 + 0.01, 0.003);
      const br = B(g, 0.02, 0.02, d * 0.85, mf, x, -0.03, -d / 2 + d * 0.42, 0.003); br.rotation.x = 0.35;
    }
    if (cfg.potes) for (let i = 0; i < Math.floor(w / 0.14); i++) cyl(g, 0.045, 0.045, Math.max(0.1, h * 4) + (i % 2) * 0.03, mat('vidro'), -w / 2 + 0.08 + i * 0.14, h, 0, 14).castShadow = false;
  },

  csBancadaAlta(g, it) {
    const { w, d, h, cor, cor2 } = it;
    tampoMesa(g, w, d, cor, h, 0, 0, 0.04);
    const mf = mat('metal', cor2 || '#2b2b2b');
    for (const sx of [-1, 1]) {
      B(g, 0.05, h - 0.04, 0.05, mf, sx * (w / 2 - 0.08), 0, d / 2 - 0.08, 0.004);
      B(g, 0.05, 0.04, d - 0.06, mf, sx * (w / 2 - 0.08), 0, 0, 0.004);
    }
    B(g, w - 0.2, 0.025, 0.025, mf, 0, 0.25, d / 2 - 0.08, 0.004);
  },

  // ------------------------------------------------------------ mesas extensíveis e de abas
  csMesaExt(g, it, c) {
    const { w, d, h, cor } = it, cfg = c.cfg || {};
    const ext = cfg.ext || 0.4, eixoZ = cfg.eixo === 'z';
    const m = mad(cor), pm = mad(cor);
    const cad = cfg.cadeiras || 0;
    const td = cad ? Math.max(0.8, d - 0.6) : d;
    if (eixoZ) {
      // aparador: corpo fixo encostado; o tampo dobrado abre e desliza para a frente
      const ad = d;
      for (const sx of [-1, 1]) B(g, 0.04, h - 0.03, 0.04, pm, sx * (w / 2 - 0.04), 0, -ad / 2 + 0.04, 0.004);
      B(g, w, 0.03, ad, m, 0, h - 0.03, 0, 0.006);
      B(g, w - 0.04, 0.08, ad - 0.04, m, 0, h - 0.11, 0, 0.004);
      const mov = new THREE.Group(); mov.position.set(0, 0, ad / 2 - 0.02);
      for (const sx of [-1, 1]) B(mov, 0.04, h - 0.06, 0.04, pm, sx * (w / 2 - 0.04), 0, 0, 0.004);
      B(mov, w, 0.03, 0.04, m, 0, h - 0.06, 0, 0.004);
      parte(g, mov, { grupo: 'cad', d: [0, 0, ext] });
      g.add(mov);
      const nf = Math.max(1, Math.round(ext / 0.45));
      for (let i = 0; i < nf; i++) {
        const f = B(g, w - 0.01, 0.022, ext / nf - 0.005, m, 0, h - 0.06 - 0.024 * (i + 1), 0, 0.003);
        parte(g, f, { grupo: 'cad', d: [0, 0.024 * (i + 1) + 0.03, ad / 2 + (ext / nf) * (i + 0.5) - 0.0], de: 0.2 });
      }
      return;
    }
    const hw = w / 2;
    for (const s of [-1, 1]) {
      const meia = new THREE.Group(); meia.position.set(s * hw / 2, 0, cad ? 0 : 0);
      B(meia, hw, 0.03, td, m, 0, h - 0.03, 0, 0.006);
      B(meia, hw - 0.06, 0.07, td - 0.08, m, -s * 0.03, h - 0.10, 0, 0.004);
      for (const sz of [-1, 1]) B(meia, 0.05, h - 0.03, 0.05, pm, s * (hw / 2 - 0.05), 0, sz * (td / 2 - 0.05), 0.006);
      parte(g, meia, { grupo: 'cad', d: [s * ext / 2, 0, 0] });
      g.add(meia);
    }
    const aba = B(g, ext - 0.004, 0.028, td - 0.004, m, 0, h - 0.085, 0, 0.004);
    parte(g, aba, { grupo: 'cad', d: [0, 0.057, 0], de: 0.5 });
    if (cad) {
      const pos = [[-w / 4, -1], [w / 4, -1], [-w / 4, 1], [w / 4, 1]].slice(0, cad);
      for (const [x, sz] of pos) {
        const ch = cadeiraGrupo('estofada', it.cor2 || '#2f2e2c'); ch.rotation.y = sz > 0 ? PI : 0;
        const p = new THREE.Group(); p.add(ch); p.position.set(x, 0, sz * (td / 2 + 0.05));
        parte(g, p, { grupo: 'cad', d: [x > 0 ? ext / 2 : -ext / 2, 0, sz * 0.3], de: 0.2 });
        g.add(p);
      }
    }
  },

  csMesaAbas(g, it, c) {
    const { w, d, h, cor } = it, aba = c.cfg?.aba || 0.4;
    const m = mad(cor);
    B(g, w, 0.025, d, m, 0, h - 0.025, 0, 0.004);
    B(g, w - 0.1, h - 0.025, d - 0.06, m, 0, 0, 0, 0.004);
    for (const s of [-1, 1]) {
      const pv = new THREE.Group(); pv.position.set(0, h - 0.0125, s * d / 2);
      B(pv, w, 0.025, aba, m, 0, -0.0125, s * aba / 2, 0.004);
      pv.rotation.x = s * PI / 2;
      parte(g, pv, { grupo: 'portas', r: [-s * PI / 2, 0, 0], de: s > 0 ? 0 : 0.2 });
      g.add(pv);
    }
  },

  // ------------------------------------------------------------ cadeiras e bancos
  csCadeira(g, it, c) {
    const cfg = c.cfg || {};
    const hs = cfg.hs || 0.45;
    const ch = cadeiraGrupo(cfg.estilo || 'madeira', it.cor, it.cor2, hs, it.h);
    ch.scale.set(it.w / 0.44, 1, it.d / 0.48);
    g.add(ch);
    if (cfg.estilo === 'banqueta') for (const sx of [-1, 1]) cyl(g, 0.008, 0.008, 0.22, mat('metal', '#2b2b2b'), sx * 0.12 * it.w / 0.44, hs - 0.02, -0.17 * it.d / 0.48, 6);
  },
  csCadeiraDobravel(g, it) {
    const { w, d, h, cor } = it, m = mad(cor), mf = mat('metal', '#2b2b2b');
    B(g, w - 0.02, 0.025, d * 0.75, m, 0, 0.44, 0.02, 0.006);
    for (const sx of [-1, 1]) {
      const a = B(g, 0.022, 0.62, 0.022, mf, sx * (w / 2 - 0.03), 0, 0.0, 0.004); a.rotation.x = 0.32; a.position.z = 0.05;
      const b = B(g, 0.022, h, 0.022, mf, sx * (w / 2 - 0.03), 0, 0, 0.004); b.rotation.x = -0.18; b.position.z = -d / 2 + 0.12;
    }
    B(g, w - 0.04, 0.14, 0.02, m, 0, h - 0.2, -d / 2 + 0.06, 0.004).rotation.x = -0.18;
  },
  csBanco(g, it) {
    const { w, d, h, cor } = it, m = mad(cor);
    B(g, w, 0.04, d, m, 0, h - 0.04, 0, 0.008);
    for (const sx of [-1, 1]) { B(g, 0.04, h - 0.04, d - 0.06, m, sx * (w / 2 - 0.08), 0, 0, 0.004); }
    B(g, w - 0.2, 0.03, 0.03, m, 0, 0.12, 0, 0.004);
  },
  csBancoBau(g, it, c) { bancoBau(g, it.w, it.d, it.h, it.cor, it.cor2 || '#c9bfae', 0, 0, 0, !!c.cfg?.almofada); },
  csBancoSapateira(g, it) {
    const { w, d, h, cor, cor2 } = it, m = mad(cor), t = 0.018;
    for (const sx of [-1, 0, 1]) B(g, t, h - 0.06, d, m, sx * (w / 2 - t / 2), 0, 0, 0.003);
    B(g, w, t, d, m, 0, 0.05, 0, 0.003); B(g, w, t, d, m, 0, 0.22, 0, 0.003); B(g, w, 0.025, d, m, 0, h - 0.085, 0, 0.004);
    B(g, w - 0.01, 0.06, d - 0.01, mat('tecido', cor2 || '#c9bfae'), 0, h - 0.06, 0, 0.025);
    const sap = ['#2b2b2b', '#6e4a31', '#e8e3da', '#3f5f6b'];
    for (let i = 0; i < 4; i++) for (const y of [0.068, 0.238]) B(g, 0.09, 0.07, 0.26, laca(sap[(i + (y > 0.1 ? 1 : 0)) % 4]), -w / 2 + 0.1 + i * (w - 0.2) / 3, y, 0.02, 0.02);
  },

  // ------------------------------------------------------------ sofás compactos
  csSofa(g, it, c) {
    const { w, d, h, cor } = it, cfg = c.cfg || {}, k = cfg.k;
    const f = mat('tecido', cor);
    if (k === 'cama') {
      // sofá-cama: o assento puxa para a frente e o encosto deita, formando a cama de casal
      sofaBase(g, w, d, h, cor, { braco: 0.14, almofadas: false });
      const ass = new THREE.Group(); ass.position.set(0, 0.32, 0.10);
      B(ass, w - 0.30, 0.12, d - 0.26, f, 0, 0, 0, 0.04);
      parte(g, ass, { grupo: 'cad', d: [0, -0.06, 0.78] });
      g.add(ass);
      const col = B(g, w - 0.4, 0.1, 0.6, mat('tecido', '#e8e3da'), 0, 0.15, -0.06, 0.04);
      parte(g, col, { grupo: 'cad', d: [0, 0.06, 0.55], de: 0.3 });
      const enc = new THREE.Group(); enc.position.set(0, 0.44, -d / 2 + 0.22);
      almofada(enc, w - 0.32, h - 0.49, 0.16, f, 0, 0, 0, -0.12);
      parte(g, enc, { grupo: 'cad', r: [1.4, 0, 0], de: 0.4 });
      g.add(enc);
      return;
    }
    if (k === 'bau') {
      sofaBase(g, w, d, h, cor, { braco: 0.15, almofadas: false });
      const braco = 0.15, enc = 0.2, n = 2, cw = (w - 2 * braco) / n;
      B(g, w - 2 * braco - 0.02, 0.012, d - enc - 0.06, laca('#e6e0d6'), 0, 0.25, enc / 2, 0);
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + braco + cw * (i + 0.5);
        B(g, cw * 0.6, 0.1, (d - enc) * 0.5, laca(['#7d8461', '#3f5f6b'][i]), x, 0.26, enc / 2, 0.02);
        const pv = new THREE.Group(); pv.position.set(x, 0.32, -d / 2 + enc + 0.02);
        B(pv, cw - 0.015, 0.12, d - enc - 0.04, f, 0, 0, (d - enc - 0.04) / 2, 0.04);
        parte(g, pv, { grupo: 'portas', r: [-1.3, 0, 0], de: i * 0.1 });
        g.add(pv);
        almofada(g, cw - 0.03, h - 0.49, 0.16, f, x, 0.44, -d / 2 + enc + 0.07, -0.12);
      }
      return;
    }
    if (k === 'retratil') {
      const braco = 0.2, enc = 0.24, n = w - 2 * braco > 1.7 ? 3 : 2, cw = (w - 2 * braco) / n;
      sofaBase(g, w, d, h, cor, { braco, enc, almofadas: false });
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + braco + cw * (i + 0.5);
        const ass = new THREE.Group(); ass.position.set(x, 0.32, enc / 2);
        B(ass, cw - 0.015, 0.14, d - enc - 0.03, f, 0, 0, 0, 0.05);
        parte(g, ass, { grupo: 'cad', d: [0, 0, 0.40], de: i * 0.08 });
        g.add(ass);
        const e = new THREE.Group(); e.position.set(x, 0.46, -d / 2 + enc + 0.02);
        B(e, cw - 0.03, h - 0.51, 0.16, f, 0, 0, 0.08, 0.06);
        e.rotation.x = -0.12;
        parte(g, e, { grupo: 'portas', r: [0.45, 0, 0], de: i * 0.08 });
        g.add(e);
      }
      return;
    }
    if (k === 'ilha') {
      // duas frentes: encosto baixo no meio e assentos dos dois lados
      sofaBase(g, w, d, 0.44, cor, { braco: 0, semEncosto: true, almofadas: false });
      B(g, w, 0.14, d - 0.02, f, 0, 0.30, 0, 0.05);
      B(g, w - 0.04, h - 0.44, 0.18, f, 0, 0.44, 0, 0.06);
      for (const s of [-1, 1]) for (const x of [-w / 4, w / 4]) almofada(g, w / 2 - 0.1, 0.24, 0.12, f, x, 0.46, s * 0.17, s * 0.2);
      return;
    }
    if (k === 'futon') {
      const wd = mad('#a5774b');
      for (const sx of [-1, 1]) { B(g, 0.05, 0.6, d - 0.05, wd, sx * (w / 2 - 0.025), 0, 0, 0.006); }
      B(g, w - 0.1, 0.05, d - 0.1, wd, 0, 0.2, 0, 0.004);
      const ass = new THREE.Group(); ass.position.set(0, 0.25, 0.08);
      B(ass, w - 0.12, 0.13, d - 0.22, f, 0, 0, 0, 0.05);
      parte(g, ass, { grupo: 'cad', d: [0, -0.02, 0.45] });
      g.add(ass);
      const e = new THREE.Group(); e.position.set(0, 0.38, -d / 2 + 0.12);
      B(e, w - 0.12, h - 0.38, 0.13, f, 0, 0, 0, 0.05); e.rotation.x = -0.25;
      parte(g, e, { grupo: 'cad', r: [1.32, 0, 0], d: [0, -0.12, 0.25], de: 0.3 });
      g.add(e);
      return;
    }
    sofaBase(g, w, d, h, cor, { braco: cfg.braco ?? 0.14 });
  },
  csChaise(g, it) {
    const { w, d, h, cor } = it, f = mat('tecido', cor), dk = mad('#3b2a1e');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.018, 0.014, 0.12, dk, sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.08), 8);
    B(g, w, 0.28, d, f, 0, 0.12, 0, 0.05);
    const e = B(g, w - 0.02, h - 0.34, 0.2, f, 0, 0.30, -d / 2 + 0.2, 0.08); e.rotation.x = -0.45;
    almofada(g, w * 0.6, 0.12, 0.16, f, 0, 0.5, -d / 2 + 0.34, -0.4);
  },
  csPoltrona(g, it, c) {
    const { w, d, h, cor, cor2 } = it, k = c.cfg?.k, f = mat('tecido', cor);
    const f2 = f.clone(); f2.side = THREE.DoubleSide;
    if (k === 'giratoria') {
      cyl(g, w * 0.32, w * 0.34, 0.03, mat('metal', '#2b2b2b'), 0, 0, 0, 24);
      cyl(g, 0.03, 0.03, 0.2, mat('metal', '#2b2b2b'), 0, 0.03, 0, 10);
      const s = new THREE.Group(); s.position.y = 0.22; g.add(s);
      cyl(s, w / 2 - 0.02, w / 2 - 0.06, 0.18, f, 0, 0, 0, 28);
      const enc = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2 - 0.04, h - 0.4, 28, 1, true, PI * 0.6, PI * 1.8), f2);
      enc.position.y = 0.18 + (h - 0.4) / 2; enc.castShadow = true; s.add(enc);
      return;
    }
    if (k === 'concha') {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.014, 0.01, 0.24, mad('#3b2a1e'), sx * (w / 2 - 0.12), 0, sz * (d / 2 - 0.12), 8);
      B(g, w - 0.1, 0.16, d - 0.12, f, 0, 0.24, 0.04, 0.06);
      const enc = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2 - 0.08, h - 0.36, 28, 1, true, PI * 0.5, PI), f2); enc.position.set(0, 0.36 + (h - 0.36) / 2, 0.06); enc.scale.z = d / w; enc.castShadow = true; g.add(enc);
      return;
    }
    if (k === 'palha') {
      const wd = mad(cor2 || '#c9a77c'), palha = mat('tecido', '#d8c69a');
      for (const sx of [-1, 1]) {
        B(g, 0.04, 0.62, 0.04, wd, sx * (w / 2 - 0.03), 0, d / 2 - 0.06, 0.006);
        B(g, 0.04, h, 0.04, wd, sx * (w / 2 - 0.03), 0, -d / 2 + 0.06, 0.006);
        B(g, 0.05, 0.03, d - 0.04, wd, sx * (w / 2 - 0.03), 0.6, 0, 0.006);
      }
      B(g, w - 0.08, 0.03, d - 0.12, palha, 0, 0.36, 0, 0.004);
      B(g, w - 0.08, 0.1, d - 0.16, f, 0, 0.39, 0.02, 0.04);
      const e = B(g, w - 0.08, h - 0.48, 0.03, palha, 0, 0.46, -d / 2 + 0.07, 0.004); e.rotation.x = -0.16;
      return;
    }
    // reclinável: encosto deita e o apoio de pés sobe ("Portas abertas")
    const braco = 0.16;
    B(g, w, 0.32, d - 0.1, f, 0, 0.06, -0.05, 0.05);
    for (const s of [-1, 1]) B(g, braco, 0.62, d - 0.1, f, s * (w / 2 - braco / 2), 0.04, -0.05, 0.06);
    B(g, w - 2 * braco, 0.12, d - 0.35, f, 0, 0.38, 0.05, 0.05);
    const e = new THREE.Group(); e.position.set(0, 0.42, -d / 2 + 0.1);
    B(e, w - 2 * braco, h - 0.42, 0.2, f, 0, 0, 0, 0.07); e.rotation.x = -0.12;
    parte(g, e, { grupo: 'portas', r: [-0.5, 0, 0] }); g.add(e);
    const ap = new THREE.Group(); ap.position.set(0, 0.36, d / 2 - 0.12);
    B(ap, w - 2 * braco, 0.30, 0.08, f, 0, -0.32, 0.04, 0.03);
    parte(g, ap, { grupo: 'portas', r: [-1.35, 0, 0] }); g.add(ap);
  },
  csPuffBau(g, it, c) {
    const { w, d, h, cor } = it, cfg = c.cfg || {}, red = cfg.forma === 'r';
    const corpo = cfg.madeira ? mad(cor) : mat('tecido', cor);
    const ht = cfg.madeira ? 0.03 : 0.08;
    if (red) {
      cyl(g, w / 2, w / 2, h - ht, corpo, 0, 0, 0, 28);
      const pv = new THREE.Group(); pv.position.set(0, h - ht, -d / 2);
      const t = cyl(pv, w / 2 + 0.005, w / 2 + 0.005, ht, corpo, 0, 0, d / 2, 28); void t;
      parte(g, pv, { grupo: 'portas', r: [-1.6, 0, 0] }); g.add(pv);
      cyl(g, w / 2 - 0.03, w / 2 - 0.03, 0.01, laca('#e6e0d6'), 0, h - ht - 0.01, 0, 24);
      return;
    }
    if (cfg.madeira) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.02, 0.016, 0.1, mad('#3b2a1e'), sx * (w / 2 - 0.05), 0, sz * (d / 2 - 0.05), 8);
      B(g, w, h - ht - 0.1, d, corpo, 0, 0.1, 0, 0.008);
    } else B(g, w, h - ht, d, corpo, 0, 0, 0, 0.03);
    B(g, w - 0.05, 0.01, d - 0.05, laca('#e6e0d6'), 0, h - ht - 0.012, 0, 0);
    B(g, w * 0.4, 0.08, d * 0.5, laca('#7d8461'), -w * 0.15, h - ht - 0.1, 0, 0.02);
    const pv = new THREE.Group(); pv.position.set(0, h - ht, -d / 2);
    B(pv, w + 0.008, ht, d + 0.008, corpo, 0, 0, d / 2, cfg.madeira ? 0.006 : 0.035);
    parte(g, pv, { grupo: 'portas', r: [-1.6, 0, 0] }); g.add(pv);
  },
  // mesa de centro quadrada com quatro puffs que entram por baixo
  csMesaPuffs(g, it) {
    const { w, d, h, cor, cor2 } = it, m = mad(cor), f = mat('tecido', cor2 || '#7d8461');
    B(g, w, 0.03, d, m, 0, h - 0.03, 0, 0.006);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, 0.04, h - 0.03, 0.04, m, sx * (w / 2 - 0.03), 0, sz * (d / 2 - 0.03), 0.004);
    const pw = w / 2 - 0.07, ph = h - 0.06;
    [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([sx, sz], i) => {
      const p = new THREE.Group(); p.position.set(sx * (w / 4 - 0.01), 0, sz * (d / 4 - 0.01));
      B(p, pw, ph, pw, f, 0, 0, 0, 0.03);
      parte(g, p, { grupo: 'cad', d: [sx * 0.45, 0, sz * 0.45], de: i * 0.05 });
      g.add(p);
    });
  },

  // ------------------------------------------------------------ TV e estantes
  csHomeTV(g, it, c) {
    const { w, d, h, cor, cor2 } = it, cfg = c.cfg || {};
    const m = mad(cor), m2 = MAD2(cor2), t = 0.025;
    const lat = cfg.laterais ? 0.40 : 0;
    // painel ripado ao fundo
    const pw = w - 2 * lat;
    B(g, pw, h - 0.5, 0.02, laca('#2b2723'), 0, 0.5, -d / 2 + 0.01, 0);
    const n = Math.max(8, Math.floor(pw / 0.06));
    for (let i = 0; i < n; i++) B(g, 0.035, h - 0.5, 0.025, m, -pw / 2 + (pw / n) * (i + 0.5), 0.5, -d / 2 + 0.03, 0.003);
    // rack inferior com gavetas e portas basculantes
    const rs = sub(g, 0);
    armarioBase(rs, { w, d, h: 0.5, cor: cor2 || '#f1efea' }, { paleta: 'madeira', cfg: { k: 'base', semPlinto: true, comp: [['flap', null, Math.max(2, Math.round(w / 0.6))]], puxador: 'cava' } });
    herdar(g, rs);
    B(g, w, t, d, m, 0, 0.5, 0, 0.004);
    // prateleira flutuante e laterais com nichos
    B(g, pw * 0.55, t, 0.22, m, -pw * 0.2, h - 0.45, -d / 2 + 0.13, 0.004);
    livros(g, -pw * 0.45, h - 0.45 + t, -d / 2 + 0.13, 0.3, 8, 0.15);
    if (lat) for (const sx of [-1, 1]) {
      const x = sx * (w / 2 - lat / 2);
      for (const xx of [-1, 1]) B(g, t, h - 0.5 - t, d - 0.05, m2, x + xx * (lat / 2 - t / 2), 0.5 + t, -0.025, 0.003);
      for (let i = 1; i <= 4; i++) B(g, lat - 2 * t, t, d - 0.05, m2, x, 0.5 + ((h - 0.5) / 4) * i - t, -0.025, 0.003);
      for (let i = 0; i < 3; i++) livros(g, x - lat / 2 + 0.04, 0.5 + t + ((h - 0.5) / 4) * i, -0.03, lat * 0.6, 5, 0.18);
    }
  },
  csPainelTV(g, it) {
    const { w, d, h, cor } = it, m = mad(cor);
    B(g, w, h, 0.025, m, 0, 0, -d / 2 + 0.0125, 0.004);
    B(g, w * 0.5, 0.025, d - 0.025, m, w * 0.2, h * 0.1, 0.0125, 0.004);
    B(g, 0.3, 0.12, 0.12, laca('#e8e3da'), w * 0.3, h * 0.1 + 0.025, 0.02, 0.02);
    livros(g, -0.05, h * 0.1 + 0.025, 0.0, 0.25, 6, 0.14);
  },
  csSom(g, it, c) {
    const { w, d, h, cor } = it, k = c.cfg?.k;
    if (k === 'caixa') {
      for (const sx of [0]) {
        const x = sx;
        B(g, w, h, d, laca(cor), x, 0, 0, 0.01);
        cyl(g, w * 0.32, w * 0.32, 0.01, laca('#3a3a3c'), x, h * 0.35, d / 2, 18).rotation.x = PI / 2;
        cyl(g, w * 0.14, w * 0.14, 0.01, laca('#3a3a3c'), x, h * 0.78, d / 2, 14).rotation.x = PI / 2;
      }
      return;
    }
    if (k === 'vitrola') {
      B(g, w, h * 0.6, d, mad(cor), 0, 0, 0, 0.01);
      cyl(g, 0.15, 0.15, 0.01, laca('#111'), -0.04, h * 0.6, 0, 32);
      cyl(g, 0.05, 0.05, 0.012, laca('#b46a4c'), -0.04, h * 0.6, 0, 16);
      B(g, 0.01, 0.01, 0.2, inox(), w / 2 - 0.06, h * 0.6 + 0.02, -0.02, 0.002).rotation.y = 0.3;
      const tp = B(g, w, 0.005, d, mat('vidro'), 0, h - 0.005, 0, 0.002); tp.castShadow = false;
      return;
    }
    B(g, w, h, d, laca(cor), 0, 0, 0, 0.02);
    B(g, w - 0.02, h - 0.02, 0.004, mat('tecido', '#2a2a2c'), 0, 0.01, d / 2, 0);
  },
  csEstanteEscada(g, it) {
    const { w, d, h, cor } = it, m = mad(cor);
    for (const sx of [-1, 1]) { const p = B(g, 0.035, h, 0.04, m, sx * (w / 2 - 0.02), 0, 0, 0.004); p.rotation.x = -Math.atan((d - 0.08) / h); p.position.z = 0; }
    const n = 5;
    for (let i = 0; i < n; i++) {
      const y = 0.12 + i * (h - 0.34) / (n - 1), pd = d - 0.05 - (i * (d - 0.17)) / (n - 1);
      B(g, w - 0.04, 0.02, pd, m, 0, y, -d / 2 + pd / 2, 0.003);
      if (i % 2 === 0) livros(g, -w / 2 + 0.06, y + 0.02, -d / 2 + pd / 2, w * 0.5, 5, Math.min(0.16, pd - 0.02));
      else B(g, 0.1, 0.12, 0.1, laca('#b46a4c'), w * 0.2, y + 0.02, -d / 2 + pd / 2, 0.02);
    }
  },
  csCubos(g, it, c) {
    const { w, d, h, cor } = it, cfg = c.cfg || {}, m = mad(cor), t = 0.018;
    const col = cfg.col || 3, lin = cfg.lin || 3, cw = (w - t) / col, chh = (h - t) / lin;
    for (let i = 0; i <= col; i++) B(g, t, h, d, m, -w / 2 + t / 2 + cw * i, 0, 0, 0.002);
    for (let j = 0; j <= lin; j++) B(g, w, t, d, m, 0, chh * j, 0, 0.002);
    if (!cfg.vazada) B(g, w, h, 0.006, m, 0, 0, -d / 2 + 0.003, 0);
    const cesto = ['#c9a77c', '#6f6a64', '#e8e3da'];
    for (let i = 0; i < col; i++) for (let j = 0; j < lin; j++) {
      const x = -w / 2 + t + cw * i + (cw - t) / 2, y = t + chh * j;
      const q = (i * 3 + j * 5) % 4;
      if (q === 0) {
        const pv = B(g, cw - t - 0.01, chh - t - 0.01, d - 0.04, mat('tecido', cesto[(i + j) % 3]), x, y + 0.005, 0.01, 0.02);
        parte(g, pv, { grupo: 'portas', d: [0, 0, 0.25], de: (i + j) * 0.03 });
      } else if (q === 1) livros(g, x - (cw - t) / 2 + 0.02, y, 0, cw - t - 0.04, 9, Math.min(0.2, d - 0.06));
      else if (q === 2) cyl(g, 0.06, 0.05, 0.16, laca('#e8e3da'), x, y, 0, 16);
    }
  },
  csAramado(g, it, c) {
    const { w, d, h, cor } = it, cfg = c.cfg || {}, m = mat('metal', cor);
    const n = cfg.niveis || 3, y0 = cfg.rodas ? 0.06 : 0.02;
    const topo = cfg.cestos || cfg.louca || cfg.garrafas ? 0.12 : 0.02; // espaço acima do último nível
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.008, 0.008, h - y0, m, sx * (w / 2 - 0.01), y0, sz * (d / 2 - 0.01), 8);
    if (cfg.rodas) for (const sx of [-1, 1]) for (const sz of [-1, 1]) roda(g, sx * (w / 2 - 0.02), sz * (d / 2 - 0.02), laca('#2b2b2d'));
    for (let i = 0; i < n; i++) {
      const y = y0 + 0.04 + i * ((h - y0 - 0.04 - topo) / Math.max(1, n - 1));
      if (cfg.tampoMadeira) B(g, w - 0.01, 0.018, d - 0.01, mad('#a5774b'), 0, y, 0, 0.003);
      else {
        B(g, w, 0.008, 0.008, m, 0, y, d / 2 - 0.01, 0.002); B(g, w, 0.008, 0.008, m, 0, y, -d / 2 + 0.01, 0.002);
        for (let k = 0; k < Math.max(4, Math.round(w / 0.03)); k++) B(g, 0.004, 0.004, d - 0.02, m, -w / 2 + 0.015 + k * ((w - 0.03) / Math.max(3, Math.round(w / 0.03) - 1)), y, 0, 0);
        if (cfg.cestos) { for (const sz of [-1, 1]) B(g, w - 0.02, 0.1, 0.006, m, 0, y, sz * (d / 2 - 0.012), 0.002); }
      }
      if (cfg.garrafas && i === 0) for (let k = 0; k < 4; k++) { cyl(g, 0.035, 0.035, 0.22, mat('vidro'), -w / 3 + k * w / 4.5, y + 0.02, 0, 12).castShadow = false; cyl(g, 0.012, 0.012, 0.08, laca('#2f5530'), -w / 3 + k * w / 4.5, y + 0.24, 0, 8); }
      if (cfg.garrafas && i === n - 1) for (let k = 0; k < 3; k++) cyl(g, 0.035, 0.03, 0.1, mat('vidro'), -w / 4 + k * 0.1, y + 0.02, 0.05, 12).castShadow = false;
      if (cfg.potes && i < n - 1) for (let k = 0; k < Math.max(1, Math.floor(w / 0.12)); k++) cyl(g, Math.min(0.045, w * 0.3), Math.min(0.045, w * 0.3), 0.12, mat('vidro'), -w / 2 + 0.06 + k * 0.12, y + 0.01, 0, 12).castShadow = false;
      if (cfg.louca && i === 0) for (let k = 0; k < 7; k++) { const p = cyl(g, 0.11, 0.11, 0.01, mat('ceramica'), -w / 3 + k * 0.035, y + 0.12, 0, 20); p.rotation.x = PI / 2 - 0.15; }
      if (cfg.louca && i === n - 1) for (let k = 0; k < 3; k++) cyl(g, 0.04, 0.032, 0.1, mat('ceramica'), -w / 4 + k * 0.12, y + 0.01, 0, 12);
    }
  },

  // ------------------------------------------------------------ mesas de apoio
  csMesaCentroLift(g, it) {
    const { w, d, h, cor, cor2 } = it, m = mad(cor), m2 = MAD2(cor2);
    B(g, w, h - 0.07, d, m2, 0, 0.04, 0, 0.01);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, 0.04, 0.04, 0.04, mad('#3b2a1e'), sx * (w / 2 - 0.04), 0, sz * (d / 2 - 0.04), 0.004);
    B(g, w * 0.45, 0.03, d - 0.04, m, w * 0.27, h - 0.03, 0, 0.004);
    const lift = new THREE.Group(); lift.position.set(-w * 0.23, h - 0.03, 0);
    B(lift, w * 0.52, 0.03, d - 0.04, m, 0, 0, 0, 0.004);
    B(lift, 0.3, 0.012, 0.2, mat('laca', '#18181b'), 0, 0.03, 0, 0.002);
    parte(g, lift, { grupo: 'portas', d: [0, 0.2, 0.14] });
    g.add(lift);
  },
  csMesaNinho(g, it, c) {
    const { w, d, h, cor, cor2 } = it, n = c.cfg?.n || 1;
    const mesa = (r, hh, x, z, cr) => {
      cyl(g, r, r, 0.025, mad(cr), x, hh - 0.025, z, 32);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; const p = cyl(g, 0.012, 0.01, hh - 0.025, mat('metal', '#2b2b2b'), x + Math.cos(a) * r * 0.6, 0, z + Math.sin(a) * r * 0.6, 8); p.rotation.z = Math.cos(a) * 0.12; p.rotation.x = -Math.sin(a) * 0.12; }
    };
    if (n === 1) { mesa(Math.min(w, d) / 2, h, 0, 0, cor); return; }
    const r1 = d / 2, r2 = d * 0.36;
    mesa(r1, h, -w / 2 + r1, 0, cor);
    const g2 = new THREE.Group(); g2.position.set(w / 2 - r2, 0, 0); g.add(g2);
    cyl(g2, r2, r2, 0.025, mad(cor2 || cor), 0, h * 0.82 - 0.025, 0, 28);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + 0.5; cyl(g2, 0.01, 0.009, h * 0.82 - 0.025, mat('metal', '#2b2b2b'), Math.cos(a) * r2 * 0.6, 0, Math.sin(a) * r2 * 0.6, 8); }
  },
  csMesaC(g, it) {
    const { w, d, h, cor } = it, m = mad(cor), mf = mat('metal', '#2b2b2b');
    B(g, w, 0.025, d, m, 0, h - 0.025, 0, 0.006);
    B(g, w * 0.9, 0.02, 0.06, mf, 0, 0, -d / 2 + 0.03, 0.004);
    B(g, 0.025, h - 0.025, 0.025, mf, 0, 0, -d / 2 + 0.03, 0.004);
    B(g, 0.025, 0.025, d * 0.4, mf, 0, h - 0.05, -d / 2 + d * 0.2, 0.004);
  },

  // ------------------------------------------------------------ eletrodomésticos
  csGeladeira(g, it, c) {
    const { w, d, h, cor } = it, tipo = c.cfg?.tipo;
    const corpo = tipo === 'retro' ? laca(cor) : mat('metal', cor), int = laca('#f3f4f6'), ix = inox();
    const t = 0.03, dc = d - 0.05;
    for (const s of [-1, 1]) B(g, t, h, dc, corpo, s * (w / 2 - t / 2), 0, -d / 2 + dc / 2, 0.01);
    B(g, w - 2 * t, t, dc, corpo, 0, h - t, -d / 2 + dc / 2, 0); B(g, w - 2 * t, t, dc, corpo, 0, 0, -d / 2 + dc / 2, 0);
    B(g, w - 2 * t, h - 2 * t, 0.02, int, 0, t, -d / 2 + 0.01, 0);
    const hf = tipo === 'retro' ? h * 0.3 : h * 0.32;
    const yDiv = tipo === 'retro' ? h - hf : hf; // retrô: freezer em cima; inverse e french: freezer embaixo
    B(g, w - 2 * t, 0.03, dc, int, 0, yDiv, -d / 2 + dc / 2, 0);
    for (let i = 1; i <= 3; i++) B(g, w - 2 * t - 0.03, 0.008, dc - 0.08, mat('vidro'), 0, (tipo === 'retro' ? 0 : hf) + (h - hf) * (0.22 * i), -0.02, 0.002).castShadow = false;
    for (let i = 0; i < 4; i++) B(g, 0.08, 0.14, 0.08, laca(['#b46a4c', '#7d8461', '#d1a54a', '#e8e3da'][i]), -w * 0.25 + i * 0.1, (tipo === 'retro' ? 0.05 : hf + 0.05) + 0.2, -0.04, 0.01);
    const dz = d / 2 - 0.02;
    const r = tipo === 'retro' ? 0.06 : 0.012;
    const porta = (px, pw, y0, hb, dirDir, ang = 1.9) => {
      const pv = new THREE.Group(); pv.position.set(dirDir ? px + pw / 2 : px - pw / 2, y0 + hb / 2, dz);
      B(pv, pw - 0.004, hb - 0.004, 0.05, corpo, dirDir ? -pw / 2 : pw / 2, -hb / 2, 0, r);
      const len = Math.min(0.4, hb * 0.5);
      if (tipo === 'retro') B(pv, 0.03, 0.12, 0.04, ix, dirDir ? -pw + 0.05 : pw - 0.05, -0.06, 0.04, 0.01);
      else B(pv, 0.02, len, 0.03, ix, dirDir ? -pw + 0.04 : pw - 0.04, -len / 2, 0.04, 0.008);
      parte(g, pv, { grupo: 'portas', r: [0, dirDir ? ang : -ang, 0] }); g.add(pv);
    };
    const gaveta = (y0, hb) => {
      const gv = new THREE.Group(); gv.position.set(0, y0, 0);
      B(gv, w - 0.006, hb - 0.004, 0.05, corpo, 0, 0, dz, 0.012);
      B(gv, w - 0.1, hb - 0.08, d - 0.15, int, 0, 0.03, dz - (d - 0.15) / 2, 0.01);
      B(gv, w * 0.6, 0.025, 0.03, ix, 0, hb - 0.06, dz + 0.04, 0.008);
      parte(g, gv, { grupo: 'portas', d: [0, 0, 0.4] }); g.add(gv);
    };
    if (tipo === 'french') {
      porta(-w / 4, w / 2, hf + 0.004, h - hf - 0.004, false);
      porta(w / 4, w / 2, hf + 0.004, h - hf - 0.004, true);
      gaveta(0.02, hf - 0.02);
    } else if (tipo === 'retro') {
      porta(0, w, h - hf, hf, true);
      porta(0, w, 0.06, h - hf - 0.064, true);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.015, 0.01, 0.06, mat('metal', '#c9ccd0'), sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.08), 8);
    } else {
      porta(0, w, hf + 0.004, h - hf - 0.004, true);
      gaveta(0.02, hf - 0.02);
    }
  },
  csCooktop(g, it, c) {
    const { w, d, h } = it, cfg = c.cfg || {}, n = cfg.bocas || 2;
    B(g, w, h, d, laca('#101114'), 0, 0, 0, cfg.portatil ? 0.02 : 0.004);
    const pos = n === 1 ? [[0, -0.03, 0.09]] : [[0, -d * 0.22, 0.07], [0, d * 0.2, 0.055]];
    for (const [bx, bz, r] of pos) {
      if (cfg.inducao) { const a = new THREE.Mesh(new THREE.TorusGeometry(Math.min(r, w * 0.38), 0.004, 4, 28), laca('#c7c7c7')); a.rotation.x = PI / 2; a.position.set(bx, h + 0.001, bz); g.add(a); }
      else { cyl(g, r, r, 0.014, mat('metal', '#222'), bx, h, bz, 18); cyl(g, r * 0.5, r * 0.5, 0.024, mat('metal', '#444'), bx, h, bz, 12); }
    }
    if (cfg.portatil) B(g, w * 0.6, 0.003, 0.04, laca('#2a2a2e'), 0, h, d / 2 - 0.04, 0);
  },
  csCoifa(g, it, c) {
    const { w, d, h, cor } = it, k = c.cfg?.k, m = mat('metal', cor), ix = inox();
    const filtro = laca('#1a1a1a');
    if (k === 'depurador') {
      B(g, w, h, d, m, 0, 0, 0, 0.008);
      B(g, w - 0.06, 0.006, d - 0.1, filtro, 0, -0.003, -0.02, 0);
      const pv = new THREE.Group(); pv.position.set(0, 0.02, d / 2 - 0.06);
      B(pv, w - 0.01, 0.05, 0.10, mat('vidro'), 0, 0, 0.0, 0.004).castShadow = false;
      parte(g, pv, { grupo: 'portas', d: [0, 0, 0.12] }); g.add(pv);
      return;
    }
    if (k === 'ilha') {
      // corpo afastado do forro com chaminé até o teto
      const cap = 0.12;
      B(g, w, cap, d, m, 0, 0, 0, 0.01);
      B(g, w - 0.06, 0.006, d - 0.06, filtro, 0, -0.003, 0, 0);
      piramide(g, 0.2, w * 0.7, 0.18, m, cap, w, d);
      B(g, 0.26, h - cap - 0.18, 0.22, ix, 0, cap + 0.18, 0, 0.006);
      return;
    }
    if (k === 'inclinada') {
      // corpo encostado na parede, painel de vidro inclinado à frente e chaminé
      const db = d * 0.38, hb = 0.40, zb = -d / 2 + db;
      B(g, w, hb, db, m, 0, 0, -d / 2 + db / 2, 0.006);
      const dz = d / 2 - zb, dy = hb - 0.04, L = Math.hypot(dz, dy);
      const p = add(g, new THREE.BoxGeometry(w, 0.008, L), mat('laca', '#0d0f12'), 0, 0.04 + dy / 2, zb + dz / 2); p.rotation.x = Math.atan2(dy, dz);
      B(g, w, 0.04, 0.03, m, 0, 0, d / 2 - 0.015, 0.004);
      for (const sx of [-1, 1]) B(g, 0.012, 0.05, dz, m, sx * (w / 2 - 0.006), 0, zb + dz / 2, 0.002);
      B(g, w - 0.06, 0.006, db - 0.04, filtro, 0, -0.003, -d / 2 + db / 2, 0);
      B(g, w * 0.36, h - hb, Math.min(0.24, db), m, 0, hb, -d / 2 + Math.min(0.24, db) / 2, 0.006);
      return;
    }
    // pirâmide
    const cap = 0.06;
    B(g, w, cap, d, ix, 0, 0, 0, 0.004);
    B(g, w - 0.05, 0.006, d - 0.06, filtro, 0, -0.003, 0, 0);
    piramide(g, 0.17, w * 0.7, 0.26, ix, cap, w, d);
    B(g, 0.24, h - cap - 0.26, 0.24, ix, 0, cap + 0.26, -d / 2 + 0.14, 0.006);
  },
  csExaustor(g, it) {
    const { w, d, h, cor } = it, m = laca(cor);
    B(g, w, h, d * 0.3, m, 0, 0, -d / 2 + d * 0.15, 0.01);
    const anel = new THREE.Mesh(new THREE.TorusGeometry(w * 0.38, 0.01, 6, 28), m); anel.position.set(0, h / 2, -d / 2 + d * 0.3 + 0.01); g.add(anel);
    for (let i = 0; i < 6; i++) { const p = B(g, w * 0.7, 0.012, 0.006, m, 0, h / 2 - 0.006, -d / 2 + d * 0.32, 0.002); p.rotation.z = (i / 6) * PI; }
    cyl(g, 0.03, 0.03, 0.02, m, 0, h / 2, -d / 2 + d * 0.35, 12).rotation.x = PI / 2;
  },
  csEletro(g, it, c) {
    const { w, d, h, cor } = it, k = c.cfg?.k, m = laca(cor), ix = inox(), pr = preto();
    switch (k) {
      case 'adega': {
        B(g, w, h, d, m, 0, 0, 0, 0.01);
        const pv = new THREE.Group(); pv.position.set(-w / 2, 0.08, d / 2 + 0.005);
        B(pv, w, h - 0.1, 0.025, mat('metal', '#2b2b2b'), w / 2, 0, 0, 0.006);
        B(pv, w - 0.05, h - 0.16, 0.01, mat('vidro'), w / 2, 0.03, 0.015, 0.002).castShadow = false;
        parte(g, pv, { grupo: 'portas', r: [0, -1.6, 0] }); g.add(pv);
        for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) { const b = cyl(g, 0.035, 0.035, d * 0.75, laca(i % 2 ? '#3a1d24' : '#2f5530'), sx * 0.065, 0.12 + i * 0.105, -0.02, 10); b.rotation.x = PI / 2; b.position.y = 0.15 + i * 0.105; }
        B(g, w * 0.8, 0.03, 0.01, mat('tela'), 0, h - 0.06, d / 2 + 0.02, 0.002);
        break;
      }
      case 'lavaloucas-bancada': {
        B(g, w, h, d, m, 0, 0, 0, 0.02);
        B(g, w - 0.04, h - 0.1, d - 0.08, laca('#cfd3d7'), 0, 0.05, -0.03, 0.006);
        const pv = new THREE.Group(); pv.position.set(0, 0.04, d / 2);
        B(pv, w - 0.02, h - 0.12, 0.03, m, 0, 0, 0, 0.01);
        B(pv, w * 0.5, 0.02, 0.025, ix, 0, h - 0.2, 0.025, 0.006);
        parte(g, pv, { grupo: 'portas', r: [1.45, 0, 0] }); g.add(pv);
        B(g, w - 0.04, 0.05, 0.012, mat('tela'), 0, h - 0.07, d / 2 + 0.001, 0.003);
        for (let i = 0; i < 6; i++) { const p = cyl(g, 0.09, 0.09, 0.01, mat('ceramica'), -w * 0.3 + i * 0.05, 0.07, -0.03, 20); p.rotation.x = PI / 2 - 0.2; p.position.y = 0.16; }
        break;
      }
      case 'espresso': {
        B(g, w, h, d * 0.55, m, 0, 0, -d / 2 + d * 0.275, 0.02);
        B(g, w, 0.04, d, m, 0, 0, 0, 0.01);
        B(g, w, 0.08, d * 0.85, m, 0, h - 0.08, -d / 2 + d * 0.425, 0.015);
        cyl(g, 0.03, 0.03, 0.04, pr, -w * 0.15, h * 0.55, d * 0.25, 14);
        B(g, 0.02, 0.02, 0.12, pr, -w * 0.15, h * 0.52, d * 0.4, 0.006);
        cyl(g, 0.035, 0.028, 0.07, mat('ceramica'), -w * 0.15, 0.04, d * 0.22, 14);
        cyl(g, 0.006, 0.006, 0.1, ix, w * 0.3, h * 0.5, d * 0.25, 8);
        break;
      }
      case 'capsula': {
        B(g, w, h, d * 0.7, m, 0, 0, -d / 2 + d * 0.35, 0.03);
        B(g, w, 0.03, d, m, 0, 0, 0, 0.01);
        B(g, w * 0.9, 0.05, d * 0.3, m, 0, h - 0.06, d * 0.2, 0.015);
        cyl(g, 0.03, 0.025, 0.07, mat('ceramica'), 0, 0.03, d * 0.28, 12);
        break;
      }
      case 'chaleira': {
        cyl(g, w * 0.34, w * 0.36, 0.02, pr, 0, 0, 0, 20);
        cyl(g, w * 0.3, w * 0.34, h * 0.8, m, 0, 0.02, 0, 20);
        cyl(g, w * 0.26, w * 0.3, 0.03, m, 0, h * 0.82, 0, 20);
        const al = new THREE.Mesh(new THREE.TorusGeometry(h * 0.28, 0.012, 6, 16, PI), pr); al.position.set(-w * 0.32, h * 0.5, 0); al.rotation.z = PI / 2; g.add(al);
        const bico = cyl(g, 0.015, 0.025, 0.06, m, w * 0.36, h * 0.7, 0, 8); bico.rotation.z = -0.9;
        break;
      }
      case 'sanduicheira': {
        B(g, w, h * 0.5, d, m, 0, 0, 0, 0.03);
        const pv = new THREE.Group(); pv.position.set(0, h * 0.5, -d / 2);
        B(pv, w, h * 0.5, d, m, 0, 0, d / 2, 0.03);
        B(pv, 0.08, 0.02, 0.05, pr, 0, h * 0.2, d + 0.02, 0.006);
        parte(g, pv, { grupo: 'portas', r: [-1.2, 0, 0] }); g.add(pv);
        break;
      }
      case 'batedeira': {
        B(g, w * 0.9, 0.06, d, m, 0, 0, 0, 0.02);
        B(g, w * 0.25, h * 0.7, d * 0.5, m, -w * 0.3, 0.06, 0, 0.04);
        B(g, w * 0.8, h * 0.24, d * 0.6, m, 0.0, h * 0.76, 0, 0.06);
        cyl(g, d * 0.42, d * 0.3, h * 0.42, ix, w * 0.12, 0.06, 0, 20);
        break;
      }
      case 'processador': {
        cyl(g, w * 0.48, w * 0.5, h * 0.3, m, 0, 0, 0, 20);
        cyl(g, w * 0.42, w * 0.42, h * 0.55, mat('vidro'), 0, h * 0.3, 0, 18).castShadow = false;
        cyl(g, w * 0.44, w * 0.44, 0.03, m, 0, h * 0.85, 0, 18);
        cyl(g, 0.03, 0.03, h * 0.12, m, w * 0.2, h * 0.88, 0, 10);
        break;
      }
      case 'panelapressao': {
        cyl(g, w * 0.46, w * 0.44, h * 0.7, m, 0, 0, 0, 24);
        cyl(g, w * 0.48, w * 0.48, h * 0.25, pr, 0, h * 0.7, 0, 24);
        cyl(g, 0.02, 0.02, 0.04, ix, 0, h * 0.95, 0, 10);
        B(g, w * 0.3, h * 0.2, 0.01, mat('tela'), 0, h * 0.25, w * 0.46, 0.003);
        break;
      }
      case 'purificador': {
        B(g, w, h, d, m, 0, 0, 0, 0.04);
        B(g, w * 0.5, 0.04, 0.012, mat('tela'), 0, h * 0.78, d / 2 + 0.002, 0.004);
        B(g, w * 0.7, h * 0.3, d * 0.3, pr, 0, 0, d * 0.25, 0.02);
        cyl(g, 0.01, 0.01, 0.05, ix, 0, h * 0.45, d * 0.32, 8);
        break;
      }
      case 'lixeira-dupla': {
        for (const sx of [-1, 1]) {
          B(g, w / 2 - 0.01, h - 0.04, d, mat('metal', cor), sx * w / 4, 0, 0, 0.02);
          const pv = new THREE.Group(); pv.position.set(sx * w / 4, h - 0.04, -d / 2);
          B(pv, w / 2 - 0.01, 0.04, d, laca(sx < 0 ? '#3f5f6b' : '#7d8461'), 0, 0, d / 2, 0.012);
          parte(g, pv, { grupo: 'portas', r: [-1.4, 0, 0], de: sx > 0 ? 0.15 : 0 }); g.add(pv);
        }
        break;
      }
      default: B(g, w, h, d, m, 0, 0, 0, 0.01);
    }
  },

  // ------------------------------------------------------------ utensílios e organizadores
  csUtens(g, it, c) {
    const { w, d, h, cor } = it, k = c.cfg?.k;
    const m = c.paleta === 'metal' ? mat('metal', cor) : mad(cor), ix = inox();
    switch (k) {
      case 'temperos': {
        B(g, w, h, 0.015, m, 0, 0, -d / 2 + 0.0075, 0.003);
        for (const y of [0.02, h / 2 + 0.01]) {
          B(g, w, 0.015, d, m, 0, y, 0, 0.003); B(g, w, 0.04, 0.008, m, 0, y, d / 2 - 0.004, 0.002);
          for (let i = 0; i < Math.floor(w / 0.06); i++) { cyl(g, 0.022, 0.022, 0.1, mat('vidro'), -w / 2 + 0.04 + i * 0.06, y + 0.015, 0, 10).castShadow = false; cyl(g, 0.023, 0.023, 0.02, laca(['#b46a4c', '#d1a54a', '#7d8461'][i % 3]), -w / 2 + 0.04 + i * 0.06, y + 0.115, 0, 10); }
        }
        break;
      }
      case 'ganchos': {
        const b = cyl(g, 0.008, 0.008, w, m, 0, h - 0.02, 0, 8); b.rotation.z = PI / 2; b.position.y = h - 0.02;
        for (const sx of [-1, 1]) B(g, 0.02, 0.03, d, m, sx * (w / 2 - 0.01), h - 0.035, 0, 0.003);
        const ut = [['concha', 0.24], ['espatula', 0.26], ['escumadeira', 0.25], ['pegador', 0.22], ['caneca', 0.1]];
        ut.forEach(([tipo, l], i) => {
          const x = -w / 2 + 0.07 + i * ((w - 0.14) / (ut.length - 1));
          cyl(g, 0.004, 0.004, l, ix, x, h - 0.03 - l, 0, 6);
          if (tipo === 'caneca') cyl(g, 0.04, 0.035, 0.09, mat('ceramica'), x, h - 0.16, 0, 12);
          else B(g, 0.06, 0.05, 0.01, tipo === 'espatula' ? pretoM() : ix, x, h - 0.03 - l - 0.04, 0, 0.004);
        });
        break;
      }
      case 'facas': {
        B(g, w, 0.04, 0.02, m, 0, h - 0.12, -d / 2 + 0.01, 0.004);
        for (let i = 0; i < 5; i++) { const x = -w / 2 + 0.05 + i * ((w - 0.1) / 4); const lb = 0.07 + (i % 2) * 0.02; B(g, 0.022, 0.09, 0.018, pretoM(), x, h - 0.12 - 0.09, -d / 2 + 0.03, 0.004); B(g, 0.03, lb, 0.003, ix, x, h - 0.12, -d / 2 + 0.022, 0.001); }
        break;
      }
      case 'papel': {
        const r = cyl(g, 0.06, 0.06, w - 0.04, laca('#f4f4f4'), 0, 0, 0.01, 20); r.rotation.z = PI / 2; r.position.y = h / 2;
        for (const sx of [-1, 1]) B(g, 0.01, h, d, m, sx * (w / 2 - 0.005), 0, 0, 0.003);
        break;
      }
      case 'pegboard': {
        B(g, w, h, 0.012, m, 0, 0, -d / 2 + 0.006, 0.002);
        for (let i = 0; i < Math.floor(w / 0.05); i++) for (let j = 0; j < Math.floor(h / 0.05); j++) B(g, 0.008, 0.008, 0.002, laca('#2b2b2d'), -w / 2 + 0.03 + i * 0.05, 0.025 + j * 0.05, -d / 2 + 0.013, 0);
        B(g, w * 0.6, 0.015, 0.12, mad('#a5774b'), -w * 0.1, h * 0.55, -d / 2 + 0.06, 0.003);
        for (let i = 0; i < 3; i++) cyl(g, 0.035, 0.03, 0.09, laca(['#e8e3da', '#b46a4c', '#7d8461'][i]), -w * 0.3 + i * 0.1, h * 0.55 + 0.015, -d / 2 + 0.06, 12);
        for (let i = 0; i < 3; i++) { cyl(g, 0.004, 0.004, 0.2, ix, w * 0.1 + i * 0.07, h * 0.2, -d / 2 + 0.03, 6); }
        const pn = cyl(g, 0.09, 0.09, 0.02, ix, w * 0.32, h * 0.25, -d / 2 + 0.03, 20); pn.rotation.x = PI / 2;
        break;
      }
      case 'escorredor-parede': {
        B(g, w, 0.01, d, ix, 0, 0, 0, 0.003);
        for (let i = 0; i < 8; i++) for (const sz of [-1, 1]) cyl(g, 0.003, 0.003, h * 0.5, ix, -w / 2 + 0.05 + i * ((w - 0.1) / 7), 0.01, sz * d * 0.32, 6);
        for (const sx of [-1, 1]) B(g, 0.01, h, 0.01, ix, sx * (w / 2 - 0.005), 0, -d / 2 + 0.005, 0.002);
        for (let i = 0; i < 5; i++) { const p = cyl(g, 0.11, 0.11, 0.01, mat('ceramica'), -w / 4 + i * 0.04, 0.12, 0, 20); p.rotation.x = PI / 2 - 0.15; }
        break;
      }
      case 'prateleiras': {
        B(g, w, h, 0.015, m, 0, 0, -d / 2 + 0.0075, 0.003);
        for (const y of [0, h / 2]) {
          B(g, w, 0.02, d, m, 0, y, 0, 0.003);
          for (let i = 0; i < Math.floor(w / 0.11); i++) cyl(g, 0.045, 0.045, 0.15, mat('vidro'), -w / 2 + 0.06 + i * 0.11, y + 0.02, 0, 14).castShadow = false;
        }
        break;
      }
      case 'fruteira': {
        cyl(g, 0.01, 0.01, h, m, 0, 0, 0, 8);
        [0.12, 0.42, 0.72].forEach((y, i) => {
          const r = w / 2 - i * 0.04;
          const cesta = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.8, 0.08, 20, 1, true), m); cesta.position.y = y + 0.04; g.add(cesta);
          for (let k = 0; k < 5; k++) { const a = k * 1.25; const fr = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), laca(['#d1a54a', '#b46a4c', '#7d8461', '#e3c24a', '#c0392b'][k])); fr.position.set(Math.cos(a) * r * 0.5, y + 0.06, Math.sin(a) * r * 0.5); g.add(fr); }
        });
        break;
      }
      case 'fruteira-banc': {
        const cesta = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w * 0.3, h * 0.6, 24, 1, true), m); cesta.material.side = THREE.DoubleSide; cesta.position.y = h * 0.3; g.add(cesta);
        for (let k = 0; k < 6; k++) { const a = k * 1.05; const fr = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), laca(['#d1a54a', '#b46a4c', '#7d8461', '#e3c24a', '#c0392b', '#7d8461'][k])); fr.position.set(Math.cos(a) * w * 0.22, h * 0.6, Math.sin(a) * w * 0.22); g.add(fr); }
        break;
      }
      case 'cepo': {
        B(g, w * 0.55, 0.025, d * 0.95, m, w * 0.2, 0, 0, 0.004);
        const tb = B(g, w * 0.5, h * 0.9, 0.025, m, w * 0.2, 0.025, -d / 2 + 0.02, 0.006); tb.rotation.x = -0.15;
        const cp = B(g, w * 0.3, h * 0.6, d * 0.6, m, -w * 0.3, 0, 0, 0.01); cp.rotation.x = -0.25;
        for (let i = 0; i < 4; i++) B(g, 0.02, 0.1, 0.02, pretoM(), -w * 0.36 + i * 0.03, h * 0.55, -0.05, 0.004);
        break;
      }
      case 'potes': {
        for (let i = 0; i < 4; i++) { const hh = h * (0.6 + (i % 2) * 0.4); B(g, w / 4 - 0.01, hh, d, mat('vidro'), -w / 2 + w / 8 + (i * w) / 4, 0, 0, 0.01).castShadow = false; B(g, w / 4 - 0.01, 0.02, d, mad('#c9a77c'), -w / 2 + w / 8 + (i * w) / 4, hh, 0, 0.004); B(g, w / 4 - 0.03, hh * 0.6, d - 0.02, laca(['#e8e3da', '#d1a54a', '#6e4a31', '#f4f4f4'][i]), -w / 2 + w / 8 + (i * w) / 4, 0.01, 0, 0.008); }
        break;
      }
      case 'canecas': {
        cyl(g, w * 0.45, w * 0.45, 0.015, m, 0, 0, 0, 16); cyl(g, 0.008, 0.008, h, m, 0, 0, 0, 8);
        for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2; cyl(g, 0.035, 0.03, 0.08, laca(['#e8e3da', '#3f5f6b', '#b46a4c', '#d1a54a'][i]), Math.cos(a) * 0.06, h * 0.35 + i * 0.05, Math.sin(a) * 0.06, 12); }
        break;
      }
      case 'adega-parede': {
        for (const sx of [-1, 1]) B(g, 0.02, h, d, m, sx * (w / 2 - 0.01), 0, 0, 0.003);
        for (let j = 0; j < 3; j++) { B(g, w, 0.015, d, m, 0, j * (h / 3), 0, 0.002); for (let i = 0; i < 3; i++) { const b = cyl(g, 0.035, 0.035, d * 0.9, laca(i % 2 ? '#3a1d24' : '#2f5530'), -w / 3 + i * (w / 3), 0, 0, 10); b.rotation.x = PI / 2; b.position.y = j * (h / 3) + 0.05; } }
        break;
      }
      case 'escadinha': {
        const ix2 = mat('metal', cor);
        for (const sx of [-1, 1]) { const a = B(g, 0.025, h, 0.025, ix2, sx * (w / 2 - 0.02), 0, -d / 2 + 0.1, 0.004); a.rotation.x = 0.2; const b = B(g, 0.025, h, 0.025, ix2, sx * (w / 2 - 0.02), 0, d / 2 - 0.1, 0.004); b.rotation.x = -0.2; }
        B(g, w - 0.04, 0.025, 0.2, laca('#2b2b2d'), 0, h * 0.45, 0.08, 0.004);
        B(g, w - 0.04, 0.025, 0.24, laca('#2b2b2d'), 0, h - 0.025, -0.02, 0.004);
        break;
      }
      case 'banqueta-dobravel': {
        B(g, w, 0.025, d, m, 0, h - 0.025, 0, 0.006);
        for (const sx of [-1, 1]) { const p = B(g, 0.03, h - 0.03, 0.03, m, sx * 0.08, 0, 0, 0.004); p.rotation.z = sx * 0.35; }
        break;
      }
      case 'chaves': {
        B(g, w, h, 0.02, m, 0, 0, -d / 2 + 0.01, 0.004);
        B(g, w, 0.02, d, m, 0, h - 0.02, 0, 0.003);
        B(g, w - 0.06, 0.1, 0.03, m, 0, h * 0.4, -d / 2 + 0.035, 0.003);
        for (let i = 0; i < 4; i++) B(g, 0.008, 0.03, 0.02, mat('metal', '#2b2b2b'), -w / 2 + 0.06 + i * 0.07, 0.04, -d / 2 + 0.03, 0.002);
        break;
      }
      case 'cabideiro': {
        B(g, w, h, 0.02, m, 0, 0, -d / 2 + 0.01, 0.004);
        for (let i = 0; i < 5; i++) { const x = -w / 2 + 0.08 + i * ((w - 0.16) / 4); cyl(g, 0.012, 0.012, d - 0.02, m, x, h / 2, 0, 8).rotation.x = PI / 2; }
        B(g, 0.3, 0.5, 0.06, mat('tecido', '#3f5f6b'), -w / 2 + 0.08, -0.5, 0.02, 0.03);
        break;
      }
      case 'cabideiro-piso': {
        cyl(g, w * 0.3, w * 0.32, 0.03, m, 0, 0, 0, 20); cyl(g, 0.015, 0.015, h, m, 0, 0, 0, 10);
        for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2; const r = cyl(g, 0.008, 0.008, 0.16, m, Math.cos(a) * 0.05, h - 0.2, Math.sin(a) * 0.05, 6); r.rotation.z = Math.cos(a) * 0.9; r.rotation.x = -Math.sin(a) * 0.9; }
        B(g, 0.3, 0.6, 0.08, mat('tecido', '#7d8461'), 0.08, h - 0.8, 0.05, 0.03);
        break;
      }
      default: B(g, w, h, d, m, 0, 0, 0, 0.01);
    }
  },

  // ------------------------------------------------------------ iluminação
  csLuzArco(g, it) {
    const { w, h, cor } = it, m = mat('metal', cor);
    B(g, 0.3, 0.06, 0.3, mat('laca', '#e8e3da'), -w / 2 + 0.15, 0, 0, 0.02);
    const curva = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-w / 2 + 0.15, 0.06, 0), new THREE.Vector3(-w / 2 + 0.15, h + 0.35, 0), new THREE.Vector3(w / 2 - 0.18, h - 0.05, 0));
    add(g, new THREE.TubeGeometry(curva, 32, 0.01, 6), m, 0, 0, 0);
    const cup = cyl(g, 0.18, 0.09, 0.18, m, w / 2 - 0.18, h - 0.25, 0, 24); void cup;
    cyl(g, 0.16, 0.16, 0.01, lampMat(g), w / 2 - 0.18, h - 0.26, 0, 20).castShadow = false;
  },
  csLuzTripe(g, it) {
    const { w, h, cor } = it, m = mad(cor);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; const p = cyl(g, 0.012, 0.01, h - 0.3, m, Math.cos(a) * w * 0.28, 0, Math.sin(a) * w * 0.28, 8); p.rotation.z = Math.cos(a) * 0.2; p.rotation.x = -Math.sin(a) * 0.2; p.position.x *= 0.6; p.position.z *= 0.6; }
    cyl(g, w * 0.45, w * 0.5, 0.32, lampMat(g, '#f4eee2'), 0, h - 0.32, 0, 24).castShadow = false;
  },
  csPendenteLinear(g, it) {
    const { w, d, h, cor } = it, m = mat('metal', cor);
    for (const sx of [-1, 1]) cyl(g, 0.002, 0.002, h - 0.06, m, sx * (w / 2 - 0.08), 0.06, 0, 4);
    B(g, w, 0.05, d, m, 0, 0.01, 0, 0.008);
    B(g, w - 0.02, 0.006, d - 0.02, lampMat(g), 0, 0.006, 0, 0.002).castShadow = false;
  },
  csPendentePalha(g, it) {
    const { w, h, cor } = it;
    cyl(g, 0.002, 0.002, h - 0.3, mat('metal', '#2b2b2b'), 0, 0.3, 0, 4);
    const m = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.95, side: THREE.DoubleSide });
    const c = new THREE.Mesh(new THREE.SphereGeometry(w / 2, 24, 12, 0, PI * 2, 0, PI / 2), m); c.scale.y = 0.65; c.position.y = 0.04; c.castShadow = true; g.add(c);
    cyl(g, 0.05, 0.05, 0.05, lampMat(g), 0, 0.06, 0, 12).castShadow = false;
  },
  csFitaLed(g, it) {
    const { w, d, h } = it;
    B(g, w, h, d, mat('metal', '#d0d0d0'), 0, 0, 0, 0.002);
    B(g, w - 0.01, 0.004, d * 0.6, lampMat(g, '#fff6e0'), 0, -0.002, 0, 0.001).castShadow = false;
  },

  // ------------------------------------------------------------ decoração
  csPersiana(g, it, c) {
    const { w, d, h, cor } = it, k = c.cfg?.k, f = new THREE.MeshStandardMaterial({ color: cor, roughness: 1, transparent: true, opacity: 0.94, side: THREE.DoubleSide });
    B(g, w + 0.04, 0.07, d, laca('#e9e9e9'), 0, h - 0.07, 0, 0.01);
    if (k === 'romana') {
      const n = 4, gh = (h - 0.07) / n;
      for (let i = 0; i < n; i++) { const p = B(g, w, gh, 0.006, f, 0, h - 0.07 - gh * (i + 1), d / 2 - 0.02 - (i % 2) * 0.012, 0.002); p.castShadow = false; B(g, w, 0.008, 0.012, f, 0, h - 0.07 - gh * (i + 1), d / 2 - 0.02, 0.003); }
      return;
    }
    B(g, w, h - 0.07, 0.004, f, 0, 0.03, 0, 0).castShadow = false;
    B(g, w, 0.03, 0.02, laca('#e9e9e9'), 0, 0, 0, 0.004);
    cyl(g, 0.004, 0.004, h * 0.6, mat('metal', '#cfcfcf'), w / 2 - 0.04, h * 0.3, 0.02, 4);
  },
  csAlmofadas(g, it) {
    const { w, d, h, cor, cor2 } = it;
    const cs = [cor, cor2 || '#7d8461', '#e8e3da'];
    for (let i = 0; i < 3; i++) almofada(g, w / 3 - 0.02, h - (i === 1 ? 0 : 0.04), d * 0.7, mat('tecido', cs[i]), -w / 3 + i * (w / 3), 0, 0, -0.2);
  },
  csManta(g, it) {
    const { w, d, h, cor } = it, f = mat('tecido', cor);
    B(g, w, 0.02, d, f, 0, h - 0.02, 0, 0.006);
    B(g, 0.02, h, d, f, w / 2 - 0.01, 0, 0, 0.006);
    for (let i = 0; i < 8; i++) B(g, 0.004, 0.04, 0.004, f, w / 2 + 0.002, -0.04, -d / 2 + 0.05 + i * (d - 0.1) / 7, 0);
  },
  csPlanta(g, it, c) {
    const { w, d, h, cor } = it, k = c.cfg?.k;
    const vaso = (r, hv, x = 0, z = 0, y = 0, cr = cor) => { cyl(g, r, r * 0.78, hv, laca(cr), x, y, z, 24); cyl(g, r * 0.92, r * 0.92, 0.01, mat('default', '#3b2d22'), x, y + hv - 0.015, z, 20); return y + hv; };
    const folha = (x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, cv = verdes[0]) => {
      const f = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), mat('folha', cv)); f.scale.set(sx, sy, sz); f.position.set(x, y, z); f.rotation.set(rx, ry, rz); f.castShadow = true; g.add(f); return f;
    };
    switch (k) {
      case 'costela': {
        const yv = vaso(w * 0.28, 0.35);
        for (let i = 0; i < 11; i++) {
          const a = i * 2.4, rr = w * (0.15 + 0.25 * ((i * 7) % 5) / 5), y = yv + (h - yv) * (0.3 + 0.6 * ((i * 3) % 7) / 7);
          cyl(g, 0.006, 0.006, y - yv, mat('folha', '#4a6b3a'), Math.cos(a) * rr * 0.5, yv, Math.sin(a) * rr * 0.5, 4);
          folha(Math.cos(a) * rr, y, Math.sin(a) * rr, 0.16, 0.012, 0.13, 0.3 * Math.sin(a), a, 0.3 * Math.cos(a), verdes[i % 3]);
        }
        break;
      }
      case 'espada': {
        const yv = vaso(w * 0.4, 0.28);
        for (let i = 0; i < 9; i++) { const a = i * 2.4, rr = w * 0.15 * (i % 3) / 2; const hh = (h - yv) * (0.6 + 0.4 * ((i * 5) % 4) / 4); const f = folha(Math.cos(a) * rr, yv + hh / 2, Math.sin(a) * rr, 0.035, hh / 2, 0.008, 0.08 * Math.sin(a), a, 0.08 * Math.cos(a), i % 2 ? '#3d5e34' : '#5d7a3c'); void f; }
        break;
      }
      case 'ficus': {
        const yv = vaso(w * 0.3, 0.4);
        cyl(g, 0.02, 0.025, h - yv - 0.3, mad('#6e4a31'), 0, yv, 0, 8);
        for (let i = 0; i < 22; i++) { const t = i / 22, a = i * 2.4, rr = w * 0.3 * Math.sin(PI * (0.2 + 0.8 * t)); folha(Math.cos(a) * rr, yv + 0.3 + (h - yv - 0.4) * t, Math.sin(a) * rr, 0.09, 0.012, 0.13, 0.4, a, 0.3, verdes[i % 4]); }
        break;
      }
      case 'rafis': {
        const yv = vaso(w * 0.32, 0.38);
        for (let s = 0; s < 4; s++) {
          const x = Math.cos(s * 1.6) * 0.07, z = Math.sin(s * 1.6) * 0.07, ht = (h - yv) * (0.55 + s * 0.12);
          cyl(g, 0.012, 0.014, ht, mad('#5e4a35'), x, yv, z, 6);
          for (let i = 0; i < 6; i++) { const a = i * 1.05 + s; folha(x + Math.cos(a) * 0.12, yv + ht, z + Math.sin(a) * 0.12, 0.13, 0.01, 0.04, 0, a, -0.4, verdes[(i + s) % 4]); }
        }
        break;
      }
      case 'suspensa': case 'pendente': {
        const susp = k === 'suspensa';
        const hv = 0.16, yv0 = susp ? h * 0.25 : 0;
        if (susp) for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; const c2 = cyl(g, 0.002, 0.002, h - yv0 - hv, mat('tecido', '#d8c69a'), Math.cos(a) * 0.06, yv0 + hv, Math.sin(a) * 0.06, 4); c2.rotation.z = -Math.cos(a) * 0.1; }
        const yv = vaso(0.1, hv, 0, 0, yv0);
        for (let i = 0; i < 14; i++) { const a = i * 2.4, l = (susp ? yv : 0.35 + yv) * (0.4 + 0.6 * ((i * 3) % 5) / 5); const x = Math.cos(a) * 0.11, z = Math.sin(a) * 0.11; cyl(g, 0.003, 0.003, l, mat('folha', '#4a6b3a'), x, Math.max(0, yv - l), z, 4); for (let j = 0; j < 4; j++) folha(x * 1.1, yv - (l * j) / 4, z * 1.1, 0.03, 0.008, 0.025, 0.5, a, 0, verdes[(i + j) % 5]); }
        break;
      }
      case 'vertical': {
        B(g, w, h, 0.03, laca(cor), 0, 0, -d / 2 + 0.015, 0.004);
        for (let i = 0; i < 40; i++) { const x = -w / 2 + 0.05 + ((i * 37) % 100) / 100 * (w - 0.1), y = 0.05 + ((i * 53) % 100) / 100 * (h - 0.1); folha(x, y, -d / 2 + 0.06 + (i % 3) * 0.02, 0.07, 0.05, 0.04, 0, 0, 0, verdes[i % 5]); }
        break;
      }
      case 'suculentas': {
        for (let i = 0; i < 3; i++) { const x = -w / 3 + i * (w / 3); vaso(0.045, 0.07, x, 0, 0, ['#f1efea', '#b46a4c', '#2f2e2c'][i]); for (let j = 0; j < 7; j++) { const a = j * 0.9; folha(x + Math.cos(a) * 0.02, 0.08, Math.sin(a) * 0.02, 0.016, 0.025, 0.01, 0.6 * Math.sin(a), 0, 0.6 * Math.cos(a), '#7aa07a'); } }
        break;
      }
      case 'horta': {
        B(g, w, 0.08, d, mad('#a5774b'), 0, 0, 0, 0.006);
        for (let i = 0; i < 3; i++) { const x = -w / 3 + i * (w / 3); vaso(0.06, 0.12, x, 0, 0.08); for (let j = 0; j < 8; j++) { const a = j * 0.8; folha(x + Math.cos(a) * 0.03, 0.22 + (j % 3) * 0.02, Math.sin(a) * 0.03, 0.02, 0.012, 0.03, 0.4, a, 0, verdes[(i + j) % 5]); } }
        break;
      }
      default: vaso(w * 0.3, h * 0.3);
    }
  },
  csGaleria(g, it, c) {
    const { w, d, h, cor } = it, cfg = c.cfg || {}, n = cfg.n || 6;
    const pal = ['#d1a54a', '#7d8461', '#b46a4c', '#3f5f6b', '#e8e3da', '#6e4a31'];
    if (cfg.apoiado) {
      B(g, w, 0.025, d, mad(cor), 0, 0, 0, 0.004);
      for (let i = 0; i < n; i++) { const qw = [0.42, 0.3, 0.24][i % 3], qh = [0.5, 0.38, 0.3][i % 3]; const x = -w / 2 + 0.25 + i * (w - 0.4) / Math.max(1, n - 1); const q = new THREE.Group(); q.position.set(x, 0.025, -d / 2 + 0.03); q.rotation.x = -0.08; B(q, qw, qh, 0.02, laca('#2b2723'), 0, 0, 0, 0.003); add(q, new THREE.PlaneGeometry(qw - 0.04, qh - 0.04), mat('quadro', pal[i % 6]), 0, qh / 2, 0.011); g.add(q); }
      return;
    }
    const lay = n === 2 ? [[-0.25, 0, 0.42, 1], [0.25, 0, 0.42, 1]] : [[-0.34, 0.28, 0.3, 0.42], [-0.34, -0.25, 0.3, 0.46], [0, 0.18, 0.34, 0.6], [0, -0.36, 0.34, 0.26], [0.34, 0.3, 0.3, 0.38], [0.34, -0.18, 0.3, 0.6]];
    lay.slice(0, n).forEach(([fx, fy, fw, fh], i) => {
      const qw = fw * w * (n === 2 ? 1 : 0.95), qh = fh * h * (n === 2 ? 1 : 0.95);
      const x = fx * w, y = h / 2 + fy * h - qh / 2;
      B(g, qw, qh, d, laca(i % 2 ? '#2b2723' : '#c9a77c'), x, y, 0, 0.003);
      add(g, new THREE.PlaneGeometry(qw - 0.05, qh - 0.05), mat('quadro', pal[i % 6]), x, y + qh / 2, d / 2 + 0.001);
    });
  },
  csEspelho(g, it) {
    const { w, d, h, cor } = it;
    const s = new THREE.Shape();
    const pts = 28;
    for (let i = 0; i <= pts; i++) { const a = (i / pts) * PI * 2; const rr = 1 + 0.08 * Math.sin(a * 3) + 0.05 * Math.cos(a * 2); const x = Math.cos(a) * rr * w / 2.2, y = Math.sin(a) * rr * h / 2.2 + h / 2; if (i === 0) s.moveTo(x, y); else s.lineTo(x, y); }
    const e = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d * 0.5, bevelEnabled: false }), mat('espelho')); e.position.z = -d / 2 + d * 0.3; g.add(e);
    const b = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d * 0.3, bevelEnabled: false }), mad(cor)); b.scale.set(1.05, 1.04, 1); b.position.set(0, -h * 0.02, -d / 2); g.add(b);
  },
  csDecoMesa(g, it, c) {
    const { w, d, h, cor } = it, k = c.cfg?.k;
    if (k === 'livros') {
      const cs = ['#3f5f6b', '#e8e3da', '#b46a4c'];
      for (let i = 0; i < 3; i++) B(g, w * 0.55, 0.035, d * 0.9 - i * 0.02, laca(cs[i]), -w * 0.18, i * 0.035, 0, 0.003);
      const pts = [[0, 0], [0.04, 0], [0.06, 0.05], [0.05, 0.09], [0.025, 0.11], [0.03, h * 0.55]].map(([x, y]) => new THREE.Vector2(x, y));
      add(g, new THREE.LatheGeometry(pts, 20), new THREE.MeshStandardMaterial({ color: cor, roughness: 0.4, side: THREE.DoubleSide }), w * 0.32, 0, 0);
      cyl(g, 0.003, 0.003, h * 0.42, mat('folha', '#6b7a48'), w * 0.32, h * 0.55, 0, 4);
      return;
    }
    if (k === 'velas') {
      B(g, w, 0.02, d, mat('metal', cor), 0, 0, 0, 0.006);
      for (let i = 0; i < 3; i++) cyl(g, 0.035, 0.035, 0.06 + i * 0.025, laca('#f4efe4'), -w / 3 + i * (w / 3), 0.02, 0, 16);
      return;
    }
    const pts = [[0, 0], [w * 0.4, 0], [w * 0.25, h * 0.3], [w * 0.45, h * 0.6], [w * 0.15, h * 0.85], [0, h]].map(([x, y]) => new THREE.Vector2(x, y));
    add(g, new THREE.LatheGeometry(pts, 24), new THREE.MeshStandardMaterial({ color: cor, roughness: 0.6, side: THREE.DoubleSide }), 0, 0, 0);
  },
};

// tronco de pirâmide de base w × d (cilindro de 4 lados girado 45° e achatado na profundidade)
function piramide(g, rt, rb, hh, m, y0, w, d) {
  const s = new THREE.Group(); s.position.y = y0 + hh / 2; s.scale.z = d / w; g.add(s);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, hh, 4, 1), m); p.rotation.y = PI / 4; p.castShadow = true; s.add(p);
}
function MAD2(cor) { return mad(cor || '#f1efea'); }
function pretoM() { return laca('#1c1c1e'); }

// Modelos que oferecem "Portas e gavetas abertas" e "Cadeiras puxadas" no inspetor (o 3D confirma pelas peças).
export const MODELOS_USO_COZSALA = Object.keys(cozsala3d);
