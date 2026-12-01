// Presets (apartamento inteiro e por cômodo) aplicados sobre o projeto que já está aberto.
// A vitrine (src/ui/estilos.js) usa este arquivo para pré-visualizar e gravar; os testes usam o mesmo caminho.
// Apartamento inteiro troca móveis, acabamentos e peças fixas, mas preserva a obra (paredes mexidas) do projeto.
// Cômodo (zona) troca só os móveis e os acabamentos daquela zona (aplicarModulo). Nada aqui mexe em coordenadas.
import { layoutsDe, layoutPorId, montarLayout, novoItem } from './store.js';
import { modulosDe, moduloPorId } from './data/layouts.js';
import { aplicarModulo, nomeDaZona, zonaDoComodo, ZONA_SOCIAL } from './data/layouts/modulos.js';
import { tetoY } from './tetoGeo.js';
import { catalogoPorId } from './data/catalogo.js';

const copia = (o) => JSON.parse(JSON.stringify(o));
export const ESCOPO_TODO = 'todo';

// Zonas que têm preset por cômodo nesta planta, na ordem em que aparecem (social primeiro)
export function zonasComPreset(tipId) {
  const z = [...new Set(modulosDe(tipId).map((m) => m.zona))];
  return z.sort((a, b) => (a === ZONA_SOCIAL ? -1 : b === ZONA_SOCIAL ? 1 : a.localeCompare(b)));
}
export const nomeZona = (plan, zona) => nomeDaZona(plan, zona);

// Lista os presets de um escopo: 'todo' (apartamentos inteiros) ou o id de uma zona
export function presetsDoEscopo(tipId, escopo) {
  if (escopo === ESCOPO_TODO) return layoutsDe(tipId).map((l) => ({ id: l.id, tipo: 'inteiro', nome: l.nome, resumo: l.resumo || '', desc: l.desc || '', grupo: l.grupo, acab: l.acab }));
  return modulosDe(tipId, escopo).map((m) => ({ id: m.id, tipo: 'modulo', nome: m.nome, resumo: m.resumo || '', desc: m.resumo || '', zona: m.zona, acab: m.acab }));
}
export const presetPorId = (tipo, id) => (tipo === 'inteiro' ? layoutPorId(id) : moduloPorId[id]) || null;

// Cômodo da planta que representa a zona (para focar a câmera): social → sala
export const comodoDaZona = (zona) => (zona === ZONA_SOCIAL ? 'sala' : zona);
// Zona de um escopo de estilos (cômodo) e o caminho de volta
export const zonaDoEscopo = (escopo) => (escopo === ESCOPO_TODO ? ESCOPO_TODO : zonaDoComodo(escopo));

// Corrige a altura das peças de teto depois de mudar o forro
function ajustarTeto(plan, proj) {
  for (const it of proj.itens) {
    if (catalogoPorId[it.tipo]?.teto) it.elev = Math.round((tetoY(plan, proj.acab, it.x, it.y) - it.h) * 1000) / 1000;
  }
}

// Aplica o preset em `proj` ({ itens, acab, fix }), que é alterado no lugar. Devolve um resumo para a tela.
export function aplicarPresetNoProjeto(plan, proj, tipo, id) {
  const antes = proj.itens.length;
  if (tipo === 'inteiro') {
    const L = montarLayout(id);
    if (!L) throw new Error(`preset inexistente: ${id}`);
    const obra = proj.fix?._obra;
    proj.itens = L.itens; proj.acab = L.acab; proj.fix = L.fix;
    if (obra) proj.fix._obra = copia(obra);
  } else {
    const m = moduloPorId[id];
    if (!m) throw new Error(`preset por cômodo inexistente: ${id}`);
    aplicarModulo(plan, proj, m, { novoItem, alturaTeto: (it) => Math.round((tetoY(plan, proj.acab, it.x, it.y) - it.h) * 1000) / 1000 });
  }
  ajustarTeto(plan, proj);
  return { antes, depois: proj.itens.length };
}

export function resumoDoPreset(rel, tipo) {
  if (!rel) return '';
  const n = rel.depois;
  return `${tipo === 'inteiro' ? 'O apartamento fica' : 'O projeto fica'} com ${n} ${n === 1 ? 'móvel' : 'móveis'} (eram ${rel.antes}). Móveis e acabamentos ${tipo === 'inteiro' ? 'do apartamento todo' : 'deste cômodo'} são trocados; o resto continua como está.`;
}
