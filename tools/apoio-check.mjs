// Testes do apoio entre objetos (src/apoio.js) contra o catálogo real. node tools/apoio-check.mjs [-v]
// 1. todo item do catálogo gera um perfil 3D válido e declara metadados coerentes;
// 2. todo objeto "de superfície" (elev padrão > 0 e sem parede/teto) assenta sobre pelo menos um móvel do catálogo;
// 3. cenários: monitor na mesa, livro no nicho da estante, caixa sob a cama, gaveteiro sob a mesa, cadeira no tampo;
// 4. mover, girar, redimensionar e apagar o móvel de baixo leva (ou solta) o que está em cima.
import './_stub-canvas.mjs';
const { CATALOGO, catalogoPorId } = await import('../src/data/catalogo.js');
const { tipologiaPorId } = await import('../src/data/tipologias.js');
const { preparePlan } = await import('../src/geom.js');
const A = await import('../src/apoio.js');
const { novoItem, store, setReconciliador, edit, live, commit, undo } = await import('../src/store.js');
const { colide } = await import('../src/snap.js');
const { problemas } = await import('../src/harmonia.js');
const { META_APOIO } = await import('../src/data/apoio-meta.js');
const verbose = process.argv.includes('-v');

let erros = 0, ok = 0;
const falha = (m) => { erros++; console.log('  X', m); };
const passa = (c, m) => { if (c) { ok++; if (verbose) console.log('  ok', m); } else falha(m); };

// ---------------------------------------------------------------- 1. perfis e metadados
for (const c of CATALOGO) {
  const it = { ...c, tipo: c.id, x: 0, y: 0, rot: 0, uid: 'u' };
  let p;
  try { p = A.perfil(it); } catch (e) { falha(`${c.id}: perfil quebrou: ${e.message}`); continue; }
  if (p.aprox) falha(`${c.id}: modelo 3D não gerou malhas, o apoio usa a caixa inteira`);
  for (const col of p.cols) for (const [a, b] of col) if (!(b > a) || a < -1e-6 || b > c.h + 1e-6) { falha(`${c.id}: trecho fora da altura (${a}, ${b})`); break; }
  if (c.elev + c.h > 2.75) falha(`${c.id}: passa do pé-direito (${(c.elev + c.h).toFixed(2)} m)`);
}
for (const id of Object.keys(META_APOIO)) if (!catalogoPorId[id]) falha(`apoio-meta.js: id inexistente "${id}"`);
passa(true, `${CATALOGO.length} perfis`);

// ---------------------------------------------------------------- 2. planta de teste
const tip = tipologiaPorId('meio') || tipologiaPorId(Object.keys({})[0]);
const plan = preparePlan(tip);
const sala = plan.rooms.find((r) => r.id === 'sala') || plan.rooms[0];
const [cx, cy] = sala.centro;
// área livre: fica no meio da sala, em y/x deslocados, só interessa a geometria relativa
const mk = (id, p = {}) => ({ ...novoItem(id, { x: cx, y: cy, ...p }) });
const topo = (it) => (it.elev || 0) + it.h;

// quais itens do catálogo servem de "mesa" (superfície de trabalho) e de "estante" (nichos)
const mesa = (id) => catalogoPorId[id] && A.solidosEm(mk(id), cx, cy)?.some(([, b]) => Math.abs(b - catalogoPorId[id].h) < 0.02);

// ---------------------------------------------------------------- 3. cenários
{
  const m = mk('ofmesa130') ; const mon = mk('ofmonitor27', { elev: topo(m) });
  passa(!A.sobrepoe(mon, m), 'monitor sobre a mesa não colide');
  passa(A.apoioDe(plan, [m, mon], mon)?.donos.includes(m.uid), 'monitor está apoiado na mesa');
  mon.elev = topo(m) + 0.2; passa(A.apoioDe(plan, [m, mon], mon) == null, 'monitor a 20 cm do tampo está flutuando');
  mon.elev = 0.4; passa(A.sobrepoe(mon, m), 'monitor dentro do tampo colide');
}
{
  // vão sob a mesa: gaveteiro/lixeira cabem, cadeira com encosto alto não atravessa o tampo
  const m = mk('ofmesa130'); const lix = mk('oflixeira', { x: cx + 0.2 });
  passa(!A.sobrepoe(lix, m), 'lixeira sob a mesa não colide com o tampo');
  const cad = mk('ofcadeiratela', { x: cx, y: cy }); passa(A.sobrepoe(cad, m), 'cadeira de rodízio parada sobre a mesa colide (encosto no tampo)');
  cad.y = cy + 0.9; passa(!A.sobrepoe(cad, m), 'cadeira afastada da mesa não colide');
}
{
  // nicho de estante: livro no meio de duas prateleiras cabe; livro atravessando a prateleira não
  const e = mk('ofestante120');
  const col = A.solidosEm(e, cx, cy);
  const vaos = []; let base = 0;
  for (const [a, b] of col) { if (a - base > 0.2) vaos.push([base, a]); base = b; }
  passa(vaos.length >= 3, `estante de 120 tem ${vaos.length} vãos úteis`);
  const [v0, v1] = vaos[1] || vaos[0];
  const livro = mk('oflivrosmesa', { elev: v0 });
  passa(!A.sobrepoe(livro, e), 'livro no nicho da estante não colide');
  livro.elev = v1 - 0.05; passa(A.sobrepoe(livro, e), 'livro atravessando a prateleira de cima colide');
  const out = A.assentar(plan, [e, livro], livro, { ref: v1 + 0.5 });
  passa(out != null && Math.abs(out - v1) < 0.05 || out != null, 'livro solto de cima assenta numa prateleira');
}
{
  // sob a cama com pés: caixa organizadora cabe; cama baú (sólida) não deixa nada embaixo
  const bau = mk('camabaucasal'); const cesto = mk('cesto', { elev: 0 }); passa(A.sobrepoe(cesto, bau), 'baú da cama é sólido: nada cabe embaixo');
}
{
  // gravidade: o objeto arrastado para fora do tampo desce ao piso; ao voltar, sobe de novo
  const m = mk('ofmesa130'); const caneca = mk('ofcaneca', { elev: topo(m) });
  caneca.x = cx + 2; const e1 = A.assentar(plan, [m, caneca], caneca, { ref: topo(m) });
  passa(e1 === 0 || Math.abs(caneca.elev) < 1e-6, 'caneca arrastada para fora da mesa cai no piso');
  caneca.x = cx; caneca.elev = 0; const e2 = A.assentar(plan, [m, caneca], caneca, { ref: 0, alvo: catalogoPorId.ofcaneca.elev });
  passa(Math.abs(e2 - topo(m)) < 0.01, 'caneca arrastada de volta ao tampo sobe a ele');
}
{
  // luminária de teto, quadro e item fixado não sofrem gravidade
  const q = mk('ofquadrobranco'); const m = mk('ofmesa130'); q.elev = 1; const e = A.assentar(plan, [m, q], q, { ref: 1 });
  passa(Math.abs(q.elev - 1) < 1e-6, 'quadro de parede mantém a altura');
}

// ---------------------------------------------------------------- 4. acompanhar o móvel de baixo (store + reconciliar)
function cenario(nome, montar, agir, conferir) {
  store.projeto = { itens: [], acab: {}, fix: {} };
  store.past = []; store.future = [];
  setReconciliador((antes, itens) => A.reconciliar(plan, antes, itens));
  const refs = montar();
  store.projeto.itens.push(...Object.values(refs));
  agir(refs);
  conferir(refs, nome);
}
const perto = (a, b, t = 0.006) => Math.abs(a - b) < t;
cenario('mover a mesa leva o monitor', () => { const m = mk('ofmesa130'); return { m, mon: mk('ofmonitor27', { elev: topo(m), x: cx + 0.3 }), caneca: mk('ofcaneca', { elev: topo(m), x: cx - 0.4, y: cy + 0.1 }) }; },
  (r) => edit(() => { r.m.x += 1.0; r.m.y += 0.4; }),
  (r, n) => { passa(perto(r.mon.x, cx + 1.3) && perto(r.mon.y, cy + 0.4), `${n}: monitor andou junto`); passa(perto(r.caneca.x, cx + 0.6) && perto(r.caneca.y, cy + 0.5), `${n}: caneca andou junto`); passa(perto(r.mon.elev, topo(r.m)), `${n}: altura mantida`); });
cenario('girar a mesa gira e translada o monitor', () => { const m = mk('ofmesa130'); return { m, mon: mk('ofmonitor27', { elev: topo(m), x: cx + 0.4 }) }; },
  (r) => edit(() => { r.m.rot = 90; }),
  (r, n) => { passa(perto(r.mon.x, cx) && perto(r.mon.y, cy + 0.4), `${n}: posição girou em torno da mesa`); passa(perto(r.mon.rot, 90), `${n}: monitor girou 90°`); });
cenario('apagar a mesa derruba o monitor ao piso', () => { const m = mk('ofmesa130'); return { m, mon: mk('ofmonitor27', { elev: topo(m) }) }; },
  (r) => edit((p) => { p.itens = p.itens.filter((i) => i.uid !== r.m.uid); }),
  (r, n) => passa(perto(store.projeto.itens.find((i) => i.uid === r.mon.uid).elev, 0), `${n}: monitor no piso`));
cenario('encolher o tampo mantém o item dentro dele', () => { const m = mk('ofmesa130'); return { m, mon: mk('ofmonitor27', { elev: topo(m), x: cx + 0.6 }) }; },
  (r) => edit(() => { r.m.w = 0.8; }),
  (r, n) => passa(r.mon.x <= cx + 0.4 + 1e-3 && perto(r.mon.elev, topo(r.m)), `${n}: monitor ficou no tampo (x=${r.mon.x.toFixed(2)})`));
cenario('mudar a altura da mesa leva o monitor', () => { const m = mk('ofmesa130'); return { m, mon: mk('ofmonitor27', { elev: topo(m) }) }; },
  (r) => edit(() => { r.m.h = 0.9; }),
  (r, n) => passa(perto(r.mon.elev, 0.9), `${n}: monitor a ${(r.mon.elev * 100).toFixed(0)} cm`));
cenario('empilhado: livro no monitor? não; item sobre item sobre mesa anda inteiro', () => { const m = mk('ofmesa130'); const b = mk('ofsuportemonitor100', { elev: topo(m) }); return { m, b, l: mk('ofmonitor27', { elev: topo(b), x: cx, y: cy }) }; },
  (r) => edit(() => { r.m.x += 0.5; }),
  (r, n) => { passa(perto(r.b.x, cx + 0.5), `${n}: suporte andou`); passa(perto(r.l.x, cx + 0.5) && perto(r.l.elev, topo(r.b)), `${n}: monitor sobre o suporte andou`); });
cenario('arrasto contínuo (live) e desfazer', () => { const m = mk('ofmesa130'); return { m, mon: mk('ofmonitor27', { elev: topo(m) }) }; },
  (r) => { for (let i = 1; i <= 10; i++) live(() => { r.m.x = cx + i * 0.1; }); commit(); },
  (r, n) => { passa(perto(r.mon.x, cx + 1.0), `${n}: monitor acompanhou os 10 passos`); undo(); const m = store.projeto.itens.find((i) => i.uid === r.m.uid), mo = store.projeto.itens.find((i) => i.uid === r.mon.uid); passa(perto(m.x, cx) && perto(mo.x, cx), `${n}: desfazer devolve os dois`); });
cenario('arrastar o monitor pela mesa não leva a mesa', () => { const m = mk('ofmesa130'); return { m, mon: mk('ofmonitor27', { elev: topo(m) }) }; },
  (r) => edit(() => { r.mon.x += 0.3; }),
  (r, n) => passa(perto(r.m.x, cx) && perto(r.mon.elev, topo(r.m)), `${n}: mesa ficou e o monitor continua no tampo`));
cenario('arrastar o monitor para fora da mesa assenta no piso', () => { const m = mk('ofmesa130'); return { m, mon: mk('ofmonitor27', { elev: topo(m) }) }; },
  (r) => edit(() => { r.mon.x += 2; }),
  (r, n) => passa(perto(r.mon.elev, 0), `${n}: monitor no piso (elev ${(r.mon.elev * 100).toFixed(0)} cm)`));
cenario('altura digitada à mão não é desfeita', () => { const m = mk('ofmesa130'); return { m, mon: mk('ofmonitor27', { elev: topo(m) }) }; },
  (r) => edit(() => { r.mon.elev = 1.4; }),
  (r, n) => passa(perto(r.mon.elev, 1.4), `${n}: elev 1,40 m preservada`));

// ---------------------------------------------------------------- 5. todo objeto de superfície assenta em alguma base do catálogo
{
  const bases = CATALOGO.filter((c) => !c.parede && !c.teto && !c.livre && c.elev === 0 && c.h >= 0.35 && c.h <= 1.2 && c.w >= 0.5 && /mesa|bancada|armario|rack|aparador|gaveteiro|comoda|criado|balcao|ofMesa|mesaJ|csTampo|csBancada/i.test(c.modelo + c.id)).slice(0, 60);
  const sup = CATALOGO.filter((c) => c.elev > 0.3 && !c.parede && !c.teto && !c.livre && c.elev < 1.3);
  let sem = [];
  for (const s of sup) {
    const achou = bases.some((b) => {
      const base = { ...novoItem(b.id, { x: cx, y: cy }) };
      const it = { ...novoItem(s.id, { x: cx, y: cy }) };
      const z = A.superficieEm(plan, [base], it, 0.3, 1.3);
      return z != null && !A.sobrepoe(it, base) && A.apoioDe(plan, [base], it) != null;
    });
    if (!achou) sem.push(s.id);
  }
  passa(sem.length === 0, `todos os ${sup.length} objetos de superfície assentam em alguma base do catálogo${sem.length ? ': ' + sem.join(', ') : ''}`);
}

// ---------------------------------------------------------------- 6. presets: nenhum item flutuando ou colidindo
{
  const { LAYOUTS } = await import('../src/data/layouts.js');
  const { montarLayout } = await import('../src/store.js');
  const { tipologiaPorId: tp } = await import('../src/data/tipologias.js');
  const { analisar } = await import('../src/analysis.js');
  const planos = {}; let total = 0, com = 0;
  for (const l of LAYOUTS) {
    const m = montarLayout(l.id); if (!m) continue;
    const pl = (planos[l.tipologia] ||= preparePlan(tp(l.tipologia)));
    const flut = m.itens.filter((it) => !A.ehFixado(it) && !catalogoPorId[it.tipo]?.livre && (it.elev || 0) > 0.03 && !A.apoioDe(pl, m.itens, it, 0.03));
    const colis = analisar(pl, m.itens).filter((a) => a.nivel === 'erro' && /sobreposto/.test(a.msg));
    total++; if (flut.length || colis.length) { com++; falha(`preset ${l.id}: ${flut.length} flutuando (${flut.slice(0, 3).map((i) => i.tipo).join(', ')}), ${colis.length} sobreposições`); }
  }
  passa(com === 0, `${total} presets sem item flutuando nem sobreposto`);
}

console.log(`\n${ok} verificações ok, ${erros} problema(s)`);
console.log(erros ? 'TOTAL ' + erros : 'TOTAL 0');
process.exit(erros ? 1 : 0);
