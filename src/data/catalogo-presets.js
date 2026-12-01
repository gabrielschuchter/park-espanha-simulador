// Itens usados pelos presets de apartamento (src/data/layouts.js): cama baú, escritório para duas pessoas,
// mesa com banco baú, ventiladores e itens do cachorro. Ficam num arquivo próprio para não misturar com o
// catálogo geral; entram no fim de CATALOGO. Medidas em metros (L × P × A), mesmas convenções de catalogo.js.
// Os modelos 3D novos estão em src/three/presets3d.js.

const I = (id, cat, nome, w, d, h, modelo, extra = {}) => ({ id, cat, nome, w, d, h, modelo, elev: 0, ...extra });

export const ITENS_PRESETS = [
  // ---------------------------------------------------------------- quarto: cama baú (base que levanta com pistão)
  I('camabauqueen', 'quarto', 'Cama box baú queen', 1.58, 1.98, 0.62, 'camaBau', { cor: '#e8e3da', cor2: '#6f6a64', paleta: 'tecido', cabeceira: true }),
  I('camabaucasal', 'quarto', 'Cama box baú casal', 1.38, 1.88, 0.60, 'camaBau', { cor: '#e8e3da', cor2: '#c9bfae', paleta: 'tecido', cabeceira: true }),
  // ---------------------------------------------------------------- escritório
  I('mesaesc140', 'trabalho', 'Mesa de escritório 140 × 70', 1.40, 0.70, 0.75, 'mesaEsc', { cor: '#c9a77c', cor2: '#2b2b2b', paleta: 'madeira', parede: true }),
  I('mesaesc120', 'trabalho', 'Mesa de escritório 120 × 65', 1.20, 0.65, 0.75, 'mesaEsc', { cor: '#f1efea', cor2: '#2b2b2b', paleta: 'madeira', parede: true }),
  I('cadeiraergo', 'trabalho', 'Cadeira ergonômica com apoio de cabeça', 0.62, 0.62, 1.14, 'cadeiraEscritorio', { cor: '#2f2e2c', paleta: 'tecido' }),
  I('monitor24', 'trabalho', 'Monitor 24"', 0.54, 0.20, 0.42, 'acess', { elev: 0.75, cor: '#18181b', cfg: { k: 'monitor' } }),
  I('gabinetepc', 'trabalho', 'Computador (gabinete torre)', 0.21, 0.42, 0.46, 'escritorioP', { cor: '#1c1c1f', cfg: { k: 'pc' } }),
  I('teclado', 'trabalho', 'Teclado', 0.44, 0.14, 0.03, 'escritorioP', { elev: 0.754, cor: '#222226', cfg: { k: 'teclado' } }),
  I('mouse', 'trabalho', 'Mouse', 0.07, 0.11, 0.04, 'escritorioP', { elev: 0.754, cor: '#222226', cfg: { k: 'mouse' } }),
  I('mousepad', 'trabalho', 'Mousepad grande (desk pad)', 0.80, 0.30, 0.004, 'escritorioP', { elev: 0.75, cor: '#3a3a3e', livre: true, cfg: { k: 'mousepad' } }),
  I('estantenichosportas', 'trabalho', 'Estante grande: nichos em cima, portas embaixo', 2.00, 0.38, 2.40, 'estanteNichos', { cor: '#c9a77c', paleta: 'madeira', parede: true, frente: 0.45, cfg: { hPortas: 0.80, livros: true } }),
  // ---------------------------------------------------------------- jantar e cozinha
  I('mesabancobau', 'jantar', 'Mesa com banco baú encaixável', 1.20, 0.95, 0.76, 'mesaBancoBau', { cor: '#c9a77c', cor2: '#6f6a64', paleta: 'madeira', parede: true }),
  I('bancobau', 'jantar', 'Banco baú de parede', 1.20, 0.42, 0.45, 'acess', { cor: '#c9a77c', paleta: 'madeira', parede: true, cfg: { k: 'bau' } }),
  I('rackcozinha', 'cozinha', 'Rack de cozinha (gavetas e nichos)', 0.60, 0.40, 1.60, 'armario', { cor: '#c9a77c', paleta: 'madeira', parede: true, frente: 0.50, cfg: { k: 'alto', semPlinto: true, louca: true, comp: [['gav', 0.40, 2], ['nicho', null, 1]] } }),
  // ---------------------------------------------------------------- climatização
  I('ventteto', 'luz', 'Ventilador de teto com luz', 1.05, 1.05, 0.38, 'ventTeto', { teto: true, livre: true, cor: '#f1efea', paleta: 'madeira', luz: { tipo: 'teto', int: 0.9, y: 0.3 } }),
  I('ventcoluna', 'quarto', 'Ventilador de coluna', 0.42, 0.42, 1.20, 'ventilador', { cor: '#2b2b2b', paleta: 'metal', cfg: { k: 'coluna' } }),
  I('ventmesa', 'trabalho', 'Ventilador de mesa', 0.30, 0.22, 0.38, 'ventilador', { elev: 0.75, cor: '#e9e9e9', paleta: 'metal', cfg: { k: 'mesa' } }),
  // ---------------------------------------------------------------- cachorro
  I('camapet', 'deco', 'Cama de cachorro', 0.70, 0.55, 0.20, 'pet', { cor: '#6f6a64', paleta: 'tecido', cfg: { k: 'cama' } }),
  I('comedouropet', 'deco', 'Comedouro duplo elevado', 0.42, 0.24, 0.14, 'pet', { cor: '#c9a77c', paleta: 'madeira', cfg: { k: 'comedouro' } }),
  I('tapetehigienico', 'servico', 'Tapete higiênico lavável', 0.60, 0.55, 0.012, 'pet', { cor: '#7d8461', livre: true, cfg: { k: 'tapete' } }),
  I('cachorro', 'escala', 'Cachorro de porte médio', 0.28, 0.72, 0.55, 'pet', { cor: '#b98a5a', cfg: { k: 'cachorro' } }),
];
