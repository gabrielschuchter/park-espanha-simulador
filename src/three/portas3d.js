// Folha, estilo e maçaneta das portas internas e de entrada.
import { THREE, mat } from './helpers3d.js';
import { materialDe, uvMetrico } from './acab-moveis.js';
import { materialPorId } from '../data/materiais.js';

export function materialFolha(ab, entrada) {
  const def = materialPorId[ab.matFolha];
  if (def && ab.matFolha !== 'pintura') return materialDe(def, ab.folha);
  return entrada ? mat('madeira', ab.folha) : mat('laca', ab.folha);
}

const sombra = new THREE.MeshStandardMaterial({ color: '#000000', roughness: 1, transparent: true, opacity: 0.2, depthWrite: false });
// Detalhes aplicados nas duas faces da folha (filhos da malha da folha, no espaço local dela).
export function decorarFolha(folha, larg, alt, ab) {
  const def = materialPorId[ab.matFolha];
  if (def?.tex && ab.matFolha !== 'pintura') folha.geometry = uvMetrico(folha.geometry, def.tile || 0.6);
  const est = ab.estilo || 'lisa';
  if (est === 'lisa') return;
  const base = folha.material;
  const faces = [1, -1];
  const caixa = (w, h, e, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, e), m); b.position.set(x, y, z); b.castShadow = true; folha.add(b); return b; };
  for (const f of faces) {
    const z = f * (0.0175 + 0.003);
    if (est === 'almofadada' || est === 'frisada') {
      const mw = larg * 0.7, h1 = alt * 0.34, h2 = alt * 0.28;
      for (const [cy, hh] of [[alt * 0.2, h1], [-alt * 0.2, h2]]) {
        const f0 = 0.012;
        for (const [w, h, x, y] of [[mw, f0, 0, cy + hh / 2], [mw, f0, 0, cy - hh / 2], [f0, hh, -mw / 2, cy], [f0, hh, mw / 2, cy]]) caixa(w, h, 0.006, base, x, y, z);
        if (est === 'almofadada') caixa(mw - 0.05, hh - 0.05, 0.005, base, 0, cy, z - f * 0.0008);
      }
      if (est === 'frisada') for (let i = 1; i < 6; i++) caixa(larg - 0.04, 0.004, 0.003, sombra, 0, alt / 2 - (alt / 6) * i, z);
    } else if (est === 'ripada') {
      const n = Math.max(6, Math.round(larg / 0.045)), p = (larg - 0.04) / n;
      for (let i = 0; i < n; i++) caixa(p * 0.62, alt - 0.04, 0.012, base, -larg / 2 + 0.02 + p * (i + 0.5), 0, z);
    } else if (est === 'canelada') {
      const n = Math.max(8, Math.round(larg / 0.03)), p = (larg - 0.04) / n;
      for (let i = 0; i < n; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(p * 0.45, p * 0.45, alt - 0.04, 8), base); c.position.set(-larg / 2 + 0.02 + p * (i + 0.5), 0, z); c.scale.z = 0.5; folha.add(c); }
    } else if (est === 'vidro') {
      const vid = new THREE.MeshPhysicalMaterial({ color: '#dbe9ef', roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false });
      const pw = larg * 0.62, ph = alt * 0.55, cy = alt * 0.12;
      const furo = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, 0.038), vid); furo.position.set(0, cy, 0);
      if (f === 1) folha.add(furo);
      const perfil = mat('metal', '#2b2b2b');
      for (const [w, h, x, y] of [[pw + 0.03, 0.015, 0, cy + ph / 2], [pw + 0.03, 0.015, 0, cy - ph / 2], [0.015, ph, -pw / 2, cy], [0.015, ph, pw / 2, cy]]) caixa(w, h, 0.006, perfil, x, y, z);
    } else if (est === 'veneziana') {
      const n = 14, ph = alt * 0.55 / n;
      for (let i = 0; i < n; i++) { const b = caixa(larg * 0.66, ph * 0.7, 0.01, base, 0, alt * 0.12 + alt * 0.275 - ph * (i + 0.5), z); b.rotation.x = f * 0.5; }
    }
  }
}

export function macanetaMesh(tipo, cor) {
  const m = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.25, metalness: 0.85 });
  const g = new THREE.Group();
  const add = (geo, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; g.add(q); return q; };
  switch (tipo) {
    case 'bola': add(new THREE.SphereGeometry(0.032, 14, 10)); break;
    case 'barra': add(new THREE.BoxGeometry(0.022, 0.5, 0.022), 0, 0, 0.0); break;
    case 'concha': { const q = add(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 18), 0, 0, 0); q.rotation.x = Math.PI / 2; break; }
    case 'argola': { add(new THREE.TorusGeometry(0.04, 0.005, 8, 20)); break; }
    default: add(new THREE.BoxGeometry(0.12, 0.02, 0.02));
  }
  return g;
}
