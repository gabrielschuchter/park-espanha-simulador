// Apoio entre objetos: o que pode ficar em cima, dentro (nicho) ou embaixo (vão) de cada móvel.
//
// A regra é geométrica e vale para qualquer item do catálogo, inclusive os que ainda vão entrar:
// cada móvel é construído uma vez pelo mesmo construtor 3D da maquete (portas fechadas, cadeiras recolhidas,
// sem pessoas) e vira um "perfil": uma grade sobre a pegada (≈ 3 cm) em que cada coluna guarda os trechos de
// altura ocupados por alguma malha. Entre dois trechos há espaço livre (vão sob a mesa, nicho da estante,
// prateleira); o topo de cada trecho é uma superfície onde algo pode apoiar.
//
// Com o perfil:
//   - sobrepoe(a, b): dois objetos só colidem se as partes sólidas se cruzam. O monitor sobre a mesa, o gaveteiro
//     sob o tampo, o livro dentro do nicho e a caixa sob a cama não colidem; a cadeira que entra no tampo, sim.
//   - apoioDe(): em que o objeto está apoiado (piso, outro objeto ou peça da construtora).
//   - assentar(): leva o objeto à superfície certa depois de arrastar, girar ou soltar (cai da borda da mesa,
//     volta à mesa ao voltar, sobe para o aparador vizinho).
//   - reconciliar(): os objetos apoiados acompanham o móvel de baixo quando ele anda, gira, muda de tamanho ou some.
//
// Metadados opcionais do catálogo (ver docs/APOIO.md):
//   fixado: true   não sofre gravidade (bandeja de teclado presa sob o tampo, calha, suporte de parede).
//                  Itens com `parede` ou `teto` já são tratados como fixados.
//   semApoio: true nada se apoia nele (luminária, planta, tela).
//   apoioSolido: true  ignora a geometria e usa a caixa inteira como sólida (peça que não deve receber nada
//                  dentro nem embaixo).
import * as THREE from 'three';
import { catalogoPorId } from './data/catalogo.js';
import { rectCorners, convexOverlap, planToLocal, localToPlan } from './geom.js';
import { buildFurniture } from './three/furniture3d.js';
import { aplicarEstado } from './three/helpers3d.js';
import { META_APOIO } from './data/apoio-meta.js';

const EPS = 0.006; // folga vertical para "encostado" (arredondamento em cm e espessuras de 3 a 5 mm)
const TOPO_TOL = 0.012; // diferença máxima entre a base do objeto e a superfície para contar como apoiado
const cat = (it) => catalogoPorId[it.tipo] || {};
export const ehLivre = (it) => !!cat(it).livre;
// objeto que nasce acima do piso para ficar sobre algo (monitor, abajur, fruteira): altura de catálogo > 0 sem ser de parede ou teto
export const ehDeSuperficie = (it) => { const c = cat(it); return c.elev > 0.02 && !c.parede && !c.teto && !meta(it, 'fixado'); };
// pendurado na parede, preso no teto ou fixado: não cai
// `parede` sozinho só diz que o móvel encosta na parede (escrivaninha, rack, estante): ele fica no chão e tem
// gravidade. Pendurado de verdade é parede com altura de catálogo acima do piso (TV, prateleira, quadro).
export const ehFixado = (it) => { const c = cat(it); return !!(c.teto || meta(it, 'fixado') || (c.parede && c.elev > 0.02)); };
// metadado do item: o do catálogo vale; a tabela de apoio-meta.js completa o que o catálogo não diz
const meta = (it, k) => { const c = cat(it); return c[k] ?? META_APOIO[it.tipo]?.[k]; };
// nada se apoia em luminária, planta, tela, cortina e gabaritos de escala (a menos que o item diga semApoio: false)
const SEM_APOIO = /^(planta|csPlanta|vasoDeco|tv|ofMonitor|cortina|csPersiana|ofPersiana|persianaQ|pessoaEscala|cadeiraRodas|gabarito)$/;
const recebe = (it) => {
  const c = cat(it), sa = meta(it, 'semApoio');
  if (c.livre || c.teto) return false;
  if (sa !== undefined) return !sa;
  return !c.luz && !SEM_APOIO.test(c.modelo || '');
};

// ---------------------------------------------------------------- perfil (cache por tipo e medidas)
const cache = new Map();
const chave = (it) => `${it.tipo}|${(+it.w).toFixed(3)}|${(+it.d).toFixed(3)}|${(+it.h).toFixed(3)}`;

function caixasDoModelo(it) {
  const c = cat(it);
  if (meta(it, 'apoioSolido')) return null;
  let g;
  try {
    g = buildFurniture({ ...it, x: 0, y: 0, elev: 0, rot: 0 }, c);
    aplicarEstado(g, { portas: 0, cad: 0, pes: 0 });
  } catch { return null; } // fora do navegador sem canvas: cai na caixa inteira
  g.updateMatrixWorld(true);
  const caixas = [];
  const m = new THREE.Matrix4(), b = new THREE.Box3();
  g.traverseVisible((o) => {
    if (!o.isMesh || !o.geometry) return;
    const mt = Array.isArray(o.material) ? o.material[0] : o.material;
    if (mt && mt.transparent && (mt.opacity ?? 1) < 0.15) return; // fachos de luz e brilhos não são sólidos
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    if (o.isInstancedMesh) {
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); caixas.push(b.copy(o.geometry.boundingBox).applyMatrix4(m).applyMatrix4(o.matrixWorld).clone()); }
    } else caixas.push(b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).clone());
  });
  return caixas.length ? caixas : null;
}

function juntar(iv) {
  iv.sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const [a, b] of iv) {
    const u = out[out.length - 1];
    if (u && a <= u[1] + 0.004) u[1] = Math.max(u[1], b); else out.push([a, b]);
  }
  return out;
}

// Espaço livre que não se alcança por nenhum lado (dentro de armário com porta, baú fechado, gaveta, rodapé
// fechado) conta como sólido: só vale o vão aberto para pelo menos um lado (prateleira aberta, nicho, vão sob a
// mesa ou sob a cama com pés). O teste olha a faixa do meio do vão, para friso de borda e travessa não fecharem.
function fecharCavidades(cols, nx, ny) {
  const livreEm = (i, j, a, b) => !cols[i * ny + j].some(([z0, z1]) => z0 < b && z1 > a);
  const preencher = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const iv = cols[i * ny + j];
    let base = 0;
    for (let k = 0; k <= iv.length; k++) {
      const topo = k < iv.length ? iv[k][0] : null;
      if (topo == null) break; // acima do último sólido é ar aberto
      const gh = topo - base;
      if (gh > 0.01) {
        const a = base + gh * 0.3, b = base + gh * 0.7;
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        const aberto = dirs.some(([di, dj]) => {
          for (let ii = i + di, jj = j + dj; ii >= 0 && jj >= 0 && ii < nx && jj < ny; ii += di, jj += dj) if (!livreEm(ii, jj, a, b)) return false;
          return true;
        });
        if (!aberto) preencher.push([i * ny + j, base, topo]);
      }
      base = iv[k][1];
    }
  }
  for (const [ix, a, b] of preencher) cols[ix] = juntar([...cols[ix], [a, b]]);
}

export function perfil(it) {
  const k = chave(it);
  if (cache.has(k)) return cache.get(k);
  const w = +it.w, d = +it.d, h = +it.h;
  const nx = Math.max(2, Math.min(40, Math.ceil(w / 0.03))), ny = Math.max(2, Math.min(40, Math.ceil(d / 0.03)));
  const cw = w / nx, cd = d / ny;
  const caixas = caixasDoModelo(it);
  const cols = new Array(nx * ny);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x = -w / 2 + (i + 0.5) * cw, z = -d / 2 + (j + 0.5) * cd;
    let iv;
    if (!caixas) iv = [[0, h]];
    else {
      iv = [];
      for (const bx of caixas) {
        if (x < bx.min.x || x > bx.max.x || z < bx.min.z || z > bx.max.z) continue;
        const z0 = Math.max(0, bx.min.y), z1 = Math.min(h, bx.max.y);
        if (z1 - z0 > 1e-4) iv.push([z0, z1]);
      }
      iv = juntar(iv);
    }
    cols[i * ny + j] = iv;
  }
  if (caixas) fecharCavidades(cols, nx, ny);
  const p = { w, d, h, nx, ny, cw, cd, cols, aprox: !caixas };
  cache.set(k, p);
  return p;
}
export function limparCachePerfil() { cache.clear(); }

// trechos sólidos (altura absoluta) do objeto no ponto da planta; null fora da pegada
export function solidosEm(it, px, py) {
  const p = perfil(it);
  const [lx, ly] = planToLocal(it, px, py);
  const i = Math.floor((lx + p.w / 2) / p.cw), j = Math.floor((ly + p.d / 2) / p.cd);
  if (i < 0 || j < 0 || i >= p.nx || j >= p.ny) return null;
  const e = it.elev || 0;
  return p.cols[i * p.ny + j].map(([a, b]) => [a + e, b + e]);
}

// centros das células do perfil, em coordenadas da planta (encolhidos 5 mm para dentro, para encostar não contar)
function pontos(it) {
  const p = perfil(it), out = [];
  const sx = Math.max(0, 1 - 0.01 / p.w), sy = Math.max(0, 1 - 0.01 / p.d);
  for (let i = 0; i < p.nx; i++) for (let j = 0; j < p.ny; j++) {
    const lx = (-p.w / 2 + (i + 0.5) * p.cw) * sx, ly = (-p.d / 2 + (j + 0.5) * p.cd) * sy;
    out.push([localToPlan(it, lx, ly), p.cols[i * p.ny + j]]);
  }
  return out;
}
const cruza = (A, B, tol) => A.some(([a0, a1]) => B.some(([b0, b1]) => Math.min(a1, b1) - Math.max(a0, b0) > tol));

// as caixas envolventes se cruzam (teste antigo, rápido)
export function caixasCruzam(a, b, tolZ = 0.01, tolA = 0.003) {
  const ea = a.elev || 0, eb = b.elev || 0;
  if (Math.min(ea + a.h, eb + b.h) - Math.max(ea, eb) <= tolZ) return false;
  return convexOverlap(rectCorners(a), rectCorners(b)) > tolA;
}

// As partes sólidas de a e b se cruzam? (amostra as células de cada um dentro da pegada do outro)
// tolA: área mínima de cruzamento das pegadas (m²), a mesma que cada checagem já usava com caixas.
// Só relaxa o teste de caixas: o que não colidia antes continua sem colidir.
export function sobrepoe(a, b, tolA = 0.003, tolZ = EPS) {
  if (!caixasCruzam(a, b, tolZ, tolA)) return false;
  const ea = a.elev || 0, eb = b.elev || 0;
  for (const [[x, y], col] of pontos(a)) {
    if (!col.length) continue;
    const s = solidosEm(b, x, y); if (!s || !s.length) continue;
    if (cruza(col.map(([u, v]) => [u + ea, v + ea]), s, tolZ)) return true;
  }
  for (const [[x, y], col] of pontos(b)) {
    if (!col.length) continue;
    const s = solidosEm(a, x, y); if (!s || !s.length) continue;
    if (cruza(col.map(([u, v]) => [u + eb, v + eb]), s, tolZ)) return true;
  }
  return false;
}
// a e b dividem a mesma pegada sem se tocar (um em cima, dentro ou embaixo do outro)
export const encaixados = (a, b) => caixasCruzam(a, b) && !sobrepoe(a, b);

// ---------------------------------------------------------------- superfícies e apoio
// Amostras da base do objeto: centro + grade 3×3 da pegada (encolhida 1 cm)
function amostrasBase(it) {
  const hw = Math.max(0, it.w / 2 - 0.01), hd = Math.max(0, it.d / 2 - 0.01), out = [];
  for (const fx of [-1, 0, 1]) for (const fy of [-1, 0, 1]) out.push(localToPlan(it, fx * hw, fy * hd));
  return out; // out[4] é o centro
}
// superfícies de outros objetos e peças da construtora sob a pegada de `it`, com a fração apoiada de cada altura
function candidatos(plan, itens, it, ignorar) {
  const am = amostrasBase(it), tops = new Map();
  const marca = (z, k, dono) => {
    const zk = Math.round(z * 200) / 200; // 5 mm
    const t = tops.get(zk) || { z, n: new Set(), centro: false, donos: new Set() };
    t.z = Math.max(t.z, z); t.n.add(k); if (k === 4) t.centro = true; t.donos.add(dono);
    tops.set(zk, t);
  };
  const P = rectCorners(it);
  for (const o of itens) {
    if (o.uid === it.uid || ignorar?.has(o.uid) || !recebe(o)) continue;
    if (convexOverlap(P, rectCorners(o)) <= 0.0005) continue;
    am.forEach(([x, y], k) => { for (const [, z1] of solidosEm(o, x, y) || []) marca(z1, k, o.uid); });
  }
  for (const f of plan?.fixos || []) {
    if (f.oculto || !(f.h > 0.05)) continue;
    if (convexOverlap(P, f.poly || rectCorners(f)) <= 0.0005) continue;
    const fp = f.poly || rectCorners(f);
    am.forEach(([x, y], k) => { if (dentro(fp, x, y)) marca(f.h, k, 'fix:' + f.id); });
  }
  const out = [...tops.values()].map((t) => ({ z: Math.round(t.z * 1000) / 1000, frac: t.n.size / am.length, centro: t.centro, donos: [...t.donos] }));
  out.push({ z: 0, frac: 1, centro: true, donos: ['piso'] });
  return out.sort((a, b) => b.z - a.z);
}
function dentro(poly, x, y) {
  let r = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r;
  }
  return r;
}
// uma superfície segura o objeto se está sob o centro ou sob pelo menos metade da base
const segura = (s) => s.centro || s.frac >= 0.5;

// Em que o objeto está apoiado agora: { z, donos: ['piso' | uid | 'fix:id'] } ou null (flutuando)
// tol: diferença aceita entre a base do objeto e a superfície (a análise de harmonia aceita 3 cm)
export function apoioDe(plan, itens, it, tol = TOPO_TOL) {
  const e = it.elev || 0;
  if (e <= tol) return { z: 0, donos: ['piso'] };
  const s = candidatos(plan, itens, it).find((c) => Math.abs(c.z - e) <= tol && segura(c));
  return s ? { z: s.z, donos: s.donos.filter((d) => d !== 'piso') } : null;
}

// cabe nesta altura sem cruzar nenhum outro sólido (paredes e peças fixas ficam com quem chama)
function cabe(itens, it, ignorar) {
  for (const o of itens) {
    if (o.uid === it.uid || ignorar?.has(o.uid) || ehLivre(o)) continue;
    if (sobrepoe(it, o)) return false;
  }
  return true;
}

// Escolhe a altura de apoio do objeto na posição atual.
//   ref: altura de referência (a que tinha antes de arrastar). Desce até a primeira superfície que segura e onde cabe.
//   subir: quanto pode subir acima de ref se ali não couber (objeto que estava sobre um móvel passa para o vizinho
//   mais alto). Objetos de piso não sobem.
// Devolve a altura escolhida (e altera it.elev) ou null se não achou lugar (it.elev fica em ref).
export function assentar(plan, itens, it, { ref = it.elev || 0, subir = 0, ignorar = null, alvo = null } = {}) {
  if (ehFixado(it) || (ehLivre(it) && !(ref > 0.02) && !ehDeSuperficie(it))) return it.elev;
  const cs = candidatos(plan, itens, it, ignorar).filter(segura);
  const tenta = (z) => { it.elev = z; return cabe(itens, it, ignorar); };
  // objeto de superfície que está no piso (caiu, ou acabou de ser criado): prefere o tampo mais próximo da altura
  // de uso do catálogo (monitor no tampo da mesa a 75 cm, não debaixo dela)
  if (alvo != null) {
    const perto = cs.filter((c) => c.z >= 0.2 && c.z <= 1.5).sort((a, b) => Math.abs(a.z - alvo) - Math.abs(b.z - alvo));
    for (const c of perto) if (tenta(c.z)) return c.z;
  }
  for (const c of cs) if (c.z <= ref + TOPO_TOL && tenta(c.z)) return c.z;
  if (subir > 0) for (const c of [...cs].reverse()) if (c.z > ref + TOPO_TOL && c.z <= ref + subir && tenta(c.z)) return c.z;
  it.elev = ref;
  return null;
}

// Superfície mais próxima da altura de uso do catálogo sob a pegada do objeto (para criar pelo catálogo)
export function superficieEm(plan, itens, it, zMin = 0.2, zMax = 1.5, alvo = cat(it).elev || 0.75) {
  const cs = candidatos(plan, itens, it).filter((c) => segura(c) && c.z >= zMin && c.z <= zMax).sort((a, b) => Math.abs(a.z - alvo) - Math.abs(b.z - alvo));
  for (const c of cs) { it.elev = c.z; if (cabe(itens, it)) return c.z; }
  return null;
}

// ---------------------------------------------------------------- objetos apoiados acompanham o móvel de baixo
const POSE = ['x', 'y', 'rot', 'w', 'd', 'h', 'elev'];
const poseDe = (it) => POSE.map((k) => +(it[k] || 0)).join('|');
const mudou = (a, b) => POSE.some((k) => Math.abs((+a[k] || 0) - (+b[k] || 0)) > 1e-6);

// quem está apoiado em quem (no estado de antes da edição)
export function dependentes(plan, itens) {
  const filhos = new Map(), base = new Map();
  for (const it of itens) {
    if (ehFixado(it) || (it.elev || 0) <= TOPO_TOL) continue;
    const a = apoioDe(plan, itens, it, 0.03);
    const dono = a?.donos.find((d) => !d.startsWith('fix:'));
    if (!dono) continue;
    // apoiado em mais de um móvel (duas mesas lado a lado): segue o que está sob o centro
    let escolhido = dono;
    if (a.donos.length > 1) {
      const [cx, cy] = [it.x, it.y];
      escolhido = a.donos.find((u) => { const o = itens.find((q) => q.uid === u); return o && (solidosEm(o, cx, cy) || []).some(([, z1]) => Math.abs(z1 - it.elev) <= TOPO_TOL); }) || dono;
    }
    base.set(it.uid, escolhido);
    if (!filhos.has(escolhido)) filhos.set(escolhido, []);
    filhos.get(escolhido).push(it.uid);
  }
  return { filhos, base };
}

// leva o filho junto com a base: andou ou girou = movimento rígido; mudou de tamanho = fica onde está,
// empurrado para dentro do novo tampo, e sobe/desce com a altura
function acompanhar(filho0, base0, base1, filho) {
  const e0 = base0.elev || 0, e1 = base1.elev || 0;
  const rel = (filho0.elev || 0) - e0;
  filho.elev = Math.round((e1 + (base0.h > 0 ? rel * (base1.h / base0.h) : rel)) * 1000) / 1000;
  const redimensionou = Math.abs(base0.w - base1.w) > 1e-6 || Math.abs(base0.d - base1.d) > 1e-6;
  let [lx, ly] = planToLocal(base0, filho0.x, filho0.y);
  if (redimensionou) {
    [lx, ly] = planToLocal(base1, filho0.x, filho0.y);
    lx = Math.max(-base1.w / 2, Math.min(base1.w / 2, lx));
    ly = Math.max(-base1.d / 2, Math.min(base1.d / 2, ly));
  }
  const [x, y] = localToPlan(base1, lx, ly);
  filho.x = Math.round(x * 1000) / 1000; filho.y = Math.round(y * 1000) / 1000;
  filho.rot = ((((filho0.rot || 0) + (base1.rot || 0) - (base0.rot || 0)) % 360) + 360) % 360;
}

// Estado por edição em andamento (um arrasto inteiro usa o mesmo "antes")
let sessao = { antes: null, deps: null, conduzidos: new Map() };

// Chamado pelo store depois de cada alteração (edit/live). `antes`: itens no início da edição; `itens`: agora.
// 1) o objeto que a pessoa moveu (sem mexer na altura) assenta: cai da borda, volta ao tampo, sobe para o vizinho;
// 2) quem estava apoiado num móvel que andou, girou, mudou de tamanho ou foi apagado vai junto (ou cai).
export function reconciliar(plan, antes, itens) {
  if (sessao.antes !== antes) sessao = { antes, deps: null, conduzidos: new Map() };
  const A = new Map(antes.map((i) => [i.uid, i]));
  const agora = new Map(itens.map((i) => [i.uid, i]));
  const conduzido = (it) => sessao.conduzidos.get(it.uid) === poseDe(it);
  const mexidos = antes.filter((a) => { const n = agora.get(a.uid); return !n || (mudou(a, n) && !conduzido(n)); });
  if (!mexidos.length) return false;
  let alterou = false;

  // 1) gravidade no que a pessoa arrastou, girou ou redimensionou (não quando ela digitou a altura)
  for (const a of mexidos) {
    const n = agora.get(a.uid); if (!n || ehFixado(n)) continue;
    const alturaDigitada = Math.abs((n.elev || 0) - (a.elev || 0)) > 1e-6 && sessao.conduzidos.get('elev:' + n.uid) !== n.elev;
    if (alturaDigitada) continue;
    const ignorar = descendentes(sessao, plan, antes, n.uid);
    const noPiso = (a.elev || 0) <= 0.02, c = cat(n);
    const e = assentar(plan, itens, n, { ref: a.elev || 0, subir: noPiso ? 0 : 0.4, ignorar, alvo: noPiso && ehDeSuperficie(n) ? c.elev : null });
    if (e != null) { sessao.conduzidos.set('elev:' + n.uid, n.elev); }
    if (Math.abs((n.elev || 0) - (a.elev || 0)) > 1e-6) alterou = true;
  }

  // 2) filhos acompanham (em ordem: base, depois filhos dos filhos)
  if (!sessao.deps) sessao.deps = dependentes(plan, antes);
  const { filhos } = sessao.deps;
  const fila = mexidos.map((a) => a.uid);
  const vistos = new Set();
  while (fila.length) {
    const u = fila.shift();
    if (vistos.has(u)) continue; vistos.add(u);
    const b0 = A.get(u), b1 = agora.get(u);
    for (const f of filhos.get(u) || []) {
      const f0 = A.get(f), f1 = agora.get(f);
      if (!f1 || !f0) continue;
      if (mudou(f0, f1) && !conduzido(f1)) continue; // a pessoa mexeu nele também: manda a mão dela
      if (b1) acompanhar(f0, b0, b1, f1);
      else { // a base sumiu: cai no que estiver embaixo
        Object.assign(f1, { x: f0.x, y: f0.y, rot: f0.rot, elev: f0.elev });
        assentar(plan, itens, f1, { ref: f0.elev || 0 });
      }
      sessao.conduzidos.set(f, poseDe(f1));
      alterou = true;
      fila.push(f);
    }
  }
  return alterou;
}
function descendentes(s, plan, antes, uid) {
  if (!s.deps) s.deps = dependentes(plan, antes);
  const out = new Set(), pilha = [uid];
  while (pilha.length) for (const f of s.deps.filhos.get(pilha.pop()) || []) if (!out.has(f)) { out.add(f); pilha.push(f); }
  return out;
}
