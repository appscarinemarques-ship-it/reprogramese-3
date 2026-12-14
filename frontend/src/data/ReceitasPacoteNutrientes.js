// Receitas incorporadas do pacote "pacote_receitas_nutrientes".
// Valores nutricionais são estimativas por porção conforme CSV/XLSX fornecidos.
const pacoteRecipe = (recipe) => ({
  difficulty: 'Fácil',
  source: 'pacote_receitas_nutrientes',
  sourceName: 'Receitas Dia a Dia — pacote de nutrientes',
  caloriesEstimated: true,
  ...recipe,
});

const RECEITAS_PACOTE_NUTRIENTES_BASE = [
  pacoteRecipe({
    id: 'pacote-nutrientes-001', name: 'Canelone de abobrinha',
    description: 'Lâminas de abobrinha recheadas com frango ou ricota temperada, creme de ricota e molho de tomate.',
    image: '/images/receitas/pacote-nutrientes/01_canelone_de_abobrinha.webp', prepTime: 45,
    categories: ['refeições', 'low-carb', 'sem-glúten'], goals: ['energia', 'abdômen', 'desinchar'], symptoms: ['fadiga', 'ganho-de-peso', 'inchaço'],
    nutrition: { calories: 183, protein: 26.4, carbs: 5.3, fat: 5.5, fiber: 1.1, sodium: 266 },
    ingredients: ['1 abobrinha', '300 g de frango desfiado ou ricota temperada', 'Creme de ricota', 'Molho de tomate', 'Temperos a gosto'],
    instructions: ['Amoleça as lâminas de abobrinha.', 'Refogue o frango com os temperos e misture o creme de ricota.', 'Recheie e enrole as lâminas.', 'Cubra com molho de tomate e finalize conforme a receita.'],
    tips: [], benefit: 'Combina vegetais, fonte de proteína e molho de tomate em uma preparação porcionável.', semanas: ['s4-glicemia', 's5-saciedade', 's7-musculo']
  }),
  pacoteRecipe({
    id: 'pacote-nutrientes-002', name: 'Escondidinho de brócolis',
    description: 'Preparação gratinada de brócolis, patinho moído, chuchu e queijo.',
    image: '/images/receitas/pacote-nutrientes/02_escondidinho_de_brocolis.webp', prepTime: 50,
    categories: ['refeições', 'low-carb', 'sem-glúten'], goals: ['energia', 'abdômen', 'desinchar'], symptoms: ['fadiga', 'inchaço'],
    nutrition: { calories: 217, protein: 24.4, carbs: 9.5, fat: 9.3, fiber: 3.6, sodium: 262 },
    ingredients: ['1 brócolis', '300 g de patinho moído', '100 g de requeijão light', '100 g de chuchu', '4 fatias de mussarela light', 'Cebola, alho e temperos'],
    instructions: ['Cozinhe e triture o brócolis.', 'Refogue a carne com cebola, alho e temperos.', 'Monte com o chuchu, cubra com queijo e leve para gratinar.'],
    tips: [], benefit: 'Oferece proteína, vegetais e fibras em uma preparação que pode ser organizada para vários dias.', semanas: ['s2-intestino', 's4-glicemia', 's5-saciedade']
  }),
  pacoteRecipe({
    id: 'pacote-nutrientes-003', name: 'Lasanha de berinjela',
    description: 'Camadas de berinjela assada, carne moída, molho de tomate e queijos.',
    image: '/images/receitas/pacote-nutrientes/03_lasanha_de_berinjela.webp', prepTime: 60,
    categories: ['refeições', 'low-carb', 'sem-glúten'], goals: ['energia', 'abdômen', 'desinchar'], symptoms: ['fadiga', 'inchaço'],
    nutrition: { calories: 287, protein: 32, carbs: 12.1, fat: 12.2, fiber: 4.1, sodium: 498 },
    ingredients: ['2 berinjelas', '500 g de carne moída', '2,5 xícaras de molho de tomate', '150 g de mussarela light sem lactose', '3 colheres de parmesão', 'Azeite e temperos'],
    instructions: ['Asse as fatias de berinjela.', 'Refogue a carne e misture ao molho.', 'Intercale molho, berinjela e queijos.', 'Asse até gratinar.'],
    tips: [], benefit: 'A berinjela acrescenta volume e fibras, enquanto a carne e os queijos contribuem com proteína.', semanas: ['s4-glicemia', 's5-saciedade', 's7-musculo', 's11-retomada']
  }),
  pacoteRecipe({
    id: 'pacote-nutrientes-004', name: 'Abobrinha empanada',
    description: 'Rodelas de abobrinha assadas com ovo e queijo ralado.',
    image: '/images/receitas/pacote-nutrientes/04_abobrinha_empanada.webp', prepTime: 30,
    categories: ['lanches', 'low-carb', 'sem-glúten'], goals: ['desinchar', 'abdômen'], symptoms: ['inchaço', 'ganho-de-peso'],
    nutrition: { calories: 184, protein: 16, carbs: 4.5, fat: 11.5, fiber: 1, sodium: 565 },
    ingredients: ['1 abobrinha', '1 xícara de queijo ralado', '1 ovo', 'Temperos a gosto'],
    instructions: ['Corte a abobrinha em rodelas.', 'Passe as rodelas no ovo batido.', 'Empane no queijo ralado.', 'Asse até dourar.'],
    tips: [], benefit: 'Uma forma prática de incluir abobrinha em uma preparação crocante e porcionável.', semanas: ['s2-intestino', 's4-glicemia', 's5-saciedade']
  }),
  pacoteRecipe({
    id: 'pacote-nutrientes-005', name: 'Tabule de couve-flor',
    description: 'Salada fresca de couve-flor, tomate, hortelã, cebola roxa, limão e azeite.',
    image: '/images/receitas/pacote-nutrientes/05_tabule_de_couve-flor.webp', prepTime: 20,
    categories: ['saladas', 'low-carb', 'sem-glúten'], goals: ['desinchar', 'inchaço'], symptoms: ['inchaço', 'constipação'],
    nutrition: { calories: 90, protein: 1.7, carbs: 6.9, fat: 7, fiber: 1.9, sodium: 19 },
    ingredients: ['1 xícara de couve-flor cozida', '1 tomate', 'Hortelã', 'Cebola roxa', 'Alho', '1 colher de azeite', 'Suco de 1 limão', 'Sal'],
    instructions: ['Misture todos os ingredientes.', 'Sirva gelado ou em temperatura ambiente.'],
    tips: ['Prepare próximo do consumo para preservar textura.'], benefit: 'Acrescenta vegetais, ervas e fibras com preparo simples e sem necessidade de cocção prolongada.', semanas: ['s2-intestino', 's6-bebidas-doces', 's12-autonomia']
  }),
  pacoteRecipe({
    id: 'pacote-nutrientes-006', name: 'Charutinhos de repolho com ricota',
    description: 'Folhas de repolho recheadas com ricota, vegetais e molho de tomate.',
    image: '/images/receitas/pacote-nutrientes/06_charutinhos_de_repolho_com_ricota.webp', prepTime: 55,
    categories: ['refeições', 'sem-glúten'], goals: ['desinchar', 'inchaço', 'equilibrio'], symptoms: ['inchaço', 'constipação'],
    nutrition: { calories: 121, protein: 6.3, carbs: 8.7, fat: 6.8, fiber: 2.4, sodium: 259 },
    ingredients: ['8 folhas grandes de repolho', '200 g de ricota', '100 g de ricota defumada opcional', 'Cenoura', '1/2 pimentão verde', 'Azeite', 'Cebola, alho e polpa de tomate'],
    instructions: ['Amoleça as folhas de repolho.', 'Misture o recheio e divida em 8 porções.', 'Recheie e enrole as folhas.', 'Prepare o molho e cozinhe os charutinhos nele.'],
    tips: [], benefit: 'Reúne folhas, vegetais e ricota em uma receita estruturada para porcionamento.', semanas: ['s2-intestino', 's5-saciedade', 's12-autonomia']
  }),
  pacoteRecipe({
    id: 'pacote-nutrientes-007', name: 'Maionese fit',
    description: 'Salada cremosa de chuchu, pimentão, cenoura e ovos ligada com azeite.',
    image: '/images/receitas/pacote-nutrientes/07_maionese_fit.webp', prepTime: 40,
    categories: ['saladas', 'sem-glúten'], goals: ['desinchar', 'inchaço', 'abdômen'], symptoms: ['inchaço', 'constipação'],
    nutrition: { calories: 138, protein: 6.7, carbs: 6.8, fat: 9.5, fiber: 2.3, sodium: 79 },
    ingredients: ['2 chuchus', '2 pimentões', '1 cenoura', '5 a 6 ovos', 'Azeite', 'Temperos'],
    instructions: ['Cozinhe o chuchu e os ovos.', 'Escalde o pimentão e a cenoura e pique os ingredientes.', 'Misture as gemas com azeite para dar liga.', 'Combine tudo e ajuste os temperos.'],
    tips: ['A quantidade de azeite pode ser ajustada à textura desejada.'], benefit: 'Combina vegetais variados com ovos em uma salada cremosa para acompanhar refeições.', semanas: ['s2-intestino', 's5-saciedade', 's12-autonomia']
  }),
  pacoteRecipe({
    id: 'pacote-nutrientes-008', name: 'Kafta',
    description: 'Kafta de patinho moído com cebola, ervas, especiarias e limão.',
    image: '/images/receitas/pacote-nutrientes/08_kafta.webp', prepTime: 25,
    categories: ['refeições', 'low-carb', 'sem-glúten'], goals: ['energia', 'abdômen'], symptoms: ['fadiga', 'ganho-de-peso'],
    nutrition: { calories: 161, protein: 21.9, carbs: 1.1, fat: 7.5, fiber: 0.4, sodium: 48 },
    ingredients: ['500 g de patinho moído', '1/2 cebola', 'Salsinha', 'Hortelã', 'Cominho', 'Pimenta síria', 'Canela', 'Raspas de limão', 'Sal e azeite'],
    instructions: ['Misture a carne com os temperos e ervas.', 'Divida em 6 porções e modele.', 'Unte levemente e grelhe por cerca de 2 minutos de cada lado.'],
    tips: ['Cozinhe completamente a carne antes de servir.'], benefit: 'Fonte de proteína em formato prático para combinar com acompanhamentos variados.', semanas: ['s4-glicemia', 's5-saciedade', 's7-musculo', 's10-comer-fora']
  }),
  pacoteRecipe({
    id: 'pacote-nutrientes-009', name: 'Mini pizza',
    description: 'Rodelas de berinjela assadas com molho de tomate, queijo e orégano.',
    image: '/images/receitas/pacote-nutrientes/09_mini_pizza.webp', prepTime: 30,
    categories: ['lanches', 'low-carb', 'sem-glúten'], goals: ['abdômen', 'desinchar'], symptoms: ['ganho-de-peso', 'inchaço'],
    nutrition: { calories: 112, protein: 10, carbs: 8.4, fat: 4.3, fiber: 2.8, sodium: 338 },
    ingredients: ['1 berinjela', '1 xícara de molho de tomate', '1 xícara de queijo muçarela sem lactose', 'Orégano e temperos'],
    instructions: ['Asse as rodelas de berinjela.', 'Cubra com molho e queijo.', 'Volte ao forno até o queijo derreter.'],
    tips: [], benefit: 'Usa berinjela como base e permite uma preparação familiar em porções menores.', semanas: ['s4-glicemia', 's5-saciedade', 's12-autonomia']
  }),
  pacoteRecipe({
    id: 'pacote-nutrientes-010', name: 'Cuzcuz low carb',
    description: 'Couve-flor granulada com grão-de-bico, vegetais, ervas, limão e azeite.',
    image: '/images/receitas/pacote-nutrientes/10_cuzcuz_low_carb.webp', prepTime: 35,
    categories: ['saladas', 'low-carb', 'sem-glúten'], goals: ['desinchar', 'inchaço', 'equilibrio'], symptoms: ['inchaço', 'constipação'],
    nutrition: { calories: 285, protein: 6.2, carbs: 20, fat: 21.5, fiber: 6.3, sodium: 44 },
    ingredients: ['1 cabeça de couve-flor', '1/2 xícara de azeite', '1 lata de grão-de-bico', 'Cebola roxa', 'Tomate', 'Pepino', 'Salsão', 'Hortelã', 'Salsinha', 'Limão', 'Sal e pimenta'],
    instructions: ['Processe a couve-flor até obter grãos.', 'Refogue com parte do azeite.', 'Misture os demais ingredientes picados e tempere.'],
    tips: [ 'Escorra bem o grão-de-bico antes de usar.'], benefit: 'Combina vegetais, ervas, grão-de-bico e fibras em uma preparação versátil.', semanas: ['s2-intestino', 's4-glicemia', 's12-autonomia']
  }),
  pacoteRecipe({
    id: 'pacote-nutrientes-011', name: 'Quibe fit',
    description: 'Quibe assado de carne moída com couve-flor triturada, cebola e hortelã.',
    image: '/images/receitas/pacote-nutrientes/11_quibe_fit.webp', prepTime: 35,
    categories: ['refeições', 'low-carb', 'sem-glúten'], goals: ['energia', 'abdômen'], symptoms: ['fadiga', 'ganho-de-peso'],
    nutrition: { calories: 153, protein: 22.3, carbs: 2.3, fat: 5.9, fiber: 0.9, sodium: 55 },
    ingredients: ['500 g de carne moída', '1,5 xícara de couve-flor crua triturada', '1/2 cebola', 'Hortelã', 'Pimenta síria e sal'],
    instructions: ['Misture todos os ingredientes.', 'Modele a preparação.', 'Asse na air fryer ou no forno até cozinhar completamente.'],
    tips: [], benefit: 'A couve-flor acrescenta vegetal à preparação de carne e o formato facilita o porcionamento.', semanas: ['s4-glicemia', 's5-saciedade', 's7-musculo']
  }),
  pacoteRecipe({
    id: 'pacote-nutrientes-012', name: 'Suflê finger',
    description: 'Suflê individual de claras, frango, brócolis, cottage e creme de ricota.',
    image: '/images/receitas/pacote-nutrientes/12_sufle_finger.webp', prepTime: 40,
    categories: ['lanches', 'refeições', 'low-carb', 'sem-glúten'], goals: ['energia', 'abdômen'], symptoms: ['fadiga', 'ganho-de-peso'],
    nutrition: { calories: 118, protein: 13.3, carbs: 6.9, fat: 4.5, fiber: 2.5, sodium: 220 },
    ingredients: ['3 claras', '1 colher de frango desfiado', '1 xícara de brócolis cozido', '1 colher de cottage', '1 colher de creme de ricota light', 'Fermento e sal'],
    instructions: ['Bata os ingredientes conforme a receita.', 'Distribua em formas untadas.', 'Asse a 200 °C por cerca de 30 minutos.'],
    tips: ['Sirva logo após assar para melhor textura.'], benefit: 'Une proteína e vegetais em pequenas porções assadas, adequadas para organizar lanches ou acompanhamentos.', semanas: ['s2-intestino', 's5-saciedade', 's7-musculo']
  }),
  pacoteRecipe({
    id: 'pacote-nutrientes-013', name: 'Ovo rancheiro',
    description: 'Ovos cozidos em molho de tomate com cebola, alho e temperos.',
    image: '/images/receitas/pacote-nutrientes/13_ovo_rancheiro.webp', prepTime: 25,
    categories: ['refeições', 'sem-glúten'], goals: ['energia', 'equilibrio'], symptoms: ['fadiga', 'ganho-de-peso'],
    nutrition: { calories: 360, protein: 15.9, carbs: 16.5, fat: 25.4, fiber: 3.5, sodium: 570 },
    ingredients: ['1 cebola', '2 dentes de alho', '1 molho de tomate', '4 ovos', 'Temperos', '2 colheres de azeite'],
    instructions: ['Refogue a cebola e o alho.', 'Acrescente o molho de tomate.', 'Adicione os ovos e cozinhe até o ponto desejado.'],
    tips: ['Ajuste o sal conforme o molho escolhido.'], benefit: 'Uma preparação simples de ovos com molho de tomate que pode compor uma refeição rápida.', semanas: ['s4-glicemia', 's5-saciedade', 's6-bebidas-doces']
  }),
  pacoteRecipe({
    id: 'pacote-nutrientes-014', name: 'Sopa de ervilha light',
    description: 'Sopa cremosa de ervilhas com frango, cebola, mostarda e temperos.',
    image: '/images/receitas/pacote-nutrientes/14_sopa_de_ervilha_light.webp', prepTime: 45,
    categories: ['sopas', 'refeições', 'sem-glúten'], goals: ['energia', 'abdômen', 'equilibrio'], symptoms: ['fadiga', 'constipação'],
    nutrition: { calories: 285, protein: 36.8, carbs: 18, fat: 6.8, fiber: 6, sodium: 359 },
    ingredients: ['500 g de peito de frango', '500 g de ervilhas', 'Cebola', 'Mostarda', 'Azeite', 'Alho', 'Orégano', 'Pimenta-biquinho', 'Sal'],
    instructions: ['Doure o frango.', 'Refogue os aromáticos.', 'Acrescente as ervilhas e a mostarda.', 'Bata parte das ervilhas com água e devolva à panela.'],
    tips: ['Ajuste a consistência com água aos poucos.'], benefit: 'Combina frango e ervilhas, fornecendo proteína e fibras em uma preparação reconfortante.', semanas: ['s2-intestino', 's5-saciedade', 's7-musculo']
  }),
  pacoteRecipe({
    id: 'pacote-nutrientes-015', name: 'Molho de chimichurri',
    description: 'Molho de ervas com salsinha, orégano, azeite, vinagre, alho, limão e pimenta.',
    image: '/images/receitas/pacote-nutrientes/15_molho_de_chimichurri.webp', prepTime: 10,
    categories: ['lanches', 'sem-glúten', 'sem-açúcar'], goals: ['equilibrio', 'energia'], symptoms: [],
    nutrition: { calories: 93, protein: 0.2, carbs: 1, fat: 10, fiber: 0.3, sodium: 2 },
    ingredients: ['Salsinha fresca', 'Sal', 'Orégano', 'Azeite', 'Vinagre de vinho', 'Alho', 'Limão', 'Pimenta'],
    instructions: ['Bata todos os ingredientes até formar um creme homogêneo.'],
    tips: [ 'Mantenha refrigerado em recipiente limpo e fechado.'], benefit: 'Acrescenta ervas e acidez para variar o sabor de refeições sem depender de molhos prontos.', semanas: ['s6-bebidas-doces', 's10-comer-fora', 's12-autonomia']
  }),
  pacoteRecipe({
    id: 'pacote-nutrientes-016', name: 'Chai latte',
    description: 'Bebida quente de especiarias, chá preto e bebida vegetal sem açúcar.',
    image: '/images/receitas/pacote-nutrientes/16_chai_latte.webp', prepTime: 15,
    categories: ['bebidas', 'chá', 'sem-açúcar'], goals: ['sono', 'equilibrio'], symptoms: ['insônia'],
    nutrition: { calories: 20, protein: 0.2, carbs: 2, fat: 1.5, fiber: 0, sodium: 15 },
    ingredients: ['1 xícara de água', 'Canela', 'Anis', 'Cravo', 'Cardamomo', 'Pimenta-preta', 'Gengibre', '2 sachês de chá preto', '1 xícara de bebida de coco sem açúcar', 'Adoçante'],
    instructions: ['Ferva a água com as especiarias.', 'Desligue o fogo e adicione gengibre, chá e bebida vegetal.', 'Deixe repousar, coe e adoce se desejar.'],
    tips: ['O chá preto contém cafeína; considere o horário de consumo.'], benefit: 'Uma bebida aromática que pode apoiar variedade na rotina de bebidas sem adição obrigatória de açúcar.', semanas: ['s6-bebidas-doces', 's12-autonomia']
  }),
  pacoteRecipe({
    id: 'pacote-nutrientes-017', name: 'Suco refrescante',
    description: 'Bebida de couve, gengibre, limão, hortelã, água e gelo, consumida sem coar.',
    image: '/images/receitas/pacote-nutrientes/17_suco_refrescante.webp', prepTime: 5,
    categories: ['bebidas', 'sem-glúten', 'sem-açúcar'], goals: ['desinchar', 'energia'], symptoms: ['inchaço', 'constipação', 'fadiga'],
    nutrition: { calories: 48, protein: 3.1, carbs: 11.3, fat: 0.7, fiber: 3.9, sodium: 22 },
    ingredients: ['1 folha grande de couve', '1 colher de chá de gengibre em pó', '250 ml de água', 'Suco de 2 limões', 'Gelo', 'Hortelã'],
    instructions: ['Bata todos os ingredientes.', 'Consuma sem coar.'],
    tips: [], benefit: 'Oferece uma opção refrescante com vegetais, limão e fibras quando consumida sem coar.', semanas: ['s2-intestino', 's6-bebidas-doces', 's12-autonomia']
  }),
];

const SUBSTITUICOES_PACOTE = {
  'pacote-nutrientes-001': ['Troque o frango por ricota temperada ou tofu firme, mantendo uma porção equivalente.'],
  'pacote-nutrientes-002': [],
  'pacote-nutrientes-003': [],
  'pacote-nutrientes-004': [],
  'pacote-nutrientes-005': ['Troque a couve-flor por brócolis picado ou repolho bem cortado.'],
  'pacote-nutrientes-006': [],
  'pacote-nutrientes-007': [],
  'pacote-nutrientes-008': ['Troque o patinho por frango ou uma opção vegetal firme, ajustando o tempo de cocção.'],
  'pacote-nutrientes-009': ['Troque a berinjela por rodelas de abobrinha; use queijo sem lactose ou tofu fatiado conforme a preferência.'],
  'pacote-nutrientes-010': [],
  'pacote-nutrientes-011': ['Troque a carne por frango moído; use abobrinha ralada no lugar da couve-flor, retirando o excesso de água.'],
  'pacote-nutrientes-012': [],
  'pacote-nutrientes-013': ['Troque os ovos por grão-de-bico cozido para uma versão sem ovos, ajustando o molho.'],
  'pacote-nutrientes-014': [],
  'pacote-nutrientes-015': ['Troque o vinagre de vinho por suco de limão; use coentro ou manjericão no lugar da salsinha.'],
  'pacote-nutrientes-016': ['Troque o chá preto por rooibos ou chá sem cafeína; use outra bebida vegetal sem açúcar.'],
  'pacote-nutrientes-017': ['Troque a couve por espinafre ou pepino; use limão-siciliano no lugar do limão comum.'],
};

export const RECEITAS_PACOTE_NUTRIENTES = RECEITAS_PACOTE_NUTRIENTES_BASE.map((recipe) => ({
  ...recipe,
  substitutions: SUBSTITUICOES_PACOTE[recipe.id] || [],
}));

export default RECEITAS_PACOTE_NUTRIENTES;
