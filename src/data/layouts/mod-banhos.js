// Presets por cômodo: banheiros. Em todas as plantas o box, o vaso e o lavatório vêm da construtora e ficam onde
// estão; cada preset troca os acabamentos (piso, paredes, rodapé, luz) e põe espelho, armário, toalheiro,
// cesto e tapete nos únicos lugares livres. As âncoras abaixo dizem onde fica cada um em cada banheiro.
// Convenções em src/data/layouts.js e src/data/layouts/kit.js. Conferidos por tools/modulos-check.mjs.
import { T, X, N, S, O, L, F } from './kit.js';

// Âncoras: cada uma devolve o item já encostado na parede certa, na altura pedida
const ANC = {
  'meio:b1': { // x 6,65–7,75 · y 0,25–2,20 · box em cima, lavatório e vaso na parede da esquerda, porta embaixo
    espelho: (id, p = {}) => O(id, 6.65, 1.32, { elev: 1.20, w: 0.50, ...p }),
    armario: (id, p = {}) => O(id, 6.65, 1.90, { elev: 1.25, w: 0.60, ...p }),
    toalha: (id, p = {}) => L(id, 7.75, 1.27, { elev: 0.90, w: 0.45, ...p }),
    chao: (id, p = {}) => F(id, 7.50, 1.30, p),
    tapete: (id, p = {}) => F(id, 7.20, 1.20, { rot: 90, ...p }),
  },
  'meio:b2': { // x 7,90–9,00 · lavatório e vaso na parede da direita, porta embaixo à esquerda
    espelho: (id, p = {}) => L(id, 9.00, 1.32, { elev: 1.20, w: 0.50, ...p }),
    armario: (id, p = {}) => L(id, 9.00, 1.90, { elev: 1.25, w: 0.60, ...p }),
    toalha: (id, p = {}) => O(id, 7.90, 1.27, { elev: 0.90, w: 0.45, ...p }),
    chao: (id, p = {}) => F(id, 8.20, 1.30, p),
    tapete: (id, p = {}) => F(id, 8.45, 1.20, { rot: 90, ...p }),
  },
  'ponta:b1': { // x −1,00–0,95 · y 2,55–3,65 · box à esquerda, vaso e lavatório na parede de cima, porta à direita
    espelho: (id, p = {}) => N(id, 2.55, 0.60, { elev: 1.20, w: 0.45, ...p }),
    armario: (id, p = {}) => N(id, 2.55, 0.05, { elev: 1.25, w: 0.40, ...p }),
    toalha: (id, p = {}) => S(id, 3.65, 0.05, { elev: 0.90, w: 0.45, ...p }),
    chao: (id, p = {}) => F(id, 0.05, 3.40, p),
    tapete: (id, p = {}) => F(id, -0.60, 3.10, { rot: 90, ...p }),
  },
  'ponta:b2': { // x −1,00–0,95 · y 3,75–4,85 · box à esquerda, vaso e lavatório na parede de baixo, porta à direita
    espelho: (id, p = {}) => S(id, 4.85, 0.60, { elev: 1.20, w: 0.45, ...p }),
    armario: (id, p = {}) => S(id, 4.85, 0.05, { elev: 1.25, w: 0.40, ...p }),
    toalha: (id, p = {}) => N(id, 3.75, 0.05, { elev: 0.90, w: 0.45, ...p }),
    chao: (id, p = {}) => F(id, 0.05, 3.95, p),
    tapete: (id, p = {}) => F(id, -0.60, 4.30, { rot: 90, ...p }),
  },
  'pcd:b1': { // x −1,05–0,95 · y 2,55–4,90 · lavatório na esquerda (com janela acima), vaso embaixo, box embaixo à esquerda, porta à direita
    espelho: (id, p = {}) => N(id, 2.55, -0.45, { elev: 1.20, w: 0.45, ...p }),
    armario: (id, p = {}) => S(id, 4.90, 0.45, { elev: 1.25, w: 0.40, ...p }),
    toalha: (id, p = {}) => L(id, 0.95, 3.95, { elev: 0.90, w: 0.45, ...p }),
    chao: (id, p = {}) => F(id, -0.30, 3.60, p),
    tapete: (id, p = {}) => F(id, -0.20, 3.00, { rot: 90, ...p }),
  },
};

// Estilos: acabamentos e peças. `zona` é o id do cômodo na planta; `tip`, a planta.
const ESTILOS = [
  {
    id: 'claro', nome: 'Claro e limpo', resumo: 'Branco com azulejo liso, espelho com led, armário sobre o vaso e toalheiro térmico',
    acab: (z) => ({ piso: { [z]: 'cer-off' }, parede: { [z]: X('azulejo-branco') }, rodape: { [z]: 'nenhum' }, luz: { [z]: { temp: 'neutra' } } }),
    itens: (a) => [a.espelho('espelholed'), a.armario('armariosobrevaso', { cor: '#f1efea' }), a.toalha('toalheirotermico'), a.chao('cestoroupa', { cor: '#e8e3da' })],
  },
  {
    id: 'metro', nome: 'Azulejo metrô e madeira', resumo: 'Azulejo metrô, piso cinza, espelho com moldura de madeira, prateleira de vidro e cesto',
    acab: (z) => ({ piso: { [z]: 'cer-cinza' }, parede: { [z]: X('azulejo-metro') }, rodape: { [z]: 'branco7' }, luz: { [z]: { temp: 'neutra' } } }),
    itens: (a) => [a.espelho('espelholedred', { cor: '#c9a77c' }), a.armario('prateleiravidro'), a.toalha('toalheiro'), a.chao('cestoroupa', { cor: '#c9a77c' })],
  },
  {
    id: 'verde', nome: 'Verde e hexagonal', resumo: 'Azulejo verde, piso hexagonal bege, armário com espelho e escada de toalhas',
    acab: (z) => ({ piso: { [z]: 'hex-bege' }, parede: { [z]: X('azulejo-verde') }, rodape: { [z]: 'branco7' }, luz: { [z]: { temp: 'quente' } } }),
    itens: (a) => [a.espelho('armarioespelho3'), a.armario('prateleiravidro'), a.toalha('toalheirotermico', { cor: '#d1a54a' }), a.chao('banquinho', { cor: '#c9a77c' })],
  },
  {
    id: 'grafite', nome: 'Grafite e preto', resumo: 'Azulejo grafite, piso cimento, espelho com led vermelho, nicho e toalheiro preto',
    acab: (z) => ({ piso: { [z]: 'cer-grafite' }, parede: { [z]: X('azulejo-grafite') }, rodape: { [z]: 'preto7' }, luz: { [z]: { temp: 'fria' } } }),
    itens: (a) => [a.espelho('espelholedred'), a.armario('armarioespelho3'), a.toalha('toalheiro', { cor: '#2b2b2b' }), a.chao('lixeirapedal', { cor: '#2b2b2b' })],
  },
  {
    id: 'spa', nome: 'Spa em mármore e pastilha', resumo: 'Piso de mármore, pastilha nas paredes, espelho com led, bandeja, cesto e toalheiro',
    acab: (z) => ({ piso: { [z]: 'marmore' }, parede: { [z]: X('pastilha') }, rodape: { [z]: 'nenhum' }, luz: { [z]: { temp: 'quente' } } }),
    itens: (a) => [a.espelho('espelholed'), a.armario('armariosobrevaso', { cor: '#c9bfae' }), a.toalha('toalheiro', { cor: '#d1a54a' }), a.chao('cestoroupa', { cor: '#c9a77c' })],
  },
  {
    id: 'seguro', nome: 'Seguro, com piso antiderrapante', resumo: 'Piso antiderrapante, cores claras, banquinho para sentar no banho e luz neutra',
    acab: (z) => ({ piso: { [z]: 'cer-banho' }, parede: { [z]: T('#e9e1d3') }, rodape: { [z]: 'branco7' }, luz: { [z]: { temp: 'neutra' } } }),
    itens: (a) => [a.espelho('espelholed'), a.armario('armariosobrevaso', { cor: '#f1efea' }), a.toalha('toalheiro'), a.chao('banquinho', { cor: '#f1efea' })],
  },
];

const AMBIENTES = [['meio', 'b1'], ['meio', 'b2'], ['ponta', 'b1'], ['ponta', 'b2'], ['pcd', 'b1']];
const NOME_BANHO = { 'meio:b1': 'Banheiro 1', 'meio:b2': 'Banheiro 2', 'ponta:b1': 'Banheiro 1', 'ponta:b2': 'Banheiro 2 (suíte)', 'pcd:b1': 'Banheiro acessível' };

export const MOD_BANHOS = AMBIENTES.flatMap(([tip, zona]) => ESTILOS.map((e) => ({
  id: `banho-${e.id}-${tip}-${zona}`, zona, tips: [tip], nome: e.nome, resumo: e.resumo, comodo: NOME_BANHO[`${tip}:${zona}`],
  acab: e.acab(zona), itens: e.itens(ANC[`${tip}:${zona}`]),
})));
