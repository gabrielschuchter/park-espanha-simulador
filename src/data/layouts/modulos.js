// Presets por cômodo ("módulos") e apartamentos montados a partir deles.
// Um módulo é o projeto de uma zona do apartamento: móveis e acabamentos de um quarto, de um banheiro, do serviço
// ou da área social inteira (sala, cozinha e circulação formam um ambiente só, aberto, e por isso uma zona só).
// Módulos entram de três jeitos: aplicados num cômodo do projeto aberto (aplicarModulo), combinados num
// apartamento pronto (montarCombo) ou recortados dos presets inteiros já existentes (modulosDosPresets).
// tools/modulos-check.mjs confere cada módulo dentro de um apartamento real e cada combinação montada.
import { catalogoPorId } from '../catalogo.js';
import { pointInPoly } from '../../geom.js';

export const ZONA_SOCIAL = 'social';
const SOCIAIS = new Set(['sala', 'coz', 'circ']);
export const zonaDoComodo = (roomId) => (SOCIAIS.has(roomId) ? ZONA_SOCIAL : roomId);
export const comodosDaZona = (plan, zona) => plan.rooms.filter((r) => zonaDoComodo(r.id) === zona).map((r) => r.id);

// Em que zona fica um item (pelo centro); null se fora do apartamento
export function zonaDoItem(plan, x, y) {
  const r = plan.rooms.find((q) => pointInPoly(x, y, q.poly));
  return r ? zonaDoComodo(r.id) : null;
}

// Nome da zona para a tela, pelo cômodo da planta (Quarto 1, Banheiro 2...)
export function nomeDaZona(plan, zona) {
  if (zona === ZONA_SOCIAL) return 'Sala, cozinha e jantar';
  return plan.rooms.find((r) => r.id === zona)?.nome || zona;
}

const ACAB_POR_COMODO = ['piso', 'parede', 'rodape', 'teto', 'luz'];
const copia = (o) => JSON.parse(JSON.stringify(o));

// Recorta dos acabamentos só o que pertence aos cômodos dados
export function acabDosComodos(acab, comodos) {
  const s = new Set(comodos), out = {};
  for (const k of ACAB_POR_COMODO) {
    const v = Object.fromEntries(Object.entries(acab?.[k] || {}).filter(([room]) => s.has(room)));
    if (Object.keys(v).length) out[k] = v;
  }
  const d = Object.fromEntries(Object.entries(acab?.destaque || {}).filter(([key]) => s.has(key.split(':')[0])));
  if (Object.keys(d).length) out.destaque = d;
  return copia(out);
}

// Troca, nos acabamentos, tudo o que é dos cômodos pelo que o módulo traz (o resto do apartamento fica igual)
export function mesclarAcab(acab, comodos, novo) {
  const s = new Set(comodos);
  for (const k of [...ACAB_POR_COMODO, 'destaque']) {
    const atual = acab[k] && typeof acab[k] === 'object' ? acab[k] : (acab[k] = {});
    for (const key of Object.keys(atual)) if (s.has(key.split(':')[0])) delete atual[key];
    for (const [key, v] of Object.entries(novo?.[k] || {})) if (s.has(key.split(':')[0])) atual[key] = copia(v);
  }
  return acab;
}

// Separa um preset inteiro em módulos, um por zona
export function recortar(plan, preset) {
  const por = new Map();
  for (const item of preset.itens) {
    const z = zonaDoItem(plan, item[1].x, item[1].y);
    if (!z) continue;
    if (!por.has(z)) por.set(z, []);
    por.get(z).push(item);
  }
  return [...por].map(([zona, itens]) => ({ zona, itens, acab: acabDosComodos(preset.acab, comodosDaZona(plan, zona)) }));
}

// Aplica um módulo ao projeto: tira os móveis da zona, põe os do módulo, troca os acabamentos da zona.
// `novoItem` e `alturaTeto` vêm de quem chama (store), para este arquivo não depender da store.
export function aplicarModulo(plan, proj, mod, { novoItem, alturaTeto }) {
  const comodos = comodosDaZona(plan, mod.zona);
  proj.itens = proj.itens.filter((it) => zonaDoItem(plan, it.x, it.y) !== mod.zona);
  mesclarAcab(proj.acab, comodos, mod.acab); // antes das luminárias: o forro da zona define a altura delas
  for (const [id, p] of mod.itens) {
    const it = novoItem(id, copia(p));
    if (catalogoPorId[id].teto) it.elev = alturaTeto(it);
    proj.itens.push(it);
  }
  return proj;
}

// Junta módulos num preset inteiro (o mesmo formato dos presets escritos à mão)
export function montarCombo(combo, modPorId) {
  const itens = [], acab = {};
  for (const [zona, id] of Object.entries(combo.zonas)) {
    const m = modPorId[id];
    if (!m) throw new Error(`${combo.id}: módulo inexistente ${id}`);
    if (m.zona !== zona) throw new Error(`${combo.id}: módulo ${id} é da zona ${m.zona}, não de ${zona}`);
    if (!m.tips.includes(combo.tipologia)) throw new Error(`${combo.id}: módulo ${id} não serve na planta ${combo.tipologia}`);
    itens.push(...m.itens);
    for (const [k, v] of Object.entries(m.acab || {})) acab[k] = { ...(acab[k] || {}), ...copia(v) };
  }
  for (const [k, v] of Object.entries(combo.acab || {})) acab[k] = { ...(acab[k] || {}), ...copia(v) };
  const { zonas, ...resto } = combo;
  return { ...resto, acab, itens, zonas };
}
