// Materiais dos móveis, ferragens (puxadores e acabamentos de metal), frentes de portas e gavetas,
// mecanismos de gaveta, tampas de baú e tampos de bancada.
// Cada material tem um desenho procedural (src/tex/draw.js + draw-extra.js) ou só cor e brilho.
// `tinge`: o material usa a cor escolhida no móvel (lacas, tecidos, couro sintético). Sem `tinge`, a cor é a do próprio
// material (madeiras, pedras, metais) e escolher uma cor depois volta o móvel para pintura lisa.
// `tile`: lado, em metros, que a textura cobre no móvel.

const M = (id, nome, grupo, cor, extra = {}) => ({ id, nome, grupo, cor, rough: 0.5, metal: 0, ...extra });
const MAD = (id, nome, base, veio, extra = {}) => M(id, nome, 'Madeiras e lâminas', base, { rough: 0.55, tile: 0.7, tex: { draw: 'madeiraVeio', args: { base, veio, ...(extra.args || {}) } }, ...extra });
const MEL = (id, nome, base, veio, extra = {}) => M(id, nome, 'Melamina (MDF/MDP revestido)', base, { rough: 0.62, tile: 0.8, tex: { draw: 'madeiraVeio', args: { base, veio, contraste: 0.55, poros: 0.15, tipo: 'fiada', ...(extra.args || {}) } }, ...extra });
const PED = (id, nome, cor, draw, args, extra = {}) => M(id, nome, 'Pedras', cor, { rough: 0.22, tile: 0.9, tex: { draw, args }, ...extra });
const MET = (id, nome, cor, rough, metal = 0.9, extra = {}) => M(id, nome, 'Metais', cor, { rough, metal, ...extra });
const TEC = (id, nome, tipo, extra = {}) => M(id, nome, 'Tecidos', '#ffffff', { tinge: true, rough: 0.95, tile: 0.22, tex: { draw: 'tecidoTrama', args: { tipo } }, ...extra });

export const MATERIAIS = [
  // ---------------------------------------------------------------- madeiras maciças e lâminas naturais
  MAD('mad-carvalho', 'Carvalho natural', '#c9a77c', '#7a5a36', { args: { tipo: 'catedral' } }),
  MAD('mad-carvalho-eur', 'Carvalho europeu', '#b8925f', '#6a4a2a', { args: { tipo: 'catedral', contraste: 1.2 } }),
  MAD('mad-carvalho-cinza', 'Carvalho tingido cinza', '#9b958b', '#4f4b45', { args: { tipo: 'catedral' } }),
  MAD('mad-carvalho-branco', 'Carvalho branqueado', '#ddd0bb', '#9c8a6e', { args: { tipo: 'catedral', contraste: 0.8 } }),
  MAD('mad-freijo', 'Freijó', '#a5774b', '#5a3a20', { args: { tipo: 'fiada' } }),
  MAD('mad-nogueira', 'Nogueira americana', '#6e4a31', '#2e1b10', { args: { tipo: 'catedral' } }),
  MAD('mad-imbuia', 'Imbuia', '#5a3d28', '#22150c', { args: { tipo: 'catedral', contraste: 1.2 } }),
  MAD('mad-cumaru', 'Cumaru', '#8a5a36', '#3e2312', { args: { tipo: 'fiada', densidade: 1.3 } }),
  MAD('mad-ipe', 'Ipê', '#6f4a2e', '#2f1c0e', { args: { tipo: 'fiada', densidade: 1.4 } }),
  MAD('mad-jequitiba', 'Jequitibá rosa', '#c8916a', '#7a4a2a', { args: { tipo: 'reta' } }),
  MAD('mad-peroba', 'Peroba-rosa', '#b07b55', '#6a3f22', { args: { tipo: 'reta' } }),
  MAD('mad-tauari', 'Tauari', '#d9c3a0', '#9c8460', { args: { tipo: 'fiada', contraste: 0.7 } }),
  MAD('mad-teca', 'Teca', '#a7763f', '#5a3a18', { args: { tipo: 'catedral' } }),
  MAD('mad-pinus', 'Pinus', '#e0c08e', '#a4783f', { args: { tipo: 'catedral', contraste: 1.1 } }),
  MAD('mad-eucalipto', 'Eucalipto', '#c79a74', '#7d5236', { args: { tipo: 'reta' } }),
  MAD('mad-demolicao', 'Madeira de demolição', '#7d5b3e', '#2e1e12', { args: { tipo: 'reta', contraste: 1.6, poros: 1.2, tabuas: 5 }, rough: 0.8 }),
  MAD('mad-ebanizada', 'Madeira ebanizada', '#2b2220', '#0d0a09', { args: { tipo: 'fiada', contraste: 0.6 }, rough: 0.45 }),
  M('mad-bambu', 'Bambu', 'Madeiras e lâminas', '#d6b779', { rough: 0.5, tile: 0.4, tex: { draw: 'bambu', args: { base: '#d6b779' } } }),
  M('mad-multilaminado', 'Multilaminado (compensado)', 'Madeiras e lâminas', '#d9bf98', { rough: 0.6, tile: 0.6, tex: { draw: 'multilaminado', args: { base: '#d9bf98' } } }),
  M('mad-osb', 'OSB', 'Madeiras e lâminas', '#c8a46c', { rough: 0.8, tile: 0.6, tex: { draw: 'osb', args: { base: '#c8a46c' } } }),
  M('mad-mdf-cru', 'MDF cru', 'Madeiras e lâminas', '#b99a72', { rough: 0.85, tile: 0.5, tex: { draw: 'cortica', args: { cor: '#b99a72' } } }),

  // ---------------------------------------------------------------- melamina: o padrão de marcenaria mais comum
  M('mel-branco', 'Branco TX', 'Melamina (MDF/MDP revestido)', '#f1efea', { rough: 0.6 }),
  M('mel-branco-brilho', 'Branco brilho', 'Melamina (MDF/MDP revestido)', '#f6f5f2', { rough: 0.18, clear: 0.5 }),
  M('mel-cinza-cristal', 'Cinza cristal', 'Melamina (MDF/MDP revestido)', '#c9c9c6', { rough: 0.6 }),
  M('mel-grafite', 'Grafite', 'Melamina (MDF/MDP revestido)', '#4b4e50', { rough: 0.6 }),
  M('mel-preto', 'Preto TX', 'Melamina (MDF/MDP revestido)', '#232324', { rough: 0.6 }),
  M('mel-areia', 'Areia', 'Melamina (MDF/MDP revestido)', '#d9ccb6', { rough: 0.6 }),
  M('mel-verde', 'Verde sálvia', 'Melamina (MDF/MDP revestido)', '#a9b4a0', { rough: 0.6 }),
  M('mel-azul', 'Azul profundo', 'Melamina (MDF/MDP revestido)', '#33475b', { rough: 0.6 }),
  M('mel-terracota', 'Terracota', 'Melamina (MDF/MDP revestido)', '#b46a4c', { rough: 0.6 }),
  MEL('mel-carvalho-claro', 'Carvalho claro', '#d3b892', '#9a7d58'),
  MEL('mel-carvalho-mel', 'Carvalho mel', '#c19463', '#8a5f34'),
  MEL('mel-freijo', 'Freijó', '#b38556', '#6f4a28'),
  MEL('mel-nogueira', 'Nogueira', '#7a5238', '#3c2416'),
  MEL('mel-louro', 'Louro-preto', '#6d5440', '#2e2016'),
  MEL('mel-carvalho-cinza', 'Carvalho cinza', '#a7a19a', '#605a52'),
  MEL('mel-nordico', 'Nórdico (madeira clara)', '#e1d3bd', '#b49e7d'),

  // ---------------------------------------------------------------- MDF laqueado e pinturas (usa a cor escolhida)
  M('laca-fosca', 'Laca fosca', 'MDF laqueado e pintura', '#f1efea', { tinge: true, rough: 0.6 }),
  M('laca-acetinada', 'Laca acetinada', 'MDF laqueado e pintura', '#f1efea', { tinge: true, rough: 0.34 }),
  M('laca-brilho', 'Laca alto brilho', 'MDF laqueado e pintura', '#f1efea', { tinge: true, rough: 0.08, clear: 1 }),
  M('laca-texturizada', 'Pintura texturizada', 'MDF laqueado e pintura', '#f1efea', { tinge: true, rough: 0.9, tile: 0.4, tex: { draw: 'tecidoTrama', args: { tipo: 'suede' } } }),
  M('laminado-formica', 'Laminado plástico (fórmica)', 'MDF laqueado e pintura', '#f1efea', { tinge: true, rough: 0.4 }),
  M('pintura-eletro', 'Pintura eletrostática (metal)', 'MDF laqueado e pintura', '#2b2b2b', { tinge: true, rough: 0.45, metal: 0.25 }),

  // ---------------------------------------------------------------- pedras e cimentícios
  PED('ped-carrara', 'Mármore Carrara', '#efeeeb', 'pedraMarmore', { cor: '#efeeeb', veio: '#8f9196' }, { rough: 0.15 }),
  PED('ped-calacatta', 'Mármore Calacatta', '#f4f1ea', 'pedraMarmore', { cor: '#f4f1ea', veio: '#9a8f7e', veio2: '#b8925f', grosso: 1.6 }, { rough: 0.12 }),
  PED('ped-marquina', 'Mármore Nero Marquina', '#1f1f21', 'pedraMarmore', { cor: '#1f1f21', veio: '#e9e7e2', forca: 1.2 }, { rough: 0.15 }),
  PED('ped-verde-guatemala', 'Mármore verde Guatemala', '#2d4a3e', 'pedraMarmore', { cor: '#2d4a3e', veio: '#cfe0d5', forca: 1.3 }, { rough: 0.15 }),
  PED('ped-travertino', 'Travertino romano', '#d9c8aa', 'travertino', { cor: '#d9c8aa' }, { rough: 0.45 }),
  PED('ped-sao-gabriel', 'Granito preto São Gabriel', '#1e1d1c', 'granitoPontos', { cor: '#1e1d1c', pontos: ['#0c0b0a', '#3e3a36', '#8a8178'], densidade: 0.8 }),
  PED('ped-preto-absoluto', 'Granito preto absoluto', '#141415', 'granitoPontos', { cor: '#141415', pontos: ['#0a0a0a', '#262626'], densidade: 0.5 }, { rough: 0.12 }),
  PED('ped-branco-itaunas', 'Granito branco Itaúnas', '#e9e4da', 'granitoPontos', { cor: '#e9e4da', pontos: ['#b8ad9c', '#8f8676', '#d9cfbf'], densidade: 0.6, tam: 1.3 }),
  PED('ped-branco-dallas', 'Granito branco Dallas', '#e3e1dc', 'granitoPontos', { cor: '#e3e1dc', pontos: ['#2a2a2a', '#8a8a8a', '#c9c3b8'], densidade: 0.55, tam: 1.4 }),
  PED('ped-verde-ubatuba', 'Granito verde Ubatuba', '#1f2a24', 'granitoPontos', { cor: '#1f2a24', pontos: ['#0d1410', '#4f6b55', '#c9b06a'], densidade: 1 }),
  PED('ped-cinza-andorinha', 'Granito cinza Andorinha', '#7e7f80', 'granitoPontos', { cor: '#7e7f80', pontos: ['#2a2a2c', '#c9c9c9', '#5a5a5c'], densidade: 1 }),
  PED('ped-amarelo-ornamental', 'Granito amarelo ornamental', '#cbb593', 'granitoPontos', { cor: '#cbb593', pontos: ['#7a6a52', '#efe2c8', '#3a3128'], densidade: 0.9, tam: 1.3 }),
  PED('ped-quartzo-branco', 'Quartzo branco', '#f2f1ee', 'quartzo', { cor: '#f2f1ee', ponto: '#cfccc5' }, { rough: 0.1 }),
  PED('ped-quartzo-cinza', 'Quartzo cinza', '#a9a8a4', 'quartzo', { cor: '#a9a8a4', ponto: '#6f6e6b' }, { rough: 0.12 }),
  PED('ped-quartzo-preto', 'Quartzo preto', '#232325', 'quartzo', { cor: '#232325', ponto: '#4a4a4d', brilho: '#9a9a9c' }, { rough: 0.1 }),
  PED('ped-nanoglass', 'Nanoglass branco', '#f7f7f5', 'quartzo', { cor: '#f7f7f5', ponto: '#ecebe8' }, { rough: 0.05, clear: 0.6 }),
  PED('ped-granilite', 'Granilite (terrazzo)', '#e9e5dd', 'terrazzo', { cor: '#e9e5dd' }, { rough: 0.3 }),
  PED('ped-terrazzo-cor', 'Terrazzo colorido', '#efe8de', 'terrazzo', { cor: '#efe8de', lascas: ['#c47a5a', '#7d9d8b', '#d1a54a', '#2f3e56'], tam: 1.4 }, { rough: 0.3 }),
  PED('ped-ardosia', 'Ardósia', '#4a4f52', 'ardosia', { cor: '#4a4f52', n: 1 }, { rough: 0.6 }),
  PED('ped-concreto', 'Concreto aparente', '#9e9d98', 'concreto', { cor: '#9e9d98', furos: false }, { rough: 0.8, tile: 1.2 }),
  PED('ped-cimento', 'Cimento queimado', '#a8a8a4', 'cimento', { cor: '#a8a8a4' }, { rough: 0.55, tile: 1.4 }),

  // ---------------------------------------------------------------- metais
  MET('met-inox', 'Inox escovado', '#c9ccd0', 0.32, 0.9, { tile: 0.5, tex: { draw: 'metalEscovado', args: { cor: '#c9ccd0' } } }),
  MET('met-cromado', 'Cromado', '#e6e8ea', 0.06, 1),
  MET('met-aluminio', 'Alumínio anodizado', '#b9bcc0', 0.35, 0.85),
  MET('met-preto', 'Aço preto fosco', '#232325', 0.55, 0.6),
  MET('met-grafite', 'Grafite (titânio)', '#55585c', 0.4, 0.8),
  MET('met-latao', 'Latão escovado', '#c9a05a', 0.32, 0.9, { tile: 0.5, tex: { draw: 'metalEscovado', args: { cor: '#c9a05a' } } }),
  MET('met-dourado', 'Dourado polido', '#d8b46a', 0.12, 1),
  MET('met-cobre', 'Cobre', '#b87333', 0.3, 0.9),
  MET('met-rose', 'Rosé gold', '#c99a86', 0.25, 0.9),
  MET('met-bronze', 'Bronze', '#8c6b4a', 0.35, 0.85),
  MET('met-champanhe', 'Champanhe', '#b8a487', 0.3, 0.85),
  MET('met-corten', 'Aço corten (oxidado)', '#8a4b2a', 0.85, 0.3, { tile: 0.8, tex: { draw: 'concreto', args: { cor: '#8a4b2a', furos: false } } }),
  MET('met-ferro', 'Ferro fundido', '#3a3836', 0.7, 0.5),

  // ---------------------------------------------------------------- vidros e espelhos
  M('vid-incolor', 'Vidro incolor', 'Vidros e espelhos', '#dbe9ef', { rough: 0.05, opac: 0.25 }),
  M('vid-fume', 'Vidro fumê', 'Vidros e espelhos', '#4a5560', { rough: 0.05, opac: 0.55 }),
  M('vid-bronze', 'Vidro bronze', 'Vidros e espelhos', '#9a7a5a', { rough: 0.05, opac: 0.5 }),
  M('vid-jateado', 'Vidro jateado', 'Vidros e espelhos', '#e8eef0', { rough: 0.6, opac: 0.75 }),
  M('vid-canelado', 'Vidro canelado', 'Vidros e espelhos', '#e3ecef', { rough: 0.15, opac: 0.6, tile: 0.3, tex: { draw: 'canelado', args: { base: '#e3ecef', n: 24 } } }),
  M('vid-lacado', 'Vidro lacado (pintado)', 'Vidros e espelhos', '#f1efea', { tinge: true, rough: 0.04, clear: 1 }),
  M('esp-prata', 'Espelho prata', 'Vidros e espelhos', '#dfe7ea', { rough: 0.02, metal: 1 }),
  M('esp-bronze', 'Espelho bronze', 'Vidros e espelhos', '#b89470', { rough: 0.03, metal: 1 }),
  M('esp-fume', 'Espelho fumê', 'Vidros e espelhos', '#6d7378', { rough: 0.03, metal: 1 }),

  // ---------------------------------------------------------------- tecidos (usam a cor escolhida)
  TEC('tec-linho', 'Linho', 'linho'),
  TEC('tec-algodao', 'Algodão', 'algodao'),
  TEC('tec-sarja', 'Sarja', 'sarja'),
  TEC('tec-boucle', 'Bouclê', 'boucle', { rough: 1 }),
  TEC('tec-veludo', 'Veludo', 'veludo', { rough: 0.7, sheen: 1 }),
  TEC('tec-chenille', 'Chenille', 'chenille'),
  TEC('tec-suede', 'Suede (camurça sintética)', 'suede', { rough: 0.85, sheen: 0.4 }),
  TEC('tec-tricot', 'Tricô', 'tricot', { tile: 0.3 }),
  TEC('tec-jacquard', 'Jacquard', 'jacquard', { tile: 0.3 }),
  TEC('tec-impermeavel', 'Tecido impermeável (área externa)', 'algodao', { rough: 0.6 }),

  // ---------------------------------------------------------------- couros
  M('cou-caramelo', 'Couro natural caramelo', 'Couros', '#a0612f', { rough: 0.55, tile: 0.4, tex: { draw: 'couro', args: { cor: '#a0612f' } } }),
  M('cou-conhaque', 'Couro conhaque', 'Couros', '#7a3f22', { rough: 0.55, tile: 0.4, tex: { draw: 'couro', args: { cor: '#7a3f22' } } }),
  M('cou-preto', 'Couro preto', 'Couros', '#1e1b19', { rough: 0.5, tile: 0.4, tex: { draw: 'couro', args: { cor: '#1e1b19' } } }),
  M('cou-offwhite', 'Couro off-white', 'Couros', '#e8e0d2', { rough: 0.55, tile: 0.4, tex: { draw: 'couro', args: { cor: '#e8e0d2' } } }),
  M('cou-sintetico', 'Couro sintético (cor escolhida)', 'Couros', '#ffffff', { tinge: true, rough: 0.45, tile: 0.4, tex: { draw: 'couro', args: { cor: '#ffffff', grao: 0.6 } } }),
  M('cou-costurado', 'Couro com pesponto', 'Couros', '#ffffff', { tinge: true, rough: 0.5, tile: 0.35, tex: { draw: 'couro', args: { cor: '#ffffff', costura: true } } }),

  // ---------------------------------------------------------------- fibras naturais e outros
  M('fib-palhinha', 'Palhinha indiana', 'Fibras naturais', '#d9bf8c', { rough: 0.7, tile: 0.14, tex: { draw: 'palhinha', args: {} } }),
  M('fib-rattan', 'Rattan natural', 'Fibras naturais', '#c9a06a', { rough: 0.75, tile: 0.2, tex: { draw: 'rattan', args: {} } }),
  M('fib-rattan-escuro', 'Rattan escuro', 'Fibras naturais', '#7d5a32', { rough: 0.75, tile: 0.2, tex: { draw: 'rattan', args: { cor: '#8d6638', escuro: '#3e2a16' } } }),
  M('fib-sisal', 'Sisal / junco', 'Fibras naturais', '#cdbb98', { rough: 0.95, tile: 0.3, tex: { draw: 'fibraNatural', args: { cor: '#cdbb98' } } }),
  M('fib-cortica', 'Cortiça', 'Fibras naturais', '#b98c5a', { rough: 0.9, tile: 0.4, tex: { draw: 'cortica', args: { cor: '#b98c5a' } } }),
  M('out-acrilico', 'Acrílico (cor escolhida)', 'Outros', '#ffffff', { tinge: true, rough: 0.05, opac: 0.7, clear: 1 }),
  M('out-plastico', 'Plástico / polipropileno', 'Outros', '#ffffff', { tinge: true, rough: 0.45 }),
  M('out-ceramica', 'Cerâmica esmaltada', 'Outros', '#ffffff', { tinge: true, rough: 0.12, clear: 0.6 }),
  M('out-concreto-leve', 'Fibrocimento', 'Outros', '#a6a49e', { rough: 0.85, tile: 1, tex: { draw: 'cimento', args: { cor: '#a6a49e' } } }),
];
export const materialPorId = Object.fromEntries(MATERIAIS.map((m) => [m.id, m]));

// Grupos oferecidos conforme a paleta do móvel
const GRUPOS_PALETA = {
  madeira: ['Madeiras e lâminas', 'Melamina (MDF/MDP revestido)', 'MDF laqueado e pintura', 'Pedras', 'Metais', 'Vidros e espelhos', 'Fibras naturais', 'Couros', 'Outros'],
  tecido: ['Tecidos', 'Couros', 'Fibras naturais', 'Outros'],
  metal: ['Metais', 'MDF laqueado e pintura', 'Vidros e espelhos', 'Madeiras e lâminas', 'Outros'],
};
export function gruposDoMaterial(paleta, secundario = false) {
  if (secundario) return [...new Set([...GRUPOS_PALETA.madeira, 'Tecidos'])];
  return GRUPOS_PALETA[paleta] || null;
}

// ---------------------------------------------------------------- ferragens
export const FERRAGENS = [
  { id: 'inox', nome: 'Inox escovado', cor: '#b9bcc0', rough: 0.35, metal: 0.85 },
  { id: 'cromado', nome: 'Cromado', cor: '#e2e4e6', rough: 0.08, metal: 1 },
  { id: 'preto', nome: 'Preto fosco', cor: '#1f1f21', rough: 0.6, metal: 0.4 },
  { id: 'grafite', nome: 'Grafite', cor: '#4b4e52', rough: 0.45, metal: 0.7 },
  { id: 'branco', nome: 'Branco', cor: '#f2f2f0', rough: 0.4, metal: 0.1 },
  { id: 'dourado', nome: 'Dourado escovado', cor: '#c9a05a', rough: 0.32, metal: 0.9 },
  { id: 'latao', nome: 'Latão envelhecido', cor: '#8f7442', rough: 0.5, metal: 0.85 },
  { id: 'cobre', nome: 'Cobre', cor: '#b87333', rough: 0.3, metal: 0.9 },
  { id: 'rose', nome: 'Rosé', cor: '#c99a86', rough: 0.28, metal: 0.9 },
  { id: 'champanhe', nome: 'Champanhe', cor: '#b8a487', rough: 0.3, metal: 0.85 },
  { id: 'bronze', nome: 'Bronze', cor: '#8c6b4a', rough: 0.35, metal: 0.85 },
  { id: 'madeira', nome: 'Madeira', cor: '#a5774b', rough: 0.55, metal: 0, madeira: true },
  { id: 'couro-caramelo', nome: 'Couro caramelo', cor: '#a0612f', rough: 0.6, metal: 0 },
  { id: 'couro-preto', nome: 'Couro preto', cor: '#26211e', rough: 0.6, metal: 0 },
  { id: 'acrilico', nome: 'Acrílico cristal', cor: '#e8f0f2', rough: 0.05, metal: 0, opac: 0.55 },
];
export const ferragemPorId = Object.fromEntries(FERRAGENS.map((f) => [f.id, f]));

export const PUXADORES = [
  { id: 'barra', nome: 'Barra reta', desc: 'Barra retangular afastada da frente.' },
  { id: 'tubo', nome: 'Tubular', desc: 'Tubo redondo sobre dois apoios.' },
  { id: 'longo', nome: 'Barra longa', desc: 'Barra que acompanha quase toda a frente.' },
  { id: 'perfil', nome: 'Perfil de alumínio', desc: 'Perfil fino na borda da porta ou da gaveta, de ponta a ponta.' },
  { id: 'cava', nome: 'Cava usinada', desc: 'Rasgo na própria frente para puxar com os dedos.' },
  { id: 'gola', nome: 'Perfil cava (gola)', desc: 'Canal metálico entre as frentes, sem puxador aparente.' },
  { id: 'borda', nome: 'Puxador de borda', desc: 'Peça discreta presa no topo da frente.' },
  { id: 'botao', nome: 'Botão (pomo)', desc: 'Puxador de um ponto só.' },
  { id: 'concha', nome: 'Concha', desc: 'Concha de puxar por baixo, clássica em gavetas.' },
  { id: 'alca', nome: 'Alça em arco', desc: 'Alça curva, estilo retrô.' },
  { id: 'couro', nome: 'Alça de couro', desc: 'Tira de couro presa por dois parafusos.' },
  { id: 'argola', nome: 'Argola', desc: 'Argola pendurada em uma base redonda.' },
  { id: 'embutido', nome: 'Embutido redondo', desc: 'Concha redonda rente à frente.' },
  { id: 'toque', nome: 'Sem puxador (fecho toque)', desc: 'Abre ao empurrar a frente. Nenhuma peça aparente.' },
];
export const puxadorPorId = Object.fromEntries(PUXADORES.map((p) => [p.id, p]));

export const FRENTES = [
  { id: 'lisa', nome: 'Lisa' },
  { id: 'shaker', nome: 'Shaker (moldura reta)' },
  { id: 'provencal', nome: 'Provençal (almofada)' },
  { id: 'frisada', nome: 'Frisos horizontais' },
  { id: 'ripada', nome: 'Ripada' },
  { id: 'canelada', nome: 'Canelada' },
  { id: 'palhinha', nome: 'Com palhinha' },
  { id: 'vidro', nome: 'Vidro com perfil' },
  { id: 'vidroCanelado', nome: 'Vidro canelado com perfil' },
  { id: 'espelho', nome: 'Espelho' },
];
export const frentePorId = Object.fromEntries(FRENTES.map((f) => [f.id, f]));

// Corrediças: quanto a gaveta sai (fração da profundidade útil) e se precisa de puxador
export const MECANISMOS_GAVETA = [
  { id: 'comum', nome: 'Corrediça comum', desc: 'Abre cerca de 3/4 da gaveta.', sai: 0.72 },
  { id: 'telescopica', nome: 'Telescópica (abertura total)', desc: 'A gaveta sai inteira; dá para ver o fundo.', sai: 0.96 },
  { id: 'amortecida', nome: 'Telescópica com amortecedor', desc: 'Abertura total e fechamento suave.', sai: 0.96 },
  { id: 'toque', nome: 'Fecho toque (tip-on)', desc: 'Abre ao empurrar; dispensa puxador.', sai: 0.92, semPux: true },
];
export const mecanismoPorId = Object.fromEntries(MECANISMOS_GAVETA.map((m) => [m.id, m]));
export const INTERIORES_GAVETA = [
  { id: 'vazio', nome: 'Vazia' },
  { id: 'talheres', nome: 'Organizador de talheres' },
  { id: 'colmeia', nome: 'Colmeia (divisórias)' },
  { id: 'panelas', nome: 'Panelas e potes' },
  { id: 'roupas', nome: 'Roupas dobradas' },
];

export const TAMPAS_BAU = [
  { id: 'dobradica', nome: 'Dobradiça comum', desc: 'A tampa gira até ficar de pé.' },
  { id: 'pistao', nome: 'Pistão a gás', desc: 'Abre sozinha e fica parada no meio, com dois pistões aparentes.' },
  { id: 'solta', nome: 'Tampa solta', desc: 'A tampa sai inteira, sem dobradiça.' },
];

// Tampos de bancada, balcão e gabinete. Os ids antigos (granito, preto, branco...) continuam valendo.
export const TAMPOS = [
  { id: 'granito', nome: 'Granito cinza (padrão)' },
  { id: 'ped-sao-gabriel', nome: 'Granito preto São Gabriel', mat: 'ped-sao-gabriel' },
  { id: 'ped-preto-absoluto', nome: 'Granito preto absoluto', mat: 'ped-preto-absoluto' },
  { id: 'ped-branco-itaunas', nome: 'Granito branco Itaúnas', mat: 'ped-branco-itaunas' },
  { id: 'ped-branco-dallas', nome: 'Granito branco Dallas', mat: 'ped-branco-dallas' },
  { id: 'ped-verde-ubatuba', nome: 'Granito verde Ubatuba', mat: 'ped-verde-ubatuba' },
  { id: 'ped-cinza-andorinha', nome: 'Granito cinza Andorinha', mat: 'ped-cinza-andorinha' },
  { id: 'ped-amarelo-ornamental', nome: 'Granito amarelo ornamental', mat: 'ped-amarelo-ornamental' },
  { id: 'ped-carrara', nome: 'Mármore Carrara', mat: 'ped-carrara' },
  { id: 'ped-calacatta', nome: 'Mármore Calacatta', mat: 'ped-calacatta' },
  { id: 'ped-marquina', nome: 'Mármore Nero Marquina', mat: 'ped-marquina' },
  { id: 'ped-travertino', nome: 'Travertino', mat: 'ped-travertino' },
  { id: 'ped-quartzo-branco', nome: 'Quartzo branco', mat: 'ped-quartzo-branco' },
  { id: 'ped-quartzo-cinza', nome: 'Quartzo cinza', mat: 'ped-quartzo-cinza' },
  { id: 'ped-quartzo-preto', nome: 'Quartzo preto', mat: 'ped-quartzo-preto' },
  { id: 'ped-nanoglass', nome: 'Nanoglass', mat: 'ped-nanoglass' },
  { id: 'ped-granilite', nome: 'Granilite', mat: 'ped-granilite' },
  { id: 'ped-terrazzo-cor', nome: 'Terrazzo colorido', mat: 'ped-terrazzo-cor' },
  { id: 'ped-cimento', nome: 'Cimento queimado', mat: 'ped-cimento' },
  { id: 'concreto', nome: 'Concreto liso' },
  { id: 'branco', nome: 'Branco liso (quartzo ou corian)' },
  { id: 'preto', nome: 'Preto liso' },
  { id: 'madeira', nome: 'Madeira clara' },
  { id: 'madeiraEscura', nome: 'Madeira escura' },
  { id: 'mad-freijo', nome: 'Madeira maciça freijó', mat: 'mad-freijo' },
  { id: 'mad-carvalho', nome: 'Madeira maciça carvalho', mat: 'mad-carvalho' },
  { id: 'mad-multilaminado', nome: 'Multilaminado', mat: 'mad-multilaminado' },
  { id: 'laminado-branco', nome: 'Laminado plástico branco', mat: 'mel-branco' },
  { id: 'laminado-madeirado', nome: 'Laminado plástico madeirado', mat: 'mel-carvalho-mel' },
  { id: 'inox', nome: 'Inox' },
  { id: 'met-inox', nome: 'Inox escovado', mat: 'met-inox' },
];
export const tampoPorId = Object.fromEntries(TAMPOS.map((t) => [t.id, t]));

// O que cada modelo do catálogo deixa trocar. O 3D também informa (g.userData.recursos) e a interface junta as duas fontes.
export function recursosDoCatalogo(c) {
  const r = { pux: false, frente: false, gav: false, tampo: false, tampa: false };
  if (!c) return r;
  const cfg = c.cfg || {};
  const comp = cfg.comp || [];
  if (c.modelo === 'armario' || c.modelo === 'aereo') {
    r.pux = !cfg.espelho; r.frente = comp.length ? comp.some(([t]) => ['portas', 'gav', 'flap'].includes(t)) : true;
    r.gav = comp.some(([t]) => t === 'gav'); r.tampo = !!cfg.tampo;
  }
  if (c.modelo === 'guardaRoupa') { r.pux = true; r.frente = true; r.gav = true; }
  if (c.modelo === 'gaveteiro') { r.pux = true; r.frente = true; r.gav = true; r.tampo = !!c.tampo; }
  if (c.modelo === 'acess' && cfg.k === 'bau') { r.pux = true; r.tampa = true; }
  return r;
}
