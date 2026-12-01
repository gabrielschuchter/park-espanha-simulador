// Fechamento do vão acima do guarda-corpo (rede, tela, vidros, veneziana). Ver data/fechamento.js.
// Tudo é montado num referencial local da parede: x ao longo do vão (s), y para cima, z na normal da parede;
// `sg` é o lado de dentro do apartamento (+1 ou -1 em z).
import { THREE, mat } from './helpers3d.js';
import { VIDROS } from '../data/fixos.js';
import { TIPOS_FECH } from '../data/fechamento.js';

const VIDROS_F = { ...VIDROS, refletivo: { cor: '#7f97a3', op: 0.55 } };
const vidroCache = new Map();
function matVidro(k) {
  if (vidroCache.has(k)) return vidroCache.get(k);
  const v = VIDROS_F[k] || VIDROS_F.incolor;
  const m = new THREE.MeshPhysicalMaterial({ color: v.cor, roughness: k === 'jateado' ? 0.7 : 0.05, metalness: k === 'refletivo' ? 0.6 : 0, transparent: true, opacity: v.op, depthWrite: false, side: THREE.DoubleSide });
  vidroCache.set(k, m); return m;
}

// textura da malha (rede ou tela): uma célula por repetição, linhas brancas sobre transparente
const malhaCache = new Map();
function texMalha(tipo) {
  if (malhaCache.has(tipo)) return malhaCache.get(tipo);
  const n = 64, c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d');
  x.clearRect(0, 0, n, n); x.strokeStyle = '#fff';
  if (tipo === 'rede') {
    // malha losangular com nós
    x.lineWidth = 4;
    x.beginPath(); x.moveTo(0, n / 2); x.lineTo(n / 2, 0); x.lineTo(n, n / 2); x.lineTo(n / 2, n); x.closePath(); x.stroke();
    x.fillStyle = '#fff'; for (const [a, b] of [[0, n / 2], [n / 2, 0], [n, n / 2], [n / 2, n]]) { x.beginPath(); x.arc(a, b, 3.5, 0, Math.PI * 2); x.fill(); }
  } else {
    x.fillStyle = 'rgba(255,255,255,0.55)'; x.fillRect(0, 0, n, n);
    x.lineWidth = 6; x.strokeRect(0, 0, n, n);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  malhaCache.set(tipo, t); return t;
}
function matMalha(tipo, cor, rx, ry) {
  const t = texMalha(tipo).clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
  return new THREE.MeshStandardMaterial({ color: cor, alphaMap: t, transparent: true, opacity: tipo === 'rede' ? 0.95 : 0.5, depthWrite: false, side: THREE.DoubleSide, roughness: 0.9 });
}

const geoBox = new Map();
function caixa(g, x0, x1, y0, y1, zc, d, m) {
  const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0);
  if (w < 0.003 || h < 0.003) return null;
  const k = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}`;
  if (!geoBox.has(k)) geoBox.set(k, new THREE.BoxGeometry(w, h, d));
  const me = new THREE.Mesh(geoBox.get(k), m);
  me.position.set((x0 + x1) / 2, (y0 + y1) / 2, zc);
  me.castShadow = m.transparent !== true; me.receiveShadow = true;
  g.add(me); return me;
}

// Uma folha com caixilho e vidro (ou aletas), montada com origem no canto inferior esquerdo.
function folha(w, h, perfil, recheio, { b = 0.04, d = 0.035, aletas = false } = {}) {
  const f = new THREE.Group();
  caixa(f, 0, w, 0, b, 0, d, perfil); caixa(f, 0, w, h - b, h, 0, d, perfil);
  caixa(f, 0, b, b, h - b, 0, d, perfil); caixa(f, w - b, w, b, h - b, 0, d, perfil);
  if (aletas) {
    const n = Math.max(4, Math.round((h - 2 * b) / 0.055));
    const passo = (h - 2 * b) / n;
    const geo = new THREE.BoxGeometry(w - 2 * b, passo * 1.15, 0.006);
    for (let i = 0; i < n; i++) {
      const a = new THREE.Mesh(geo, perfil); a.position.set(w / 2, b + passo * (i + 0.5), 0); a.rotation.x = 0.6; a.castShadow = true; f.add(a);
    }
  } else if (recheio) {
    const v = caixa(f, b, w - b, b, h - b, 0, 0.008, recheio); if (v) v.castShadow = false;
  }
  return f;
}

const posFrac = (o) => (o.posicao === 'aberto' ? 1 : o.posicao === 'meio' ? 0.5 : 0);

// v: vão (de vaosFechamento), o: opções (de fechDe). Devolve um grupo já posicionado no mundo, ou um grupo só com o alvo.
export function construirFechamento(v, o) {
  const g = new THREE.Group();
  const { w, wi } = v;
  g.position.set(w.a[0], 0, w.a[1]);
  g.rotation.y = -wi.ang;
  const sg = v.dentro || 1;
  const x0 = v.s0, x1 = v.s1, y0 = v.z0, y1 = v.z1, L = x1 - x0, H = y1 - y0;
  const tp = TIPOS_FECH[o.tipo] || TIPOS_FECH.aberto;
  const perfil = mat('laca', o.perfil), vid = matVidro(o.vidro);
  const p = posFrac(o);

  // alvo invisível no vão inteiro: a mira e o clique acham o fechamento mesmo quando não há nada nele
  const alvo = caixa(g, x0, x1, y0, y1, 0, 0.02, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  if (alvo) { alvo.castShadow = false; alvo.receiveShadow = false; alvo.userData.alvoInvisivel = true; alvo.userData.fechAlvo = true; }

  const marco = () => {
    // trilho de cima, de baixo e laterais fixos no vão
    caixa(g, x0, x1, y0, y0 + 0.03, 0, 0.09, perfil); caixa(g, x0, x1, y1 - 0.04, y1, 0, 0.09, perfil);
    caixa(g, x0, x0 + 0.025, y0, y1, 0, 0.09, perfil); caixa(g, x1 - 0.025, x1, y0, y1, 0, 0.09, perfil);
  };
  const xi0 = x0 + 0.025, xi1 = x1 - 0.025, yi0 = y0 + 0.03, yi1 = y1 - 0.04, Li = xi1 - xi0, Hi = yi1 - yi0;

  if (o.tipo === 'rede' || (o.rede && o.tipo !== 'aberto')) {
    const malha = (Number(o.malha) || 5) / 100;
    const zr = o.tipo === 'rede' ? 0 : sg * 0.055;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.02, H - 0.02), matMalha('rede', o.corRede, (L - 0.02) / malha, (H - 0.02) / malha));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, zr); g.add(m);
    // cabo de contorno e ganchos
    const cabo = mat('laca', o.corRede);
    caixa(g, x0 + 0.01, x1 - 0.01, y0 + 0.005, y0 + 0.012, zr, 0.007, cabo); caixa(g, x0 + 0.01, x1 - 0.01, y1 - 0.012, y1 - 0.005, zr, 0.007, cabo);
    caixa(g, x0 + 0.005, x0 + 0.012, y0, y1, zr, 0.007, cabo); caixa(g, x1 - 0.012, x1 - 0.005, y0, y1, zr, 0.007, cabo);
    const gancho = mat('metal', '#c9ccd0');
    const nG = Math.max(2, Math.round(L / 0.3));
    for (let i = 0; i <= nG; i++) { const xg = x0 + 0.01 + (L - 0.02) * (i / nG); caixa(g, xg - 0.006, xg + 0.006, y1 - 0.03, y1 - 0.005, zr, 0.012, gancho); caixa(g, xg - 0.006, xg + 0.006, y0 + 0.005, y0 + 0.03, zr, 0.012, gancho); }
  }

  switch (o.tipo) {
    case 'tela': {
      marco();
      // tela retrátil: enrola para cima
      const hT = Hi * (1 - p * 0.92);
      caixa(g, xi0, xi1, yi1 - 0.07, yi1, sg * 0.02, 0.08, perfil); // caixa do rolo
      const m = new THREE.Mesh(new THREE.PlaneGeometry(Li - 0.02, Math.max(0.01, hT - 0.07)), matMalha('tela', '#2a2c2e', (Li - 0.02) / 0.012, Math.max(0.01, hT - 0.07) / 0.012));
      m.position.set((xi0 + xi1) / 2, yi1 - 0.07 - (hT - 0.07) / 2, sg * 0.02); g.add(m);
      caixa(g, xi0, xi1, yi1 - hT, yi1 - hT + 0.03, sg * 0.02, 0.03, perfil);
      break;
    }
    case 'correr': case 'veneziana': case 'misto': {
      marco();
      const N = o.folhas, sob = 0.05;
      const hB = o.tipo === 'misto' ? Math.min(0.45, Hi * 0.3) : 0;
      const hF = Hi - hB;
      const fw = (Li + sob * (N - 1)) / N;
      for (let i = 0; i < N; i++) {
        const trilho = i % 2 === 0 ? -0.022 : 0.022;
        const desl = i % 2 === 1 ? -p * (fw - sob) : 0;
        const f = folha(fw, hF, perfil, o.tipo === 'veneziana' ? null : vid, { aletas: o.tipo === 'veneziana' });
        f.position.set(xi0 + i * (fw - sob) + desl, yi0, trilho * sg); g.add(f);
      }
      if (hB) {
        // bandeira basculante: folhas giram no eixo horizontal do meio
        caixa(g, xi0, xi1, yi0 + hF - 0.02, yi0 + hF + 0.02, 0, 0.07, perfil);
        const nb = N, bw = Li / nb;
        for (let i = 0; i < nb; i++) {
          const piv = new THREE.Group(); piv.position.set(xi0 + i * bw, yi0 + hF + 0.02 + (hB - 0.02) / 2, 0); g.add(piv);
          const f = folha(bw, hB - 0.02, perfil, vid); f.position.set(0, -(hB - 0.02) / 2, 0); piv.add(f);
          piv.rotation.x = -sg * p * 0.6;
        }
      }
      break;
    }
    case 'cortina': {
      // trilhos em cima e embaixo; folhas sem perfil vertical que deslizam e giram 90°, empilhando no lado escolhido
      caixa(g, x0, x1, y0, y0 + 0.025, 0, 0.06, perfil); caixa(g, x0, x1, y1 - 0.06, y1, 0, 0.06, perfil);
      const N = o.folhas, gap = 0.006, fw = (L - gap * (N + 1)) / N, hF = H - 0.085;
      const doB = o.lado !== 'a';
      const nAb = Math.round(N * p);
      for (let k = 0; k < N; k++) {
        // k = 0 é a folha mais perto do lado de empilhar
        const i = doB ? N - 1 - k : k;
        const piv = new THREE.Group(); g.add(piv);
        const pane = new THREE.Group(); piv.add(pane);
        const m = caixa(pane, 0, fw, 0, hF, 0, 0.010, vid); if (m) m.castShadow = false;
        caixa(pane, 0, fw, 0, 0.012, 0, 0.016, perfil); caixa(pane, 0, fw, hF - 0.012, hF, 0, 0.016, perfil);
        if (k < nAb) {
          // empilhada: perpendicular ao vão, para dentro, encostada no lado
          piv.position.set(doB ? x1 - 0.03 - k * 0.028 : x0 + 0.03 + k * 0.028, y0 + 0.03, 0);
          piv.rotation.y = -sg * Math.PI / 2;
        } else {
          piv.position.set(x0 + gap + i * (fw + gap), y0 + 0.03, 0);
        }
      }
      break;
    }
    case 'camarao': {
      marco();
      const N = o.folhas, fw = Li / N, th = p * 1.35;
      const doB = o.lado !== 'a';
      // corrente de folhas em zigue-zague a partir do lado que dobra
      let cx = doB ? xi1 : xi0, cz = 0;
      for (let k = 0; k < N; k++) {
        const sinal = k % 2 === 0 ? 1 : -1;
        const dx = (doB ? -1 : 1) * Math.cos(th), dz = sg * Math.sin(th) * sinal;
        const piv = new THREE.Group(); piv.position.set(cx, yi0, cz); g.add(piv);
        piv.add(folha(fw, Hi, perfil, vid, { b: 0.035 }));
        piv.rotation.y = Math.atan2(-dz, dx);
        cx += dx * fw; cz += dz * fw;
      }
      break;
    }
    case 'abrir': {
      marco();
      const N = o.folhas, fw = Li / N, ang = p * 1.45;
      for (let i = 0; i < N; i++) {
        const esq = i % 2 === 0; // em cada par, a da esquerda tem dobradiça à esquerda
        const piv = new THREE.Group(); piv.position.set(esq ? xi0 + i * fw : xi0 + (i + 1) * fw, yi0, 0); g.add(piv);
        const f = folha(fw, Hi, perfil, vid); f.position.x = esq ? 0 : -fw; piv.add(f);
        piv.rotation.y = (esq ? -1 : 1) * sg * ang;
      }
      break;
    }
    case 'pivotante': {
      marco();
      const N = o.folhas, fw = Li / N, ang = p * 1.45;
      for (let i = 0; i < N; i++) {
        const piv = new THREE.Group(); piv.position.set(xi0 + (i + 0.5) * fw, yi0, 0); g.add(piv);
        const f = folha(fw - 0.01, Hi, perfil, vid); f.position.x = -(fw - 0.01) / 2; piv.add(f);
        piv.rotation.y = ang;
      }
      break;
    }
    case 'maximar': {
      marco();
      const N = o.folhas, fw = Li / N, ang = p * 0.6;
      for (let i = 0; i < N; i++) {
        const piv = new THREE.Group(); piv.position.set(xi0 + i * fw, yi1, 0); g.add(piv);
        const f = folha(fw, Hi, perfil, vid); f.position.y = -Hi; piv.add(f);
        piv.rotation.x = sg * ang; // a parte de baixo vai para fora
      }
      break;
    }
    case 'fixo': {
      marco();
      const N = o.folhas, fw = Li / N;
      for (let i = 0; i < N; i++) { const f = folha(fw, Hi, perfil, vid); f.position.set(xi0 + i * fw, yi0, 0); g.add(f); }
      break;
    }
    default: break;
  }
  return g;
}
