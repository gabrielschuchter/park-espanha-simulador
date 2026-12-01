// Presets por cômodo: quartos. Suíte e quarto de casal, bebê, criança, hóspedes e adolescente, nos quartos de cada
// planta (Meio: q1 e q2; Ponta e PCD: qa e qb). Convenções em src/data/layouts.js e src/data/layouts/kit.js.
// Conferidos por tools/modulos-check.mjs.
import { T, X, N, S, O, L, F, variante } from './kit.js';

// ---------------------------------------------------------------- Ponta e PCD, quarto 2 (qb): x 1,10–3,50 · y 3,85–7,00
// Porta em cima à esquerda (a folha varre x 1,25–2,15, y 3,85–4,75 na PCD) e janela na parede da esquerda (y 5,30–6,50).
// A cabeceira vai na parede de baixo; o guarda-roupa, ao lado da porta, na parede de cima.
const qb = { x0: 1.10, x1: 3.50, y0: 3.85, y1: 7.00 };
const cortinaQb = (cor, w = 1.40) => O('cortina', qb.x0, 5.90, { w, cor });

const qbCasalCloset = {
  id: 'ponta-qb-casal-closet', zona: 'qb', tips: ['ponta', 'pcd'], nome: 'Suíte com guarda-roupa de correr',
  resumo: 'Cama baú queen, criados suspensos, arandelas, guarda-roupa de correr de 1,30 m e espelho de chão',
  acab: {
    piso: { qb: 'lam-claro' }, parede: { qb: T('#e9e1d3') }, destaque: { 'qb:2': T('#c9d3c3') },
    rodape: { qb: 'branco10' }, luz: { qb: { temp: 'quente' } },
  },
  itens: [
    S('camabauqueen', qb.y1, 2.30),
    S('criadosusp', qb.y1, 1.30, { cor: '#6e4a31' }),
    S('criadosusp', qb.y1, 3.30, { cor: '#6e4a31' }),
    S('arandela', qb.y1, 1.30, { elev: 1.10 }),
    S('arandela', qb.y1, 3.30, { elev: 1.10 }),
    S('quadrogrande', qb.y1, 2.30, { elev: 1.20, cor: '#d1a54a' }),
    N('grcorrer', qb.y0, 2.85, { w: 1.30, cor: '#f1efea' }),
    L('espelho', qb.x1, 6.10, { w: 0.45 }),
    cortinaQb('#c9bfae'),
    L('arsplit', qb.x1, 5.60),
    F('ventteto', 2.30, 5.30, { cor: '#f1efea' }),
    F('tapete', 2.30, 5.30, { w: 2.00, d: 1.00, cor: '#e8e3da' }),
  ],
};

const qbSemRoupeiro = {
  id: 'ponta-qb-casal-tv', zona: 'qb', tips: ['ponta', 'pcd'], nome: 'Suíte com TV e aéreo sobre a cama',
  resumo: 'Cama baú queen, aéreo sobre a cabeceira, TV de 43" em rack suspenso e criados com abajur',
  acab: {
    piso: { qb: 'lam-nogueira' }, parede: { qb: T('#ece6dc') }, destaque: { 'qb:2': X('ripado-claro') },
    rodape: { qb: 'branco10' }, luz: { qb: { temp: 'quente' } },
  },
  itens: [
    S('camabauqueen', qb.y1, 2.30, { cor: '#e8e3da', cor2: '#c9bfae' }),
    S('aereocama', qb.y1, 2.30, { w: 1.60, cor: '#f1efea' }),
    S('criadosusp', qb.y1, 1.30, { cor: '#c9a77c' }),
    S('criadosusp', qb.y1, 3.30, { cor: '#c9a77c' }),
    S('arandela', qb.y1, 1.30, { elev: 1.10 }),
    S('arandela', qb.y1, 3.30, { elev: 1.10 }),
    N('racksusp', qb.y0, 2.85, { w: 1.30, cor: '#a5774b' }),
    N('tv43', qb.y0, 2.85, { elev: 1.00 }),
    cortinaQb('#e8e3da'),
    L('arsplit', qb.x1, 5.60),
    F('ventteto', 2.30, 5.30, { cor: '#c9a77c' }),
    F('tapete', 2.30, 5.30, { w: 2.00, d: 1.00, cor: '#c9bfae' }),
  ],
};


const qbEscritorio = {
  id: 'ponta-qb-suite-trabalho', zona: 'qb', tips: ['ponta', 'pcd'], nome: 'Suíte com cantinho de trabalho',
  resumo: 'Cama baú de casal, mesa de 1 m na parede de cima, notebook e monitor, aéreo sobre a cama e baú no pé',
  acab: {
    piso: { qb: 'lam-claro' }, parede: { qb: T('#eef0ea') }, destaque: { 'qb:2': T('#5b6b4f') },
    rodape: { qb: 'branco10' }, luz: { qb: { temp: 'neutra' } },
  },
  itens: [
    S('camabaucasal', qb.y1, 2.30),
    S('aereocama', qb.y1, 2.30, { w: 1.40, cor: '#f1efea' }),
    S('criadosusp', qb.y1, 1.30, { cor: '#c9a77c' }),
    S('criadosusp', qb.y1, 3.30, { cor: '#c9a77c' }),
    S('arandela', qb.y1, 1.30, { elev: 1.10 }),
    S('arandela', qb.y1, 3.30, { elev: 1.10 }),
    N('ofmesa100', qb.y0, 2.85, { cor: '#c9a77c' }),
    F('ofcadeirasec', 2.85, 4.75, { rot: 180, cor: '#3f5f6b' }),
    F('ofmonitor22', 2.85, 4.12, { elev: 0.75 }),
    F('oftecladotkl', 2.85, 4.30, { elev: 0.75 }),
    F('luminariamesa', 3.25, 4.10, { elev: 0.75 }),
    cortinaQb('#c9bfae'),
    L('arsplit', qb.x1, 5.60),
    F('ventteto', 2.30, 5.30, { cor: '#f1efea' }),
    F('tapete', 2.30, 5.30, { w: 2.00, d: 1.00, cor: '#7d8461' }),
  ],
};

const MOD_QB = [
  qbCasalCloset, qbSemRoupeiro, qbEscritorio,
  variante(qbCasalCloset, {
    id: 'ponta-qb-casal-terracota', nome: 'Suíte terracota com cama box',
    resumo: 'Cama box queen, parede terracota, criados de madeira clara, guarda-roupa branco e tapete de sisal',
    troca: { camabauqueen: 'camaboxqueen', tapete: 'tapetesisal' },
    props: { camaboxqueen: { cor: '#c9bfae', cor2: '#6f6a64' }, tapetesisal: { w: 2.0, d: 1.0 } },
    acab: { piso: { qb: 'lam-nogueira' }, parede: { qb: T('#e3c6b4') }, destaque: { 'qb:2': T('#c47a5a') }, luz: { qb: { temp: 'quente' } } },
  }),
  variante(qbCasalCloset, {
    id: 'ponta-qb-casal-grafite', nome: 'Suíte grafite com cabeceira ripada',
    resumo: 'Cama baú queen, cabeceira com painel ripado, paredes grafite, arandelas e guarda-roupa grafite',
    props: { grcorrer: { cor: '#2c302f' }, quadrogrande: { cor: '#3f6471' }, camabauqueen: { cor: '#6f6a64', cor2: '#2c302f' } },
    sem: ['quadrogrande'],
    // o painel ripado (1,60 m) fica entre os criados, na parede, então a cama avança 5 cm
    ajuste: (id, p) => (id === 'camabauqueen' ? { ...p, y: Math.round((p.y - 0.05) * 1000) / 1000 } : p),
    extra: [S('cabripada', qb.y1, 2.30, { w: 1.60, cor: '#a5774b' })],
    acab: { piso: { qb: 'lam-cinza' }, parede: { qb: T('#b9bdbb') }, destaque: { 'qb:2': T('#2c302f') }, rodape: { qb: 'preto7' }, luz: { qb: { temp: 'quente' } } },
  }),
  variante(qbSemRoupeiro, {
    id: 'ponta-qb-casal-verde', nome: 'Suíte verde sálvia com painel de ripado',
    resumo: 'Cama box queen, aéreo claro, TV em rack suspenso, paredes verde sálvia e piso claro',
    troca: { camabauqueen: 'camaboxqueen' },
    acab: { piso: { qb: 'lam-claro' }, parede: { qb: T('#c9d3c3') }, destaque: { 'qb:2': T('#8c9a6b') }, luz: { qb: { temp: 'neutra' } } },
  }),
];

// ---------------------------------------------------------------- Meio, quarto 2 (q2): em L
// Parte de cima x 9,15–11,55 · y 0,20–2,35; faixa de baixo x 7,90–11,55 · y 2,35–3,25. A janela fica na parede de cima
// (x 9,75–10,95) e a porta na ponta esquerda da faixa (a folha varre x 7,90–8,60, y 2,45–3,15).
const q2 = { x0: 9.15, x1: 11.55, y0: 0.20, y1: 3.25 };
const cortinaQ2 = (cor, w = 1.30) => N('cortina', q2.y0, 10.35, { w, cor });

const q2Closet = {
  id: 'meio-q2-casal-closet', zona: 'q2', tips: ['meio'], nome: 'Suíte com closet e arara',
  resumo: 'Cama baú de casal, closet de 1,80 m e arara para a roupa do dia, criados suspensos e quadro',
  acab: {
    piso: { q2: 'lam-claro' }, parede: { q2: T('#ece6dc') }, destaque: { 'q2:0': T('#dbb5b0') },
    rodape: { q2: 'branco10' }, luz: { q2: { temp: 'quente' } },
  },
  itens: [
    N('camabaucasal', q2.y0, 10.35),
    N('criadosusp', q2.y0, 9.40, { cor: '#c9a77c' }),
    N('criadosusp', q2.y0, 11.30, { cor: '#c9a77c' }),
    N('arandela', q2.y0, 9.40, { elev: 1.10 }),
    N('arandela', q2.y0, 11.30, { elev: 1.10 }),
    S('closet3', q2.y1, 10.50, { cor: '#f1efea' }),
    S('arara', q2.y1, 9.10, { cor: '#c9a77c' }),
    cortinaQ2('#e8e3da'),
    L('arsplit', q2.x1, 1.20),
    O('quadro', q2.x0, 1.40, { elev: 1.25, cor: '#d1a54a' }),
    F('ventteto', 10.35, 1.19, { cor: '#f1efea' }),
    F('tapete', 10.35, 1.55, { w: 2.00, d: 1.30, cor: '#dbb5b0' }),
  ],
};

const q2Hospedes = {
  id: 'meio-q2-hospedes-duplo', zona: 'q2', tips: ['meio'], nome: 'Quarto para duas pessoas, com camas separadas',
  resumo: 'Duas camas de solteiro com criado no meio, guarda-roupa de correr de 2 m na parede de baixo e tapete grande',
  acab: {
    piso: { q2: 'lam-claro' }, parede: { q2: T('#eef0ea') }, destaque: { 'q2:0': T('#cfdbe2') },
    rodape: { q2: 'branco10' }, luz: { q2: { temp: 'neutra' } },
  },
  itens: [
    N('camasolteiro', q2.y0, 9.60, { cor: '#e8e3da' }),
    N('camasolteiro', q2.y0, 11.00, { cor: '#e8e3da' }),
    N('criadosusp', q2.y0, 10.30, { cor: '#c9a77c' }),
    S('grcorrer', q2.y1, 10.55, { cor: '#f1efea' }),
    cortinaQ2('#cfdbe2', 1.60),
    L('arsplit', q2.x1, 1.80),
    F('ventteto', 10.35, 1.19, { cor: '#f1efea' }),
    F('tapete', 10.35, 1.60, { w: 2.20, d: 1.20, cor: '#cfdbe2' }),
  ],
};

const q2Escritorio = {
  id: 'meio-q2-suite-trabalho', zona: 'q2', tips: ['meio'], nome: 'Suíte com mesa de trabalho',
  resumo: 'Cama baú de casal, aéreo sobre a cabeceira, mesa de 1,30 m na parede de baixo com monitor e notebook',
  acab: {
    piso: { q2: 'lam-nogueira' }, parede: { q2: T('#e9e1d3') }, destaque: { 'q2:0': T('#5b6b4f') },
    rodape: { q2: 'branco10' }, luz: { q2: { temp: 'neutra' } },
  },
  itens: [
    N('camabaucasal', q2.y0, 10.35),
    N('aereocama', q2.y0, 10.35, { elev: 1.85, w: 1.40, cor: '#f1efea' }),
    N('criadosusp', q2.y0, 9.40, { cor: '#6e4a31' }),
    N('criadosusp', q2.y0, 11.30, { cor: '#6e4a31' }),
    N('arandela', q2.y0, 9.40, { elev: 1.10 }),
    N('arandela', q2.y0, 11.30, { elev: 1.10 }),
    S('ofmesa130', q2.y1, 10.30, { cor: '#c9a77c' }),
    F('ofcadeirasec', 10.30, 2.60, { rot: 180, cor: '#3f5f6b' }),
    F('monitor24', 10.30, 3.00, { rot: 180, elev: 0.75 }),
    F('oftecladotkl', 10.30, 2.82, { rot: 180, elev: 0.75 }),
    S('ofestante80', q2.y1, 11.15, { cor: '#c9a77c' }),
    cortinaQ2('#c9bfae'),
    L('arsplit', q2.x1, 1.20),
    F('ventteto', 10.35, 1.19, { cor: '#c9a77c' }),
    F('tapete', 10.35, 1.50, { w: 2.00, d: 1.30, cor: '#7d8461' }),
  ],
};

const q2Bebe = {
  id: 'meio-q2-casal-bebe', zona: 'q2', tips: ['meio'], nome: 'Casal com bebê',
  resumo: 'Cama de casal, berço ao lado e guarda-roupa de correr de 1,60 m',
  acab: {
    piso: { q2: 'lam-claro' }, parede: { q2: T('#f1efeb') }, destaque: { 'q2:0': T('#cfdbe2') },
    rodape: { q2: 'branco10' }, luz: { q2: { temp: 'quente' } },
  },
  itens: [
    N('camabaucasal', q2.y0, 10.00),
    N('berco', q2.y0, 11.18, { cor: '#f1efea' }),
    S('grcorrer', q2.y1, 10.70, { w: 1.60, cor: '#f1efea' }),
    cortinaQ2('#e8e3da', 1.20),
    L('arsplit', q2.x1, 2.00),
    F('ventteto', 10.35, 1.19, { cor: '#f1efea' }),
    F('tapete', 10.35, 1.60, { w: 2.00, d: 1.20, cor: '#cfdbe2' }),
  ],
};

const MOD_Q2 = [
  q2Closet, q2Hospedes, q2Escritorio, q2Bebe,
  variante(q2Closet, {
    id: 'meio-q2-casal-verde', nome: 'Suíte verde com cama box',
    resumo: 'Cama box de casal, paredes verde sálvia, criados de nogueira, closet branco e arara',
    troca: { camabaucasal: 'camaboxcasal' },
    props: { camaboxcasal: { cor: '#e8e3da', cor2: '#7d8461' }, criadosusp: { cor: '#6e4a31' } },
    acab: { parede: { q2: T('#c9d3c3') }, destaque: { 'q2:0': T('#8c9a6b') }, piso: { q2: 'lam-nogueira' } },
  }),
  variante(q2Hospedes, {
    id: 'meio-q2-criancas-bicama', nome: 'Quarto de criança com bicama',
    resumo: 'Duas bicamas (a cama de baixo abre para visita), guarda-roupa de correr e tapete grande, num quarto de cores quentes',
    troca: { camasolteiro: 'bicama' },
    ajuste: (id, p) => (id === 'camasolteiro' ? { ...p, x: p.x < 10 ? 9.70 : 11.00, y: 1.17 } : p),
    sem: ['criadosusp'],
    acab: { parede: { q2: T('#e9d9a8') }, destaque: { 'q2:0': T('#d6a93f') }, piso: { q2: 'lam-claro' } },
  }),
];

export const MOD_QUARTOS = [...MOD_QB, ...MOD_Q2.filter((m) => !['meio-q2-suite-trabalho', 'meio-q2-casal-bebe'].includes(m.id))];
