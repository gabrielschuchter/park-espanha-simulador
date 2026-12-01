# Apoio entre objetos (itens sobre, dentro e sob outros)

A lógica vive em `src/apoio.js` e vale para qualquer item do catálogo, inclusive os que ainda vão entrar. Não há lista de móveis "que aceitam coisas em cima": o app constrói o modelo 3D de cada item (portas fechadas, cadeiras recolhidas, sem pessoas) e mede uma grade de ~3 cm sobre a pegada. Cada coluna guarda os trechos de altura realmente sólidos.

Consequências, sem nenhum metadado:

- Monitor no tampo, livro no vão da estante e caixa embaixo de uma cama com pés não contam como colisão. Cadeira com encosto dentro do tampo, sim.
- Vão fechado (dentro de armário com porta, baú de cama, gaveta) conta como sólido: nada entra ali. Só vale o vão aberto por pelo menos um lado.
- A altura de apoio de um objeto é a de uma superfície real sob ele (tampo, prateleira, fundo de nicho ou bancada da construtora).

## O que acontece nas ações

| Ação | Resultado |
|---|---|
| Adicionar pelo catálogo item de superfície (altura de catálogo > 0, sem `parede`/`teto`) | Vai para a superfície livre mais próxima da altura de uso; sem superfície por perto, fica no piso. |
| Arrastar, girar ou redimensionar o objeto | Assenta: cai da borda da mesa, volta ao tampo, sobe até 40 cm para um vizinho mais alto. Item de superfície que está no piso prefere o tampo ao vão sob a mesa. |
| Mover, girar, redimensionar ou mudar a altura do móvel de baixo | O que estava sobre ele (e o que está sobre isso) acompanha. |
| Apagar o móvel de baixo | O que estava em cima desce até a próxima superfície ou o piso. |
| Digitar a altura no painel | Vale o valor digitado; a gravidade não o desfaz. |
| Modo passeio, mirando uma superfície | O fantasma assenta no tampo, prateleira ou nicho mirado; vermelho se ali não cabe. |
| Desfazer | Volta o móvel e tudo o que andou com ele em um passo só. |

## Metadados que um item novo pode ter

Todos opcionais. Podem ficar no próprio item do catálogo ou em `src/data/apoio-meta.js` (o catálogo vale primeiro).

- `elev` (já existe): altura de uso. Um item com `elev > 0`, sem `parede` nem `teto`, é "de superfície" (monitor, abajur, fruteira).
- `parede: true` sozinho só diz que o móvel encosta na parede (escrivaninha, rack): ele continua no chão e tem gravidade. Pendurado de verdade é `parede` com `elev > 0.02`.
- `teto: true`: preso no forro, sem gravidade.
- `fixado: true`: preso a outro objeto, não cai quando arrastado (webcam no monitor, bandeja sob o tampo, manta no sofá).
- `semApoio: true|false`: nada fica em cima (padrão para luminárias, plantas, TVs, cortinas). `false` força aceitar.
- `apoioSolido: true`: usa a caixa inteira como sólida, ignorando o desenho do modelo.
- `livre: true`: não participa de colisão. Se for item de superfície, ainda assenta sobre tampos.

Regras de modelagem 3D que fazem o apoio funcionar: o topo do modelo deve coincidir com `h`; tampo e prateleira devem ser malhas sólidas na altura real; vãos abertos (sob a mesa, nichos) devem estar abertos de verdade. Malhas transparentes com opacidade < 0,15 (fachos de luz) são ignoradas.

## Testes

- `node tools/apoio-check.mjs`: perfis dos itens do catálogo, cenários de apoio e de acompanhamento, todo item de superfície assentando em alguma base do catálogo e presets sem item flutuando ou sobreposto. Meta: `TOTAL 0`.
- `node tools/e2e-apoio.mjs` (precisa de `npm run build` e Playwright): arrasto real na planta com o mouse.
