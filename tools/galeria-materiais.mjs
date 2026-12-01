// Galeria visual dos materiais, puxadores, frentes e baús: monta móveis de exemplo com cada opção e tira uma foto.
// Uso: npx vite --port 5173 & NODE_PATH=$(npm root -g) node tools/galeria-materiais.mjs <saida-dir> [grupo]
// Grupos: puxadores, frentes, materiais, baus, gavetas. Sem argumento, gera todos.
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const dir = process.argv[2] || '/tmp/galeria-mat';
const quais = process.argv[3] ? [process.argv[3]] : ['puxadores-gav', 'puxadores-porta', 'frentes', 'materiais', 'baus', 'gavetas'];
fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1500, height: 900 } });
const erros = [];
pg.on('pageerror', (e) => erros.push('PAGEERR ' + e.message));
pg.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
await pg.goto('http://localhost:5173/#meio');
await pg.waitForTimeout(2000);
for (const grupo of quais) {
  const r = await pg.evaluate(async (grupo) => {
    const H = await import('/src/three/helpers3d.js');
    const F = await import('/src/three/furniture3d.js');
    const C = await import('/src/data/catalogo.js');
    const M = await import('/src/data/materiais.js');
    const { THREE } = H;
    document.body.innerHTML = '<canvas id="cv" width="1500" height="900" style="display:block"></canvas>';
    const cv = document.getElementById('cv');
    const rd = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
    rd.setSize(1500, 900, false); rd.shadowMap.enabled = false;
    const sc = new THREE.Scene(); sc.background = new THREE.Color('#e9e6df');
    sc.add(new THREE.HemisphereLight('#ffffff', '#b8b0a4', 1.5));
    const dl = new THREE.DirectionalLight('#ffffff', 2.2); dl.position.set(2, 4, 5); sc.add(dl);
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#d8d3ca' })); piso.rotation.x = -Math.PI / 2; sc.add(piso);
    const mk = (tipo, extra = {}) => {
      const c = C.catalogoPorId[tipo];
      const it = { uid: Math.random().toString(36).slice(2), tipo, nome: c.nome, x: 0, y: 0, w: c.w, d: c.d, h: c.h, elev: c.elev || 0, rot: 0, cor: c.cor, cor2: c.cor2 || null, ...extra };
      const g = F.buildFurniture(it, c); return { g, it };
    };
    let lista = [], cols = 6, esp = 1.15, base = 'balcaogav', alvo = 0.85;
    if (grupo === 'puxadores-gav') { lista = M.PUXADORES.map((p) => ({ tipo: 'balcaogav', extra: { pux: p.id, puxCor: 'dourado', cor: '#6e8a74' } })); cols = 7; esp = 1.0; }
    else if (grupo === 'puxadores-porta') { lista = M.PUXADORES.map((p) => ({ tipo: 'balcao', extra: { pux: p.id, puxCor: 'preto', cor: '#f1efea' } })); cols = 7; esp = 1.0; }
    else if (grupo === 'frentes') { lista = M.FRENTES.map((f) => ({ tipo: 'balcao', extra: { frente: f.id, cor: '#6e8a74', pux: 'longo' } })).concat(M.FRENTES.map((f) => ({ tipo: 'balcaogav', extra: { frente: f.id, cor: '#c9a77c', pux: 'botao', puxCor: 'latao' } }))); cols = 6; esp = 0.95; }
    else if (grupo === 'materiais') {
      const ids = M.MATERIAIS.map((m) => m.id);
      lista = ids.map((id) => { const m = M.materialPorId[id]; const tec = ['Tecidos', 'Couros'].includes(m.grupo) && !(m.grupo === 'Couros' && !m.tinge); return tec ? { tipo: 'sofa2', extra: { mat: id, cor: '#7d8461' }, esc: 0.5 } : { tipo: 'mesaret', extra: { mat: id }, esc: 0.8 }; });
      cols = 12; esp = 1.0;
    }
    else if (grupo === 'baus') lista = M.TAMPAS_BAU.map((t) => ({ tipo: 'bau', extra: { tampa: t.id, pux: 'concha' } })).concat(M.TAMPAS_BAU.map((t) => ({ tipo: 'bau', extra: { tampa: t.id, pux: 'couro' }, aberto: true })));
    else if (grupo === 'gavetas') lista = M.MECANISMOS_GAVETA.flatMap((m) => M.INTERIORES_GAVETA.map((i) => ({ tipo: 'comoda6', extra: { gav: m.id, gavInt: i.id }, aberto: true }))).slice(0, 12);
    const cell = (i) => ({ col: i % cols, lin: Math.floor(i / cols) });
    const rows = Math.ceil(lista.length / cols), cw = 1500 / cols, ch = 900 / rows;
    rd.setScissorTest(true); rd.setClearColor('#e9e6df');
    let n = 0, estados = 0;
    lista.forEach((q, i) => {
      const { g, it } = mk(q.tipo, q.extra);
      if (q.esc) g.scale.setScalar(q.esc);
      if (q.aberto && g.userData.partes) { H.aplicarEstado(g, { portas: 1, cad: 0, pes: 0 }); estados++; }
      sc.add(g);
      const { col, lin } = cell(i), x = col * cw, y = 900 - (lin + 1) * ch;
      rd.setViewport(x, y, cw, ch); rd.setScissor(x, y, cw, ch); rd.clear();
      const cam = new THREE.PerspectiveCamera(30, cw / ch, 0.05, 50);
      const foco = q.foco || (grupo.startsWith('puxadores') ? 'topo' : 'todo');
      const alt = it.h * (q.esc || 1), larg = Math.max(it.w, 0.6) * (q.esc || 1);
      if (foco === 'topo') { cam.position.set(0.04, it.elev + alt * 0.8, 1.15); cam.lookAt(0, it.elev + alt * 0.8, 0); }
      else { const dist = Math.max(larg * 2.3, alt * 1.9, 1.8); cam.position.set(dist * 0.35, it.elev + alt * 0.5 + dist * 0.28, dist * 0.95); cam.lookAt(0, it.elev + alt * 0.42, 0); }
      rd.render(sc, cam);
      sc.remove(g);
      const lb = document.createElement('div'); lb.textContent = q.rotulo || (q.extra.pux || q.extra.frente || q.extra.mat || q.extra.tampa || ((q.extra.gav || '') + ' ' + (q.extra.gavInt || '')));
      lb.style.cssText = `position:fixed;left:${x + 4}px;top:${lin * ch + 3}px;font:11px sans-serif;color:#222;background:rgba(255,255,255,.75);padding:1px 4px;border-radius:3px`; document.body.appendChild(lb);
      n++;
    });
    return { n, estados };
  }, grupo);
  await pg.screenshot({ path: `${dir}/${grupo}.png` });
  console.log(grupo, JSON.stringify(r));
  await pg.goto('http://localhost:5173/#meio'); await pg.waitForTimeout(1500);
}
console.log(erros.length ? 'ERROS:\n' + erros.slice(0, 15).join('\n') : 'sem erros de página');
await b.close();
