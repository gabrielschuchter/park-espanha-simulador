// Inspetor do móvel: material, puxador, frente, gavetas, tampa e tampo. Só mostra o que o modelo realmente tem.
import {
  MATERIAIS, materialPorId, gruposDoMaterial, FERRAGENS, PUXADORES, puxadorPorId, FRENTES, MECANISMOS_GAVETA, INTERIORES_GAVETA,
  TAMPAS_BAU, TAMPOS, recursosDoCatalogo,
} from '../data/materiais.js';
import { miniaturaCanvas } from '../tex/draw.js';
import { esc, abrirDialogo, fecharDialogo, $ } from './util.js';

const thumbs = new Map();
function thumb(def, cor) {
  const key = def.id + (def.tinge ? cor : '');
  if (thumbs.has(key)) return thumbs.get(key);
  let url = '';
  if (def.tex) {
    const args = { ...(def.tex.args || {}) };
    if (def.tinge) { args.cor = cor || '#c9bfae'; args.base = cor || '#c9bfae'; }
    try { url = miniaturaCanvas({ draw: def.tex.draw, args }, 52).toDataURL(); } catch { url = ''; }
  }
  thumbs.set(key, url);
  return url;
}
const fundoMat = (def, cor) => {
  const t = thumb(def, cor);
  if (t) return `background:url(${t}) center/cover`;
  return `background:${def.tinge ? (cor || def.cor) : def.cor}${def.metal ? ';background-image:linear-gradient(135deg,rgba(255,255,255,.55),rgba(0,0,0,.2))' : ''}`;
};

export function recursosDe(c, real) {
  const base = recursosDoCatalogo(c);
  return { ...base, ...(real || {}) };
}

const chips = (lista, atual, am, vazio) => `<div class="chips">${vazio ? `<button type="button" class="${!atual ? 'on' : ''}" data-am="${am}" data-v="">${esc(vazio)}</button>` : ''}${lista.map((o) => `<button type="button" class="${atual === o.id ? 'on' : ''}" data-am="${am}" data-v="${o.id}" ${o.desc ? `title="${esc(o.desc)}"` : ''}>${esc(o.nome)}</button>`).join('')}</div>`;

export function acabamentoMoveisHtml(it, c, rec) {
  if (!c) return '';
  let h = '';
  const m1 = materialPorId[it.mat], m2 = materialPorId[it.mat2];
  if (c.paleta) {
    h += `<div class="grupo"><h3>Material</h3>
      <div class="mat-atual">${m1 ? `<i style="${fundoMat(m1, it.cor)}"></i><span><b>${esc(m1.nome)}</b><small>${esc(m1.grupo)}</small></span>` : '<span><b>Pintura lisa</b><small>Só a cor escolhida acima</small></span>'}</div>
      <div class="acoes-row"><button type="button" class="btn btn-sm" data-am="abrir-mat" data-v="mat">Escolher material…</button>${m1 ? '<button type="button" class="btn btn-sm" data-am="mat" data-v="">Voltar à pintura lisa</button>' : ''}</div>
      ${it.cor2 ? `<div class="mat-atual">${m2 ? `<i style="${fundoMat(m2, it.cor2)}"></i><span><b>${esc(m2.nome)}</b><small>Estrutura, pernas e detalhes</small></span>` : '<span><b>Estrutura em pintura lisa</b><small>Cor secundária do modelo</small></span>'}</div>
      <div class="acoes-row"><button type="button" class="btn btn-sm" data-am="abrir-mat" data-v="mat2">Material da estrutura…</button>${m2 ? '<button type="button" class="btn btn-sm" data-am="mat2" data-v="">Pintura lisa</button>' : ''}</div>` : ''}
      <p class="nota">Madeiras, melaminas, pedras, metais, tecidos, couros, vidros e fibras. A cor continua valendo para lacas e tecidos.</p></div>`;
  }
  if (rec.tampo) {
    const t = it.tampo || (c.cfg?.tampo || 'granito');
    h += `<div class="grupo"><h3>Tampo</h3><select id="i-tampo" class="campo campo-sm" data-am-sel="tampo" aria-label="Material do tampo">${TAMPOS.map((o) => `<option value="${o.id}" ${o.id === t ? 'selected' : ''}>${esc(o.nome)}</option>`).join('')}</select></div>`;
  }
  if (rec.pux) {
    const atual = it.pux || '';
    const semCor = ['toque'].includes(atual);
    h += `<div class="grupo"><h3>Puxador</h3>${chips(PUXADORES, atual, 'pux', 'Padrão do modelo')}
      ${atual && puxadorPorId[atual] ? `<p class="nota">${esc(puxadorPorId[atual].desc)}</p>` : ''}
      ${semCor ? '' : `<h4 class="sub">Cor da ferragem</h4><div class="sw-grid sw-mini">${FERRAGENS.map((f) => `<button type="button" class="sw sw-cor${it.puxCor === f.id ? ' on' : ''}" data-am="puxCor" data-v="${f.id}" title="${esc(f.nome)}" aria-label="${esc(f.nome)}"><i style="background:${f.cor}"></i><span>${esc(f.nome)}</span></button>`).join('')}</div>`}</div>`;
  }
  if (rec.frente) {
    h += `<div class="grupo"><h3>Frente das portas e gavetas</h3>${chips(FRENTES, it.frente || '', 'frente', 'Padrão do modelo')}</div>`;
  }
  if (rec.gav) {
    h += `<div class="grupo"><h3>Gavetas</h3><h4 class="sub">Corrediça</h4>${chips(MECANISMOS_GAVETA, it.gav || '', 'gav', 'Padrão do modelo')}
      <h4 class="sub">Organização interna (aparece com a gaveta aberta)</h4>${chips(INTERIORES_GAVETA, it.gavInt || '', 'gavInt', '')}</div>`;
  }
  if (rec.tampa) {
    h += `<div class="grupo"><h3>Tampa do baú</h3>${chips(TAMPAS_BAU, it.tampa || 'dobradica', 'tampa', '')}</div>`;
  }
  return h;
}

// Janela de escolha de material, com abas por grupo
function abrirMateriais(it, c, qual, aoEscolher) {
  const paleta = c.paleta, cor = qual === 'mat2' ? it.cor2 : it.cor;
  const grupos = gruposDoMaterial(paleta, qual === 'mat2') || [...new Set(MATERIAIS.map((m) => m.grupo))];
  const atual = it[qual];
  let aba = (materialPorId[atual]?.grupo) || grupos[0];
  const desenhar = () => {
    const lista = MATERIAIS.filter((m) => m.grupo === aba);
    $('#mat-dlg').innerHTML = `<div class="chips mat-abas" role="tablist">${grupos.map((g) => `<button type="button" class="${g === aba ? 'on' : ''}" data-aba="${esc(g)}">${esc(g)}</button>`).join('')}</div>
      <div class="sw-grid mat-grid">${lista.map((m) => `<button type="button" class="sw${m.id === atual ? ' on' : ''}" data-mat="${m.id}" title="${esc(m.nome)}" aria-label="${esc(m.nome)}"><i style="${fundoMat(m, cor)}"></i><span>${esc(m.nome)}</span></button>`).join('')}</div>`;
  };
  abrirDialogo(`<h2>Material${qual === 'mat2' ? ' da estrutura' : ''}: ${esc(it.nome)}</h2><div id="mat-dlg" class="mat-dlg"></div><p class="nota">Lacas, tecidos e couro sintético usam a cor escolhida no móvel. Madeiras, pedras e metais têm cor própria.</p><div class="acoes-row"><button class="btn" data-dlg-fechar>Fechar</button></div>`);
  desenhar();
  $('#mat-dlg').addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.aba) { aba = b.dataset.aba; desenhar(); return; }
    if (b.dataset.mat) { aoEscolher(qual, b.dataset.mat); setTimeout(fecharDialogo, 120); }
  });
}

// ctx: { sel: () => item, mudar: (fn) => void, redesenhar: (it) => void, catalogo: (it) => item do catálogo, tocar }
export function ligarAcabamentoMoveis(host, ctx) {
  host.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-am]'); if (!b || !host.contains(b)) return;
    const it = ctx.sel(); if (!it) return;
    const k = b.dataset.am, v = b.dataset.v;
    if (k === 'abrir-mat') { abrirMateriais(it, ctx.catalogo(it), v, (qual, id) => { ctx.mudar(() => { it[qual] = id; }); ctx.tocar('pintar'); ctx.redesenhar(it); }); return; }
    const campo = { mat: 'mat', mat2: 'mat2', pux: 'pux', puxCor: 'puxCor', frente: 'frente', gav: 'gav', gavInt: 'gavInt', tampa: 'tampa' }[k];
    if (!campo) return;
    ctx.mudar(() => { if (v) it[campo] = v; else delete it[campo]; });
    ctx.tocar(k === 'pux' || k === 'puxCor' ? 'clique' : 'pintar');
    ctx.redesenhar(it);
  });
  host.addEventListener('change', (ev) => {
    const t = ev.target; if (!t.dataset?.amSel) return;
    const it = ctx.sel(); if (!it) return;
    ctx.mudar(() => { it.tampo = t.value; });
    ctx.tocar('pintar'); ctx.redesenhar(it);
  });
}
