// Conferência do catálogo de escritório: dados válidos, modelo 3D existente e caixa 3D igual à do catálogo.
// node tools/lar-check.mjs [-v]
// Constrói cada peça fora do navegador (canvas simulado) com portas fechadas e pessoas ocultas e mede a caixa
// envolvente das malhas visíveis. Também coloca cada item de piso sozinho no Quarto 2 e roda a análise de colisões.
const ctx2d = new Proxy({}, { get: (t, k) => (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : k === 'measureText' ? () => ({ width: 1 }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d, style: {} }) };

const THREE = await import('three');
const { CATALOGO, CATEGORIAS, catalogoPorId } = await import('../src/data/catalogo.js');
const { CATALOGO_LAR, CATEGORIAS_LAR } = await import('../src/data/catalogo-lar.js');
const { buildFurniture } = await import('../src/three/furniture3d.js');
const { aplicarEstado } = await import('../src/three/helpers3d.js');
const { simboloItem } = await import('../src/plan2d.js');
const verbose = process.argv.includes('-v');

let erros = 0;
const falha = (m) => { erros++; console.log('  X', m); };
const ids = new Set();
for (const c of CATALOGO) { if (ids.has(c.id)) falha(`id repetido: ${c.id}`); ids.add(c.id); }
const cats = new Set(CATEGORIAS.map((c) => c.id));
for (const c of CATEGORIAS_LAR) if (!cats.has(c.id)) falha(`categoria fora da lista: ${c.id}`);

const TOL = 0.035; // folga para puxadores, rodízios e arredondamentos
const porCat = {};
for (const c of CATALOGO_LAR) {
  porCat[c.cat] = (porCat[c.cat] || 0) + 1;
  if (!cats.has(c.cat)) falha(`${c.id}: categoria ${c.cat} inexistente`);
  if (!(c.w > 0 && c.d > 0 && c.h > 0)) falha(`${c.id}: medida inválida`);
  if (!c.id.startsWith('lr')) falha(`${c.id}: ids do catálogo lar começam com "lr"`);
  if (c.elev + c.h > 2.70) falha(`${c.id}: passa do pé-direito (${(c.elev + c.h).toFixed(2)} m)`);
  const it = { ...c, tipo: c.id, x: 0, y: 0, rot: 0, uid: 'u' };
  let g;
  try { g = buildFurniture(it, c); } catch (e) { falha(`${c.id}: erro ao construir: ${e.message}`); continue; }
  aplicarEstado(g, { portas: 0, cad: 0, pes: 0 });
  g.updateMatrixWorld(true);
  const box = new THREE.Box3(); let n = 0;
  g.traverseVisible((o) => {
    if (!o.isMesh) return;
    n++;
    if (o.isInstancedMesh) { const m = new THREE.Matrix4(), b = new THREE.Box3(); o.geometry.computeBoundingBox(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); b.copy(o.geometry.boundingBox).applyMatrix4(m).applyMatrix4(o.matrixWorld); box.union(b); } return; }
    box.expandByObject(o, false);
  });
  if (!n) { falha(`${c.id}: modelo vazio`); continue; }
  const sz = box.getSize(new THREE.Vector3());
  // com tudo aberto (tampos rebatíveis, camas articuladas) a peça precisa ocupar a pegada do catálogo
  aplicarEstado(g, { portas: 1, cad: 0, pes: 0 }); g.updateMatrixWorld(true);
  const boxA = new THREE.Box3().setFromObject(g); boxA.union(box);
  const szA = boxA.getSize(new THREE.Vector3());
  aplicarEstado(g, { portas: 0, cad: 0, pes: 0 }); g.updateMatrixWorld(true);
  const ex = [sz.x - c.w, sz.y - c.h, sz.z - c.d];
  const fora = ex.some((v, i) => v > TOL && !(c.modelo === 'mesaJ' && i === 1))  || box.min.y < -0.01 || (box.max.y > c.h + TOL && c.modelo !== 'mesaJ');
  const curto = szA.x < c.w * 0.7 || szA.y < c.h * 0.6 || szA.z < c.d * 0.5;
  const ini = (v) => (v * 100).toFixed(0);
  if (fora || curto) falha(`${c.id} (${c.modelo}): 3D ${ini(sz.x)} × ${ini(sz.z)} × ${ini(sz.y)} cm, catálogo ${ini(c.w)} × ${ini(c.d)} × ${ini(c.h)}${box.min.y < -0.01 ? `, abaixo do piso ${ini(box.min.y)}` : ''}`);
  else if (verbose) console.log(`  ok ${c.id.padEnd(22)} ${ini(sz.x)} × ${ini(sz.z)} × ${ini(sz.y)}  malhas ${n}`);
  // abre portas e põe pessoas: não pode quebrar
  try { aplicarEstado(g, { portas: 1, cad: 1, pes: 1 }); } catch (e) { falha(`${c.id}: estado aberto: ${e.message}`); }
  const svg = simboloItem(it);
  if (!svg || /NaN|undefined/.test(svg)) falha(`${c.id}: símbolo da planta inválido`);
}
console.log(`\nLar: ${CATALOGO_LAR.length} itens`, porCat);
console.log(`Catálogo inteiro: ${CATALOGO.length} itens`);

// cada item de piso sozinho no Quarto 2 do Meio, encostado no canto livre: análise sem colisão com a planta
const { TIPOLOGIAS } = await import('../src/data/tipologias.js');
const { preparePlan } = await import('../src/geom.js');
const { analisar } = await import('../src/analysis.js');
const tip = TIPOLOGIAS.find((t) => t.id === 'meio') || TIPOLOGIAS[0];
const plan = preparePlan(tip);
const q2 = plan.rooms.find((r) => /Quarto 2/.test(r.nome));
const xs = q2.poly.map((p) => p[0]), ys = q2.poly.map((p) => p[1]);
const cx = Math.max(...xs) - 1.2, cy = (Math.min(...ys) + Math.max(...ys)) / 2; // centro do retângulo de 2,40 m do quarto
let col = 0;
for (const c of CATALOGO_LAR) {
  if (c.w > 2.3 || c.d > 2.3) continue; // as peças de parede inteira não cabem soltas no meio do cômodo
  const it = { uid: 'x', tipo: c.id, nome: c.nome, x: cx, y: cy, rot: 0, w: c.w, d: c.d, h: c.h, elev: c.elev, cor: c.cor };
  const al = analisar(plan, [it]).filter((a) => a.nivel === 'erro' || /colid|sobrep|atravess/i.test(a.msg || ''));
  if (al.length) { col++; if (verbose) console.log('  !', c.id, al.map((a) => a.msg).join('; ')); }
}
console.log(`Itens soltos no Quarto 2 com alerta de colisão: ${col}`);
if (erros) { console.log(`\n${erros} problema(s)`); process.exit(1); }
console.log('\nTOTAL 0');
