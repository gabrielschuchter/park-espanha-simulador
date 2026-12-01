// Vitrine de estilos e presets: a vista vai para a maquete e cada estilo ou preset aparece aplicado de verdade, ao vivo.
// Duas abas na mesma tela: Estilos (decoração sobre o que já existe) e Presets (apartamento inteiro ou um cômodo
// prontos, aplicados no projeto aberto). Nada entra no histórico enquanto a pessoa compara; "Usar" vira uma edição
// só (desfazer volta tudo) e "Cancelar" devolve o apartamento como estava. Cada resultado é calculado uma vez.
import { TEMAS } from '../data/estilos.js';
import { estilizar, trabalhosDoTema, kindDoComodo, NOME_KIND } from '../presets.js';
import { presetsDoEscopo, zonasComPreset, nomeZona, aplicarPresetNoProjeto, resumoDoPreset, comodoDaZona, zonaDoEscopo, ESCOPO_TODO } from '../presets-projeto.js';
import { temObra } from '../obra.js';
import { store, previewIniciar, previewMostrar, previewConfirmar, previewCancelar, previewAtivo } from '../store.js';
import { $, esc, toast, frame } from './util.js';
import { tocar } from '../audio.js';

let host = null, ctx = null;
let estado = null; // { base (json), modo: 'estilos'|'presets', escopo: 'todo'|roomId (estilos) ou zona (presets), sel: id|null, opc, cache: Map, caminhando, periodo0, modo0 }
const OPC0 = { acab: true, moveis: true, aberturas: true, base: 'meus' };

const pal = (t) => [t.pal.w, t.pal.t, t.pal.m, t.pal.a, t.pal.g];
const emPresets = () => estado.modo === 'presets';
const listaPresets = () => presetsDoEscopo(store.projeto.tipologia, estado.escopo);
const presetAtual = () => (estado.sel ? listaPresets().find((p) => p.id === estado.sel) : null);
// cores de parede do preset, para o cartão (até 5, sem repetir)
function coresDoPreset(acab) {
  const cores = [];
  for (const g of [acab?.parede, acab?.destaque]) for (const v of Object.values(g || {})) if (v?.t === 'tinta' && v.cor && !cores.includes(v.cor)) cores.push(v.cor);
  return cores.slice(0, 5);
}
const chaveDe = (temaId) => `${estado.modo}|${temaId}|${estado.escopo}|${estado.opc.acab ? 1 : 0}${estado.opc.moveis ? 1 : 0}${estado.opc.aberturas ? 1 : 0}${estado.opc.base}`;

function calcularPreset(p) {
  const k = chaveDe(p.id);
  if (estado.cache.has(k)) return estado.cache.get(k);
  const proj = JSON.parse(estado.base);
  const rel = aplicarPresetNoProjeto(ctx.getPlan(), proj, p.tipo, p.id);
  const r = { json: JSON.stringify({ itens: proj.itens, acab: proj.acab, fix: proj.fix }), rel };
  estado.cache.set(k, r);
  return r;
}

function calcular(tema) {
  const k = chaveDe(tema.id);
  if (estado.cache.has(k)) return estado.cache.get(k);
  const plan = ctx.getPlan();
  const proj = JSON.parse(estado.base);
  const roomId = estado.escopo === 'todo' ? null : estado.escopo;
  const tr = trabalhosDoTema(plan, tema, roomId, proj.itens);
  if (!tr.length) return null;
  const rel = estilizar(plan, proj, tr, {
    acab: estado.opc.acab, moveis: estado.opc.moveis, base: estado.opc.base,
    aberturas: !roomId && estado.opc.aberturas ? tema.aberturas : null,
  });
  const r = { json: JSON.stringify({ itens: proj.itens, acab: proj.acab, fix: proj.fix }), rel };
  estado.cache.set(k, r);
  return r;
}

function resumo(rel) {
  if (!rel) return '';
  const p = [];
  if (rel.adicionados) p.push(`${rel.adicionados} ${rel.adicionados === 1 ? 'peça nova' : 'peças novas'}`);
  if (rel.trocados) p.push(`${rel.trocados} ${rel.trocados === 1 ? 'móvel ajustado' : 'móveis ajustados'}`);
  const fora = [...new Set(rel.descartes.filter((d) => !/modelo maior/.test(d.motivo)).map((d) => d.tipo))];
  let s = p.length ? p.join(', ') : 'Só acabamentos e luz';
  if (fora.length) s += `. Ficou de fora por falta de espaço: ${fora.slice(0, 4).map(nomeTipo).join(', ')}${fora.length > 4 ? '…' : ''}`;
  return s + '.';
}
const nomeTipo = (t) => (ctx.catalogo?.[t]?.nome || t).toLowerCase();

async function mostrar(temaId) {
  estado.sel = temaId;
  render();
  if (!temaId) { previewMostrar(estado.base); ctx.setPeriodo?.(estado.periodo0); return; }
  const modo = estado.modo, escopo = estado.escopo;
  const tema = emPresets() ? presetAtual() : TEMAS.find((t) => t.id === temaId);
  const info = host.querySelector('.vit-info');
  if (!estado.cache.has(chaveDe(temaId))) { info.classList.add('calc'); await frame(); await frame(); }
  if (!estado || estado.modo !== modo || estado.escopo !== escopo || estado.sel !== temaId) return; // a pessoa já escolheu outro
  const r = emPresets() ? calcularPreset(tema) : calcular(tema);
  info.classList.remove('calc');
  if (!r) { toast(emPresets() ? 'Esse preset não pôde ser aplicado aqui.' : 'Esse estilo não tem versão para este cômodo.'); return; }
  previewMostrar(r.json);
  if (!emPresets() && estado.escopo === 'todo') ctx.setPeriodo?.(tema.periodo);
  render();
}

function render() {
  if (!host) return;
  const plan = ctx.getPlan();
  const pre = emPresets();
  host.dataset.modo = estado.modo;
  host.querySelectorAll('[data-vm]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.vm === estado.modo)));
  const rooms = plan.rooms.filter((r) => r.id !== 'circ');
  const opcoesEscopo = pre
    ? zonasComPreset(store.projeto.tipologia).map((z) => [z, nomeZona(plan, z)])
    : rooms.map((q) => [q.id, q.nome]);
  host.querySelector('.vit-escopo').innerHTML = `<option value="todo"${estado.escopo === 'todo' ? ' selected' : ''}>Apartamento inteiro</option>${opcoesEscopo.map(([id, nome]) => `<option value="${esc(id)}"${estado.escopo === id ? ' selected' : ''}>${esc(nome)}</option>`).join('')}`;
  const info = host.querySelector('.vit-info');
  const lista = host.querySelector('.vit-lista');
  host.querySelector('[data-a=opc]').hidden = pre;
  if (pre) {
    const itens = listaPresets();
    const p = presetAtual();
    const r = p ? estado.cache.get(chaveDe(p.id)) : null;
    const obra = temObra(store.projeto.fix) && estado.escopo === 'todo' ? '<p class="vit-res">Seu projeto tem paredes alteradas na obra. Os presets foram conferidos na planta original: se algum móvel ficar torto, ajuste depois na planta.</p>' : '';
    info.innerHTML = p
      ? `<b>${esc(p.nome)}</b><p>${esc(p.desc || p.resumo)}</p><p class="vit-res">${esc(resumoDoPreset(r?.rel, p.tipo))}</p>${obra}`
      : `<b>Como está agora</b><p>${estado.escopo === 'todo' ? 'Escolha um apartamento pronto' : 'Escolha um preset para este cômodo'} abaixo para ver aplicado na maquete. Nada muda até você tocar em “Usar este preset”, e dá para desfazer.</p>${obra}`;
    lista.innerHTML = `<button class="vit-card ${!estado.sel ? 'on' : ''}" data-tema=""><span class="vit-pal vit-orig"></span><span class="vit-nome">Como está</span></button>`
      + itens.map((x) => { const cs = coresDoPreset(x.acab); return `<button class="vit-card vit-card-p ${estado.sel === x.id ? 'on' : ''}" data-tema="${esc(x.id)}" title="${esc(x.resumo || x.desc)}"><span class="vit-pal${cs.length ? '' : ' vit-orig'}">${cs.map((c) => `<i style="background:${esc(c)}"></i>`).join('')}</span><span class="vit-nome">${esc(x.nome)}</span></button>`; }).join('')
      + (itens.length ? '' : '<p class="vit-vazio">Ainda não há presets para este cômodo nesta planta.</p>');
    host.querySelectorAll('[data-a=usar]').forEach((b) => { b.textContent = 'Usar este preset'; });
  } else {
    const tema = TEMAS.find((t) => t.id === estado.sel);
    const kind = estado.escopo === 'todo' ? null : kindDoComodo(rooms.find((r) => r.id === estado.escopo));
    const spec = tema && kind ? (Array.isArray(tema[kind]) ? tema[kind][0] : tema[kind]) : null;
    const r = tema ? estado.cache.get(chaveDe(tema.id)) : null;
    info.innerHTML = tema
      ? `<b>${esc(spec?.nome || tema.nome)}</b><p>${esc(spec?.desc || tema.desc)}</p><p class="vit-res">${esc(resumo(r?.rel))}</p>`
      : `<b>Como está agora</b><p>${estado.escopo === 'todo' ? 'Seu apartamento, sem estilo aplicado.' : `${esc(NOME_KIND[kind] || '')}: como está agora.`} Escolha um estilo abaixo para ver aplicado na maquete.</p>`;
    lista.innerHTML = `<button class="vit-card ${!estado.sel ? 'on' : ''}" data-tema=""><span class="vit-pal vit-orig"></span><span class="vit-nome">Como está</span></button>`
      + TEMAS.map((t) => `<button class="vit-card ${estado.sel === t.id ? 'on' : ''}" data-tema="${t.id}" title="${esc(t.frase)}"><span class="vit-pal">${pal(t).map((c) => `<i style="background:${c}"></i>`).join('')}</span><span class="vit-nome">${esc(t.curto)}</span></button>`).join('');
    host.querySelectorAll('[data-a=usar]').forEach((b) => { b.textContent = 'Usar este estilo'; });
    const opc = host.querySelector('.vit-opc');
    opc.querySelectorAll('[data-o]').forEach((c) => { c.checked = !!estado.opc[c.dataset.o]; });
    opc.querySelectorAll('[data-base]').forEach((b) => b.setAttribute('aria-checked', String(estado.opc.base === b.dataset.base)));
    opc.querySelector('[data-o=aberturas]').closest('label').hidden = estado.escopo !== 'todo';
  }
  host.querySelectorAll('[data-a=usar]').forEach((b) => { b.disabled = !estado.sel; });
  if (pre) host.querySelector('.vit-opc').hidden = true;
  host.dataset.caminhando = estado.caminhando ? '1' : '0';
  const on = host.querySelector('.vit-card.on'); on?.scrollIntoView?.({ block: 'nearest', inline: 'center', behavior: 'smooth' });
}

// Troca de aba: o escopo acompanha (cômodo ↔ zona) e a pessoa volta ao projeto como estava
function trocarModo(modo) {
  if (!estado || estado.modo === modo) return;
  const plan = ctx.getPlan();
  let escopo = estado.escopo;
  if (modo === 'presets') {
    escopo = zonaDoEscopo(escopo);
    if (escopo !== ESCOPO_TODO && !zonasComPreset(store.projeto.tipologia).includes(escopo)) escopo = ESCOPO_TODO;
  } else if (escopo !== ESCOPO_TODO) {
    escopo = comodoDaZona(escopo);
    if (!plan.rooms.some((r) => r.id === escopo && r.id !== 'circ')) escopo = ESCOPO_TODO;
  }
  estado.modo = modo; estado.escopo = escopo; estado.sel = null;
  previewMostrar(estado.base); ctx.setPeriodo?.(estado.periodo0);
  ctx.maquete?.(escopo === ESCOPO_TODO ? null : (modo === 'presets' ? comodoDaZona(escopo) : escopo));
  render();
}

export function iniciarEstilos(c) {
  ctx = c;
  host = document.createElement('div');
  host.className = 'vitrine'; host.id = 'vitrine'; host.hidden = true;
  host.innerHTML = `
    <div class="vit-topo">
      <div class="vit-tit"><h2>Estilos e presets</h2>
        <div class="vit-modo" role="tablist" aria-label="O que aplicar"><button role="tab" data-vm="estilos">Estilos</button><button role="tab" data-vm="presets">Presets</button></div>
        <select class="campo campo-sm vit-escopo" aria-label="Onde aplicar"></select>
        <button class="chip vit-bopc" data-a="opc" aria-haspopup="true" aria-expanded="false">Opções</button></div>
      <div class="vit-acoes"><button class="btn" data-a="cancelar">Cancelar</button><button class="btn btn-pri" data-a="usar">Usar este estilo</button></div>
      <div class="pop vit-opc" hidden>
        <label class="toggle"><input type="checkbox" data-o="acab"><span>Paredes, piso, forro e luz</span></label>
        <label class="toggle"><input type="checkbox" data-o="moveis"><span>Cores dos móveis e decoração</span></label>
        <label class="toggle"><input type="checkbox" data-o="aberturas"><span>Portas, esquadrias e maçanetas</span></label>
        <div class="est-base" role="radiogroup" aria-label="Móveis de partida">
          <button role="radio" data-base="meus">Manter meus móveis</button><button role="radio" data-base="sugestao">Partir do layout sugerido</button>
        </div>
        <p class="nota">A decoração só entra onde cabe sem encostar em nada, sem tampar janela ou porta e sem fechar passagem.</p>
      </div>
    </div>
    <div class="vit-info" aria-live="polite"></div>
    <div class="vit-baixo">
      <button class="icon-btn vit-seta" data-a="ant" aria-label="Estilo anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
      <div class="vit-lista" role="listbox" aria-label="Estilos"></div>
      <button class="icon-btn vit-seta" data-a="prox" aria-label="Próximo estilo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
      <button class="btn vit-andar" data-a="andar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 4a1.5 1.5 0 100 3 1.5 1.5 0 000-3zM10 21l2-6 3 3v3M8 12l3-3 3 2 3 1M12 15l-2-4" /></svg><span>Caminhar dentro</span></button>
    </div>
    <div class="vit-volta"><span>Vendo por dentro</span><button class="btn" data-a="voltar">Voltar à vitrine</button><button class="btn btn-pri" data-a="usar">Usar este estilo</button></div>`;
  $('#editor').appendChild(host);
  host.addEventListener('click', async (ev) => {
    const vm = ev.target.closest('[data-vm]');
    if (vm) { tocar('clique'); trocarModo(vm.dataset.vm); return; }
    const card = ev.target.closest('[data-tema]');
    if (card) { tocar('clique'); mostrar(card.dataset.tema || null); return; }
    const b = ev.target.closest('[data-base]');
    if (b) { estado.opc.base = b.dataset.base; trocouOpcoes(); return; }
    const a = ev.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'cancelar') fechar(false);
    if (a === 'usar') fechar(true);
    if (a === 'opc') { const p = host.querySelector('.vit-opc'); p.hidden = !p.hidden; ev.target.closest('[data-a]').setAttribute('aria-expanded', String(!p.hidden)); }
    if (a === 'prox' || a === 'ant') passo(a === 'prox' ? 1 : -1);
    if (a === 'andar') { estado.caminhando = true; render(); ctx.caminhar?.(salaDoEscopo()); }
    if (a === 'voltar') { estado.caminhando = false; render(); ctx.maquete?.(salaDoEscopo()); }
  });
  host.addEventListener('change', (ev) => {
    if (ev.target.classList.contains('vit-escopo')) {
      estado.escopo = ev.target.value; tocar('clique');
      ctx.maquete?.(estado.escopo === 'todo' ? null : (emPresets() ? comodoDaZona(estado.escopo) : estado.escopo));
      mostrar(estado.sel);
      return;
    }
    const o = ev.target.dataset?.o; if (o) { estado.opc[o] = ev.target.checked; trocouOpcoes(); }
  });
  document.addEventListener('keydown', (ev) => {
    if (!estaAberto() || ev.target.closest?.('input, select, textarea')) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (estado.caminhando) host.querySelector('[data-a=voltar]').click(); else fechar(false); }
    if (!estado.caminhando && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) { ev.preventDefault(); ev.stopPropagation(); passo(ev.key === 'ArrowRight' ? 1 : -1); }
  }, true);
}
const salaDoEscopo = () => (estado.escopo === 'todo' ? null : emPresets() ? comodoDaZona(estado.escopo) : estado.escopo);
function trocouOpcoes() { estado.cache.clear(); mostrar(estado.sel); }
function passo(d) {
  const ids = [null, ...(emPresets() ? listaPresets() : TEMAS).map((t) => t.id)];
  const i = ids.indexOf(estado.sel);
  mostrar(ids[(i + d + ids.length) % ids.length]);
}

export function abrir({ room = null, tema = null, modo = 'estilos' } = {}) {
  if (!host || estaAberto()) return;
  ctx.aoAbrir?.();
  previewIniciar();
  let escopo = room || ESCOPO_TODO;
  if (modo === 'presets' && escopo !== ESCOPO_TODO) { escopo = zonaDoEscopo(escopo); if (!zonasComPreset(store.projeto.tipologia).includes(escopo)) escopo = ESCOPO_TODO; }
  estado = { base: JSON.stringify({ itens: store.projeto.itens, acab: store.projeto.acab, fix: store.projeto.fix }), modo, escopo, sel: null, opc: { ...OPC0 }, cache: new Map(), caminhando: false, periodo0: ctx.getPeriodo?.() };
  host.hidden = false;
  document.getElementById('editor').dataset.vitrine = '1';
  ctx.maquete?.(escopo === ESCOPO_TODO ? null : modo === 'presets' ? comodoDaZona(escopo) : escopo);
  render();
  tocar('abrir');
  if (tema) mostrar(tema);
}

export function fechar(usar) {
  if (!estaAberto()) return;
  const tema = emPresets() ? presetAtual() : TEMAS.find((t) => t.id === estado.sel);
  host.hidden = true; host.querySelector('.vit-opc').hidden = true;
  document.getElementById('editor').dataset.vitrine = '0';
  if (usar && tema && previewAtivo()) {
    previewConfirmar();
    const r = estado.cache.get(chaveDe(tema.id));
    const txt = emPresets() ? `Preset aplicado: ${tema.nome}.` : `${tema.nome}: ${resumo(r?.rel).replace(/\.$/, '')}.`;
    toast(txt, 'Desfazer', () => { ctx.desfazer?.(); tocar('clique'); });
    tocar('encaixe');
  } else {
    previewCancelar();
    ctx.setPeriodo?.(estado.periodo0);
    tocar('fechar');
  }
  ctx.aoFechar?.({ usar: !!(usar && tema), caminhando: estado.caminhando });
  estado = null;
}
export const estaAberto = () => !!host && !host.hidden;
export const fecharPrev = () => {};

// Aplicação direta (sem vitrine): usada pelos testes e por atalhos
export function aplicarTema(tema, roomId = null, o = OPC0) {
  const plan = ctx.getPlan();
  previewIniciar();
  const proj = JSON.parse(JSON.stringify({ itens: store.projeto.itens, acab: store.projeto.acab, fix: store.projeto.fix }));
  const rel = estilizar(plan, proj, trabalhosDoTema(plan, tema, roomId, proj.itens), {
    acab: o.acab, moveis: o.moveis, base: o.base, aberturas: !roomId && o.aberturas ? tema.aberturas : null,
  });
  previewMostrar(proj);
  previewConfirmar();
  return rel;
}
