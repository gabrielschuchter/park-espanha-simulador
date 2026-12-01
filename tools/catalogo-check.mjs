// Confere o catálogo: ids únicos, categorias válidas, medidas plausíveis, modelo 3D e símbolo 2D para cada item,
// e monta em Node cada móvel da ampliação de cozinha e sala (fechado e em uso) conferindo que cabe na pegada.
// Uso: node tools/catalogo-check.mjs [-v]
globalThis.document = {
  createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {} })) }) }),
};
const { CATALOGO, CATEGORIAS } = await import('../src/data/catalogo.js');
const { ITENS_COZSALA } = await import('../src/data/catalogo-cozsala.js');
const { buildFurniture, MODELOS_3D } = await import('../src/three/furniture3d.js');
const { aplicarEstado, THREE } = await import('../src/three/helpers3d.js');
const { ALIAS_2D, SIMBOLOS_COZSALA } = await import('../src/simbolos-cozsala.js');
const verbose = process.argv.includes('-v');
const erros = [], avisos = [];
const ids = new Set(), cats = new Set(CATEGORIAS.map((c) => c.id));
for (const c of CATALOGO) {
  if (ids.has(c.id)) erros.push(`id repetido: ${c.id}`);
  ids.add(c.id);
  if (!cats.has(c.cat)) erros.push(`${c.id}: categoria inexistente ${c.cat}`);
  if (!(c.w > 0 && c.d > 0 && c.h > 0)) erros.push(`${c.id}: medida inválida`);
  if (c.w > 3.2 || c.d > 3.2 || (c.elev || 0) + c.h > 2.7) erros.push(`${c.id}: maior que um cômodo (${c.w} × ${c.d} × ${c.h}, elev ${c.elev})`);
  if (!MODELOS_3D.has(c.modelo)) erros.push(`${c.id}: modelo 3D desconhecido ${c.modelo}`);
}
// ids reservados por outras frentes de trabalho em paralelo
const RESERVADOS = ['camabauqueen', 'camabaucasal', 'mesaesc140', 'mesaesc120', 'cadeiraergo', 'gabinetepc', 'teclado', 'mouse', 'mousepad', 'monitor24', 'estantenichosportas', 'mesabancobau', 'bancobau', 'rackcozinha', 'ventteto', 'ventcoluna', 'ventmesa', 'camapet', 'comedouropet', 'tapetehigienico', 'cachorro'];
for (const c of ITENS_COZSALA) if (RESERVADOS.includes(c.id)) erros.push(`${c.id}: id reservado por outra frente`);

const box = new THREE.Box3(), v = new THREE.Vector3();
// caixa envolvente exata só das malhas visíveis (pessoas da simulação ficam ocultas)
function caixaVisivel(g, b) {
  b.makeEmpty();
  const t = new THREE.Box3();
  g.traverse((o) => {
    if (!o.isMesh) return;
    for (let p = o; p; p = p.parent) if (!p.visible) return;
    t.setFromObject(o, true); b.union(t);
  });
  return b;
}
let n = 0, comUso = 0;
for (const c of ITENS_COZSALA) {
  if (c.modelo.startsWith('cs') && !SIMBOLOS_COZSALA[c.modelo] && !ALIAS_2D[c.modelo]) erros.push(`${c.id}: sem símbolo de planta para ${c.modelo}`);
  const it = { ...c, x: 0, y: 0, rot: 0, tipo: c.id };
  let g;
  try { g = buildFurniture(it, c); } catch (e) { erros.push(`${c.id}: falhou ao montar (${e.message})`); continue; }
  n++;
  let malhas = 0, nan = false;
  g.traverse((o) => { if (o.isMesh) { malhas++; const p = o.geometry.attributes.position; for (let i = 0; i < p.count * 3; i++) if (!Number.isFinite(p.array[i])) { nan = true; break; } } });
  if (!malhas) erros.push(`${c.id}: modelo vazio`);
  if (nan) erros.push(`${c.id}: geometria com NaN`);
  // fechado: o modelo deve caber na pegada (tolerância de 3 cm; tampo e puxadores passam um pouco)
  g.updateMatrixWorld(true); caixaVisivel(g, box);
  const proprio = c.modelo.startsWith('cs');
  const tol = 0.035, sz = box.getSize(v);
  const fora = [];
  if (sz.x > c.w + 2 * tol) fora.push(`largura ${sz.x.toFixed(2)}`);
  if (proprio && sz.z > c.d + 2 * tol && !c.livre) fora.push(`profundidade ${sz.z.toFixed(2)}`);
  if (proprio && box.max.y > c.h + tol && !c.teto && !c.cfg?.cadeiras) fora.push(`altura ${box.max.y.toFixed(2)}`);
  if (box.min.y < -tol && !c.teto && !(c.elev > 0)) fora.push(`abaixo do piso ${box.min.y.toFixed(2)}`);
  if (fora.length) (c.livre || c.teto ? avisos : erros).push(`${c.id} (${c.w} × ${c.d} × ${c.h}): ${fora.join(', ')}`);
  // em uso: peças móveis animam sem NaN
  if (aplicarEstado(g, { portas: 1, cad: 1, pes: 0 })) {
    comUso++;
    g.updateMatrixWorld(true); caixaVisivel(g, box);
    if (![box.min.x, box.max.x, box.min.y, box.max.y, box.min.z, box.max.z].every(Number.isFinite)) erros.push(`${c.id}: estado de uso inválido`);
    if (verbose) console.log(`${c.id.padEnd(20)} aberto ${box.getSize(v).toArray().map((x) => x.toFixed(2)).join(' × ')}`);
  }
}
const porCat = {};
for (const c of ITENS_COZSALA) porCat[c.cat] = (porCat[c.cat] || 0) + 1;
console.log(`Catálogo: ${CATALOGO.length} itens (${ITENS_COZSALA.length} da ampliação de cozinha e sala; ${comUso} com peças que abrem ou deslizam).`);
console.log('Ampliação por categoria:', Object.entries(porCat).map(([k, q]) => `${k} ${q}`).join(', '));
for (const a of avisos) console.log('aviso  ', a);
for (const e of erros) console.log('ERRO   ', e);
console.log(erros.length ? `\n${erros.length} erro(s)` : '\nOK, nenhum erro');
process.exit(erros.length ? 1 : 0);
