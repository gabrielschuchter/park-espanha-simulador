// Confere a aplicação de presets sobre um projeto já aberto (src/presets-projeto.js), o caminho da vitrine
// "Estilos e presets": cada apartamento pronto e cada preset por cômodo é aplicado sobre projetos de partida
// diferentes (sugestão, vazio e com obra). Exige: móveis do preset presentes, fora da zona nada muda, a obra é
// preservada, peças de teto coladas no forro, aplicar duas vezes dá o mesmo resultado. Código 1 se algo falhar.
// node tools/presets-projeto-check.mjs [-v]
import { TIPOLOGIAS } from '../src/data/tipologias.js';
import { planoDe, MODULOS, moduloPorId } from '../src/data/layouts.js';
import { itensSugeridos, layoutsDe } from '../src/store.js';
import { ACAB_VAZIO } from '../src/data/acabamentos.js';
import { zonaDoItem } from '../src/data/layouts/modulos.js';
import { catalogoPorId } from '../src/data/catalogo.js';
import { tetoY } from '../src/tetoGeo.js';
import { presetsDoEscopo, zonasComPreset, aplicarPresetNoProjeto, zonaDoEscopo, comodoDaZona, ESCOPO_TODO } from '../src/presets-projeto.js';

const verbose = process.argv.includes('-v');
let falhas = 0, aplicados = 0;
const erro = (m) => { falhas++; console.log('  ✗', m); };
const copia = (o) => JSON.parse(JSON.stringify(o));
const OBRA = { paredes: [], demolidas: ['__teste__'], vaos: [], fechados: [] };

function partidas(tipId) {
  const sug = { itens: itensSugeridos(tipId), acab: ACAB_VAZIO(), fix: {} };
  return { sugestao: sug, vazio: { itens: [], acab: ACAB_VAZIO(), fix: {} }, comObra: { ...copia(sug), fix: { _obra: copia(OBRA), _ab: { cor: '#123456' } } } };
}
const assin = (it) => `${it.tipo}@${it.x.toFixed(3)},${it.y.toFixed(3)},${it.rot || 0}`;

for (const tip of TIPOLOGIAS.filter((t) => !t.pendente)) {
  const plan = planoDe(tip.id);
  console.log(`\n== ${tip.nome}`);
  const escopos = [ESCOPO_TODO, ...zonasComPreset(tip.id)];
  for (const escopo of escopos) {
    const lista = presetsDoEscopo(tip.id, escopo);
    if (escopo === ESCOPO_TODO && !lista.length) erro(`${tip.id}: nenhum apartamento pronto`);
    for (const p of lista) {
      for (const [nome, base] of Object.entries(partidas(tip.id))) {
        const proj = copia(base);
        let rel;
        try { rel = aplicarPresetNoProjeto(plan, proj, p.tipo, p.id); } catch (e) { erro(`${p.id} sobre ${nome}: ${e.message}`); continue; }
        aplicados++;
        const rotulo = `${escopo}/${p.id} sobre ${nome}`;
        const uids = new Set(proj.itens.map((i) => i.uid));
        if (uids.size !== proj.itens.length) erro(`${rotulo}: uid repetido`);
        for (const it of proj.itens) {
          if (!catalogoPorId[it.tipo]) erro(`${rotulo}: tipo desconhecido ${it.tipo}`);
          if (catalogoPorId[it.tipo]?.teto) {
            const esperado = Math.round((tetoY(plan, proj.acab, it.x, it.y) - it.h) * 1000) / 1000;
            if (Math.abs(it.elev - esperado) > 0.001) erro(`${rotulo}: ${it.tipo} fora do forro (${it.elev} ≠ ${esperado})`);
          }
        }
        if (p.tipo === 'inteiro') {
          const L = layoutsDe(tip.id).find((l) => l.id === p.id);
          if (proj.itens.length !== L.itens.length) erro(`${rotulo}: ${proj.itens.length} móveis, o preset tem ${L.itens.length}`);
          if (base.fix._obra && JSON.stringify(proj.fix._obra) !== JSON.stringify(base.fix._obra)) erro(`${rotulo}: a obra do projeto foi perdida`);
          if (!base.fix._obra && proj.fix._obra) erro(`${rotulo}: apareceu obra que o projeto não tinha`);
          if (base.fix._ab && proj.fix._ab?.cor === base.fix._ab.cor && !L.fix?._ab) erro(`${rotulo}: aberturas antigas sobraram`);
        } else {
          const m = moduloPorId[p.id];
          const fora = (it) => zonaDoItem(plan, it.x, it.y) !== m.zona;
          const antesFora = base.itens.filter(fora).map(assin).sort().join('|');
          const depoisFora = proj.itens.filter(fora).map(assin).sort().join('|');
          if (antesFora !== depoisFora) erro(`${rotulo}: móveis de fora da zona mudaram`);
          const dentro = proj.itens.filter((it) => !fora(it)).length;
          if (dentro !== m.itens.length) erro(`${rotulo}: ${dentro} móveis na zona, o preset tem ${m.itens.length}`);
          if (JSON.stringify(proj.fix) !== JSON.stringify(base.fix)) erro(`${rotulo}: peças fixas mudaram`);
        }
        // idempotência: aplicar de novo sobre o resultado dá os mesmos móveis nas mesmas posições
        const de_novo = copia(proj);
        aplicarPresetNoProjeto(plan, de_novo, p.tipo, p.id);
        if (de_novo.itens.map(assin).sort().join('|') !== proj.itens.map(assin).sort().join('|')) erro(`${rotulo}: aplicar duas vezes muda o resultado`);
        if (verbose) console.log(`  ok ${rotulo}: ${rel.antes} → ${rel.depois}`);
      }
    }
    console.log(`  ${escopo}: ${lista.length} presets`);
  }
}
// ida e volta entre cômodo (estilos) e zona (presets)
for (const [c, z] of [['sala', 'social'], ['coz', 'social'], ['q1', 'q1'], ['b1', 'b1'], ['serv', 'serv']]) {
  if (zonaDoEscopo(c) !== z) erro(`zonaDoEscopo(${c}) = ${zonaDoEscopo(c)}, esperado ${z}`);
}
if (comodoDaZona('social') !== 'sala' || comodoDaZona('q2') !== 'q2') erro('comodoDaZona');
console.log(`\n${aplicados} aplicações. TOTAL ${falhas}`);
process.exit(falhas ? 1 : 0);
