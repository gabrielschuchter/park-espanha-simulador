// Galeria de conferência visual da ampliação de cozinha e sala: ?pg=0&estado=0|1&n=16&cat=...
import * as THREE from 'three';
import { ITENS_COZSALA } from '../../src/data/catalogo-cozsala.js';
import { buildFurniture } from '../../src/three/furniture3d.js';
import { aplicarEstado } from '../../src/three/helpers3d.js';
import { simboloItem } from '../../src/plan2d.js';
const q = new URLSearchParams(location.search);
const N = +(q.get('n') || 16), pg = +(q.get('pg') || 0), est = +(q.get('estado') || 0), cat = q.get('cat');
const lista = ITENS_COZSALA.filter((c) => !cat || c.cat === cat);
window.__n = lista.length;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(400, 300); r.shadowMap.enabled = true;
const host = document.getElementById('g');
for (const c of lista.slice(pg * N, pg * N + N)) {
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#f4f2ee');
  sc.add(new THREE.HemisphereLight('#ffffff', '#b8b0a0', 1.6));
  const dl = new THREE.DirectionalLight('#ffffff', 1.6); dl.position.set(2, 4, 3); sc.add(dl);
  const it = { ...c, x: 0, y: 0, rot: 0, tipo: c.id };
  const g = buildFurniture(it, c);
  if (est) aplicarEstado(g, { portas: 1, cad: 1, pes: 0 });
  g.position.y = c.teto ? 2.5 - c.h : c.elev || 0; sc.add(g);
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshStandardMaterial({ color: '#d9d2c4' })); piso.rotation.x = -Math.PI / 2; sc.add(piso);
  const pa = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshStandardMaterial({ color: '#ebe7df' })); pa.position.set(0, 1.5, -c.d / 2 - 0.002); sc.add(pa);
  const b = new THREE.Box3().setFromObject(g); const s = b.getSize(new THREE.Vector3()), ce = b.getCenter(new THREE.Vector3());
  const R = Math.max(s.x, s.y, s.z * 1.2, 0.3);
  const cam = new THREE.PerspectiveCamera(35, 4 / 3, 0.01, 50);
  cam.position.set(ce.x + R * 1.3, ce.y + R * 0.9, ce.z + R * 2.0); cam.lookAt(ce);
  r.render(sc, cam);
  const fig = document.createElement('figure');
  const im = new Image(); im.src = r.domElement.toDataURL(); im.style.width = '100%';
  const sv = `<svg viewBox="${-c.w / 2 - 0.1} ${-c.d / 2 - 0.1} ${c.w + 0.2} ${Math.max(c.d, 0.05) + 0.2 + (c.frente || 0)}" style="width:90px;height:60px;--mv:${c.cor}"><g style="--mv:${c.cor}">${simboloItem(it)}</g></svg>`;
  fig.innerHTML = `<figcaption>${c.id} · ${c.nome} · ${Math.round(c.w * 100)}×${Math.round(c.d * 100)}×${Math.round(c.h * 100)}</figcaption>`;
  fig.prepend(im); fig.insertAdjacentHTML('beforeend', sv);
  host.appendChild(fig);
}
window.__ok = true;
