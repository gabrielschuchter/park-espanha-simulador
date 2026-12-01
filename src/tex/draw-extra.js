// Desenhos procedurais adicionais: materiais de móveis (madeiras, pedras, tecidos, couro, fibras, metal escovado)
// e novos papéis de parede, revestimentos e pisos. Mesma assinatura de src/tex/draw.js: (g, s, args).
// Tudo é proporcional a `s` para servir tanto à textura 3D (512 px) quanto à miniatura do painel (128 px).

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function rgb(h) { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mix(h, k) {
  const [r, g, b] = rgb(h), f = (v) => Math.max(0, Math.min(255, Math.round(v + k * 255)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function rgba(h, a) { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${a})`; }
const U = (s) => s / 512; // unidade de traço

// repete um desenho nas bordas para a textura emendar sem costura visível
function emendado(s, x, y, fn) { for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) fn(x + ox, y + oy); }

export const DESENHOS_EXTRA = {
  // ---------------------------------------------------------------- madeiras e lâminas (cor real)
  // tipo: 'reta' (veio paralelo), 'catedral' (arcos de tangencial), 'fiada' (veio fino e uniforme, como freijó)
  madeiraVeio(g, s, { base = '#b8916a', veio = '#5a3a20', tipo = 'reta', densidade = 1, contraste = 1, poros = 0.5, tabuas = 0 } = {}) {
    const r = rng(101), u = U(s);
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    // faixas largas de tom (lenho inicial e tardio)
    for (let k = 0; k < 10; k++) {
      const y = r() * s, h = s * (0.04 + r() * 0.12);
      g.fillStyle = rgba(r() > 0.5 ? '#ffffff' : veio, 0.035 * contraste);
      g.fillRect(0, y, s, h);
    }
    const n = Math.round(70 * densidade);
    for (let k = 0; k < n; k++) {
      const y0 = r() * s;
      g.strokeStyle = rgba(veio, (0.05 + r() * 0.13) * contraste); g.lineWidth = (0.5 + r() * 1.8) * u * 2;
      g.beginPath(); g.moveTo(0, y0);
      const amp = tipo === 'fiada' ? 3 : 10;
      g.bezierCurveTo(s * 0.33, y0 + (r() - 0.5) * amp * u * 2, s * 0.66, y0 + (r() - 0.5) * amp * u * 2, s, y0 + (r() - 0.5) * 4 * u);
      g.stroke();
    }
    if (tipo === 'catedral') {
      for (let k = 0; k < 3; k++) {
        const cx = s * (0.2 + r() * 0.6), cy = s * (0.3 + r() * 0.4);
        for (let q = 1; q < 9; q++) {
          g.strokeStyle = rgba(veio, (0.08 + r() * 0.1) * contraste); g.lineWidth = (1 + r()) * u * 2;
          g.beginPath(); g.ellipse(cx, cy, s * 0.05 * q, s * 0.018 * q, 0, Math.PI * 0.05, Math.PI * 0.95); g.stroke();
        }
      }
    }
    for (let k = 0; k < 1500 * poros; k++) { g.fillStyle = rgba(veio, r() * 0.18 * contraste); g.fillRect(r() * s, r() * s, (2 + r() * 5) * u, 0.8 * u + 0.4); }
    if (tabuas) { const h = s / tabuas; g.fillStyle = 'rgba(30,18,8,0.35)'; for (let j = 0; j <= tabuas; j++) g.fillRect(0, j * h - u, s, 2 * u); }
  },
  // Compensado / multilaminado: topo com camadas aparentes nas bordas
  multilaminado(g, s, { base = '#d9bf98' } = {}) {
    DESENHOS_EXTRA.madeiraVeio(g, s, { base, veio: '#8a6a45', tipo: 'fiada', densidade: 0.7, contraste: 0.6 });
    const r = rng(5);
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? 'rgba(120,90,55,0.35)' : 'rgba(255,240,210,0.25)'; g.fillRect(0, s - (i + 1) * s * 0.012, s, s * 0.012 * (0.6 + r() * 0.4)); }
  },
  // OSB: lascas de madeira prensadas
  osb(g, s, { base = '#c8a46c' } = {}) {
    const r = rng(77), u = U(s);
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 520; k++) {
      const x = r() * s, y = r() * s, a = r() * Math.PI, L = (20 + r() * 50) * u, H = (6 + r() * 12) * u;
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = mix(base, (r() - 0.5) * 0.22); g.fillRect(-L / 2, -H / 2, L, H);
      g.strokeStyle = 'rgba(80,50,20,0.25)'; g.lineWidth = u; g.strokeRect(-L / 2, -H / 2, L, H);
      g.restore();
    }
  },
  // Bambu: réguas estreitas com nós
  bambu(g, s, { base = '#d6b779' } = {}) {
    const r = rng(19), u = U(s), n = 8, w = s / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = mix(base, (r() - 0.5) * 0.08); g.fillRect(i * w, 0, w, s);
      g.fillStyle = 'rgba(90,60,20,0.25)'; g.fillRect(i * w, 0, 1.5 * u, s);
      for (let k = 0; k < 2; k++) { const y = r() * s; g.fillStyle = 'rgba(110,70,25,0.35)'; g.fillRect(i * w, y, w, 5 * u); }
      for (let k = 0; k < 12; k++) { g.strokeStyle = 'rgba(120,80,30,0.12)'; g.lineWidth = u; const x = i * w + r() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, s); g.stroke(); }
    }
  },

  // ---------------------------------------------------------------- pedras (sem rejunte, para tampos e móveis)
  pedraMarmore(g, s, { cor = '#efeeeb', veio = '#8f9196', veio2 = null, forca = 1, grosso = 1 } = {}) {
    const r = rng(303), u = U(s);
    g.fillStyle = cor; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 140; k++) { const x = r() * s, y = r() * s; g.fillStyle = rgba(veio, r() * 0.03 * forca); g.beginPath(); g.arc(x, y, (20 + r() * 80) * u, 0, 7); g.fill(); }
    const linhas = (cv, n, larg, alfa) => {
      for (let k = 0; k < n; k++) {
        let x = r() * s, y = r() * s, a = -0.6 + r() * 0.5;
        g.strokeStyle = rgba(cv, alfa * (0.4 + r() * 0.6)); g.lineWidth = larg * (0.4 + r()) * u * 2;
        g.beginPath(); g.moveTo(x, y);
        for (let t = 0; t < 22; t++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 26 * u; y += Math.sin(a) * 26 * u; g.lineTo(x, y); }
        g.stroke();
      }
    };
    linhas(veio, 9, 1.1 * grosso, 0.45 * forca);
    linhas(veio, 18, 0.4, 0.25 * forca);
    if (veio2) linhas(veio2, 5, 1.8 * grosso, 0.5 * forca);
  },
  granitoPontos(g, s, { cor = '#3d3a37', pontos = ['#141210', '#7a7068', '#cfc4b6'], densidade = 1, tam = 1 } = {}) {
    const r = rng(505), u = U(s);
    g.fillStyle = cor; g.fillRect(0, 0, s, s);
    const n = Math.round(9000 * densidade);
    for (let k = 0; k < n; k++) {
      g.fillStyle = rgba(pontos[Math.floor(r() * pontos.length)], 0.35 + r() * 0.6);
      const t = (1 + r() * 4) * u * 2 * tam;
      g.fillRect(r() * s, r() * s, t, t * (0.6 + r() * 0.8));
    }
  },
  travertino(g, s, { cor = '#d9c8aa', escuro = '#a68c64', rejunte = 0 } = {}) {
    const r = rng(707), u = U(s);
    g.fillStyle = cor; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 60; k++) { const y = r() * s; g.fillStyle = rgba(r() > 0.5 ? '#ffffff' : escuro, 0.05 + r() * 0.08); g.fillRect(0, y, s, (2 + r() * 14) * u); }
    for (let k = 0; k < 160; k++) { g.fillStyle = rgba(escuro, 0.25 + r() * 0.3); g.fillRect(r() * s, r() * s, (4 + r() * 22) * u, (1 + r() * 3) * u); }
    if (rejunte) { const p = s / rejunte; g.strokeStyle = 'rgba(140,120,95,0.6)'; g.lineWidth = 2 * u; for (let i = 0; i <= rejunte; i++) { g.beginPath(); g.moveTo(0, i * p); g.lineTo(s, i * p); g.stroke(); g.beginPath(); g.moveTo(i * p, 0); g.lineTo(i * p, s); g.stroke(); } }
  },
  // Granilite / terrazzo: base cimentícia com lascas coloridas
  terrazzo(g, s, { cor = '#e9e5dd', lascas = ['#9a9892', '#c9b9a1', '#2f2e2c', '#ffffff'], tam = 1, n = 1, juntas = 0 } = {}) {
    const r = rng(909), u = U(s);
    g.fillStyle = cor; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 4000; k++) { g.fillStyle = rgba('#7a756c', r() * 0.12); g.fillRect(r() * s, r() * s, 2 * u, 2 * u); }
    for (let k = 0; k < Math.round(420 * n); k++) {
      const x = r() * s, y = r() * s, R = (3 + r() * 11) * u * tam;
      g.fillStyle = mix(lascas[Math.floor(r() * lascas.length)], (r() - 0.5) * 0.1);
      g.beginPath();
      const lados = 4 + Math.floor(r() * 3);
      for (let q = 0; q < lados; q++) { const a = (q / lados) * 6.28 + r() * 0.6, rr = R * (0.6 + r() * 0.5); if (q) g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      g.closePath(); g.fill();
    }
    if (juntas) { const p = s / juntas; g.fillStyle = 'rgba(120,115,105,0.7)'; for (let i = 0; i <= juntas; i++) { g.fillRect(0, i * p - u, s, 2 * u); g.fillRect(i * p - u, 0, 2 * u, s); } }
  },
  quartzo(g, s, { cor = '#f2f1ee', ponto = '#bdbab3', brilho = '#ffffff' } = {}) {
    const r = rng(111), u = U(s);
    g.fillStyle = cor; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 7000; k++) { g.fillStyle = rgba(r() > 0.8 ? brilho : ponto, 0.15 + r() * 0.4); g.fillRect(r() * s, r() * s, (1 + r() * 2) * u * 2, (1 + r() * 2) * u * 2); }
  },
  ardosia(g, s, { cor = '#4a4f52', n = 2 } = {}) {
    const r = rng(121), u = U(s), p = s / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = mix(cor, (r() - 0.5) * 0.06); g.fillRect(i * p, j * p, p, p);
      for (let k = 0; k < 40; k++) { const y = j * p + r() * p; g.fillStyle = rgba(r() > 0.5 ? '#ffffff' : '#000000', 0.03 + r() * 0.05); g.fillRect(i * p, y, p, (1 + r() * 6) * u); }
    }
    g.strokeStyle = 'rgba(25,25,25,0.7)'; g.lineWidth = 3 * u;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * p, 0); g.lineTo(i * p, s); g.stroke(); g.beginPath(); g.moveTo(0, i * p); g.lineTo(s, i * p); g.stroke(); }
  },
  // Pedra São Tomé / miracema em filetes (canjiquinha)
  canjiquinha(g, s, { cores = ['#d8c9a8', '#c7b48f', '#e3d7bd', '#b9a27a'], rejunte = '#6e6556' } = {}) {
    const r = rng(131), u = U(s), rows = 16, h = s / rows;
    g.fillStyle = rejunte; g.fillRect(0, 0, s, s);
    for (let j = 0; j < rows; j++) {
      let x = -r() * 40 * u;
      while (x < s) {
        const L = (24 + r() * 70) * u;
        g.fillStyle = mix(cores[Math.floor(r() * cores.length)], (r() - 0.5) * 0.08);
        g.fillRect(x + u, j * h + (1 + r() * 2) * u, L - 2 * u, h - (3 + r() * 3) * u);
        g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + u, j * h + u, L - 2 * u, 2 * u);
        x += L;
      }
    }
  },

  // ---------------------------------------------------------------- tecidos e couros (em branco ou cor real; o material tinge)
  tecidoTrama(g, s, { cor = '#ffffff', tipo = 'linho', escala = 1 } = {}) {
    const r = rng(141), u = U(s);
    g.fillStyle = cor; g.fillRect(0, 0, s, s);
    const passo = Math.max(1, 3 * u * 2 * escala);
    if (tipo === 'linho' || tipo === 'algodao') {
      for (let i = 0; i < s; i += passo) {
        g.fillStyle = `rgba(0,0,0,${0.03 + r() * (tipo === 'linho' ? 0.06 : 0.03)})`; g.fillRect(i, 0, passo * 0.5, s);
        g.fillStyle = `rgba(0,0,0,${0.02 + r() * (tipo === 'linho' ? 0.05 : 0.03)})`; g.fillRect(0, i, s, passo * 0.5);
      }
      if (tipo === 'linho') for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},0.07)`; g.fillRect(r() * s, r() * s, (20 + r() * 60) * u, passo * 0.6); }
    } else if (tipo === 'sarja') {
      g.strokeStyle = 'rgba(0,0,0,0.09)'; g.lineWidth = passo * 0.45;
      for (let i = -s; i < s * 2; i += passo * 1.6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + s, s); g.stroke(); }
    } else if (tipo === 'boucle') {
      for (let k = 0; k < 5200; k++) {
        const x = r() * s, y = r() * s, R = (2 + r() * 3.5) * u * 2 * escala;
        g.strokeStyle = `rgba(0,0,0,${0.05 + r() * 0.08})`; g.lineWidth = u * 1.6;
        g.beginPath(); g.arc(x, y, R, 0, 6.28); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.arc(x - R * 0.3, y - R * 0.3, R * 0.4, 0, 6.28); g.fill();
      }
    } else if (tipo === 'veludo') {
      for (let k = 0; k < 60; k++) {
        const x = r() * s, y = r() * s, R = (40 + r() * 120) * u;
        const gr = g.createRadialGradient(x, y, 0, x, y, R);
        gr.addColorStop(0, `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},0.07)`); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2);
      }
    } else if (tipo === 'chenille') {
      for (let j = 0; j < s; j += passo * 1.4) {
        g.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.07})`; g.fillRect(0, j, s, passo * 0.7);
        for (let k = 0; k < 30; k++) { g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(r() * s, j, (6 + r() * 20) * u, passo * 0.5); }
      }
    } else if (tipo === 'tricot') {
      const w = 10 * u * 2 * escala, h = 12 * u * 2 * escala;
      g.strokeStyle = 'rgba(0,0,0,0.13)'; g.lineWidth = 2.2 * u * 2 * escala;
      for (let x = 0; x < s + w; x += w) for (let y = 0; y < s + h; y += h) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w / 2, y + h * 0.8); g.lineTo(x + w, y); g.stroke(); }
    } else if (tipo === 'suede') {
      for (let k = 0; k < 16000; k++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.05})`; g.fillRect(r() * s, r() * s, 1.5 * u + 0.5, 1.5 * u + 0.5); }
    } else if (tipo === 'jacquard') {
      const p = s / 8;
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
        g.fillStyle = 'rgba(0,0,0,0.08)';
        g.beginPath(); g.moveTo(i * p + p / 2, j * p + p * 0.15); g.lineTo(i * p + p * 0.85, j * p + p / 2); g.lineTo(i * p + p / 2, j * p + p * 0.85); g.lineTo(i * p + p * 0.15, j * p + p / 2); g.closePath(); g.fill();
      }
      for (let i = 0; i < s; i += passo) { g.fillStyle = 'rgba(0,0,0,0.03)'; g.fillRect(i, 0, passo * 0.5, s); }
    }
  },
  couro(g, s, { cor = '#ffffff', grao = 1, costura = false } = {}) {
    const r = rng(151), u = U(s);
    g.fillStyle = cor; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 40; k++) {
      const x = r() * s, y = r() * s, R = (40 + r() * 140) * u;
      const gr = g.createRadialGradient(x, y, 0, x, y, R);
      gr.addColorStop(0, `rgba(${r() > 0.45 ? '0,0,0' : '255,255,255'},0.06)`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2);
    }
    for (let k = 0; k < 2600 * grao; k++) {
      const x = r() * s, y = r() * s, R = (1.5 + r() * 3) * u * 2;
      g.strokeStyle = 'rgba(0,0,0,0.07)'; g.lineWidth = u;
      g.beginPath(); g.moveTo(x - R, y); g.quadraticCurveTo(x, y - R * 0.7, x + R, y + R * 0.2); g.stroke();
    }
    if (costura) {
      g.strokeStyle = 'rgba(255,245,225,0.6)'; g.lineWidth = 2 * u; g.setLineDash([8 * u, 6 * u]);
      g.strokeRect(14 * u, 14 * u, s - 28 * u, s - 28 * u); g.setLineDash([]);
    }
  },
  // Palhinha indiana (trama octogonal aberta) sobre fundo escuro
  palhinha(g, s, { cor = '#d9bf8c', fundo = '#2a231c' } = {}) {
    const u = U(s), n = 8, p = s / n;
    g.fillStyle = fundo; g.fillRect(0, 0, s, s);
    g.strokeStyle = cor; g.lineCap = 'round';
    const fio = (x0, y0, x1, y1, lw) => { g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    for (let i = 0; i <= n; i++) {
      fio(i * p, 0, i * p, s, 5 * u * 2); fio(0, i * p, s, i * p, 5 * u * 2);
    }
    g.strokeStyle = mix(cor, -0.06);
    for (let i = -n; i <= n; i++) { fio(i * p, 0, i * p + s, s, 3.2 * u * 2); fio(i * p, s, i * p + s, 0, 3.2 * u * 2); }
    g.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { g.beginPath(); g.arc(i * p, j * p, 3.5 * u * 2, 0, 6.28); g.fill(); }
  },
  // Rattan / fibra natural trançada (cesto)
  rattan(g, s, { cor = '#c9a06a', escuro = '#7d5a32' } = {}) {
    const u = U(s), n = 12, p = s / n;
    g.fillStyle = escuro; g.fillRect(0, 0, s, s);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const hor = (i + j) % 2 === 0;
      const gr = hor ? g.createLinearGradient(0, j * p, 0, (j + 1) * p) : g.createLinearGradient(i * p, 0, (i + 1) * p, 0);
      gr.addColorStop(0, mix(cor, -0.12)); gr.addColorStop(0.5, mix(cor, 0.06)); gr.addColorStop(1, mix(cor, -0.14));
      g.fillStyle = gr; g.fillRect(i * p + u, j * p + u, p - 2 * u, p - 2 * u);
    }
  },
  cortica(g, s, { cor = '#b98c5a' } = {}) {
    const r = rng(161), u = U(s);
    g.fillStyle = cor; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 9000; k++) { g.fillStyle = rgba(r() > 0.5 ? '#3a2412' : '#e6c79a', 0.1 + r() * 0.35); const t = (1 + r() * 4) * u * 2; g.fillRect(r() * s, r() * s, t, t); }
  },
  metalEscovado(g, s, { cor = '#ffffff', faixas = 1 } = {}) {
    const r = rng(171), u = U(s);
    g.fillStyle = cor; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 900 * faixas; k++) { const y = r() * s; g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${0.03 + r() * 0.06})`; g.fillRect(0, y, s, (0.5 + r()) * u * 2); }
  },
  // Concreto aparente com furos de forma
  concreto(g, s, { cor = '#9e9d98', furos = true } = {}) {
    const r = rng(181), u = U(s);
    g.fillStyle = cor; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 80; k++) {
      const x = r() * s, y = r() * s, R = (30 + r() * 120) * u;
      const gr = g.createRadialGradient(x, y, 0, x, y, R);
      gr.addColorStop(0, `rgba(${r() > 0.5 ? '255,255,255' : '30,30,30'},${0.05 + r() * 0.06})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R);
    }
    for (let k = 0; k < 600; k++) { g.fillStyle = 'rgba(40,40,40,0.25)'; g.beginPath(); g.arc(r() * s, r() * s, (0.6 + r() * 1.8) * u * 2, 0, 6.28); g.fill(); }
    if (furos) {
      g.strokeStyle = 'rgba(60,60,60,0.35)'; g.lineWidth = 2 * u;
      g.beginPath(); g.moveTo(0, s / 2); g.lineTo(s, s / 2); g.stroke(); g.beginPath(); g.moveTo(s / 2, 0); g.lineTo(s / 2, s); g.stroke();
      g.fillStyle = 'rgba(50,50,50,0.5)'; for (const [x, y] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) { g.beginPath(); g.arc(x * s, y * s, 9 * u, 0, 6.28); g.fill(); }
    }
  },

  // ---------------------------------------------------------------- pisos e revestimentos de padrão
  // Espinha de peixe (réguas a 45°) — madeira ou azulejo
  espinha(g, s, { base = '#b48b5e', fundo = 'rgba(40,25,10,0.55)', variacao = 0.1, veio = true, n = 4 } = {}) {
    const r = rng(191), u = U(s);
    g.fillStyle = fundo; g.fillRect(0, 0, s, s);
    const W = s / n, L = W * 2, larg = W / 2;
    g.save();
    for (let i = -2; i < n + 2; i++) for (let j = -2; j < n * 2 + 2; j++) {
      for (const lado of [0, 1]) {
        const x = i * W + (lado ? larg : 0), y = j * larg + (lado ? 0 : 0) - i * 0;
        g.save(); g.translate(x + (lado ? W / 2 : 0), y + (lado ? larg / 2 : 0)); g.rotate(lado ? -Math.PI / 4 : Math.PI / 4);
        g.fillStyle = mix(base, (r() - 0.5) * variacao * 2); g.fillRect(0, 0, L * 0.7 - 1.5 * u, larg * 0.7 - 1.5 * u);
        if (veio) for (let k = 0; k < 5; k++) { g.strokeStyle = `rgba(60,35,15,${0.06 + r() * 0.08})`; g.lineWidth = u; const yy = r() * larg * 0.7; g.beginPath(); g.moveTo(0, yy); g.lineTo(L * 0.7, yy + (r() - 0.5) * 3 * u); g.stroke(); }
        g.restore();
      }
    }
    g.restore();
  },
  chevron(g, s, { base = '#b48b5e', fundo = 'rgba(40,25,10,0.5)', n = 4, variacao = 0.1 } = {}) {
    const r = rng(201), u = U(s), w = s / n, h = w / 2;
    g.fillStyle = fundo; g.fillRect(0, 0, s, s);
    for (let i = 0; i < n; i++) for (let j = -1; j < n * 2 + 1; j++) {
      const x = i * w, y = j * h;
      for (const lado of [0, 1]) {
        g.fillStyle = mix(base, (r() - 0.5) * variacao * 2);
        g.beginPath();
        if (!lado) { g.moveTo(x + u, y); g.lineTo(x + w / 2, y + h / 2); g.lineTo(x + w / 2, y + h * 1.5 - u * 2); g.lineTo(x + u, y + h - u * 2); }
        else { g.moveTo(x + w / 2 + u, y + h / 2); g.lineTo(x + w - u, y); g.lineTo(x + w - u, y + h - u * 2); g.lineTo(x + w / 2 + u, y + h * 1.5 - u * 2); }
        g.closePath(); g.fill();
      }
    }
  },
  // Ladrilho hidráulico: 4 padrões clássicos, com 2 ou 3 cores
  hidraulico(g, s, { c1 = '#ece6da', c2 = '#2f4a52', c3 = '#c47a5a', padrao = 1, n = 4 } = {}) {
    const p = s / n, u = U(s);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = i * p, y = j * p, cx = x + p / 2, cy = y + p / 2;
      g.fillStyle = c1; g.fillRect(x, y, p, p);
      g.save(); g.beginPath(); g.rect(x, y, p, p); g.clip();
      if (padrao === 1) { // flor de quatro pétalas e cantos
        g.fillStyle = c2;
        for (const [a, b] of [[0, 0], [p, 0], [0, p], [p, p]]) { g.beginPath(); g.arc(x + a, y + b, p * 0.3, 0, 6.28); g.fill(); }
        g.fillStyle = c3;
        for (let q = 0; q < 4; q++) { g.save(); g.translate(cx, cy); g.rotate(q * Math.PI / 2); g.beginPath(); g.ellipse(0, -p * 0.2, p * 0.09, p * 0.2, 0, 0, 6.28); g.fill(); g.restore(); }
        g.fillStyle = c1; g.beginPath(); g.arc(cx, cy, p * 0.06, 0, 6.28); g.fill();
      } else if (padrao === 2) { // estrela geométrica
        g.fillStyle = c2; g.beginPath(); g.moveTo(cx, y); g.lineTo(x + p, cy); g.lineTo(cx, y + p); g.lineTo(x, cy); g.closePath(); g.fill();
        g.fillStyle = c3; g.beginPath(); g.moveTo(cx, y + p * 0.2); g.lineTo(x + p * 0.8, cy); g.lineTo(cx, y + p * 0.8); g.lineTo(x + p * 0.2, cy); g.closePath(); g.fill();
        g.fillStyle = c1; g.fillRect(cx - p * 0.12, cy - p * 0.12, p * 0.24, p * 0.24);
      } else if (padrao === 3) { // quartos de círculo (escamas alternadas)
        const rot = ((i + j) % 4) * Math.PI / 2;
        g.translate(cx, cy); g.rotate(rot); g.translate(-cx, -cy);
        g.fillStyle = c2; g.beginPath(); g.moveTo(x, y); g.arc(x, y, p, 0, Math.PI / 2); g.closePath(); g.fill();
        g.fillStyle = c3; g.beginPath(); g.moveTo(x, y); g.arc(x, y, p * 0.5, 0, Math.PI / 2); g.closePath(); g.fill();
      } else { // cruz e moldura
        g.strokeStyle = c2; g.lineWidth = p * 0.08; g.strokeRect(x + p * 0.1, y + p * 0.1, p * 0.8, p * 0.8);
        g.fillStyle = c3; g.fillRect(cx - p * 0.06, y, p * 0.12, p); g.fillRect(x, cy - p * 0.06, p, p * 0.12);
        g.fillStyle = c2; g.beginPath(); g.arc(cx, cy, p * 0.14, 0, 6.28); g.fill();
      }
      g.restore();
      g.fillStyle = 'rgba(0,0,0,0.04)'; g.fillRect(x, y, p, p * 0.02);
    }
    g.strokeStyle = 'rgba(90,85,80,0.45)'; g.lineWidth = 1.5 * u;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * p, 0); g.lineTo(i * p, s); g.stroke(); g.beginPath(); g.moveTo(0, i * p); g.lineTo(s, i * p); g.stroke(); }
  },
  // Zellige: peças quadradas artesanais, esmalte irregular
  zellige(g, s, { cor = '#5f8f86', n = 10, rejunte = '#dcd6cb' } = {}) {
    const r = rng(211), u = U(s), p = s / n;
    g.fillStyle = rejunte; g.fillRect(0, 0, s, s);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = i * p + 1.5 * u, y = j * p + 1.5 * u, w = p - 3 * u;
      g.fillStyle = mix(cor, (r() - 0.5) * 0.22); g.fillRect(x, y, w, w);
      const gr = g.createRadialGradient(x + w * r(), y + w * r(), 0, x + w / 2, y + w / 2, w);
      gr.addColorStop(0, 'rgba(255,255,255,0.28)'); gr.addColorStop(1, 'rgba(0,0,0,0.12)');
      g.fillStyle = gr; g.fillRect(x, y, w, w);
    }
  },
  // Lajota / tijoleira de barro
  lajota(g, s, { cor = '#b5673f', n = 4, rejunte = '#8c8273' } = {}) {
    const r = rng(221), u = U(s), p = s / n;
    g.fillStyle = rejunte; g.fillRect(0, 0, s, s);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = mix(cor, (r() - 0.5) * 0.14); g.fillRect(i * p + 3 * u, j * p + 3 * u, p - 6 * u, p - 6 * u);
      for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,230,200' : '60,25,10'},${r() * 0.12})`; g.fillRect(i * p + r() * p, j * p + r() * p, (2 + r() * 8) * u, (2 + r() * 8) * u); }
    }
  },
  carpete(g, s, { cor = '#8a8378' } = {}) {
    const r = rng(231), u = U(s);
    g.fillStyle = cor; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 22000; k++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.09})`; g.fillRect(r() * s, r() * s, 1.6 * u + 0.4, 1.6 * u + 0.4); }
  },
  // Tacos de madeira em cesto (blocos curtos)
  tacos(g, s, { base = '#9b6a3e', n = 4 } = {}) {
    const r = rng(241), u = U(s), b = s / n, rg = 4;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const hor = (i + j) % 2 === 0;
      for (let k = 0; k < rg; k++) {
        g.fillStyle = mix(base, (r() - 0.5) * 0.2);
        const rx = hor ? i * b : i * b + (b / rg) * k, ry = hor ? j * b + (b / rg) * k : j * b, rw = hor ? b : b / rg, rh = hor ? b / rg : b;
        g.fillRect(rx, ry, rw, rh);
        g.strokeStyle = 'rgba(40,25,10,0.5)'; g.lineWidth = 1.5 * u; g.strokeRect(rx, ry, rw, rh);
      }
    }
  },

  // ---------------------------------------------------------------- paredes
  boiserie(g, s, { cor = '#efece6', sombra = 0.12, n = 2 } = {}) {
    const u = U(s), p = s / n;
    g.fillStyle = cor; g.fillRect(0, 0, s, s);
    for (let i = 0; i < n; i++) {
      const x = i * p + p * 0.12, y = s * 0.08, w = p * 0.76, h = s * 0.84;
      g.strokeStyle = `rgba(0,0,0,${sombra})`; g.lineWidth = 5 * u; g.strokeRect(x + 2 * u, y + 2 * u, w, h);
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 3 * u; g.strokeRect(x - u, y - u, w, h);
      g.strokeStyle = `rgba(0,0,0,${sombra * 0.6})`; g.lineWidth = 2 * u; g.strokeRect(x + 14 * u, y + 14 * u, w - 28 * u, h - 28 * u);
    }
  },
  damasco(g, s, { c1 = '#e7e1d4', c2 = '#cbbf9f' } = {}) {
    g.fillStyle = c1; g.fillRect(0, 0, s, s);
    const n = 2, p = s / n;
    g.fillStyle = c2;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      for (const [ox, oy] of [[0, 0], [p / 2, p / 2]]) {
        const cx = i * p + ox, cy = j * p + oy;
        g.save(); g.translate(cx, cy);
        for (const sx of [-1, 1]) {
          g.save(); g.scale(sx, 1);
          g.beginPath(); g.moveTo(0, -p * 0.42);
          g.bezierCurveTo(p * 0.12, -p * 0.3, p * 0.06, -p * 0.18, p * 0.18, -p * 0.12);
          g.bezierCurveTo(p * 0.3, -p * 0.05, p * 0.22, p * 0.1, p * 0.1, p * 0.12);
          g.bezierCurveTo(p * 0.2, p * 0.22, p * 0.1, p * 0.34, 0, p * 0.42);
          g.lineTo(0, -p * 0.42); g.fill();
          g.restore();
        }
        g.fillStyle = c1; g.beginPath(); g.ellipse(0, 0, p * 0.05, p * 0.1, 0, 0, 6.28); g.fill(); g.fillStyle = c2;
        g.restore();
      }
    }
  },
  poa(g, s, { c1 = '#f2eee6', c2 = '#2f3e56', n = 8, r = 0.16 } = {}) {
    g.fillStyle = c1; g.fillRect(0, 0, s, s);
    const p = s / n; g.fillStyle = c2;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const ox = (j % 2) * p / 2; g.beginPath(); g.arc(i * p + ox, j * p, p * r, 0, 6.28); g.fill(); }
  },
  listras(g, s, { cores = ['#efe9dc', '#c9b99a'], larguras = [1, 1], n = 6, vertical = true } = {}) {
    const tot = larguras.reduce((a, b) => a + b, 0), passo = s / n;
    let x = 0;
    for (let k = 0; k < n; k++) {
      let o = 0;
      larguras.forEach((l, i) => {
        g.fillStyle = cores[i % cores.length];
        const w = (l / tot) * passo;
        if (vertical) g.fillRect(x + o, 0, w + 0.5, s); else g.fillRect(0, x + o, s, w + 0.5);
        o += w;
      });
      x += passo;
    }
  },
  xadrezTartan(g, s, { base = '#2f3e56', c2 = '#7d2f2f', c3 = '#d1a54a' } = {}) {
    const u = U(s);
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    const n = 4, p = s / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = rgba(c2, 0.55); g.fillRect(i * p + p * 0.3, 0, p * 0.25, s); g.fillRect(0, i * p + p * 0.3, s, p * 0.25);
      g.fillStyle = rgba(c3, 0.8); g.fillRect(i * p + p * 0.75, 0, 3 * u, s); g.fillRect(0, i * p + p * 0.75, s, 3 * u);
    }
  },
  tropical(g, s, { c1 = '#eef0e8', c2 = '#2f5a3c', c3 = '#4f7d52' } = {}) {
    const r = rng(251), u = U(s);
    g.fillStyle = c1; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 16; k++) {
      const x0 = r() * s, y0 = r() * s, a = r() * 6.28, L = s * (0.22 + r() * 0.14), cor = r() > 0.5 ? c2 : c3;
      emendado(s, x0, y0, (x, y) => {
        g.save(); g.translate(x, y); g.rotate(a);
        g.fillStyle = cor;
        g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.3, -L * 0.32, L * 0.8, -L * 0.22, L, 0); g.bezierCurveTo(L * 0.8, L * 0.22, L * 0.3, L * 0.32, 0, 0); g.fill();
        g.strokeStyle = rgba(c1, 0.75); g.lineWidth = 2 * u;
        g.beginPath(); g.moveTo(0, 0); g.lineTo(L, 0); g.stroke();
        for (let q = 1; q < 9; q++) { const t = q / 9; g.beginPath(); g.moveTo(L * t, 0); g.lineTo(L * t + L * 0.06, -L * 0.24 * Math.sin(Math.PI * t)); g.moveTo(L * t, 0); g.lineTo(L * t + L * 0.06, L * 0.24 * Math.sin(Math.PI * t)); g.stroke(); }
        g.restore();
      });
    }
  },
  floral(g, s, { c1 = '#f4efe6', c2 = '#c47a5a', c3 = '#7d8f6a', n = 6 } = {}) {
    const r = rng(261), p = s / n;
    g.fillStyle = c1; g.fillRect(0, 0, s, s);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const cx = i * p + p / 2 + (j % 2) * p / 2, cy = j * p + p / 2, R = p * (0.16 + r() * 0.06);
      emendado(s, cx, cy, (x, y) => {
        g.fillStyle = c3; g.beginPath(); g.ellipse(x + R * 1.3, y + R * 0.6, R * 0.6, R * 0.25, 0.6, 0, 6.28); g.fill();
        g.fillStyle = c2;
        for (let q = 0; q < 5; q++) { const a = (q / 5) * 6.28; g.beginPath(); g.arc(x + Math.cos(a) * R * 0.55, y + Math.sin(a) * R * 0.55, R * 0.45, 0, 6.28); g.fill(); }
        g.fillStyle = c1; g.beginPath(); g.arc(x, y, R * 0.25, 0, 6.28); g.fill();
      });
    }
  },
  trelica(g, s, { c1 = '#eef0ec', c2 = '#5d7f86', n = 4 } = {}) {
    const u = U(s), p = s / n;
    g.fillStyle = c1; g.fillRect(0, 0, s, s);
    g.strokeStyle = c2; g.lineWidth = 6 * u;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const cx = i * p, cy = j * p;
      for (const [dx, dy] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) { g.beginPath(); g.arc(cx + dx * p, cy + dy * p, p * 0.25, 0, 6.28); g.stroke(); }
    }
  },
  artdeco(g, s, { c1 = '#1f2b2a', c2 = '#c9a05a', n = 6 } = {}) {
    const u = U(s), p = s / n;
    g.fillStyle = c1; g.fillRect(0, 0, s, s);
    g.strokeStyle = c2; g.lineWidth = 2.5 * u;
    for (let j = -1; j <= n * 2; j++) for (let i = -1; i <= n; i++) {
      const cx = i * p + (j % 2 ? p / 2 : 0), cy = j * p / 2;
      for (let q = 1; q <= 4; q++) { g.beginPath(); g.arc(cx, cy, (p / 2) * (q / 4), Math.PI, 0); g.stroke(); }
    }
  },
  estrelas(g, s, { c1 = '#2f3e56', c2 = '#f1d48a', n = 26 } = {}) {
    const r = rng(271), u = U(s);
    g.fillStyle = c1; g.fillRect(0, 0, s, s);
    g.fillStyle = c2;
    for (let k = 0; k < n; k++) {
      const x = r() * s, y = r() * s, R = (6 + r() * 10) * u;
      g.beginPath();
      for (let q = 0; q < 10; q++) { const a = (q / 10) * 6.28 - Math.PI / 2, rr = q % 2 ? R * 0.45 : R; if (q) g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      g.closePath(); g.fill();
    }
    for (let k = 0; k < 120; k++) { g.fillStyle = rgba(c2, 0.6); g.fillRect(r() * s, r() * s, 2 * u, 2 * u); }
  },
  nuvens(g, s, { c1 = '#cfe1ec', c2 = '#ffffff' } = {}) {
    const r = rng(281);
    g.fillStyle = c1; g.fillRect(0, 0, s, s);
    g.fillStyle = c2;
    for (let k = 0; k < 9; k++) {
      const x = r() * s, y = r() * s, R = s * (0.035 + r() * 0.03);
      emendado(s, x, y, (cx, cy) => { for (const [dx, dy, k2] of [[0, 0, 1], [1.1, 0.2, 0.8], [-1.1, 0.2, 0.8], [0.5, -0.6, 0.9], [-0.5, -0.5, 0.75]]) { g.beginPath(); g.arc(cx + dx * R, cy + dy * R, R * k2, 0, 6.28); g.fill(); } });
    }
  },
  // Papel com fibra natural (grasscloth / linho)
  fibraNatural(g, s, { cor = '#cdbb98' } = {}) {
    const r = rng(291), u = U(s);
    g.fillStyle = cor; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 700; k++) { const y = r() * s; g.fillStyle = rgba(r() > 0.5 ? '#ffffff' : '#4a3a20', 0.04 + r() * 0.08); g.fillRect(0, y, s, (0.6 + r() * 2.2) * u * 2); }
    g.fillStyle = 'rgba(60,45,25,0.18)'; for (let i = 0; i < 4; i++) g.fillRect(i * s / 4, 0, 1.5 * u, s);
  },
  // Placas 3D de gesso (ondas)
  ondas3d(g, s, { cor = '#f2f0ec', n = 6 } = {}) {
    const p = s / n;
    for (let i = 0; i < n; i++) {
      const gr = g.createLinearGradient(i * p, 0, (i + 1) * p, 0);
      gr.addColorStop(0, mix(cor, -0.10)); gr.addColorStop(0.35, mix(cor, 0.03)); gr.addColorStop(0.7, cor); gr.addColorStop(1, mix(cor, -0.12));
      g.fillStyle = gr; g.fillRect(i * p, 0, p + 1, s);
    }
  },
  // Lambri de tábuas verticais com encaixe macho e fêmea
  lambri(g, s, { base = '#f0ede6', n = 8, madeira = false } = {}) {
    const r = rng(301), u = U(s), p = s / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = mix(base, (r() - 0.5) * (madeira ? 0.1 : 0.02)); g.fillRect(i * p, 0, p, s);
      if (madeira) for (let k = 0; k < 18; k++) { const x = i * p + r() * p; g.strokeStyle = `rgba(60,35,15,${0.05 + r() * 0.08})`; g.lineWidth = u; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 3 * u, s * 0.3, x - 3 * u, s * 0.6, x, s); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(i * p, 0, 2.5 * u, s);
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(i * p + 2.5 * u, 0, 1.5 * u, s);
    }
  },
  // Painel canelado (meia-cana vertical)
  canelado(g, s, { base = '#c9a77c', n = 20 } = {}) {
    const p = s / n;
    for (let i = 0; i < n; i++) {
      const gr = g.createLinearGradient(i * p, 0, (i + 1) * p, 0);
      gr.addColorStop(0, mix(base, -0.16)); gr.addColorStop(0.5, mix(base, 0.06)); gr.addColorStop(1, mix(base, -0.16));
      g.fillStyle = gr; g.fillRect(i * p, 0, p + 0.5, s);
    }
  },
  // Revestimento retangular em espinha (azulejo) e em "stack" vertical
  azulejoEspinha(g, s, { cor = '#eeece8', junta = 'rgba(160,155,148,0.9)', n = 6 } = {}) {
    DESENHOS_EXTRA.espinha(g, s, { base: cor, fundo: junta, variacao: 0.03, veio: false, n });
  },
  azulejoGrade(g, s, { cor = '#eeece8', cols = 4, rows = 8, junta = 'rgba(150,145,140,0.7)', brilho = 0.04 } = {}) {
    const r = rng(311), u = U(s), w = s / cols, h = s / rows;
    g.fillStyle = junta; g.fillRect(0, 0, s, s);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      g.fillStyle = mix(cor, (r() - 0.5) * brilho * 2); g.fillRect(i * w + 1.5 * u, j * h + 1.5 * u, w - 3 * u, h - 3 * u);
      g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(i * w + 2 * u, j * h + 2 * u, w - 4 * u, 2 * u);
    }
  },
  // Escamas (fish scale / leque) em cerâmica
  escamas(g, s, { cor = '#7fa79b', rejunte = '#e7e3da', n = 6 } = {}) {
    const r = rng(321), u = U(s), p = s / n;
    g.fillStyle = rejunte; g.fillRect(0, 0, s, s);
    for (let j = n * 2; j >= -1; j--) for (let i = -1; i <= n; i++) {
      const cx = i * p + (j % 2 ? p / 2 : 0), cy = j * p / 2;
      g.fillStyle = mix(cor, (r() - 0.5) * 0.12);
      g.beginPath(); g.arc(cx, cy, p / 2 - 1.5 * u, 0, Math.PI); g.lineTo(cx - p / 2 + 1.5 * u, cy - p / 2); g.lineTo(cx + p / 2 - 1.5 * u, cy - p / 2); g.closePath(); g.fill();
    }
  },
};
