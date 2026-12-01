// Acabamento dos móveis no 3D: material escolhido (madeira, pedra, metal, tecido...), puxadores, frentes de portas e
// gavetas, mecanismo das gavetas e tampa de baú.
// buildFurniture abre um "contexto de ferragem" com as escolhas do móvel; os construtores chamam puxador() e frente()
// e recebem a peça certa sem conhecer o catálogo. Depois, aplicarMateriais() troca o material de todas as malhas
// que usam a cor principal (ou secundária) do móvel pelo material escolhido.
import { THREE, mat, B, add, cyl } from './helpers3d.js';
import { DESENHOS } from '../tex/draw.js';
import { materialPorId, ferragemPorId, mecanismoPorId, tampoPorId } from '../data/materiais.js';

// ---------------------------------------------------------------- contexto de construção
export const ferr = { pux: null, cor: null, frente: null, gav: null, gavInt: null, tampa: null, rec: null };
export function abrirContexto(it) {
  ferr.pux = it?.pux || null; ferr.cor = it?.puxCor || null; ferr.frente = it?.frente || null;
  ferr.gav = it?.gav || null; ferr.gavInt = it?.gavInt || null; ferr.tampa = it?.tampa || null;
  ferr.rec = {};
}
export function fecharContexto() {
  const r = ferr.rec || {};
  ferr.pux = ferr.cor = ferr.frente = ferr.gav = ferr.gavInt = ferr.tampa = null; ferr.rec = null;
  return r;
}
const marcar = (k) => { if (ferr.rec) ferr.rec[k] = true; };

// ---------------------------------------------------------------- texturas e materiais
const texCache = new Map();
function texMaterial(def) {
  if (texCache.has(def.id)) return texCache.get(def.id);
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  const args = { ...(def.tex.args || {}) };
  if (def.tinge && def.tex.draw !== 'canelado') { args.cor = '#ffffff'; args.base = '#ffffff'; }
  (DESENHOS[def.tex.draw] || DESENHOS.cimento)(g, 512, args);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  texCache.set(def.id, t);
  return t;
}
const matCache = new Map();
export function materialDe(def, cor) {
  const key = def.id + (def.tinge ? '|' + cor : '');
  if (matCache.has(key)) return matCache.get(key);
  const base = def.tinge ? (cor || def.cor) : (def.tex ? '#ffffff' : def.cor);
  const fis = def.clear || def.sheen || def.opac;
  const p = { color: new THREE.Color(base), roughness: def.rough ?? 0.5, metalness: def.metal ?? 0 };
  if (def.tex) p.map = texMaterial(def);
  if (def.opac) { p.transparent = true; p.opacity = def.opac; p.depthWrite = false; }
  const m = fis ? new THREE.MeshPhysicalMaterial({ ...p, clearcoat: def.clear || 0, clearcoatRoughness: 0.08, sheen: def.sheen || 0, sheenRoughness: 0.5, sheenColor: new THREE.Color(base).offsetHSL(0, 0, 0.12) }) : new THREE.MeshStandardMaterial(p);
  m.userData.acab = def.id;
  matCache.set(key, m);
  return m;
}

// Coordenadas de textura em metros, projetadas pela face (caixa): a textura mantém a escala em móveis grandes e pequenos.
const uvCache = new WeakMap();
export function uvMetrico(geo, tile) {
  let porTile = uvCache.get(geo);
  if (!porTile) { porTile = new Map(); uvCache.set(geo, porTile); }
  if (porTile.has(tile)) return porTile.get(tile);
  const ng = geo.clone();
  const pos = ng.attributes.position, nor = ng.attributes.normal;
  if (!pos || !nor) { porTile.set(tile, geo); return geo; }
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = pos.getX(i); v = pos.getZ(i); } else if (ax >= az) { u = pos.getZ(i); v = pos.getY(i); } else { u = pos.getX(i); v = pos.getY(i); }
    uv[i * 2] = u / tile + 0.5; uv[i * 2 + 1] = v / tile + 0.5;
  }
  ng.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  porTile.set(tile, ng);
  return ng;
}

const hex = (c) => String(c || '').toLowerCase();
function trocavel(m) {
  if (!m || Array.isArray(m) || !m.color) return false;
  if (m.userData?.acab || m.userData?.ferragem) return false;
  if (m.emissive && m.emissiveIntensity > 0 && (m.emissive.r + m.emissive.g + m.emissive.b) > 0) return false;
  if (m.transparent && m.opacity < 0.9) return false;
  if (m.map && !['madeira', 'tecido'].includes(m.userData?.k)) return false;
  return true;
}
// Troca, nas malhas do móvel, o material das cores principal e secundária pelo material escolhido.
export function aplicarMateriais(g, it) {
  const alvos = [];
  if (it.mat && materialPorId[it.mat] && it.cor) alvos.push([hex(it.cor), materialPorId[it.mat]]);
  if (it.mat2 && materialPorId[it.mat2] && it.cor2) alvos.push([hex(it.cor2), materialPorId[it.mat2]]);
  if (!alvos.length) return;
  g.traverse((o) => {
    if (!o.isMesh || !trocavel(o.material)) return;
    const h = '#' + o.material.color.getHexString();
    const a = alvos.find(([c]) => c === h); if (!a) return;
    const def = a[1];
    o.material = materialDe(def, a[0]);
    if (def.tex) o.geometry = uvMetrico(o.geometry, def.tile || 0.6);
  });
}

// Material de tampo pelo id do catálogo de tampos (os ids antigos ficam com quem chama)
export function matTampoMaterial(id) {
  const t = tampoPorId[id];
  if (!t?.mat || !materialPorId[t.mat]) return null;
  return materialDe(materialPorId[t.mat]);
}

// ---------------------------------------------------------------- ferragem
const ferMatCache = new Map();
function matFerragem(corId, corPadrao) {
  const f = ferragemPorId[corId];
  const key = f ? f.id : 'hex' + (corPadrao || '#b9bcc0');
  if (ferMatCache.has(key)) return ferMatCache.get(key);
  let m;
  if (f?.madeira) m = mat('madeira', f.cor);
  else if (f) m = new THREE.MeshStandardMaterial({ color: f.cor, roughness: f.rough, metalness: f.metal, ...(f.opac ? { transparent: true, opacity: f.opac } : {}) });
  else m = new THREE.MeshStandardMaterial({ color: corPadrao || '#b9bcc0', roughness: 0.32, metalness: 0.75 });
  m.userData.ferragem = true;
  ferMatCache.set(key, m);
  return m;
}
const matEscuro = () => { const m = mat('laca', '#2b2b2d'); return m; };

// Desenha o puxador.
// o.dir: 'v' (vertical) ou 'h'; (o.x, o.y): centro do puxador no grupo; o.z: face da frente;
// o.len: comprimento sugerido; o.fr: { cx, cy, w, h } retângulo da frente; o.borda: 'x+', 'x-', 'y+' ou 'y-' (lado de pegar).
// o.padrao: estilo quando o morador não escolheu ('barra', 'cava' ou 'nenhum'); o.cor: cor padrão (hex).
export function puxador(pv, o) {
  const estilo = ferr.pux || o.padrao || 'barra';
  marcar('pux');
  if (estilo === 'nenhum' || estilo === 'toque') return null;
  if (ferr.gav && mecanismoPorId[ferr.gav]?.semPux && o.gaveta && !ferr.pux) return null;
  const m = matFerragem(ferr.cor, o.cor);
  const { dir = 'h', x = 0, y = 0, z = 0, fr } = o;
  const len = o.len || 0.16;
  const V = dir === 'v';
  const cxFr = fr?.cx ?? x, cyFr = fr?.cy ?? y, wFr = fr?.w ?? (V ? 0.4 : len * 2), hFr = fr?.h ?? (V ? len * 2 : 0.2);
  const borda = o.borda || (V ? (x >= cxFr ? 'x+' : 'x-') : 'y+');
  const ex = borda === 'x+' ? cxFr + wFr / 2 : borda === 'x-' ? cxFr - wFr / 2 : null;
  const ey = borda === 'y+' ? cyFr + hFr / 2 : borda === 'y-' ? cyFr - hFr / 2 : null;
  const z0 = z; // face frontal
  switch (estilo) {
    case 'barra': {
      if (V) return B(pv, 0.012, len, 0.018, m, x, y - len / 2, z0 + 0.008, 0.004);
      return B(pv, len, 0.012, 0.018, m, x, y - 0.006, z0 + 0.008, 0.004);
    }
    case 'longo': {
      const L = V ? Math.max(len, hFr * 0.82) : Math.max(len, wFr * 0.82);
      const yy = V ? cyFr : y;
      if (V) { B(pv, 0.014, L, 0.02, m, x, yy - L / 2, z0 + 0.012, 0.005); for (const s of [-1, 1]) B(pv, 0.01, 0.012, 0.016, m, x, yy + s * (L / 2 - 0.04), z0 + 0.003, 0.002); return null; }
      B(pv, L, 0.014, 0.02, m, cxFr, y - 0.007, z0 + 0.012, 0.005); for (const s of [-1, 1]) B(pv, 0.012, 0.01, 0.016, m, cxFr + s * (L / 2 - 0.04), y - 0.005, z0 + 0.003, 0.002);
      return null;
    }
    case 'tubo': {
      const t = cyl(pv, 0.0065, 0.0065, len, m, 0, 0, 0, 12);
      if (V) t.position.set(x, y, z0 + 0.026); else { t.rotation.z = Math.PI / 2; t.position.set(x, y, z0 + 0.026); }
      for (const s of [-1, 1]) {
        const p = cyl(pv, 0.004, 0.004, 0.026, m, 0, 0, 0, 8); p.rotation.x = Math.PI / 2;
        p.position.set(V ? x : x + s * (len / 2 - 0.012), V ? y + s * (len / 2 - 0.012) : y, z0 + 0.013);
      }
      return t;
    }
    case 'perfil': {
      if (V && ex != null) return B(pv, 0.016, hFr, 0.024, m, ex - Math.sign(ex - cxFr) * 0.008, cyFr - hFr / 2, z0 + 0.004, 0.002);
      const yy = ey ?? (cyFr + hFr / 2);
      return B(pv, wFr, 0.016, 0.024, m, cxFr, yy - Math.sign(yy - cyFr || 1) * 0.008 - 0.008, z0 + 0.004, 0.002);
    }
    case 'cava': {
      const esc = matEscuro();
      if (V && ex != null) return B(pv, 0.014, hFr - 0.04, 0.006, esc, ex - Math.sign(ex - cxFr) * 0.02, cyFr - (hFr - 0.04) / 2, z0 + 0.0005, 0);
      const yy = ey ?? (cyFr + hFr / 2);
      return B(pv, wFr - 0.04, 0.014, 0.006, esc, cxFr, yy - Math.sign(yy - cyFr || 1) * 0.02 - 0.007, z0 + 0.0005, 0);
    }
    case 'gola': {
      if (V && ex != null) { B(pv, 0.03, hFr, 0.03, m, ex - Math.sign(ex - cxFr) * 0.002, cyFr - hFr / 2, z0 - 0.012, 0.002); return null; }
      const yy = ey ?? (cyFr + hFr / 2);
      B(pv, wFr, 0.028, 0.03, m, cxFr, yy - 0.012, z0 - 0.014, 0.002);
      B(pv, wFr - 0.004, 0.012, 0.02, matEscuro(), cxFr, yy - 0.004, z0 - 0.006, 0);
      return null;
    }
    case 'borda': {
      if (V && ex != null) return B(pv, 0.02, Math.min(0.2, hFr * 0.5), 0.03, m, ex - Math.sign(ex - cxFr) * 0.01, y - Math.min(0.2, hFr * 0.5), z0 - 0.004, 0.003);
      const yy = ey ?? (cyFr + hFr / 2), L = Math.min(0.22, wFr * 0.5);
      B(pv, L, 0.02, 0.03, m, x, yy - 0.012, z0 - 0.002, 0.003);
      return B(pv, L, 0.006, 0.02, m, x, yy + 0.006, z0 + 0.012, 0.002);
    }
    case 'botao': {
      cyl(pv, 0.006, 0.008, 0.02, m, 0, 0, 0, 10).rotation.x = Math.PI / 2;
      const k = new THREE.Mesh(new THREE.SphereGeometry(0.016, 16, 12), m); k.scale.z = 0.8; k.castShadow = true;
      const ky = V ? y : y;
      pv.children[pv.children.length - 1].position.set(x, ky, z0 + 0.01);
      k.position.set(x, ky, z0 + 0.026); pv.add(k);
      return k;
    }
    case 'concha': {
      const L = Math.min(0.1, len), plano = V ? [0.04, L] : [L, 0.04];
      B(pv, plano[0], plano[1], 0.008, m, x, y - (V ? L / 2 : 0.02), z0 + 0.004, 0.003);
      const fundo = B(pv, V ? 0.022 : L - 0.02, V ? L - 0.02 : 0.022, 0.002, matEscuro(), x, y - (V ? L / 2 : 0.02) - (V ? 0 : 0) , z0 + 0.0085, 0);
      fundo.castShadow = false;
      return fundo;
    }
    case 'alca': {
      const L = Math.min(0.13, Math.max(0.08, len));
      const a = arco(pv, m, L, 0.005, V, 0.55, x, y, z0 + 0.003);
      for (const s of [-1, 1]) { const p = cyl(pv, 0.008, 0.008, 0.006, m, 0, 0, 0, 10); p.rotation.x = Math.PI / 2; p.position.set(V ? x : x + s * L / 2, V ? y + s * L / 2 : y, z0 + 0.003); }
      return a;
    }
    case 'couro': {
      const corCouro = ferr.cor?.startsWith('couro') ? m : matFerragem('couro-caramelo');
      const L = Math.min(0.14, Math.max(0.09, len));
      const a = arco(pv, corCouro, L, 0.011, V, 0.35, x, y, z0 + 0.003);
      const parafuso = matFerragem(ferr.cor?.startsWith('couro') ? 'latao' : ferr.cor, '#8f7442');
      for (const s of [-1, 1]) { const p = cyl(pv, 0.006, 0.006, 0.006, parafuso, 0, 0, 0, 10); p.rotation.x = Math.PI / 2; p.position.set(V ? x : x + s * L / 2, V ? y + s * L / 2 : y, z0 + 0.004); }
      return a;
    }
    case 'argola': {
      const base = cyl(pv, 0.016, 0.016, 0.006, m, 0, 0, 0, 16); base.rotation.x = Math.PI / 2; base.position.set(x, y + 0.012, z0 + 0.003);
      const a = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0035, 8, 24), m); a.castShadow = true; a.position.set(x, y - 0.012, z0 + 0.008); pv.add(a);
      return a;
    }
    case 'embutido': {
      const anel = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.004, 8, 24), m); anel.position.set(x, y, z0 + 0.001); pv.add(anel);
      const fundo = new THREE.Mesh(new THREE.CircleGeometry(0.022, 24), matEscuro()); fundo.position.set(x, y, z0 + 0.0008); pv.add(fundo);
      return anel;
    }
    default: return null;
  }
}

// Arco (meia argola) com a corda sobre a frente e a barriga saindo em +z. V: corda vertical.
function arco(pv, m, L, tubo, V, barriga, x, y, z) {
  const t = new THREE.Mesh(new THREE.TorusGeometry(L / 2, tubo, 8, 22, Math.PI), m); t.castShadow = true;
  const g = new THREE.Group();
  if (V) { t.rotation.z = -Math.PI / 2; g.rotation.y = -Math.PI / 2; } else { g.rotation.x = Math.PI / 2; }
  g.add(t);
  const k = new THREE.Group(); k.add(g);
  t.scale.y = barriga; // a barriga do arco é o eixo y local do toro
  k.position.set(x, y, z); pv.add(k);
  return k;
}

// ---------------------------------------------------------------- frentes de porta e gaveta
// Constrói uma frente com o estilo escolhido. (cx, cy): centro; z: plano central da frente; esp: espessura.
// o.padrao: estilo quando o morador não escolheu; o.so: lista de estilos válidos neste móvel.
const matPalhinha = () => materialDe(materialPorId['fib-palhinha']);
const matVidro = (canelado) => materialDe(materialPorId[canelado ? 'vid-canelado' : 'vid-incolor']);
export function frente(pv, w, h, m, cx, cy, z, o = {}) {
  marcar('frente');
  let estilo = ferr.frente || o.padrao || 'lisa';
  if (o.so && !o.so.includes(estilo)) estilo = o.padrao || 'lisa';
  const esp = o.esp || 0.018;
  const y0 = cy - h / 2, zb = z - esp / 2;
  const caixa = (ww, hh, ee, mm, xx, yy0, zz, r = 0.003) => B(pv, ww, hh, ee, mm, xx, yy0, zz, r);
  const moldura = (larg, mm, prof = esp, zc = z) => {
    const f = Math.min(larg, w * 0.22, h * 0.22);
    caixa(w, f, prof, mm, cx, y0, zc); caixa(w, f, prof, mm, cx, y0 + h - f, zc);
    caixa(f, h - 2 * f, prof, mm, cx - w / 2 + f / 2, y0 + f, zc); caixa(f, h - 2 * f, prof, mm, cx + w / 2 - f / 2, y0 + f, zc);
    return f;
  };
  switch (estilo) {
    case 'shaker': {
      caixa(w - 0.01, h - 0.01, esp * 0.6, m, cx, y0 + 0.005, zb + esp * 0.3, 0.001);
      moldura(0.065, m);
      return;
    }
    case 'provencal': {
      caixa(w - 0.01, h - 0.01, esp * 0.6, m, cx, y0 + 0.005, zb + esp * 0.3, 0.001);
      const f = moldura(0.07, m, esp + 0.004, z + 0.002);
      const iw = w - 2 * f - 0.03, ih = h - 2 * f - 0.03;
      if (iw > 0.04 && ih > 0.04) caixa(iw, ih, esp * 0.8, m, cx, y0 + f + 0.015, z, 0.012);
      return;
    }
    case 'frisada': {
      caixa(w, h, esp, m, cx, y0, z, 0.004);
      const n = Math.max(1, Math.floor(h / 0.09));
      const esc = mat('laca', '#3a3634');
      for (let i = 1; i < n + 1 && i * (h / (n + 1)) < h - 0.02; i++) caixa(w - 0.004, 0.004, 0.004, esc, cx, y0 + (h / (n + 1)) * i, z + esp / 2 - 0.0015, 0);
      return;
    }
    case 'ripada': {
      caixa(w, h, esp * 0.6, m, cx, y0, zb + esp * 0.3, 0.002);
      const n = Math.max(3, Math.floor(w / 0.032)), p = w / n;
      for (let i = 0; i < n; i++) caixa(p * 0.62, h, esp * 0.75, m, cx - w / 2 + p * (i + 0.5), y0, z + esp * 0.18, 0.002);
      return;
    }
    case 'canelada': {
      caixa(w, h, esp * 0.6, m, cx, y0, zb + esp * 0.3, 0.002);
      const n = Math.max(3, Math.floor(w / 0.024)), p = w / n;
      for (let i = 0; i < n; i++) { const c = cyl(pv, p * 0.5, p * 0.5, h, m, cx - w / 2 + p * (i + 0.5), y0, z, 10); c.scale.z = 0.6; }
      return;
    }
    case 'palhinha': {
      moldura(0.055, m);
      const f = Math.min(0.055, w * 0.22, h * 0.22);
      caixa(w - 2 * f + 0.004, h - 2 * f + 0.004, 0.004, matPalhinha(), cx, y0 + f - 0.002, z, 0);
      return;
    }
    case 'vidro':
    case 'vidroCanelado': {
      const perfil = matFerragem(ferr.cor, '#2b2b2b');
      const f = Math.min(0.022, w * 0.2, h * 0.2);
      caixa(w, f, 0.02, perfil, cx, y0, z, 0.002); caixa(w, f, 0.02, perfil, cx, y0 + h - f, z, 0.002);
      caixa(f, h - 2 * f, 0.02, perfil, cx - w / 2 + f / 2, y0 + f, z, 0.002); caixa(f, h - 2 * f, 0.02, perfil, cx + w / 2 - f / 2, y0 + f, z, 0.002);
      const vg = add(pv, new THREE.BoxGeometry(w - 2 * f, h - 2 * f, 0.005), matVidro(estilo === 'vidroCanelado'), cx, cy, z); vg.castShadow = false;
      if (estilo === 'vidroCanelado') vg.geometry = uvMetrico(vg.geometry, 0.3);
      return;
    }
    case 'espelho': {
      caixa(w, h, esp, m, cx, y0, zb + esp / 2 - 0.002, 0.003);
      add(pv, new THREE.PlaneGeometry(w - 0.006, h - 0.006), mat('espelho'), cx, cy, z + esp / 2 + 0.0005);
      return;
    }
    default:
      caixa(w, h, esp, m, cx, y0, z, 0.004);
  }
}

// Quanto a gaveta sai (fração da profundidade útil) conforme a corrediça escolhida
export function saidaGaveta(padrao = 0.82) {
  marcar('gav');
  const mm = mecanismoPorId[ferr.gav];
  return mm ? mm.sai : padrao;
}
// Conteúdo de exemplo dentro da gaveta (aparece quando abre)
export function interiorGaveta(gv, bw, prof, y0, zc) {
  const k = ferr.gavInt; if (!k || k === 'vazio') return;
  const div = mat('laca', '#d8d2c6');
  if (k === 'talheres') {
    B(gv, bw - 0.02, 0.004, prof - 0.02, mat('laca', '#cfc6b6'), 0, y0, zc, 0);
    const n = Math.max(3, Math.floor(bw / 0.09));
    for (let i = 1; i < n; i++) B(gv, 0.006, 0.045, prof - 0.04, div, -bw / 2 + (bw / n) * i, y0, zc, 0);
    const inox = mat('inox');
    for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) B(gv, 0.012, 0.004, prof * 0.55, inox, -bw / 2 + (bw / n) * (i + 0.5) + (q - 1) * 0.015, y0 + 0.006 + q * 0.002, zc, 0.001);
  } else if (k === 'colmeia') {
    const nx = Math.max(2, Math.floor(bw / 0.1)), nz = Math.max(2, Math.floor(prof / 0.1));
    for (let i = 1; i < nx; i++) B(gv, 0.005, 0.06, prof - 0.03, div, -bw / 2 + (bw / nx) * i, y0, zc, 0);
    for (let j = 1; j < nz; j++) B(gv, bw - 0.02, 0.06, 0.005, div, 0, y0, zc - prof / 2 + (prof / nz) * j, 0);
    const cores = ['#3f5f6b', '#b46a4c', '#e8e3da', '#7d8461'];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if ((i + j) % 2 === 0) B(gv, bw / nx - 0.03, 0.03, prof / nz - 0.03, mat('tecido', cores[(i + j) % 4]), -bw / 2 + (bw / nx) * (i + 0.5), y0, zc - prof / 2 + (prof / nz) * (j + 0.5), 0.01);
  } else if (k === 'panelas') {
    const r = Math.min(0.11, bw / 5), inox = mat('inox');
    for (let i = 0; i < Math.max(1, Math.floor(bw / (r * 2.3))); i++) cyl(gv, r, r * 0.95, 0.09, i % 2 ? inox : mat('laca', '#2b2b2d'), -bw / 2 + r * 1.2 + i * r * 2.3, y0, zc, 18);
  } else if (k === 'roupas') {
    const cores = ['#3f5f6b', '#e8e3da', '#b46a4c', '#7d8461', '#c9bfae'];
    const n = Math.max(1, Math.floor(bw / 0.28));
    for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) B(gv, 0.24, 0.025, Math.min(0.3, prof - 0.04), mat('tecido', cores[(i + q) % 5]), -bw / 2 + 0.14 + i * 0.28, y0 + q * 0.026, zc, 0.008);
  }
}

// Tampa de baú: devolve { r, d } para parte() conforme o mecanismo, e desenha pistões quando houver
export function movimentoTampa(g, pv, w, d, hCorpo, padraoR = -1.7) {
  marcar('tampa');
  const t = ferr.tampa || 'dobradica';
  if (t === 'solta') return { d: [0, 0.22, -d * 0.35], r: [-0.12, 0, 0] };
  if (t === 'pistao') {
    const m = mat('metal', '#2b2b2b'), cromo = mat('inox');
    for (const s of [-1, 1]) {
      const pist = new THREE.Group(); pist.position.set(s * (w / 2 - 0.05), hCorpo * 0.35, -d / 2 + 0.06);
      cyl(pist, 0.008, 0.008, 0.16, m, 0, 0, 0, 8); cyl(pist, 0.004, 0.004, 0.14, cromo, 0, 0.16, 0, 8);
      pist.rotation.x = -0.25; g.add(pist);
    }
    return { r: [-1.3, 0, 0] };
  }
  return { r: [padraoR, 0, 0] };
}
