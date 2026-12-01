// Conferência estática do catálogo inteiro (src/data/catalogo.js + src/data/catalogo-casa.js).
// node tools/check-catalogo.mjs  → termina com código 1 se houver erro.
import { readFileSync } from 'node:fs';
import { CATALOGO, CATEGORIAS, catalogoPorId } from '../src/data/catalogo.js';
import { CATALOGO_CASA, CATEGORIAS_CASA } from '../src/data/catalogo-casa.js';

const erros = [];
const err = (id, msg) => erros.push(`${id}: ${msg}`);
const ler = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

// modelos 3D conhecidos: chaves dos construtores (furniture3d `builders`, mobiliario `extra`, casa3d `extraCasa`)
const f3d = ler('../src/three/furniture3d.js'), mob = ler('../src/three/mobiliario.js'), casa = ler('../src/three/casa3d.js');
const modelos = new Set();
for (const m of f3d.matchAll(/^ {2}([a-zA-Z0-9]+)\(g\b/gm)) modelos.add(m[1]);
const blocoExtra = mob.slice(mob.indexOf('export const extra'));
for (const m of blocoExtra.matchAll(/\b([a-zA-Z0-9]+)\b(?=[,(])/g)) modelos.add(m[1]);
const blocoCasa = casa.slice(casa.indexOf('export const extraCasa'));
for (const m of blocoCasa.matchAll(/\b([a-zA-Z0-9]+)\b(?=,)/g)) modelos.add(m[1]);
// símbolos 2D conhecidos: os `case` de simboloItem em plan2d.js
const p2d = ler('../src/plan2d.js');
const simbolos = new Set([...p2d.slice(p2d.indexOf('export function simboloItem'), p2d.indexOf('export function createPlan2D')).matchAll(/case '([a-zA-Z0-9]+)'/g)].map((m) => m[1]));

const cats = new Set(CATEGORIAS.map((c) => c.id));
const vistos = new Set();
for (const c of CATALOGO) {
  if (vistos.has(c.id)) err(c.id, 'id repetido');
  vistos.add(c.id);
  if (!cats.has(c.cat)) err(c.id, `categoria inexistente "${c.cat}"`);
  if (!modelos.has(c.modelo)) err(c.id, `modelo 3D sem construtor "${c.modelo}"`);
  if (c.simb && !simbolos.has(c.simb)) err(c.id, `símbolo 2D inexistente "${c.simb}"`);
  for (const k of ['w', 'd', 'h']) if (!(c[k] > 0) || c[k] > 3.2) err(c.id, `${k} fora de faixa (${c[k]})`);
  if (!c.teto && (c.elev || 0) + c.h > 2.62) err(c.id, `passa do pé-direito: elev ${c.elev} + h ${c.h}`);
  if (c.teto && c.elev) err(c.id, 'peça de teto não deve ter elev fixo');
  if (c.frente != null && (c.frente < 0 || c.frente > 2.2)) err(c.id, `frente fora de faixa (${c.frente})`);
  if (c.cor && !/^#[0-9a-f]{6}$/i.test(c.cor)) err(c.id, `cor inválida ${c.cor}`);
  if (!c.nome || c.nome.length > 60) err(c.id, 'nome vazio ou longo demais para o cartão');
}
// O catálogo ampliado não pode repetir ids que a montagem do preset do casal cria (src/data/catalogo-presets.js)
const RESERVADOS = ['camabauqueen', 'camabaucasal', 'mesaesc140', 'mesaesc120', 'cadeiraergo', 'gabinetepc', 'teclado', 'mouse', 'mousepad', 'monitor24', 'estantenichosportas', 'mesabancobau', 'bancobau', 'rackcozinha', 'ventteto', 'ventcoluna', 'ventmesa', 'camapet', 'comedouropet', 'tapetehigienico', 'cachorro'];
for (const c of CATALOGO_CASA) if (RESERVADOS.includes(c.id)) err(c.id, 'id reservado por outro catálogo');
for (const c of CATEGORIAS_CASA) if (!cats.has(c.id)) err(c.id, 'categoria do catálogo ampliado não entrou');
if (Object.keys(catalogoPorId).length !== CATALOGO.length) err('-', 'catalogoPorId não cobre o catálogo');

const porCat = {};
for (const c of CATALOGO) porCat[c.cat] = (porCat[c.cat] || 0) + 1;
console.log(`catálogo: ${CATALOGO.length} itens (${CATALOGO_CASA.length} do ampliado), ${modelos.size} modelos 3D, ${simbolos.size} símbolos 2D`);
console.log(CATEGORIAS.map((c) => `${c.nome} ${porCat[c.id] || 0}`).join(' · '));
if (erros.length) { console.log(`\n${erros.length} erro(s):\n  ` + erros.join('\n  ')); process.exit(1); }
console.log('0 erros');
