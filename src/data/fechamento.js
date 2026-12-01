// Fechamento do vão acima do guarda-corpo da varanda de serviço.
// A planta entrega o vão aberto: mureta de 1,20 m (guarda-corpo) e nada até a laje. O morador escolhe
// o que entra ali (rede, tela, vidro de correr, cortina de vidro etc.). As opções ficam em fix['fech-<parede>'],
// como as das outras peças, e entram no desfazer, no salvamento e na exportação sem mudar o formato do projeto.
import { pointInPoly, wallInfo, wallPoint, wallSpanPoly } from '../geom.js';

const PERFIS = [['#f2f2f0', 'Branco'], ['#2b2b2d', 'Preto'], ['#b9bcc0', 'Alumínio natural'], ['#6b4f3a', 'Bronze'], ['#8a8f94', 'Grafite']];
const VIDROS_OP = [['incolor', 'Incolor'], ['fume', 'Fumê'], ['verde', 'Verde'], ['jateado', 'Jateado'], ['refletivo', 'Refletivo']];
const REDES = [['#f4f4f2', 'Branca'], ['#1e1e20', 'Preta'], ['#9a9c9e', 'Cinza'], ['#d8cbb0', 'Areia'], ['#e9eef0', 'Transparente']];

// Tipos de fechamento, na ordem em que aparecem. vidro: usa vidro; perfil: tem caixilho; folhas: número de folhas ajustável;
// abre: aceita "fechado / meio aberto / aberto" (simulação de uso).
export const TIPOS_FECH = {
  aberto: { nome: 'Aberto (como a construtora entrega)', curto: 'Aberto' },
  rede: { nome: 'Rede de proteção', curto: 'Rede', desc: 'Para criança e pet. Não fecha chuva nem vento.' },
  tela: { nome: 'Tela mosquiteira', curto: 'Tela', desc: 'Barra insetos; deixa passar ar e luz.', perfil: true, abre: true },
  correr: { nome: 'Janela de vidro de correr', curto: 'Vidro de correr', vidro: true, perfil: true, folhas: [2, 3, 4], abre: true },
  cortina: { nome: 'Cortina de vidro (sem perfil vertical)', curto: 'Cortina de vidro', desc: 'Folhas que deslizam e giram, empilhando num canto: o vão fica quase todo livre.', vidro: true, perfil: true, folhas: [3, 4, 5, 6], abre: true },
  camarao: { nome: 'Vidro camarão (sanfonado)', curto: 'Camarão', desc: 'Folhas articuladas que dobram para um lado.', vidro: true, perfil: true, folhas: [2, 4, 6], abre: true },
  abrir: { nome: 'Janela de abrir (folhas com dobradiça)', curto: 'De abrir', vidro: true, perfil: true, folhas: [2, 4], abre: true },
  pivotante: { nome: 'Vidro pivotante (gira no eixo)', curto: 'Pivotante', vidro: true, perfil: true, folhas: [2, 3, 4], abre: true },
  maximar: { nome: 'Maxim-ar (projeta para fora)', curto: 'Maxim-ar', desc: 'Folhas que abrem empurrando a parte de baixo para fora; ventilam mesmo com chuva fraca.', vidro: true, perfil: true, folhas: [2, 3, 4], abre: true },
  veneziana: { nome: 'Veneziana de correr', curto: 'Veneziana', desc: 'Aletas de alumínio: ventila e esconde o varal de quem olha de fora.', perfil: true, folhas: [2, 4], abre: true },
  misto: { nome: 'Vidro de correr com bandeira basculante', curto: 'Correr + basculante', desc: 'Correr embaixo e uma faixa basculante em cima, que fica aberta para ventilar.', vidro: true, perfil: true, folhas: [2, 4], abre: true },
  fixo: { nome: 'Vidro fixo', curto: 'Vidro fixo', desc: 'Fecha tudo, sem abrir.', vidro: true, perfil: true, folhas: [1, 2, 3] },
};

export const POSICOES = [['fechado', 'Fechado'], ['meio', 'Meio aberto'], ['aberto', 'Aberto']];

export const FECH_PADRAO = { tipo: 'aberto', perfil: '#f2f2f0', vidro: 'incolor', folhas: 0, posicao: 'fechado', corRede: '#f4f4f2', malha: 5, rede: false, lado: 'b' };

const temTipo = (k) => (o) => !!TIPOS_FECH[o.tipo]?.[k];
export const FECH_SCHEMA = [
  { k: 'tipo', nome: 'Fechamento', t: 'chips', op: Object.entries(TIPOS_FECH).map(([k, v]) => [k, v.curto]) },
  { k: 'posicao', nome: 'Simular uso', t: 'chips', op: POSICOES, se: temTipo('abre') },
  { k: 'folhas', nome: 'Folhas', t: 'chips', op: [], se: (o) => !!TIPOS_FECH[o.tipo]?.folhas },
  { k: 'lado', nome: 'Abre para', t: 'chips', op: [['a', 'Esquerda'], ['b', 'Direita']], se: (o) => ['cortina', 'camarao'].includes(o.tipo) },
  { k: 'vidro', nome: 'Vidro', t: 'chips', op: VIDROS_OP, se: temTipo('vidro') },
  { k: 'perfil', nome: 'Perfil', t: 'cor', op: PERFIS, se: temTipo('perfil') },
  { k: 'corRede', nome: 'Cor da rede', t: 'cor', op: REDES, se: (o) => o.tipo === 'rede' || o.rede },
  { k: 'malha', nome: 'Malha da rede', t: 'chips', op: [[3, '3 cm (pet pequeno)'], [5, '5 cm']], se: (o) => o.tipo === 'rede' || o.rede },
  { k: 'rede', nome: 'Rede de proteção junto, por dentro', t: 'sw', se: (o) => o.tipo !== 'rede' && o.tipo !== 'aberto' },
];

export const chaveFech = (wallId) => `fech-${wallId}`;
export const ehChaveFech = (k) => typeof k === 'string' && k.startsWith('fech-');

// Opções efetivas de um fechamento. folhas = 0 quer dizer "automático" (pela largura do vão).
export function fechDe(fix, wallId, largura = 2) {
  const o = { ...FECH_PADRAO, ...(fix?.[chaveFech(wallId)] || {}) };
  if (!TIPOS_FECH[o.tipo]) o.tipo = 'aberto';
  const t = TIPOS_FECH[o.tipo];
  if (t.folhas && !t.folhas.includes(Number(o.folhas))) o.folhas = folhasAuto(o.tipo, largura);
  o.folhas = Number(o.folhas) || 1;
  if (!t.abre) o.posicao = 'fechado';
  return o;
}
// Número de folhas razoável para o vão: folhas entre 0,55 e 0,95 m, dentro das opções do tipo.
export function folhasAuto(tipo, largura) {
  const ops = TIPOS_FECH[tipo]?.folhas; if (!ops) return 1;
  const alvo = tipo === 'cortina' ? 0.62 : tipo === 'fixo' ? 1.3 : 0.85;
  let best = ops[0], erro = Infinity;
  for (const n of ops) { const e = Math.abs(largura / n - alvo); if (e < erro) { erro = e; best = n; } }
  return best;
}
export function schemaFolhas(tipo) { return (TIPOS_FECH[tipo]?.folhas || []).map((n) => [n, `${n} folha${n > 1 ? 's' : ''}`]); }

// Vãos de fechamento da planta: um por parede de guarda-corpo, do lado livre de uma parede à outra.
// O trecho que fica dentro de outra parede (o encontro nas pontas) é descontado, para o caixilho não entrar na alvenaria.
export function vaosFechamento(plan) {
  const H = plan.tip.peDireito;
  const out = [];
  for (const w of plan.tip.walls) {
    if (!w.guarda) continue;
    const wi = wallInfo(w);
    const outras = plan.tip.walls.filter((q) => q !== w && !q.guarda && (q.altura ?? H) > (w.altura ?? 1.2) + 0.1).map((q) => wallSpanPoly(q, 0, wallInfo(q).len));
    const naParede = (s) => outras.some((P) => pointInPoly(...wallPoint(w, s), P));
    let s0 = 0, s1 = wi.len;
    while (s0 < wi.len / 2 && naParede(s0 + 0.001)) s0 += 0.005;
    while (s1 > wi.len / 2 && naParede(s1 - 0.001)) s1 -= 0.005;
    const z0 = (w.altura ?? 1.2) + 0.025; // em cima da pedra do peitoril
    // lado de dentro: o da normal (+1) se houver cômodo ali
    const sm = (s0 + s1) / 2, temComodo = (d) => plan.rooms.some((r) => pointInPoly(...wallPoint(w, sm, d * (w.t / 2 + 0.3)), r.poly));
    const dentro = temComodo(1) || !temComodo(-1) ? 1 : -1;
    out.push({ id: chaveFech(w.id), wallId: w.id, w, wi, s0, s1, largura: s1 - s0, z0, z1: H, altura: H - z0, dentro });
  }
  return out;
}

export const nomeFech = (o) => (o.tipo === 'aberto' ? 'Vão da varanda (aberto)' : `Varanda · ${TIPOS_FECH[o.tipo].curto}`);
