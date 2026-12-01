# Catálogo ampliado: quarto, climatização, pet, banheiro, serviço e organização

156 itens novos em `src/data/catalogo-casa.js`, com modelos 3D em `src/three/casa3d.js`. O catálogo passa de 162 para 318 itens e ganha três categorias: Climatização, Organização e Pet. A ligação com o resto do simulador são três linhas: `catalogo.js` acrescenta itens e categorias, `furniture3d.js` acrescenta os construtores e `plan2d.js` lê o campo `simb`, que aponta o símbolo de planta de um modelo já existente.

## Critério

O apartamento é pequeno, então a seleção privilegia o que guarda coisas sem ocupar piso a mais ou o que libera piso: cama baú (solteiro, viúva, king), cama com gavetas laterais, bicama, cama de parede articulada (fechada ocupa 45 cm de profundidade e reserva 2,00 m de faixa livre para abrir), cama suspensa com escrivaninha embaixo, cabeceira com nichos no lugar de criados-mudos, armário aéreo sobre a cama, closet aberto modular, sapateira basculante de 24 cm, carrinho de fresta de 15 cm entre máquina e parede, varal de teto, tábua de passar embutida, aparador com toca para o cachorro e mesa lateral que é casinha.

## Medidas

São faixas de catálogo do varejo brasileiro, não a medida de um produto: colchões nas larguras ABNT de 0,88, 1,28, 1,38, 1,58 e 1,93 m; split de 9.000 BTU com 80 × 20 × 29 cm até 24.000 BTU com 110 × 25 × 33 cm, instalado a 2,10 a 2,15 m do piso; ar de janela de 7.500 BTU com 48 cm de frente; lavadora de 12 kg com 64 × 70 × 105 cm; caixa de transporte P e M nas medidas usuais de 58 e 68 cm de comprimento. As indicações de área por BTU no nome do split (12, 18, 25, 35 m²) são a regra de bolso de varejo para quarto com pouca insolação e não substituem o cálculo de carga térmica.

## O que fica de fora

Cama baú casal e queen, ventiladores de teto, coluna e mesa, cama, comedouro e tapete higiênico do pet e o cachorro em escala são criados pela montagem do preset do casal; `tools/check-catalogo.mjs` reprova se algum desses ids aparecer aqui.

## Conferência

- `node tools/check-catalogo.mjs`: ids únicos, categoria existente, modelo 3D com construtor, símbolo 2D existente, medidas positivas e nada acima do pé-direito (2,62 m) fora as peças de teto.
- `python3 tools/casa-galeria.py 0` e `python3 tools/casa-galeria.py 1 tools/shots-casa-aberto`: monta cada item em 3D, fechado e aberto, mede a caixa real e reprova se a projeção passar mais de 10 cm da largura ou da profundidade do catálogo, se descer abaixo do piso ou se passar do pé-direito. Gera as páginas de conferência visual em `tools/shots-casa/`.
- `python3 tools/casa-e2e.py` (depois de `npm run build`): coloca 16 itens no app, confere medidas, símbolo na planta, 3D, "Simular uso" e as categorias novas.

Os espelhos aparecem pretos na galeria porque ela não tem mapa de ambiente; no app eles usam o mesmo material do espelho de corpo que já existia.
