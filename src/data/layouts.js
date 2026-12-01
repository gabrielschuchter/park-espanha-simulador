// Presets de apartamento: projetos prontos, com móveis, acabamentos e luz, para cada tipologia.
// Cada item é [id do catálogo, propriedades] como em SUGESTOES (src/store.js): x, y no centro do móvel,
// rot em graus (0 = frente para +y, 90 = frente para -x, 180 = frente para -y, 270 = frente para +x).
// Peças de teto têm a altura calculada pelo forro na hora de montar (montarLayout em src/store.js).
// tools/layouts-check.mjs confere tudo na planta: nada sobreposto, fora do lugar, no giro de porta ou fechando passagem.
//
// Há dois tipos de preset. Os inteiros (src/data/layouts/*-casal.js, escritorios.js) foram escritos à mão para o
// apartamento todo. Os por cômodo ("módulos", src/data/layouts/mod-*.js) cobrem uma zona só: um quarto, um banheiro,
// o serviço ou a área social; podem ser aplicados no projeto aberto e se combinam em apartamentos (combos.js).
// Os presets inteiros também viram módulos, recortados por zona (NOMES_RECORTES diz como cada pedaço aparece).

import { tipologiaPorId } from './tipologias.js';
import { preparePlan } from '../geom.js';
import { recortar, montarCombo } from './layouts/modulos.js';
import { meioCasal } from './layouts/meio-casal.js';
import { pontaCasal } from './layouts/ponta-casal.js';
import { pcdCasal } from './layouts/pcd-casal.js';
import { meioEscritorioHospedes, meioBancadaContinua, pontaEscritorioHospedes, pontaEstudioCriativo } from './layouts/escritorios.js';
import { MOD_ESCRITORIO } from './layouts/mod-escritorio.js';
import { MOD_QUARTOS } from './layouts/mod-quartos.js';
import { MOD_SOCIAL } from './layouts/mod-social.js';
import { MOD_SERVICO } from './layouts/mod-servico.js';
import { MOD_BANHOS } from './layouts/mod-banhos.js';
import { COMBOS } from './layouts/combos.js';

// Grupos em que os presets aparecem na tela inicial e no menu
export const GRUPOS = [
  { id: 'trabalho', nome: 'Escritório e trabalho em casa' },
  { id: 'casal', nome: 'Casal' },
  { id: 'familia', nome: 'Família com crianças' },
  { id: 'solo', nome: 'Morar sozinho' },
  { id: 'receber', nome: 'Receber, alugar e dividir' },
  { id: 'acessivel', nome: 'Acessibilidade e mobilidade' },
];

const INTEIROS = [
  { ...meioCasal, grupo: 'casal' }, { ...meioEscritorioHospedes, grupo: 'trabalho' }, { ...meioBancadaContinua, grupo: 'trabalho' },
  { ...pontaCasal, grupo: 'casal' }, { ...pontaEscritorioHospedes, grupo: 'trabalho' }, { ...pontaEstudioCriativo, grupo: 'trabalho' },
  { ...pcdCasal, grupo: 'casal' },
];

// Como cada pedaço dos presets inteiros aparece na lista de presets por cômodo. Recorte sem nome não vira módulo
// (o serviço, por exemplo, se repete quase igual em vários presets).
const NOMES_RECORTES = {
  'meio-casal-escritorio/social': ['Sala com chaise e jantar com banco baú', 'Sofá retrátil, TV 55", cozinha com forno embutido e coifa, mesa encaixada no banco baú'],
  'meio-casal-escritorio/q1': ['Escritório duplo com estante grande', 'Duas mesas de 1,25 m lado a lado, cadeiras ergonômicas, estante de nichos e portas, cama do cachorro'],
  'meio-casal-escritorio/q2': ['Suíte com cama baú queen', 'Cama baú queen, criados suspensos, arandelas e guarda-roupa de correr de 2,20 m'],
  'meio-casal-escritorio/serv': ['Serviço com cantinho do cachorro', 'Máquina, aéreo, comedouro e tapete higiênico'],
  'meio-escritorio-hospedes/social': ['Sala com jantar para 2 e torre quente', 'Sofá de 2 lugares, TV 43", torre de forno, cooktop no canto e mesa de 2 lugares'],
  'meio-escritorio-hospedes/q1': ['Escritório com sofá-cama para visitas', 'Mesa de 1,20 m, computador completo, estante e sofá retrátil que abre como cama'],
  'meio-escritorio-hospedes/serv': ['Serviço simples', 'Máquina de lavar, aéreo e cesto de roupa'],
  'meio-bancada-continua/social': ['Sala com sofá de 3 lugares e banco de jantar', 'Sofá de 3 lugares, rack, cooktop por indução e mesa com banco na parede'],
  'meio-bancada-continua/q1': ['Bancada contínua para dois', 'Duas mesas de 1,40 m em linha, impressora, aéreo e estantes altas'],
  'meio-bancada-continua/q2': ['Quarto de casal com guarda-roupa de abrir', 'Cama baú de casal, criados com abajur e guarda-roupa de 6 portas'],
  'ponta-casal-escritorio/social': ['Sala e cozinha em L com banco baú', 'Sofá de 2 lugares, TV 55", cozinha em L com forno embutido e jantar com banco baú'],
  'ponta-casal-escritorio/qa': ['Escritório duplo com estante grande', 'Duas mesas de 1,40 m, cadeiras ergonômicas, estante de nichos e portas, cama do cachorro'],
  'ponta-casal-escritorio/qb': ['Suíte com cama baú queen', 'Cama baú queen, criados suspensos, arandelas, guarda-roupa de correr e espelho'],
  'ponta-casal-escritorio/serv': ['Serviço com varal e cantinho do cachorro', 'Máquina, varal de chão, vassoureiro e itens do cachorro'],
  'ponta-escritorio-hospedes/qa': ['Escritório com cama para visitas', 'Mesa de 1,40 m, estante e cama de solteiro que funciona como sofá'],
  'ponta-escritorio-hospedes/qb': ['Suíte com cama baú e guarda-roupa de 2 m', 'Cama baú queen, criados suspensos e guarda-roupa de correr de 2 m'],
  'ponta-escritorio-hospedes/social': ['Sala com mesa de jantar para 4', 'Sofá de 2 lugares, TV 55", torre quente e mesa de 4 lugares'],
  'ponta-escritorio-hospedes/serv': ['Varanda de serviço com cadeira e planta', 'Máquina, armário, vassoureiro, cadeira de varanda e planta'],
  'ponta-estudio-criativo/qa': ['Estúdio criativo com canto de leitura', 'Mesa de 1,40 m com dois monitores, estante grande, poltrona e luminária de piso'],
  'ponta-estudio-criativo/qb': ['Quarto de casal com baú ao lado da cama', 'Cama baú de casal, baú, guarda-roupa de correr e espelho'],
  'ponta-estudio-criativo/social': ['Sala com sofá de 3 lugares e jantar para 2', 'Sofá de 3 lugares, TV 43", cozinha com indução e mesa de 2 lugares'],
  'ponta-estudio-criativo/serv': ['Serviço com cama do gato ou cachorro', 'Máquina, varal, vassoureiro, cama e comedouro do pet'],
  'pcd-casal-escritorio/social': ['Sala e cozinha com circulação ampla', 'Sofá de 2 lugares, cozinha em L e jantar com banco baú, com folga para cadeira de rodas'],
  'pcd-casal-escritorio/serv': ['Serviço com varal e cantinho do cachorro', 'Máquina, vassoureiro e itens do cachorro'],
  'pcd-casal-escritorio/qa': ['Escritório duplo com estante grande', 'Duas mesas de 1,40 m, estante de nichos e portas e cama do cachorro'],
  'pcd-casal-escritorio/qb': ['Quarto de casal com passagem livre', 'Cama baú de casal, guarda-roupa de correr e espelho, com 90 cm de passagem'],
};

const planos = {};
export const planoDe = (tip) => (planos[tip] ||= preparePlan(tipologiaPorId(tip)));

const RECORTES = INTEIROS.flatMap((l) => recortar(planoDe(l.tipologia), l)
  .filter((m) => NOMES_RECORTES[`${l.id}/${m.zona}`])
  .map((m) => {
    const [nome, resumo] = NOMES_RECORTES[`${l.id}/${m.zona}`];
    return { id: `${l.id}/${m.zona}`, tips: [l.tipologia], nome, resumo, origem: l.id, ...m };
  }));

// Todos os presets por cômodo
export const MODULOS = [...RECORTES, ...MOD_ESCRITORIO, ...MOD_QUARTOS, ...MOD_SOCIAL, ...MOD_SERVICO, ...MOD_BANHOS];
export const moduloPorId = Object.fromEntries(MODULOS.map((m) => [m.id, m]));
export const modulosDe = (tipId, zona) => MODULOS.filter((m) => m.tips.includes(tipId) && (!zona || m.zona === zona));

export const LAYOUTS = [...INTEIROS, ...COMBOS.map((c) => montarCombo(c, moduloPorId))];
