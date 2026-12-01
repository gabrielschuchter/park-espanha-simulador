// Símbolos de planta dos modelos de src/three/cozsala3d.js.
// ALIAS_2D reaproveita um símbolo existente em plan2d.js; SIMBOLOS_COZSALA desenha os que não têm equivalente.
// Cada função recebe (it, c, h) com h = { R, Ln, C, hw, hd, f2 } do simboloItem.

export const ALIAS_2D = {
  csArmario: 'armario', csCadeira: 'cadeira', csCadeiraDobravel: 'cadeira', csSofa: 'sofa', csPoltrona: 'poltrona',
  csPainelTV: 'painel', csEstanteEscada: 'estante', csMesaCentroLift: 'mesaCentro', csGeladeira: 'geladeira',
  csCooktop: 'cooktop', csCoifa: 'coifa', csExaustor: 'split', csEletro: 'eletroP', csUtens: 'acess',
  csLuzTripe: 'luminaria', csPendentePalha: 'pendente', csFitaLed: 'arandela', csGaleria: 'quadroTrio',
  csEspelho: 'espelho', csDecoMesa: 'eletroP', csSom: 'eletroP', csManta: 'acess', csAlmofadas: 'acess',
  csBanco: 'mesa', csTampo: 'prateleira', csBancadaAlta: 'mesa',
};

export const SIMBOLOS_COZSALA = {
  // banco baú encostado (escuro) com o tampo da mesa por cima; em L, o segundo banco na lateral esquerda
  csMesaBau(it, c, { R, Ln, hw, hd }) {
    const bd = 0.42, l = c.cfg?.l;
    let s = R(-hw, -hd, it.w, bd, 'mv-dark', 0.02);
    if (l) s += R(-hw, -hd + bd, bd, it.d - bd, 'mv-dark', 0.02);
    const x0 = l ? -hw + bd + 0.03 : -hw, larg = l ? it.w - bd - 0.03 : it.w;
    const td = Math.min(0.75, it.d - 0.02);
    s += R(x0 + 0.02, -hd + 0.01, larg - 0.04, td, 'mv-body', 0.02);
    s += Ln(x0 + 0.06, -hd + td + 0.05, x0 + larg - 0.06, -hd + td + 0.05, 'mv-line fina tracejado');
    if (c.cfg?.cadeiras) for (let i = 0; i < c.cfg.cadeiras; i++) { const cx = x0 + larg / 2 + (c.cfg.cadeiras === 1 ? 0 : (i - (c.cfg.cadeiras - 1) / 2) * 0.55); s += R(cx - 0.22, hd - 0.48, 0.44, 0.46, 'mv-light', 0.04); }
    return s;
  },
  // fechada: faixa fina na parede; o contorno tracejado mostra o tampo aberto
  csMesaParede(it, c, { R, hw, hd }) {
    const td = c.cfg?.tampo || 0.55;
    return R(-hw, -hd, it.w, it.d, 'mv-dark') + R(-hw + 0.005, hd, it.w - 0.01, td, 'mv-line fina tracejado', 0.01);
  },
  csMesaExt(it, c, { R, Ln, hw, hd }) {
    const ext = c.cfg?.ext || 0.4, z = c.cfg?.eixo === 'z';
    const cad = c.cfg?.cadeiras || 0, td = cad ? Math.max(0.8, it.d - 0.6) : it.d;
    let s = R(-hw, -td / 2, it.w, td, 'mv-body', 0.02) + Ln(0, -td / 2, 0, td / 2, 'mv-line fina');
    if (z) s += R(-hw, hd, it.w, ext, 'mv-line fina tracejado', 0.01);
    else s += R(-hw - ext / 2, -td / 2, ext / 2, td, 'mv-line fina tracejado') + R(hw, -td / 2, ext / 2, td, 'mv-line fina tracejado');
    if (cad) for (const sz of [-1, 1]) for (const sx of [-1, 1]) s += R(sx * it.w / 4 - 0.21, sz > 0 ? td / 2 - 0.02 : -td / 2 - 0.44, 0.42, 0.46, 'mv-light', 0.04);
    return s;
  },
  csMesaAbas(it, c, { R, hw, hd }) {
    const a = c.cfg?.aba || 0.4;
    return R(-hw, -hd, it.w, it.d, 'mv-body', 0.01) + R(-hw, -hd - a, it.w, a, 'mv-line fina tracejado') + R(-hw, hd, it.w, a, 'mv-line fina tracejado');
  },
  csBancoBau(it, c, { R, Ln, hw, hd }) { return R(-hw, -hd, it.w, it.d, 'mv-body', 0.02) + Ln(-hw, -hd + 0.03, hw, -hd + 0.03, 'mv-line fina'); },
  csBancoSapateira(it, c, { R, Ln, hw, hd }) { return R(-hw, -hd, it.w, it.d, 'mv-body', 0.02) + Ln(0, -hd, 0, hd, 'mv-line fina'); },
  csChaise(it, c, { R, hw, hd }) { return R(-hw, -hd, it.w, it.d, 'mv-body', 0.05) + R(-hw + 0.04, -hd, it.w - 0.08, 0.28, 'mv-line', 0.04); },
  csPuffBau(it, c, { R, C, hw, hd }) {
    if (c.cfg?.forma === 'r') return C(0, 0, Math.min(hw, hd), 'mv-body') + C(0, 0, Math.min(hw, hd) * 0.8, 'mv-line fina');
    return R(-hw, -hd, it.w, it.d, 'mv-body', 0.03) + R(-hw + 0.03, -hd + 0.03, it.w - 0.06, it.d - 0.06, 'mv-line fina', 0.02);
  },
  csMesaPuffs(it, c, { R, hw, hd }) {
    let s = '';
    const pw = it.w / 2 - 0.07;
    for (const [sx, sz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) s += R(sx * (it.w / 4 - 0.01) - pw / 2, sz * (it.d / 4 - 0.01) - pw / 2, pw, pw, 'mv-light', 0.03);
    return s + R(-hw, -hd, it.w, it.d, 'mv-line', 0.01);
  },
  csHomeTV(it, c, { R, Ln, hw, hd }) {
    let s = R(-hw, -hd, it.w, it.d, 'mv-body', 0.01) + R(-hw, -hd, it.w, 0.04, 'mv-dark');
    if (c.cfg?.laterais) s += Ln(-hw + 0.4, -hd, -hw + 0.4, hd) + Ln(hw - 0.4, -hd, hw - 0.4, hd);
    return s;
  },
  csCubos(it, c, { R, Ln, hw, hd }) {
    const n = c.cfg?.col || 3;
    let s = R(-hw, -hd, it.w, it.d, 'mv-body');
    for (let i = 1; i < n; i++) s += Ln(-hw + (it.w / n) * i, -hd, -hw + (it.w / n) * i, hd, 'mv-line fina');
    return s;
  },
  csAramado(it, c, { R, Ln, C, hw, hd }) {
    let s = R(-hw, -hd, it.w, it.d, 'mv-body tracejado', 0.01) + Ln(-hw, -hd, hw, hd, 'mv-line fina') + Ln(hw, -hd, -hw, hd, 'mv-line fina');
    if (c.cfg?.rodas) for (const sx of [-1, 1]) for (const sz of [-1, 1]) s += C(sx * (hw - 0.03), sz * (hd - 0.03), 0.02, 'mv-dark');
    return s;
  },
  csMesaNinho(it, c, { C, hw, hd }) {
    if ((c.cfg?.n || 1) === 1) return C(0, 0, Math.min(hw, hd), 'mv-body');
    const r1 = it.d / 2, r2 = it.d * 0.36;
    return C(-hw + r1, 0, r1, 'mv-body') + C(hw - r2, 0, r2, 'mv-light');
  },
  csMesaC(it, c, { R, Ln, hw, hd }) { return R(-hw, -hd, it.w, it.d, 'mv-body', 0.02) + Ln(-hw + 0.03, -hd + 0.03, hw - 0.03, -hd + 0.03, 'mv-line'); },
  csLuzArco(it, c, { R, C, hw }) { return R(-hw, -0.15, 0.3, 0.3, 'mv-body', 0.03) + `<path d="M${-hw + 0.15} 0 L${hw - 0.18} 0" class="mv-line tracejado" />` + C(hw - 0.18, 0, 0.18, 'mv-luz'); },
  csPendenteLinear(it, c, { R, hw, hd }) { return R(-hw, -hd, it.w, it.d, 'mv-luz', 0.02); },
  csPersiana(it, c, { R, hw, hd }) { return R(-hw, -hd, it.w, Math.max(it.d, 0.03), 'mv-dark tracejado'); },
  csPlanta(it, c, h) {
    const k = c.cfg?.k;
    if (k === 'vertical' || k === 'horta' || k === 'suculentas') return h.R(-h.hw, -h.hd, it.w, it.d, 'mv-folha', 0.02);
    let s = h.C(0, 0, Math.min(h.hw, h.hd) * 0.5, 'mv-body');
    for (let i = 0; i < 7; i++) { const a = i * 0.9, x = Math.cos(a) * h.hw * 0.55, y = Math.sin(a) * h.hd * 0.55; s += `<ellipse cx="${h.f2(x)}" cy="${h.f2(y)}" rx="${h.f2(h.hw * 0.38)}" ry="${h.f2(h.hw * 0.16)}" transform="rotate(${h.f2(a * 57.3)} ${h.f2(x)} ${h.f2(y)})" class="mv-folha" />`; }
    return s;
  },
};
