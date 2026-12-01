// Apartamentos completos montados com presets por cômodo (um módulo por zona). Convenções em src/data/layouts.js.
// `zonas`: zona → id do módulo. Cada combinação passa por tools/layouts-check.mjs como qualquer preset inteiro.
const M = 'meio-casal-escritorio', P = 'ponta-casal-escritorio';
export const COMBOS = [
  {
    id: 'meio-gamer-casal', tipologia: 'meio', grupo: 'trabalho', nome: 'Gamer e streamer, com suíte de casal',
    resumo: 'Quarto 1 gamer, suíte com closet e arara, banheiros claro e grafite',
    desc: 'O quarto 1 vira estúdio gamer com mesa de 1,60 m, ultrawide e painéis acústicos; a suíte tem closet e arara; a sala e a cozinha seguem o preset de casal com escritório; os banheiros ganham azulejo branco e grafite.',
    zonas: { social: `${M}/social`, serv: `${M}/serv`, q1: 'meio-q1-gamer', q2: 'meio-q2-casal-closet', b1: 'banho-claro-meio-b1', b2: 'banho-grafite-meio-b2' },
  },
  {
    id: 'meio-biblioteca-hospedes', tipologia: 'meio', grupo: 'receber', nome: 'Biblioteca e quarto para duas pessoas',
    resumo: 'Quarto 1 biblioteca, quarto 2 com duas camas, banheiros com azulejo metrô e verde',
    desc: 'O quarto 1 é biblioteca com estante, poltrona e tapete redondo; o quarto 2 recebe duas pessoas em camas separadas; a área social usa o jantar para 2 com torre quente.',
    zonas: { social: 'meio-escritorio-hospedes/social', serv: 'meio-escritorio-hospedes/serv', q1: 'meio-q1-biblioteca', q2: 'meio-q2-hospedes-duplo', b1: 'banho-metro-meio-b1', b2: 'banho-verde-meio-b2' },
  },
  {
    id: 'meio-minimalista', tipologia: 'meio', grupo: 'solo', nome: 'Minimalista com mesa sob a janela',
    resumo: 'Escritório minimalista, suíte verde com cama box, banheiros de spa e seguro',
    desc: 'Tudo claro e sem excesso: mesa de 1,30 m sob a janela no quarto 1, suíte verde sálvia no quarto 2 e banheiros de mármore e pastilha.',
    zonas: { social: 'meio-bancada-continua/social', serv: `${M}/serv`, q1: 'meio-q1-minimalista', q2: 'meio-q2-casal-verde', b1: 'banho-spa-meio-b1', b2: 'banho-seguro-meio-b2' },
  },
  {
    id: 'meio-familia-bicama', tipologia: 'meio', grupo: 'familia', nome: 'Família: quarto de criança com bicama',
    resumo: 'Quarto 1 com mesa de pé para estudo, quarto 2 de criança, sala com sofá de 3 lugares',
    desc: 'O quarto 1 vira escritório de pé e o quarto 2, de criança, com duas bicamas e guarda-roupa de correr; a sala tem sofá de 3 lugares e jantar com banco encostado.',
    zonas: { social: 'meio-bancada-continua/social', serv: `${M}/serv`, q1: 'meio-q1-standing', q2: 'meio-q2-criancas-bicama', b1: 'banho-claro-meio-b1', b2: 'banho-metro-meio-b2' },
  },
  {
    id: 'ponta-gamer-casal', tipologia: 'ponta', grupo: 'trabalho', nome: 'Gamer e streamer, com suíte grafite',
    resumo: 'Quarto 1 gamer, suíte grafite com cabeceira ripada, banheiros claro e grafite',
    desc: 'Quarto 1 com mesa gamer de 1,60 m e TV para console; suíte grafite com painel ripado; sala e cozinha do preset de casal; banheiros em azulejo branco e grafite.',
    zonas: { social: `${P}/social`, serv: `${P}/serv`, qa: 'ponta-qa-gamer', qb: 'ponta-qb-casal-grafite', b1: 'banho-claro-ponta-b1', b2: 'banho-grafite-ponta-b2' },
  },
  {
    id: 'ponta-biblioteca-tv', tipologia: 'ponta', grupo: 'casal', nome: 'Casal com biblioteca e TV no quarto',
    resumo: 'Quarto 1 biblioteca, suíte com TV e aéreo, banheiros de spa e metrô',
    desc: 'O quarto 1 é de leitura, com estante, mesa de 1 m e poltrona; a suíte tem TV em rack suspenso e aéreo sobre a cama.',
    zonas: { social: 'ponta-estudio-criativo/social', serv: 'ponta-estudio-criativo/serv', qa: 'ponta-qa-biblioteca', qb: 'ponta-qb-casal-tv', b1: 'banho-spa-ponta-b1', b2: 'banho-metro-ponta-b2' },
  },
  {
    id: 'ponta-trabalho-suite', tipologia: 'ponta', grupo: 'trabalho', nome: 'Dois home offices: quarto 1 e suíte',
    resumo: 'Podcast no quarto 1, suíte com cantinho de trabalho, banheiros verde e claro',
    desc: 'Um estúdio de podcast no quarto 1 e outra mesa de trabalho na suíte, para duas pessoas que trabalham em casa.',
    zonas: { social: `${P}/social`, serv: `${P}/serv`, qa: 'ponta-qa-podcast', qb: 'ponta-qb-suite-trabalho', b1: 'banho-verde-ponta-b1', b2: 'banho-claro-ponta-b2' },
  },
  {
    id: 'ponta-atelie-terracota', tipologia: 'ponta', grupo: 'solo', nome: 'Ateliê e suíte terracota',
    resumo: 'Ateliê de costura no quarto 1, suíte terracota, banheiros de metrô e spa',
    desc: 'Bancada de 2,40 m para artesanato e costura no quarto 1, e suíte terracota com cama box.',
    zonas: { social: 'ponta-escritorio-hospedes/social', serv: 'ponta-escritorio-hospedes/serv', qa: 'ponta-qa-atelie', qb: 'ponta-qb-casal-terracota', b1: 'banho-metro-ponta-b1', b2: 'banho-spa-ponta-b2' },
  },
  {
    id: 'pcd-minimalista', tipologia: 'pcd', grupo: 'acessivel', nome: 'Acessível minimalista',
    resumo: 'Escritório minimalista, suíte com closet e banheiro seguro com piso antiderrapante',
    desc: 'Poucos móveis e passagens largas: mesa de 1,30 m sob a janela, suíte com guarda-roupa de correr e banheiro com piso antiderrapante.',
    zonas: { social: 'pcd-casal-escritorio/social', serv: 'pcd-casal-escritorio/serv', qa: 'ponta-qa-minimalista', qb: 'ponta-qb-casal-closet', b1: 'banho-seguro-pcd-b1' },
  },
  {
    id: 'pcd-gamer-verde', tipologia: 'pcd', grupo: 'acessivel', nome: 'Acessível com estúdio gamer',
    resumo: 'Estúdio gamer, suíte verde e banheiro verde',
    desc: 'Estúdio gamer no quarto 1, suíte verde sálvia com TV e banheiro acessível com azulejo verde.',
    zonas: { social: 'pcd-casal-escritorio/social', serv: 'pcd-casal-escritorio/serv', qa: 'ponta-qa-gamer', qb: 'ponta-qb-casal-verde', b1: 'banho-verde-pcd-b1' },
  },
];
