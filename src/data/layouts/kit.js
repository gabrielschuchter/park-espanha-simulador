// Ferramentas para escrever presets: acabamentos curtos e posição de móvel encostado em parede.
// Convenção de giro (src/data/layouts.js): 0 = frente para +y, 90 = frente para -x, 180 = frente para -y, 270 = frente para +x.
import { catalogoPorId } from '../catalogo.js';

export const T = (cor) => ({ t: 'tinta', cor });
export const X = (id) => ({ t: 'tex', id });

const r3 = (v) => Math.round(v * 1000) / 1000;
const prof = (id, p) => p.d ?? catalogoPorId[id]?.d ?? 0;

// Móvel com o fundo na parede. O número é a coordenada da face da parede; `c` é o centro ao longo dela.
// N: parede de cima (frente para baixo, +y) · S: parede de baixo · O: parede da esquerda · L: parede da direita
export const N = (id, y0, c, p = {}) => [id, { x: c, y: r3(y0 + prof(id, p) / 2), rot: 0, ...p }];
export const S = (id, y1, c, p = {}) => [id, { x: c, y: r3(y1 - prof(id, p) / 2), rot: 180, ...p }];
export const O = (id, x0, c, p = {}) => [id, { x: r3(x0 + prof(id, p) / 2), y: c, rot: 270, ...p }];
export const L = (id, x1, c, p = {}) => [id, { x: r3(x1 - prof(id, p) / 2), y: c, rot: 90, ...p }];
// Peça solta no piso (ou apoiada em outra, com elev) pelo centro
export const F = (id, x, y, p = {}) => [id, { x, y, rot: 0, ...p }];

// Espelha um item de preset em torno de um eixo (para banheiros gêmeos): `eixoX` troca esquerda por direita,
// `eixoY` troca cima por baixo. Os giros 90 e 270 trocam entre si no espelho horizontal; 0 e 180, no vertical.
export function espelhar(itens, { eixoX, eixoY }) {
  return itens.map(([id, p]) => {
    const q = { ...p };
    if (eixoX !== undefined) { q.x = r3(2 * eixoX - p.x); if (p.rot === 90) q.rot = 270; else if (p.rot === 270) q.rot = 90; }
    if (eixoY !== undefined) { q.y = r3(2 * eixoY - p.y); if (p.rot === 0) q.rot = 180; else if (p.rot === 180) q.rot = 0; }
    return [id, q];
  });
}

// Cria uma variante de um preset já conferido: troca de modelo (`troca`), propriedades por modelo (`props`),
// peças a tirar (`sem`, por id) e a pôr (`extra`), `ajuste(id, props)` para mexer em todas as peças, e acabamentos por cima dos do original (`acab`, por categoria).
export function variante(base, o) {
  const { troca = {}, props = {}, sem = [], extra = [], acab = {}, ajuste, ...meta } = o;
  const itens = base.itens.filter(([id]) => !sem.includes(id)).map(([id, p]) => [troca[id] || id, ajuste ? ajuste(id, { ...p, ...(props[id] || {}) }) : { ...p, ...(props[id] || {}) }]);
  const ac = { ...base.acab };
  for (const [k, v] of Object.entries(acab)) ac[k] = { ...(base.acab?.[k] || {}), ...v };
  return { ...base, ...meta, acab: ac, itens: [...itens, ...extra] };
}
