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
