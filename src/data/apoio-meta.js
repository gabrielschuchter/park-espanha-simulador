// Metadados de apoio que o catálogo não declara (ver docs/APOIO.md e src/apoio.js).
// Um campo com o mesmo nome no próprio item do catálogo tem prioridade sobre esta tabela.
//   fixado: preso ou pendurado em outro objeto; não cai quando arrastado
//   semApoio: true = nada fica em cima dele; false = recebe objetos mesmo sendo luminária, planta etc.
//   apoioSolido: a caixa inteira é sólida (não aceita nada dentro nem embaixo)
export const META_APOIO = {
  ofbandejateclado: { fixado: true }, // presa sob o tampo
  ofcalha: { fixado: true }, // calha de cabos sob o tampo
  ofwebcam: { fixado: true }, // presa na borda do monitor
  oflightbar: { fixado: true }, // barra de luz presa no monitor
  jiboiaprateleira: { fixado: true }, // planta pendente na prateleira
  almofadas: { fixado: true }, // encostadas no sofá
  manta: { fixado: true }, // jogada no braço do sofá
  bandejabanho: { fixado: true }, // atravessada na borda da banheira
};
