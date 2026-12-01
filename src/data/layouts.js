// Presets de apartamento: projetos prontos, com móveis, acabamentos e luz, para cada tipologia.
// Cada item é [id do catálogo, propriedades] como em SUGESTOES (src/store.js): x, y no centro do móvel,
// rot em graus (0 = frente para +y, 90 = frente para -x, 180 = frente para -y, 270 = frente para +x).
// Peças de teto têm a altura calculada pelo forro na hora de montar (montarLayout em src/store.js).
// tools/layouts-check.mjs confere tudo na planta: nada sobreposto, fora do lugar, no giro de porta ou fechando passagem.

import { meioCasal } from './layouts/meio-casal.js';
import { pontaCasal } from './layouts/ponta-casal.js';
import { pcdCasal } from './layouts/pcd-casal.js';
import { meioEscritorioHospedes, meioBancadaContinua, pontaEscritorioHospedes, pontaEstudioCriativo } from './layouts/escritorios.js';

export const LAYOUTS = [
  meioCasal, meioEscritorioHospedes, meioBancadaContinua,
  pontaCasal, pontaEscritorioHospedes, pontaEstudioCriativo,
  pcdCasal,
];
