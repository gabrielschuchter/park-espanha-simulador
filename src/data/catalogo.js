// Catálogo de móveis para apartamentos compactos. Medidas em metros (L × P × A).
// `frente`: faixa livre recomendada à frente do móvel (abrir portas, gavetas, sentar).
// `parede`: item fixado na parede (encosta o fundo na parede ao arrastar).
// `livre`: não participa da checagem de colisão (tapetes).
// `teto`: fixado no forro (a altura acompanha o rebaixo do cômodo). `luz`: emite luz (tipo, intensidade, altura relativa).
import { ITENS_COZSALA, CATEGORIAS_COZSALA } from './catalogo-cozsala.js';

import { ITENS_PRESETS } from './catalogo-presets.js';
import { CATALOGO_CASA, CATEGORIAS_CASA } from './catalogo-casa.js';

import { CATALOGO_ESCRITORIO, CATEGORIAS_ESCRITORIO } from './catalogo-escritorio.js';

import { CATALOGO_LAR, CATEGORIAS_LAR } from './catalogo-lar.js';

export const CORES = {
  tecido: [
    ['#6f6a64', 'Grafite'], ['#c9bfae', 'Linho'], ['#7d8461', 'Oliva'],
    ['#b46a4c', 'Terracota'], ['#3f5f6b', 'Petróleo'], ['#d1a54a', 'Mostarda'], ['#e8e3da', 'Off-white'],
  ],
  madeira: [
    ['#c9a77c', 'Carvalho claro'], ['#a5774b', 'Freijó'], ['#6e4a31', 'Nogueira'],
    ['#f1efea', 'Branco'], ['#2f2e2c', 'Preto'], ['#9aa29a', 'Verde-acinzentado'],
  ],
  metal: [['#2b2b2b', 'Preto'], ['#e9e9e9', 'Branco'], ['#b9bcc0', 'Inox']],
};

export const CATEGORIAS = [
  { id: 'sala', nome: 'Sala' },
  { id: 'quarto', nome: 'Quartos' },
  { id: 'cozinha', nome: 'Cozinha: armários' },
  { id: 'eletro', nome: 'Eletrodomésticos' },
  { id: 'jantar', nome: 'Mesas e cadeiras' },
  { id: 'banheiro', nome: 'Banheiro' },
  { id: 'servico', nome: 'Serviço' },
  { id: 'trabalho', nome: 'Trabalho' },
  ...CATEGORIAS_ESCRITORIO,
  { id: 'luz', nome: 'Iluminação' },
  { id: 'deco', nome: 'Decoração' },
  { id: 'escala', nome: 'Medidas e escala' },
  { id: 'meu', nome: 'Meus móveis' },
];
// categorias extras entram logo depois da categoria indicada em `depoisDe`
for (const k of CATEGORIAS_COZSALA) CATEGORIAS.splice(CATEGORIAS.findIndex((c) => c.id === k.depoisDe) + 1, 0, { id: k.id, nome: k.nome });

// categorias do catálogo "lar" entram logo depois da categoria indicada em `depoisDe`
for (const k of CATEGORIAS_LAR) CATEGORIAS.splice(CATEGORIAS.findIndex((c) => c.id === k.depoisDe) + 1, 0, { id: k.id, nome: k.nome });

const I = (id, cat, nome, w, d, h, modelo, extra = {}) => ({ id, cat, nome, w, d, h, modelo, elev: 0, ...extra });

export const CATALOGO = [
  // ------------------------------------------------------------------ Sala
  I('sofa3', 'sala', 'Sofá 3 lugares', 2.20, 0.92, 0.85, 'sofa', { cor: '#c9bfae', paleta: 'tecido', frente: 0.40 }),
  I('sofa2', 'sala', 'Sofá 2 lugares', 1.60, 0.88, 0.85, 'sofa', { cor: '#6f6a64', paleta: 'tecido', frente: 0.40 }),
  I('sofa4', 'sala', 'Sofá 4 lugares', 2.60, 0.95, 0.88, 'sofa', { cor: '#7d8461', paleta: 'tecido', frente: 0.40 }),
  I('namoradeira', 'sala', 'Namoradeira', 1.20, 0.82, 0.82, 'sofa', { cor: '#b46a4c', paleta: 'tecido', frente: 0.40 }),
  I('sofaret', 'sala', 'Sofá retrátil', 2.00, 1.00, 0.95, 'sofa', { cor: '#3f5f6b', paleta: 'tecido', retratil: true, frente: 0.40 }),
  I('sofachaise', 'sala', 'Sofá com chaise', 2.30, 1.50, 0.85, 'sofaChaise', { cor: '#c9bfae', paleta: 'tecido' }),
  I('sofacanto', 'sala', 'Sofá de canto em L', 2.60, 1.70, 0.85, 'sofaCanto', { cor: '#6f6a64', paleta: 'tecido' }),
  I('cadeiravaranda', 'sala', 'Poltrona de varanda', 0.62, 0.66, 0.78, 'poltrona', { cor: '#c9a77c', paleta: 'tecido' }),
  I('poltrona', 'sala', 'Poltrona', 0.75, 0.80, 0.85, 'poltrona', { cor: '#b46a4c', paleta: 'tecido' }),
  I('rack', 'sala', 'Rack', 1.80, 0.40, 0.50, 'rack', { cor: '#a5774b', paleta: 'madeira', parede: true }),
  I('racksusp', 'sala', 'Rack suspenso', 1.80, 0.35, 0.30, 'rack', { elev: 0.35, cor: '#c9a77c', paleta: 'madeira', parede: true }),
  I('tv43', 'sala', 'TV 43"', 0.96, 0.06, 0.56, 'tv', { elev: 1.00, parede: true, cor: '#1c1c1c' }),
  I('tv55', 'sala', 'TV 55"', 1.23, 0.06, 0.71, 'tv', { elev: 1.00, parede: true, cor: '#1c1c1c' }),
  I('tv65', 'sala', 'TV 65"', 1.45, 0.06, 0.84, 'tv', { elev: 0.95, parede: true, cor: '#1c1c1c' }),
  I('painel', 'sala', 'Painel ripado', 1.80, 0.04, 1.80, 'painel', { elev: 0.30, parede: true, cor: '#a5774b', paleta: 'madeira' }),
  I('mesacentro', 'sala', 'Mesa de centro', 0.90, 0.55, 0.40, 'mesaCentro', { cor: '#c9a77c', paleta: 'madeira' }),
  I('mesalateral', 'sala', 'Mesa lateral', 0.45, 0.45, 0.55, 'mesaRedonda', { cor: '#2f2e2c', paleta: 'madeira' }),
  I('mesaapoio', 'sala', 'Mesa de apoio pequena', 0.38, 0.38, 0.50, 'mesaRedonda', { cor: '#c9a77c', paleta: 'madeira' }),
  I('aparador', 'sala', 'Aparador', 1.40, 0.40, 0.80, 'armario', { cor: '#c9a77c', paleta: 'madeira', parede: true, frente: 0.50, cfg: { k: 'base', semPlinto: true, comp: [['portas', null, 3]], puxador: 'cava' } }),
  I('buffet', 'sala', 'Buffet com gavetas', 1.60, 0.45, 0.85, 'armario', { cor: '#6e4a31', paleta: 'madeira', parede: true, frente: 0.55, cfg: { k: 'base', comp: [['gav', 0.16, 1], ['portas', null, 3]] } }),
  I('estante', 'sala', 'Estante', 0.80, 0.35, 1.80, 'estante', { cor: '#c9a77c', paleta: 'madeira', parede: true }),
  I('estantegrande', 'sala', 'Estante com nichos', 1.20, 0.35, 2.10, 'armario', { cor: '#f1efea', paleta: 'madeira', parede: true, cfg: { k: 'alto', comp: [['portas', 0.60, 2], ['nicho', null, 1]], livros: true } }),
  // ------------------------------------------------------------------ Quartos
  I('camacasal', 'quarto', 'Cama de casal', 1.38, 1.88, 0.55, 'cama', { cor: '#e8e3da', cor2: '#a5774b', paleta: 'tecido', cabeceira: true }),
  I('camaqueen', 'quarto', 'Cama queen', 1.58, 1.98, 0.55, 'cama', { cor: '#e8e3da', cor2: '#6e4a31', paleta: 'tecido', cabeceira: true }),
  I('camaking', 'quarto', 'Cama king', 1.93, 2.03, 0.55, 'cama', { cor: '#e8e3da', cor2: '#6e4a31', paleta: 'tecido', cabeceira: true }),
  I('camasolteiro', 'quarto', 'Cama de solteiro', 0.88, 1.88, 0.50, 'cama', { cor: '#c9bfae', cor2: '#c9a77c', paleta: 'tecido', cabeceira: true }),
  I('beliche', 'quarto', 'Beliche', 0.98, 1.98, 1.60, 'beliche', { cor: '#f1efea', paleta: 'madeira' }),
  I('berco', 'quarto', 'Berço', 0.72, 1.36, 0.95, 'berco', { cor: '#f1efea', paleta: 'madeira' }),
  I('grcorrer', 'quarto', 'Guarda-roupa de correr', 2.00, 0.60, 2.30, 'guardaRoupa', { cor: '#f1efea', paleta: 'madeira', correr: true, frente: 0.50, parede: true }),
  I('grcorrer3', 'quarto', 'Guarda-roupa de correr 3 portas', 2.70, 0.60, 2.40, 'guardaRoupa', { cor: '#c9a77c', paleta: 'madeira', correr: true, frente: 0.50, parede: true }),
  I('grabrir', 'quarto', 'Guarda-roupa de abrir', 1.40, 0.55, 2.20, 'guardaRoupa', { cor: '#c9a77c', paleta: 'madeira', frente: 0.60, parede: true }),
  I('grabrir6', 'quarto', 'Guarda-roupa de abrir 6 portas', 2.40, 0.58, 2.40, 'guardaRoupa', { cor: '#f1efea', paleta: 'madeira', frente: 0.60, parede: true }),
  I('sapateira', 'quarto', 'Sapateira com gavetas', 0.60, 0.35, 1.20, 'armario', { cor: '#f1efea', paleta: 'madeira', parede: true, frente: 0.45, cfg: { k: 'base', comp: [['gav', null, 4]] } }),
  I('criado', 'quarto', 'Criado-mudo', 0.45, 0.40, 0.55, 'gaveteiro', { cor: '#c9a77c', paleta: 'madeira', parede: true }),
  I('criadosusp', 'quarto', 'Criado-mudo suspenso', 0.40, 0.35, 0.20, 'armario', { elev: 0.30, cor: '#c9a77c', paleta: 'madeira', parede: true, cfg: { k: 'suspenso', comp: [['gav', null, 1]] } }),
  I('comoda', 'quarto', 'Cômoda', 1.00, 0.45, 0.85, 'gaveteiro', { cor: '#f1efea', paleta: 'madeira', frente: 0.50, parede: true }),
  I('comoda6', 'quarto', 'Cômoda com 6 gavetas', 1.20, 0.48, 0.95, 'armario', { cor: '#a5774b', paleta: 'madeira', frente: 0.55, parede: true, cfg: { k: 'base', comp: [['gav', null, 6]] } }),
  I('arara', 'quarto', 'Arara de roupas', 1.00, 0.45, 1.60, 'acess', { cor: '#2b2b2b', cfg: { k: 'arara' } }),
  I('bau', 'quarto', 'Baú / puff com tampa', 0.90, 0.45, 0.45, 'acess', { cor: '#a5774b', paleta: 'madeira', cfg: { k: 'bau' } }),
  I('arsplit', 'quarto', 'Ar-condicionado split', 0.80, 0.22, 0.30, 'split', { elev: 2.15, parede: true, cor: '#f4f4f4' }),
  // ------------------------------------------------------------------ Cozinha e jantar: eletrodomésticos
  I('geladeira', 'eletro', 'Geladeira duplex', 0.70, 0.72, 1.80, 'geladeira', { cor: '#b9bcc0', paleta: 'metal', frente: 0.60, parede: true, cfg: { tipo: 'duplex' } }),
  I('geladeirauma', 'eletro', 'Geladeira de uma porta', 0.55, 0.62, 1.40, 'geladeira', { cor: '#e9e9e9', paleta: 'metal', frente: 0.60, parede: true, cfg: { tipo: 'uma' } }),
  I('geladeirasbs', 'eletro', 'Geladeira side by side', 0.91, 0.73, 1.78, 'geladeira', { cor: '#b9bcc0', paleta: 'metal', frente: 0.70, parede: true, cfg: { tipo: 'sbs' } }),
  I('frigobar', 'eletro', 'Frigobar', 0.50, 0.52, 0.85, 'geladeira', { cor: '#2b2b2b', paleta: 'metal', frente: 0.50, parede: true, cfg: { tipo: 'frigobar' } }),
  I('freezer', 'eletro', 'Freezer horizontal', 0.85, 0.65, 0.85, 'geladeira', { cor: '#e9e9e9', paleta: 'metal', frente: 0.60, parede: true, cfg: { tipo: 'horizontal' } }),
  I('fogao', 'eletro', 'Fogão 4 bocas', 0.52, 0.60, 0.85, 'fogao', { cor: '#e9e9e9', paleta: 'metal', frente: 0.70, parede: true, cfg: { bocas: 4 } }),
  I('fogao5', 'eletro', 'Fogão 5 bocas', 0.76, 0.65, 0.90, 'fogao', { cor: '#b9bcc0', paleta: 'metal', frente: 0.70, parede: true, cfg: { bocas: 5 } }),
  I('cooktop4', 'eletro', 'Cooktop 4 bocas (sobre balcão)', 0.58, 0.50, 0.05, 'cooktop', { elev: 0.90, cor: '#101114', parede: true, cfg: { bocas: 4 } }),
  I('cooktopind', 'eletro', 'Cooktop de indução', 0.60, 0.52, 0.05, 'cooktop', { elev: 0.90, cor: '#101114', parede: true, cfg: { bocas: 4, inducao: true } }),
  I('coifa', 'eletro', 'Coifa de parede', 0.60, 0.50, 0.75, 'coifa', { elev: 1.60, parede: true, cor: '#b9bcc0', paleta: 'metal' }),
  I('coifaslim', 'eletro', 'Coifa slim', 0.60, 0.50, 0.12, 'coifa', { elev: 1.55, parede: true, cor: '#b9bcc0', paleta: 'metal', cfg: { k: 'slim' } }),
  I('lavaloucas', 'eletro', 'Lava-louças', 0.60, 0.60, 0.85, 'lavaLoucas', { cor: '#b9bcc0', paleta: 'metal', frente: 0.80, parede: true }),
  I('microondas', 'eletro', 'Micro-ondas', 0.48, 0.38, 0.28, 'microondas', { elev: 0.90, cor: '#2b2b2b', paleta: 'metal' }),
  I('fornobancada', 'eletro', 'Forno elétrico', 0.50, 0.38, 0.30, 'eletroP', { elev: 0.90, cor: '#2b2b2b', cfg: { k: 'forno-bancada' } }),
  I('airfryer', 'eletro', 'Air fryer', 0.30, 0.35, 0.32, 'eletroP', { elev: 0.90, cor: '#2b2b2b', cfg: { k: 'airfryer' } }),
  I('cafeteira', 'eletro', 'Cafeteira', 0.22, 0.30, 0.32, 'eletroP', { elev: 0.90, cor: '#2b2b2b', cfg: { k: 'cafeteira' } }),
  I('liquidificador', 'eletro', 'Liquidificador', 0.20, 0.20, 0.42, 'eletroP', { elev: 0.90, cor: '#2b2b2b', cfg: { k: 'liquidificador' } }),
  I('torradeira', 'eletro', 'Torradeira', 0.30, 0.18, 0.20, 'eletroP', { elev: 0.90, cor: '#b9bcc0', cfg: { k: 'torradeira' } }),
  I('panelaarroz', 'eletro', 'Panela de arroz', 0.26, 0.26, 0.25, 'eletroP', { elev: 0.90, cor: '#f1efea', cfg: { k: 'panela-arroz' } }),
  I('filtro', 'eletro', 'Filtro de água', 0.22, 0.22, 0.40, 'eletroP', { elev: 0.90, cor: '#e9e9e9', cfg: { k: 'filtro' } }),
  I('lixeira', 'eletro', 'Lixeira', 0.30, 0.35, 0.55, 'eletroP', { cor: '#b9bcc0', cfg: { k: 'lixeira' } }),
  I('escorredor', 'eletro', 'Escorredor de louça', 0.50, 0.35, 0.25, 'eletroP', { elev: 0.90, cor: '#b9bcc0', cfg: { k: 'escorredor' } }),
  // ------------------------------------------------------------------ Cozinha: armários e bancadas
  I('balcao', 'cozinha', 'Balcão com portas 80', 0.80, 0.60, 0.90, 'armario', { cor: '#f1efea', paleta: 'madeira', frente: 0.80, parede: true, cfg: { k: 'base', tampo: 'granito', comp: [['portas', null, 2]] } }),
  I('balcao60', 'cozinha', 'Balcão com portas 60', 0.60, 0.60, 0.90, 'armario', { cor: '#f1efea', paleta: 'madeira', frente: 0.80, parede: true, cfg: { k: 'base', tampo: 'granito', comp: [['portas', null, 1]] } }),
  I('balcao120', 'cozinha', 'Balcão com portas 120', 1.20, 0.60, 0.90, 'armario', { cor: '#c9a77c', paleta: 'madeira', frente: 0.80, parede: true, cfg: { k: 'base', tampo: 'granito', comp: [['portas', null, 3]] } }),
  I('balcaogav', 'cozinha', 'Balcão com gavetas', 0.60, 0.60, 0.90, 'armario', { cor: '#f1efea', paleta: 'madeira', frente: 0.80, parede: true, cfg: { k: 'base', tampo: 'granito', comp: [['gav', null, 3]] } }),
  I('balcaopia', 'cozinha', 'Balcão com cuba', 1.20, 0.60, 0.90, 'armario', { cor: '#f1efea', paleta: 'madeira', frente: 0.80, parede: true, cfg: { k: 'base', tampo: 'granito', cuba: 1, comp: [['portas', null, 2]] } }),
  I('balcaopia2', 'cozinha', 'Balcão com 2 cubas', 1.60, 0.60, 0.90, 'armario', { cor: '#f1efea', paleta: 'madeira', frente: 0.80, parede: true, cfg: { k: 'base', tampo: 'inox', cuba: 2, escorredor: true, comp: [['portas', null, 3]] } }),
  I('balcaoforno', 'cozinha', 'Balcão com forno embutido', 0.60, 0.60, 0.90, 'armario', { cor: '#f1efea', paleta: 'madeira', frente: 0.90, parede: true, cfg: { k: 'base', tampo: 'granito', comp: [['forno', 0.60, 1], ['gav', null, 1]] } }),
  I('ilha', 'cozinha', 'Ilha com bancada e banquetas', 1.60, 0.80, 0.90, 'armario', { cor: '#6e4a31', paleta: 'madeira', frente: 0.90, cfg: { k: 'ilha', tampo: 'branco', balanco: 0.30, balancoFrente: true, comp: [['portas', null, 3]], respingo: false } }),
  I('aereo', 'cozinha', 'Armário aéreo 120', 1.20, 0.35, 0.60, 'aereo', { elev: 1.55, cor: '#f1efea', paleta: 'madeira', parede: true }),
  I('aereo60', 'cozinha', 'Armário aéreo 60', 0.60, 0.35, 0.60, 'aereo', { elev: 1.55, cor: '#f1efea', paleta: 'madeira', parede: true, cfg: { k: 'aereo', louca: true, portas: 1 } }),
  I('aereovidro', 'cozinha', 'Aéreo com vidro', 0.80, 0.35, 0.70, 'armario', { elev: 1.50, cor: '#2f2e2c', paleta: 'madeira', parede: true, cfg: { k: 'aereo', comp: [['vidro', null, 2]] } }),
  I('aereoflap', 'cozinha', 'Aéreo basculante', 0.80, 0.35, 0.40, 'armario', { elev: 1.80, cor: '#f1efea', paleta: 'madeira', parede: true, cfg: { k: 'aereo', flap: true, comp: [['flap', null, 1]] } }),
  I('nichocoz', 'cozinha', 'Nicho aberto', 0.80, 0.30, 0.35, 'armario', { elev: 1.45, cor: '#c9a77c', paleta: 'madeira', parede: true, cfg: { k: 'aereo', louca: true, comp: [['nicho', null, 1]] } }),
  I('paneleiro', 'cozinha', 'Paneleiro (torre)', 0.60, 0.60, 2.10, 'armario', { cor: '#f1efea', paleta: 'madeira', frente: 0.80, parede: true, cfg: { k: 'torre', comp: [['gav', 0.60, 3], ['portas', null, 2]] } }),
  I('torreforno', 'cozinha', 'Torre quente (forno e micro)', 0.60, 0.60, 2.10, 'armario', { cor: '#2f2e2c', paleta: 'madeira', frente: 0.90, parede: true, cfg: { k: 'torre', comp: [['portas', 0.60, 2], ['forno', 0.60, 1], ['micro', 0.38, 1], ['portas', null, 2]] } }),
  I('despenseira', 'cozinha', 'Despenseira', 0.60, 0.55, 2.10, 'armario', { cor: '#c9a77c', paleta: 'madeira', frente: 0.80, parede: true, cfg: { k: 'torre', comp: [['portas', null, 2]] } }),
  I('carrinho', 'cozinha', 'Carrinho auxiliar', 0.45, 0.40, 0.80, 'armario', { cor: '#c9a77c', paleta: 'madeira', cfg: { k: 'base', tampo: 'madeira', comp: [['gav', null, 2]], semPlinto: true } }),
  // ------------------------------------------------------------------ Mesas e cadeiras
  I('jantar4', 'jantar', 'Mesa com 4 cadeiras', 1.20, 1.40, 0.76, 'mesaJ', { cor: '#c9a77c', cor2: '#2f2e2c', paleta: 'madeira', cfg: { forma: 'ret', lugares: 4, estilo: 'madeira' } }),
  I('jantar2', 'jantar', 'Mesa de 2 lugares', 0.70, 1.30, 0.75, 'mesaJ', { cor: '#f1efea', cor2: '#2f2e2c', paleta: 'madeira', cfg: { forma: 'ret', lugares: 2, estilo: 'madeira' } }),
  I('jantar6', 'jantar', 'Mesa com 6 cadeiras', 2.00, 1.50, 0.76, 'mesaJ', { cor: '#6e4a31', cor2: '#2f2e2c', paleta: 'madeira', cfg: { forma: 'ret', lugares: 6, estilo: 'estofada' } }),
  I('jantar8', 'jantar', 'Mesa com 8 cadeiras', 2.60, 1.50, 0.76, 'mesaJ', { cor: '#c9a77c', cor2: '#3f5f6b', paleta: 'madeira', cfg: { forma: 'ret', lugares: 8, estilo: 'estofada' } }),
  I('jantarredonda', 'jantar', 'Mesa redonda com 4 cadeiras', 1.50, 1.50, 0.76, 'mesaJ', { cor: '#f1efea', cor2: '#c9a77c', paleta: 'madeira', cfg: { forma: 'red', lugares: 4, estilo: 'madeira' } }),
  I('redonda6', 'jantar', 'Mesa redonda com 6 cadeiras', 1.90, 1.90, 0.76, 'mesaJ', { cor: '#c9a77c', cor2: '#2f2e2c', paleta: 'madeira', cfg: { forma: 'red', lugares: 6, estilo: 'eames' } }),
  I('jantaroval', 'jantar', 'Mesa oval com 6 cadeiras', 2.30, 1.50, 0.76, 'mesaJ', { cor: '#f1efea', cor2: '#2f2e2c', paleta: 'madeira', cfg: { forma: 'ovl', lugares: 6, estilo: 'braco' } }),
  I('jantarbanco', 'jantar', 'Mesa encostada com banco', 1.60, 0.95, 0.76, 'mesaJ', { cor: '#c9a77c', cor2: '#2f2e2c', paleta: 'madeira', parede: true, cfg: { forma: 'ret', lugares: 4, estilo: 'madeira', encosto: true, corBanco: '#6f6a64' } }),
  I('mesaalta', 'jantar', 'Mesa alta com banquetas', 1.20, 1.20, 1.05, 'mesaJ', { cor: '#2f2e2c', cor2: '#c9a77c', paleta: 'madeira', cfg: { forma: 'ret', lugares: 4, estilo: 'banqueta', alta: true, baseMetal: true } }),
  I('mesaret', 'jantar', 'Mesa retangular', 1.20, 0.80, 0.76, 'mesa', { cor: '#c9a77c', paleta: 'madeira' }),
  I('mesabistro', 'jantar', 'Mesa bistrô com 2 cadeiras', 0.70, 1.25, 0.74, 'mesaJ', { cor: '#2f2e2c', cor2: '#2f2e2c', paleta: 'metal', cfg: { forma: 'red', lugares: 2, estilo: 'madeira', baseMetal: true } }),
  I('cadeira', 'jantar', 'Cadeira', 0.45, 0.52, 0.85, 'cadeira', { cor: '#2f2e2c', paleta: 'madeira' }),
  I('banqueta', 'jantar', 'Banqueta alta', 0.40, 0.40, 0.75, 'banqueta', { cor: '#2f2e2c', paleta: 'metal' }),
  // ------------------------------------------------------------------ Banheiro
  I('gabbanho', 'banheiro', 'Gabinete com cuba', 0.60, 0.45, 0.80, 'armario', { cor: '#c9a77c', paleta: 'madeira', parede: true, frente: 0.60, cfg: { k: 'base', semPlinto: true, tampo: 'branco', cuba: 1, comp: [['portas', null, 2]] } }),
  I('gabbanho80', 'banheiro', 'Gabinete com 2 gavetas', 0.80, 0.45, 0.80, 'armario', { cor: '#f1efea', paleta: 'madeira', parede: true, frente: 0.60, cfg: { k: 'base', semPlinto: true, tampo: 'branco', cuba: 1, comp: [['gav', null, 2]] } }),
  I('armariobanho', 'banheiro', 'Armário com espelho', 0.60, 0.15, 0.70, 'armario', { elev: 1.20, cor: '#d8d4cc', parede: true, cfg: { k: 'aereo', espelho: true, comp: [['portas', null, 2]], puxador: 'nenhum' } }),
  I('colunabanho', 'banheiro', 'Coluna de banheiro', 0.35, 0.30, 1.60, 'armario', { cor: '#f1efea', paleta: 'madeira', parede: true, cfg: { k: 'alto', comp: [['nicho', 0.60, 1], ['portas', null, 1]] } }),
  I('toalheiro', 'banheiro', 'Toalheiro de barra', 0.60, 0.10, 0.30, 'acess', { elev: 1.10, parede: true, cor: '#b9bcc0', cfg: { k: 'toalheiro' } }),
  I('toalheirotermico', 'banheiro', 'Toalheiro térmico', 0.50, 0.05, 0.80, 'acess', { elev: 0.90, parede: true, cor: '#b9bcc0', cfg: { k: 'toalheiro-termico' } }),
  I('papeleira', 'banheiro', 'Papeleira', 0.14, 0.14, 0.12, 'acess', { elev: 0.60, parede: true, livre: true, cor: '#f4f4f4', cfg: { k: 'papeleira' } }),
  I('prateleiravidro', 'banheiro', 'Prateleira de vidro', 0.60, 0.12, 0.02, 'acess', { elev: 1.20, parede: true, cor: '#dbe9ef', cfg: { k: 'prateleira-vidro' } }),
  I('cestoroupa', 'banheiro', 'Cesto de roupa suja', 0.38, 0.30, 0.55, 'acess', { cor: '#c9a77c', cfg: { k: 'cesto-roupa' } }),
  I('banquinho', 'banheiro', 'Banquinho', 0.30, 0.22, 0.45, 'acess', { cor: '#a5774b', paleta: 'madeira', cfg: { k: 'banquinho' } }),
  I('suportecanto', 'banheiro', 'Prateleira de canto (box)', 0.30, 0.30, 0.50, 'acess', { elev: 0.90, cor: '#b9bcc0', cfg: { k: 'suporte-canto' } }),
  I('balanca', 'banheiro', 'Balança', 0.30, 0.30, 0.03, 'acess', { cor: '#f4f4f4', livre: true, cfg: { k: 'balanca' } }),
  I('cortinabox', 'banheiro', 'Cortina de box', 1.20, 0.05, 1.90, 'acess', { elev: 0.05, parede: true, livre: true, cor: '#dfe6e9', cfg: { k: 'cortina-box' } }),
  // ------------------------------------------------------------------ Serviço
  I('lavar', 'servico', 'Máquina de lavar (abertura superior)', 0.60, 0.65, 1.00, 'maquina', { cor: '#e9e9e9', paleta: 'metal', frente: 0.50, parede: true, cfg: { topo: true } }),
  I('lavarfrontal', 'servico', 'Máquina de lavar (abertura frontal)', 0.60, 0.65, 0.85, 'maquina', { cor: '#e9e9e9', paleta: 'metal', frente: 0.80, parede: true }),
  I('lavaseca', 'servico', 'Lava e seca empilhadas', 0.60, 0.65, 1.70, 'maquina', { cor: '#b9bcc0', paleta: 'metal', frente: 0.80, parede: true, cfg: { seca: true } }),
  I('armservico', 'servico', 'Armário de serviço', 0.60, 0.40, 1.80, 'armario', { cor: '#f1efea', paleta: 'madeira', frente: 0.50, parede: true, cfg: { k: 'alto', comp: [['portas', null, 2]] } }),
  I('vassoureiro', 'servico', 'Vassoureiro', 0.40, 0.45, 2.00, 'armario', { cor: '#f1efea', paleta: 'madeira', frente: 0.60, parede: true, cfg: { k: 'alto', comp: [['portas', null, 1]] } }),
  I('balcaoserv', 'servico', 'Balcão de serviço', 0.80, 0.50, 0.85, 'armario', { cor: '#f1efea', paleta: 'madeira', frente: 0.70, parede: true, cfg: { k: 'base', tampo: 'branco', comp: [['portas', null, 2]] } }),
  I('aereoserv', 'servico', 'Aéreo da lavanderia', 0.80, 0.35, 0.70, 'armario', { elev: 1.60, cor: '#f1efea', paleta: 'madeira', parede: true, cfg: { k: 'aereo', comp: [['portas', null, 2]] } }),
  I('varal', 'servico', 'Varal de chão', 1.40, 0.55, 0.95, 'varal', { cor: '#e9e9e9', paleta: 'metal' }),
  I('cesto2', 'servico', 'Cesto de roupa', 0.45, 0.35, 0.60, 'acess', { cor: '#c9a77c', cfg: { k: 'cesto-roupa' } }),
  // ------------------------------------------------------------------ Trabalho
  I('escrivaninha', 'trabalho', 'Escrivaninha', 1.00, 0.50, 0.75, 'mesa', { cor: '#f1efea', cor2: '#2f2e2c', paleta: 'madeira', parede: true, frente: 0.70 }),
  I('cadeiraesc', 'trabalho', 'Cadeira de escritório', 0.60, 0.60, 1.00, 'cadeiraEscritorio', { cor: '#2b2b2b', paleta: 'tecido' }),
  I('gaveteiroesc', 'trabalho', 'Gaveteiro', 0.40, 0.50, 0.60, 'armario', { cor: '#f1efea', paleta: 'madeira', frente: 0.50, cfg: { k: 'base', semPlinto: true, comp: [['gav', null, 3]] } }),
  I('monitor', 'trabalho', 'Monitor', 0.62, 0.20, 0.45, 'acess', { elev: 0.75, cor: '#18181b', cfg: { k: 'monitor' } }),
  I('notebook', 'trabalho', 'Notebook', 0.34, 0.24, 0.24, 'acess', { elev: 0.75, cor: '#b9bcc0', cfg: { k: 'notebook' } }),
  I('impressora', 'trabalho', 'Impressora', 0.42, 0.34, 0.20, 'acess', { elev: 0.75, cor: '#e9e9e9', cfg: { k: 'impressora' } }),
  I('prateleira', 'trabalho', 'Prateleira', 0.90, 0.25, 0.04, 'prateleira', { elev: 1.50, parede: true, cor: '#a5774b', paleta: 'madeira' }),
  I('estantelivros', 'trabalho', 'Estante de livros', 0.90, 0.30, 2.00, 'armario', { cor: '#a5774b', paleta: 'madeira', parede: true, cfg: { k: 'alto', comp: [['nicho', null, 1]], livros: true } }),
  // ------------------------------------------------------------------ Iluminação
  I('plafon', 'luz', 'Plafon redondo', 0.40, 0.40, 0.07, 'plafon', { teto: true, livre: true, cor: '#f4f2ee', paleta: 'metal', luz: { tipo: 'teto', int: 1.0, y: 0 } }),
  I('plafonq', 'luz', 'Plafon quadrado', 0.35, 0.35, 0.08, 'plafonQuad', { teto: true, livre: true, cor: '#f4f2ee', paleta: 'metal', luz: { tipo: 'teto', int: 1.0, y: 0 } }),
  I('painelled', 'luz', 'Painel LED 60×60', 0.60, 0.60, 0.03, 'painelLed', { teto: true, livre: true, cor: '#f4f2ee', luz: { tipo: 'teto', int: 1.1, y: 0 } }),
  I('spot', 'luz', 'Spot embutido', 0.10, 0.10, 0.04, 'spot', { teto: true, livre: true, cor: '#f4f2ee', paleta: 'metal', luz: { tipo: 'teto', int: 0.45, y: 0 } }),
  I('spots4', 'luz', 'Kit com 4 spots', 1.00, 1.00, 0.04, 'kitSpots', { teto: true, livre: true, cor: '#f4f2ee', paleta: 'metal', luz: { tipo: 'teto', int: 1.2, y: 0 } }),
  I('trilho', 'luz', 'Trilho com 3 spots', 1.20, 0.06, 0.14, 'trilho', { teto: true, livre: true, cor: '#2b2b2b', paleta: 'metal', luz: { tipo: 'teto', int: 1.1, y: 0 } }),
  I('lustre', 'luz', 'Lustre de cristal', 0.60, 0.60, 0.55, 'lustreCristal', { teto: true, livre: true, cor: '#c9a05a', paleta: 'metal', luz: { tipo: 'teto', int: 1.3, y: 0.25 } }),
  I('lustrearos', 'luz', 'Lustre de aros', 0.70, 0.70, 0.40, 'lustreAros', { teto: true, livre: true, cor: '#2b2b2b', paleta: 'metal', luz: { tipo: 'teto', int: 1.3, y: 0.25 } }),
  I('pendente', 'luz', 'Pendente cúpula', 0.35, 0.35, 0.90, 'pendente', { teto: true, livre: true, cor: '#2b2b2b', paleta: 'metal', luz: { tipo: 'teto', int: 1.0, y: 0.3 } }),
  I('pendente3', 'luz', 'Pendente trio', 0.90, 0.25, 1.00, 'pendenteTrio', { teto: true, livre: true, cor: '#c9a05a', paleta: 'metal', luz: { tipo: 'teto', int: 1.2, y: 0.3 } }),
  I('globo', 'luz', 'Pendente globo', 0.32, 0.32, 0.85, 'pendenteGlobo', { teto: true, livre: true, cor: '#2b2b2b', paleta: 'metal', luz: { tipo: 'teto', int: 1.0, y: 0.3 } }),
  I('arandela', 'luz', 'Arandela', 0.14, 0.12, 0.22, 'arandela', { elev: 1.70, parede: true, livre: true, cor: '#2b2b2b', paleta: 'metal', luz: { tipo: 'parede', int: 0.55, y: 0.5 } }),
  I('abajur', 'luz', 'Abajur', 0.30, 0.30, 0.46, 'abajur', { elev: 0.55, cor: '#e8e3da', paleta: 'tecido', luz: { tipo: 'piso', int: 0.55, y: 0.7 } }),
  I('luminaria', 'luz', 'Luminária de piso', 0.35, 0.35, 1.60, 'luminaria', { cor: '#2b2b2b', paleta: 'metal', luz: { tipo: 'piso', int: 0.9, y: 0.85 } }),
  I('luminariamesa', 'luz', 'Luminária articulada', 0.22, 0.30, 0.45, 'luminariaMesa', { elev: 0.75, cor: '#2b2b2b', paleta: 'metal', luz: { tipo: 'piso', int: 0.5, y: 0.8 } }),
  // ------------------------------------------------------------------ Decoração
  I('tapete', 'deco', 'Tapete', 2.00, 1.40, 0.012, 'tapete', { cor: '#c9bfae', paleta: 'tecido', livre: true }),
  I('tapeteredondo', 'deco', 'Tapete redondo', 1.50, 1.50, 0.012, 'tapeteRedondo', { cor: '#7d8461', paleta: 'tecido', livre: true }),
  I('planta', 'deco', 'Planta grande', 0.45, 0.45, 1.30, 'planta', { cor: '#b46a4c' }),
  I('quadro', 'deco', 'Quadro', 0.60, 0.03, 0.80, 'quadro', { elev: 1.25, parede: true, cor: '#d1a54a' }),
  I('espelho', 'deco', 'Espelho de corpo', 0.60, 0.03, 1.60, 'espelho', { elev: 0.15, parede: true, cor: '#2b2b2b' }),
  I('quadrogrande', 'deco', 'Quadro grande', 1.00, 0.04, 0.70, 'quadro', { elev: 1.20, parede: true, cor: '#4f6b5a' }),
  I('quadrotrio', 'deco', 'Trio de quadros', 1.20, 0.03, 0.55, 'quadroTrio', { elev: 1.30, parede: true, cor: '#b46a4c' }),
  I('espelhoredondo', 'deco', 'Espelho redondo', 0.70, 0.03, 0.70, 'espelhoRedondo', { elev: 1.30, parede: true, cor: '#a5774b', paleta: 'madeira' }),
  I('nicho', 'deco', 'Nicho de parede', 0.60, 0.20, 0.30, 'nicho', { elev: 1.40, parede: true, cor: '#f1efea', paleta: 'madeira' }),
  I('puff', 'deco', 'Puff', 0.45, 0.45, 0.40, 'puff', { cor: '#b46a4c', paleta: 'tecido' }),
  I('vasodeco', 'deco', 'Vaso decorativo', 0.30, 0.30, 0.70, 'vasoDeco', { cor: '#e8e3da', paleta: 'madeira' }),
  I('plantapeq', 'deco', 'Planta pequena', 0.25, 0.25, 0.45, 'planta', { cor: '#e8e3da', paleta: 'madeira' }),
  I('cesto', 'deco', 'Cesto de palha', 0.40, 0.40, 0.35, 'cesto', { cor: '#c9a77c', paleta: 'madeira' }),
  I('cortina', 'deco', 'Cortina', 2.00, 0.12, 2.50, 'cortina', { elev: 0.05, parede: true, cor: '#e8e3da', paleta: 'tecido', livre: true }),
  I('cacto', 'deco', 'Cacto em vaso', 0.20, 0.20, 0.35, 'acess', { cor: '#b46a4c', cfg: { k: 'cacto' } }),
  I('relogio', 'deco', 'Relógio de parede', 0.35, 0.04, 0.35, 'acess', { elev: 1.80, parede: true, livre: true, cor: '#2b2b2b', cfg: { k: 'relogio' } }),
  I('aquario', 'deco', 'Aquário', 0.80, 0.35, 0.50, 'acess', { elev: 0.90, cor: '#2b2b2b', cfg: { k: 'aquario' } }),
  // ------------------------------------------------------------------ Medidas e escala
  I('pessoa175', 'escala', 'Pessoa em pé (1,75 m)', 0.50, 0.30, 1.75, 'pessoaEscala', { cor: '#8c8c92', cfg: { v: 1 } }),
  I('pessoa160', 'escala', 'Pessoa em pé (1,60 m)', 0.46, 0.28, 1.60, 'pessoaEscala', { cor: '#8c8c92', cfg: { v: 2 } }),
  I('crianca', 'escala', 'Criança (1,10 m)', 0.34, 0.22, 1.10, 'pessoaEscala', { cor: '#8c8c92', cfg: { v: 3 } }),
  I('cadeirarodas', 'escala', 'Cadeira de rodas', 0.70, 1.05, 0.90, 'cadeiraRodas', { cor: '#2b2b2b' }),
  I('gabgiro', 'escala', 'Giro de 1,50 m (cadeira de rodas)', 1.50, 1.50, 0.02, 'gabarito', { livre: true, cor: '#2aa7d8', cfg: { k: 'giro' } }),
  I('gabcirc', 'escala', 'Faixa de circulação de 90 cm', 0.90, 1.50, 0.02, 'gabarito', { livre: true, cor: '#59b36b', cfg: { k: 'faixa' } }),
  I('gabcubo', 'escala', 'Cubo de 1 m (volume)', 1.00, 1.00, 1.00, 'gabarito', { livre: true, cor: '#d89a2a', cfg: { k: 'cubo' } }),
  // ------------------------------------------------------------------ Itens dos presets de apartamento
  ...ITENS_PRESETS,
  // ------------------------------------------------------------------ Meus móveis
  I('caixa', 'meu', 'Móvel sob medida', 1.00, 0.50, 0.80, 'caixa', { cor: '#c9a77c', paleta: 'madeira', personalizado: true }),
  ...CATALOGO_ESCRITORIO,
];
// ampliação de cozinha, sala e jantar (arquivo próprio); "Meus móveis" continua por último
CATALOGO.splice(CATALOGO.findIndex((c) => c.cat === 'meu'), 0, ...ITENS_COZSALA);
// ampliação de eletros, mesas, cadeiras, luminárias, lazer e bebê (arquivo próprio); "Meus móveis" continua por último
CATALOGO.splice(CATALOGO.findIndex((c) => c.cat === 'meu'), 0, ...CATALOGO_LAR);

// Catálogo ampliado (quarto, climatização, pet, banheiro, serviço, organização): src/data/catalogo-casa.js
for (const c of CATEGORIAS_CASA) CATEGORIAS.splice(CATEGORIAS.findIndex((x) => x.id === c.antes), 0, { id: c.id, nome: c.nome });
CATALOGO.push(...CATALOGO_CASA);

export const catalogoPorId = Object.fromEntries(CATALOGO.map((c) => [c.id, c]));
