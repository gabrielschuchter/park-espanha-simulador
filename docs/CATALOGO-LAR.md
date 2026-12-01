# Catálogo "lar" (auditoria de dezembro de 2026)

Base: `main` (v8), sem depender dos PRs #2 (quarto/clima/pet), #3 (cozinha/sala) e #4 (escritório). Os 213 itens novos usam ids `lr…`, nomes que não repetem os dos outros PRs (conferido por script) e arquivos próprios: `src/data/catalogo-lar.js`, `src/three/lar3d.js` (modelos 3D e símbolos 2D). Três ganchos pequenos em `catalogo.js`, `furniture3d.js` e `plan2d.js`.

## O que entrou
- **Eletrodomésticos grandes (13):** freezer vertical e horizontal 2 tampas, cervejeira, adega 30, frigobar retrô, bebedouro de galão, fogão 6 bocas e de embutir, coifa de teto, churrasqueira a bafo, boiler, aquecedor de passagem, centrífuga, TV 85" e pedestal.
- **Eletroportáteis (30), novos categoria própria:** mixer, batedeira, espremedor, centrífuga, blender, máquina de pão, sorveteira, fritadeira, pipoqueira, grill, forno 45 L, fogareiro, waffle, moedor, balança, seladora, forno de pizza, chopeira, gelo, desidratador, slow cooker, ferro, costura, vaporizador, aspirador de barril, lavadora de pressão, secador, rádio, caixa inteligente, roteador.
- **Mesas (18):** tulipa, mármore, vidro, oval, maciça, orgânica, quadrada, extensível (as metades correm e a folha central sobe), redonda que vira oval, maleta, bistrô de sacada, bancada de parapeito, canto triangular, centros (vidro, par de mármore, pallet), lateral tripé, mesa de cama; mais duas mesas com cadeiras.
- **Cadeiras, bancos e poltronas (30):** Eiffel, Thonet, palhinha, wishbone, acrílico, tolix, cantilever, estofadas, capitonê, rattan, corda, diretor, descanso, balanço, banquetas altas, mocho, puffs, otomana, bergère, papasan, ovo, fio náutico, espreguiçadeira. Cada uma aceita "pessoa sentada".
- **Iluminação (86):** 10 lustres, 12 pendentes, 9 plafons, 14 arandelas e balizadores, 5 abajures, 6 luminárias de piso, 18 fitas, perfis e molduras de LED de sobrepor, calha e hermética, 9 spots e 5 trilhos (reto, L, magnético, pendente). Todas acendem e apagam com a luz do cômodo (emissivo próprio mais luz do pool).
- **Lazer, exercício e bebê (29):** projetor, tela, console, caixas, violão, piano, teclado, ergométrica, esteira (desdobra), halteres, yoga, saco de pancada, bikes, patinete, rede, trocador (gavetas), amamentação, cercadinho, carrinho (capota), banheira, moisés, mesa infantil (cadeirinhas puxam), cabana, baú, estante infantil, cama montessoriana.

## Estados de uso
Tudo que abre usa o mecanismo existente (`parte`, grupos `portas`, `cad`, `pes`), então "Simular uso" e o botão por móvel funcionam sem mudar `main.js`: portas de refrigeradores e fogões, tampas de eletroportáteis, tampos da mesa extensível, pianos, bau, gavetas do trocador, capota do carrinho, deck da esteira. Medidas são as FECHADAS; a esteira reserva a área aberta em `frente`. A mesa extensível abre pelos lados, que `frente` não reserva: a análise não avisa se algo bloquear a extensão.

## Conferência
`node tools/lar-check.mjs` (TOTAL 0: caixa 3D dentro de 3,5 cm do catálogo, símbolo 2D válido, sem colisão solta). `npm run build && node tools/lar-e2e.mjs` adiciona os 213 itens no app, liga a simulação de uso e confere o console. Galeria: `node tools/galeria-lar.mjs luz,cadeiras 0`.
