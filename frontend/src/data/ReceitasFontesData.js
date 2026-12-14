// Catálogo importado dos HTMLs fornecidos pelo usuário.
// As imagens das receitas são armazenadas localmente.
// Fichas sem ingredientes/preparo mantêm apenas os campos realmente presentes na fonte.

export const RECEITAS_FONTES = [
  {
    "id": "cafe-manha-001",
    "name": "Ovos mexidos com abacate",
    "description": "Ovos cremosos servidos com fatias de abacate e cebolinha.",
    "image": "/receitas-fontes/cafe-da-manha-01.webp",
    "categories": [
      "café-da-manhã",
      "rápidas",
      "proteicas",
      "salgados"
    ],
    "ingredients": [
      "2 ovos inteiros",
      "½ abacate pequeno",
      "1 fio de azeite",
      "Sal, pimenta, cebolinha e limão"
    ],
    "instructions": [
      "Bata os ovos com sal e pimenta.",
      "Aqueça o azeite e mexa os ovos em fogo baixo.",
      "Amasse o abacate com limão e sal; sirva com os ovos e cebolinha."
    ],
    "prepTime": "8 min",
    "difficulty": "Fácil",
    "nutrition": {
      "calories": 284
    },
    "substitutions": [],
    "caloriesEstimated": true
  },
  {
    "id": "cafe-manha-002",
    "name": "Overnight oats de chia",
    "description": "Pote de aveia e chia com iogurte e frutas vermelhas.",
    "image": "/receitas-fontes/cafe-da-manha-02.webp",
    "categories": [
      "café-da-manhã",
      "rápidas",
      "proteicas",
      "doces"
    ],
    "ingredients": [
      "3 colheres (sopa) de aveia",
      "1 colher (sopa) de chia",
      "150 ml de leite",
      "3 colheres (sopa) de iogurte grego",
      "Frutas vermelhas e canela"
    ],
    "instructions": [
      "Misture aveia, chia, leite e iogurte num pote.",
      "Junte canela, tampe e gele por 6 horas ou durante a noite.",
      "Finalize com frutas vermelhas pela manhã."
    ],
    "prepTime": "5 min + geladeira",
    "difficulty": "Fácil",
    "nutrition": {
      "calories": 296
    },
    "substitutions": [],
    "caloriesEstimated": true
  },
  {
    "id": "cafe-manha-003",
    "name": "Panqueca proteica de banana",
    "description": "Pilha de panquecas douradas com banana e canela.",
    "image": "/receitas-fontes/cafe-da-manha-03.webp",
    "categories": [
      "café-da-manhã",
      "rápidas",
      "proteicas",
      "doces"
    ],
    "ingredients": [
      "1 banana madura",
      "2 ovos",
      "2 colheres (sopa) de aveia",
      "Canela, ½ colher (chá) de fermento e óleo de coco"
    ],
    "instructions": [
      "Amasse a banana e misture com os ovos.",
      "Junte aveia, canela e fermento.",
      "Dou­re pequenas porções em frigideira untada, virando quando surgirem bolhas."
    ],
    "prepTime": "10 min",
    "difficulty": "Fácil",
    "nutrition": {
      "calories": 330
    },
    "substitutions": [],
    "caloriesEstimated": true
  },
  {
    "id": "cafe-manha-004",
    "name": "Tapioca com ovo e queijo",
    "description": "Tapioca dobrada com ovo, queijo minas, tomate e orégano.",
    "image": "/receitas-fontes/cafe-da-manha-04.webp",
    "categories": [
      "café-da-manhã",
      "rápidas",
      "proteicas",
      "salgados"
    ],
    "ingredients": [
      "2 colheres (sopa) de tapioca",
      "1 ovo",
      "1 fatia de queijo minas",
      "Orégano, sal e tomate em rodelas"
    ],
    "instructions": [
      "Espalhe a tapioca na frigideira quente até firmar.",
      "Frite o ovo com pouco sal.",
      "Recheie a tapioca com queijo e ovo; finalize com tomate e orégano."
    ],
    "prepTime": "8 min",
    "difficulty": "Fácil",
    "nutrition": {
      "calories": 260
    },
    "substitutions": [],
    "caloriesEstimated": true
  },
  {
    "id": "cafe-manha-005",
    "name": "Iogurte Grego com Granola de Frigideira",
    "description": "Iogurte cremoso com granola dourada, castanhas e frutas.",
    "image": "/receitas-fontes/cafe-da-manha-05.webp",
    "categories": [
      "café-da-manhã",
      "rápidas",
      "proteicas",
      "doces"
    ],
    "ingredients": [
      "200 g de iogurte grego",
      "2 colheres (sopa) de aveia",
      "1 colher (sopa) de castanhas",
      "1 colher (chá) de mel",
      "Coco em lascas e frutas"
    ],
    "instructions": [
      "Toste aveia, castanhas e coco na frigideira.",
      "Regue com mel e mexa até dourar levemente.",
      "Deixe esfriar e sirva sobre o iogurte com frutas."
    ],
    "prepTime": "5 min",
    "difficulty": "Fácil",
    "nutrition": {
      "calories": 350
    },
    "substitutions": [],
    "caloriesEstimated": true
  },
  {
    "id": "cafe-manha-006",
    "name": "Smoothie Verde Proteico com Maçã e Chia",
    "description": "Smoothie verde de espinafre, maçã, whey e chia.",
    "image": "/receitas-fontes/cafe-da-manha-06.webp",
    "categories": [
      "café-da-manhã",
      "rápidas",
      "proteicas",
      "doces"
    ],
    "ingredients": [
      "1 punhado de espinafre",
      "½ maçã verde",
      "1 scoop de whey",
      "200 ml de água gelada e 1 colher (sopa) de chia"
    ],
    "instructions": [
      "Bata tudo no liquidificador até ficar homogêneo.",
      "Ajuste a textura com água e sirva imediatamente."
    ],
    "prepTime": "5 min",
    "difficulty": "Fácil",
    "nutrition": {
      "calories": 230
    },
    "substitutions": [],
    "caloriesEstimated": true
  },
  {
    "id": "cafe-manha-007",
    "name": "Omelete de legumes",
    "description": "Omelete dobrada com tomate, espinafre, cebola e orégano.",
    "image": "/receitas-fontes/cafe-da-manha-07.webp",
    "categories": [
      "café-da-manhã",
      "rápidas",
      "proteicas",
      "salgados"
    ],
    "ingredients": [
      "2 ovos",
      "½ tomate picado",
      "Espinafre a gosto",
      "¼ de cebola, 1 fio de azeite, sal e orégano"
    ],
    "instructions": [
      "Refogue cebola, tomate e espinafre no azeite.",
      "Bata os ovos com sal, despeje na frigideira e cozinhe em fogo baixo.",
      "Dobre ao meio e finalize com orégano."
    ],
    "prepTime": "10 min",
    "difficulty": "Fácil",
    "nutrition": {
      "calories": 190
    },
    "substitutions": [],
    "caloriesEstimated": true
  },
  {
    "id": "cafe-manha-008",
    "name": "Crepioca de Frango e Cottage",
    "description": "Massa dourada de ovo e tapioca recheada com frango e cottage.",
    "image": "/receitas-fontes/cafe-da-manha-08.webp",
    "categories": [
      "café-da-manhã",
      "rápidas",
      "proteicas",
      "salgados"
    ],
    "ingredients": [
      "1 ovo",
      "2 colheres (sopa) de tapioca",
      "1 colher (sopa) de leite e sal",
      "Frango desfiado e cottage a gosto"
    ],
    "instructions": [
      "Misture ovo, tapioca, leite e sal.",
      "Despeje em frigideira antiaderente quente e doure dos dois lados.",
      "Recheie com frango e cottage e dobre ao meio."
    ],
    "prepTime": "8 min",
    "difficulty": "Fácil",
    "nutrition": {
      "calories": 300
    },
    "substitutions": [],
    "caloriesEstimated": true
  },
  {
    "id": "anti-inchaco-001",
    "name": "Suco verde diurético",
    "description": "Suco verde de couve, pepino, abacaxi, limão e salsa.",
    "image": "/receitas-fontes/anti-inchaco-001.webp",
    "categories": [
      "anti-inchaço",
      "bebidas"
    ],
    "ingredients": [
      "1 folha de couve sem talo",
      "½ pepino",
      "1 fatia de abacaxi (100 g)",
      "Suco de ½ limão",
      "1 colher (sopa) de salsa",
      "150 ml de água"
    ],
    "instructions": [
      "Lave os vegetais e corte o pepino e o abacaxi.",
      "Bata tudo com a água até ficar homogêneo.",
      "Sirva sem coar, se tolerar a textura."
    ],
    "prepTime": "5 min",
    "servings": 1,
    "difficulty": "Fácil",
    "substitutions": [
      "Troque a salsa por hortelã."
    ],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "anti-inchaco-002",
    "name": "Chá de hibisco gelado",
    "description": "Bebida rubi com hibisco, limão, hortelã e gelo.",
    "image": "/receitas-fontes/anti-inchaco-002.webp",
    "categories": [
      "anti-inchaço",
      "bebidas"
    ],
    "ingredients": [
      "1 sachê de hibisco alimentício",
      "200 ml de água",
      "1 rodela de limão",
      "3 folhas de hortelã",
      "Gelo a gosto"
    ],
    "instructions": [
      "Prepare a infusão conforme o rótulo do hibisco.",
      "Retire o sachê e deixe esfriar.",
      "Refrigere e sirva com limão, hortelã e gelo."
    ],
    "prepTime": "10 min + 30 min de geladeira",
    "servings": 1,
    "difficulty": "Fácil",
    "tips": ["Gestantes, lactantes, pessoas com doença renal ou que usam diuréticos devem consultar profissional antes de consumir estas infusões."],
    "substitutions": [],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "anti-inchaco-003",
    "name": "Água de gengibre e limão",
    "description": "Água aromática clara com limão e rodelas de gengibre.",
    "image": "/receitas-fontes/anti-inchaco-003.svg",
    "categories": [
      "anti-inchaço",
      "bebidas"
    ],
    "ingredients": [
      "300 ml de água",
      "2 rodelas finas de gengibre",
      "2 rodelas de limão"
    ],
    "instructions": [
      "Lave o limão e o gengibre.",
      "Coloque na água e leve à geladeira por 30 minutos.",
      "Sirva sem adoçar."
    ],
    "prepTime": "5 min + 30 min de geladeira",
    "servings": 1,
    "difficulty": "Fácil",
    "substitutions": [],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "anti-inchaco-004",
    "name": "Chá de cavalinha",
    "description": "Infusão leve de cavalinha com limão e gengibre opcional.",
    "image": "/receitas-fontes/anti-inchaco-004.svg",
    "categories": [
      "anti-inchaço",
      "bebidas"
    ],
    "ingredients": [
      "1 sachê de cavalinha de uso alimentício",
      "200 ml de água",
      "1 rodela de limão",
      "1 rodela fina de gengibre (opcional)"
    ],
    "instructions": [
      "Prepare a infusão conforme o rótulo.",
      "Retire o sachê.",
      "Acrescente limão e gengibre, se desejar, e sirva."
    ],
    "prepTime": "10 min",
    "servings": 1,
    "difficulty": "Fácil",
    "tips": ["Gestantes, lactantes, pessoas com doença renal ou que usam diuréticos devem consultar profissional antes de consumir estas infusões."],
    "substitutions": [],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "anti-inchaco-005",
    "name": "Suco de melancia com hortelã",
    "description": "Suco rosado de melancia com limão, hortelã e gelo.",
    "image": "/receitas-fontes/anti-inchaco-005.svg",
    "categories": [
      "anti-inchaço",
      "bebidas"
    ],
    "ingredients": [
      "200 g de melancia sem casca",
      "Suco de ½ limão",
      "4 folhas de hortelã",
      "50 ml de água",
      "Gelo a gosto"
    ],
    "instructions": [
      "Retire as sementes da melancia.",
      "Bata com água, limão e hortelã.",
      "Sirva com gelo, sem coar."
    ],
    "prepTime": "5 min",
    "servings": 1,
    "difficulty": "Fácil",
    "substitutions": [],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "anti-inchaco-006",
    "name": "Salada de pepino e abacate",
    "description": "Salada fresca com pepino, abacate, limão e salsa.",
    "image": "/receitas-fontes/anti-inchaco-006.svg",
    "categories": [
      "anti-inchaço",
      "saladas"
    ],
    "ingredients": [
      "1 pepino pequeno",
      "100 g de abacate",
      "Suco de ½ limão",
      "1 colher (sopa) de salsa",
      "1 colher (chá) de azeite",
      "Sal a gosto"
    ],
    "instructions": [
      "Lave e corte o pepino em cubos.",
      "Corte o abacate e regue com limão.",
      "Misture delicadamente com salsa, azeite e sal."
    ],
    "prepTime": "10 min",
    "servings": 2,
    "difficulty": "Fácil",
    "substitutions": [
      "Troque a salsa por coentro."
    ],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "anti-inchaco-007",
    "name": "Chá de dente-de-leão",
    "description": "Infusão de dente-de-leão com gengibre e gotas de limão.",
    "image": "/receitas-fontes/anti-inchaco-007.svg",
    "categories": [
      "anti-inchaço",
      "bebidas"
    ],
    "ingredients": [
      "1 sachê de dente-de-leão de uso alimentício",
      "200 ml de água",
      "1 rodela fina de gengibre",
      "Algumas gotas de limão"
    ],
    "instructions": [
      "Prepare a infusão conforme o rótulo.",
      "Retire o sachê e acrescente o gengibre.",
      "Finalize com limão."
    ],
    "prepTime": "10 min",
    "servings": 1,
    "difficulty": "Fácil",
    "tips": ["Gestantes, lactantes, pessoas com doença renal ou que usam diuréticos devem consultar profissional antes de consumir estas infusões."],
    "substitutions": [],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "anti-inchaco-008",
    "name": "Água aromatizada detox",
    "description": "Jarra de água com pepino, limão, gengibre e hortelã.",
    "image": "/receitas-fontes/anti-inchaco-008.svg",
    "categories": [
      "anti-inchaço",
      "bebidas"
    ],
    "ingredients": [
      "1 litro de água",
      "½ pepino em rodelas",
      "½ limão em rodelas",
      "3 rodelas finas de gengibre",
      "6 folhas de hortelã"
    ],
    "instructions": [
      "Higienize os ingredientes.",
      "Coloque tudo em uma jarra tampada.",
      "Refrigere por 30 minutos e consuma no mesmo dia."
    ],
    "prepTime": "5 min + 30 min de geladeira",
    "servings": 4,
    "difficulty": "Fácil",
    "substitutions": [
      "Troque a hortelã por manjericão."
    ],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "anti-inchaco-009",
    "name": "Suco de abacaxi com gengibre",
    "description": "Suco dourado de abacaxi com gengibre, água e hortelã.",
    "image": "/receitas-fontes/anti-inchaco-009.svg",
    "categories": [
      "anti-inchaço",
      "bebidas"
    ],
    "ingredients": [
      "150 g de abacaxi",
      "150 ml de água",
      "1 rodela fina de gengibre",
      "4 folhas de hortelã"
    ],
    "instructions": [
      "Descasque e corte o abacaxi.",
      "Bata com água, gengibre e hortelã.",
      "Sirva imediatamente."
    ],
    "prepTime": "5 min",
    "servings": 1,
    "difficulty": "Fácil",
    "substitutions": [],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "anti-inchaco-010",
    "name": "Creme de aipo e alho-poró",
    "description": "Creme verde suave de aipo, alho-poró, cebola e salsa.",
    "image": "/receitas-fontes/anti-inchaco-010.svg",
    "categories": [
      "anti-inchaço",
      "sopas"
    ],
    "ingredients": [
      "2 talos de aipo",
      "1 alho-poró pequeno (parte clara)",
      "½ cebola",
      "1 colher (chá) de azeite",
      "400 ml de água",
      "1 colher (sopa) de salsa",
      "Sal a gosto"
    ],
    "instructions": [
      "Lave e fatie os vegetais.",
      "Refogue a cebola e o alho-poró no azeite, junte o aipo e a água.",
      "Cozinhe por 20 minutos ou até amaciar.",
      "Bata com cuidado até ficar cremoso e finalize com salsa."
    ],
    "prepTime": "30 min",
    "servings": 2,
    "difficulty": "Fácil",
    "substitutions": [],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "sobremesa-zero-culpa-001",
    "name": "Mousse de cacau com abacate",
    "description": "Taça de mousse escura, cremosa e finalizada com abacate.",
    "image": "/receitas-fontes/sobremesa-zero-culpa-001.svg",
    "categories": [
      "sobremesas"
    ],
    "ingredients": [
      "1 abacate pequeno maduro",
      "3 col. sopa de cacau em pó 70%",
      "2 col. sopa de mel ou agave",
      "2 col. sopa de chia",
      "2 col. sopa de água ou leite de coco",
      "Avelãs para decorar",
      "Folhas de hortelã"
    ],
    "instructions": [
      "Coloque todos os ingredientes no liquidificador",
      "Bata até formar um creme homogêneo",
      "Se necessário, adicione água para facilitar",
      "Prove e ajuste o doce",
      "Coloque em taças e leve à geladeira por 30 min",
      "Decore com avelãs e hortelã"
    ],
    "tips": [
      "Congele por 20 min para textura de sorvete"
    ],
    "contentSource": {
      "file": "ReceitasData.js",
      "recipeId": "42",
      "note": "Conteúdo culinário recuperado da receita homônima do catálogo funcional."
    }
  },
  {
    "id": "sobremesa-zero-culpa-002",
    "name": "Brigadeiro fit de tâmara",
    "description": "Trufinhas de tâmara e cacau polvilhadas.",
    "image": "/receitas-fontes/sobremesa-zero-culpa-002.svg",
    "categories": [
      "sobremesas"
    ],
    "ingredients": [
      "120 g de tâmaras sem caroço",
      "2 colheres (sopa) de cacau em pó",
      "1 colher (sopa) de água, se necessário",
      "1 colher (sopa) de cacau para finalizar"
    ],
    "instructions": [
      "Hidrate as tâmaras em água morna por 10 minutos e escorra.",
      "Processe com o cacau, adicionando pouca água se necessário.",
      "Modele 8 bolinhas e passe no cacau.",
      "Refrigere por 20 minutos."
    ],
    "prepTime": "20 min + 20 min de geladeira",
    "servings": 8,
    "difficulty": "Fácil",
    "substitutions": [],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "sobremesa-zero-culpa-003",
    "name": "Nice cream de banana",
    "description": "Creme gelado de banana com canela e nibs.",
    "image": "/receitas-fontes/sobremesa-zero-culpa-003.svg",
    "categories": [
      "sobremesas"
    ],
    "ingredients": [
      "2 bananas maduras congeladas em rodelas",
      "¼ colher (chá) de canela",
      "1 colher (chá) de nibs de cacau"
    ],
    "instructions": [
      "Deixe a banana fora do congelador por 5 minutos.",
      "Processe até ficar cremosa, raspando as laterais.",
      "Misture a canela e finalize com nibs."
    ],
    "prepTime": "10 min (banana previamente congelada)",
    "servings": 2,
    "difficulty": "Fácil",
    "substitutions": [],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "sobremesa-zero-culpa-004",
    "name": "Pudim de chia com coco",
    "description": "Pote de chia cremoso com coco e fruta.",
    "image": "/receitas-fontes/sobremesa-zero-culpa-004.svg",
    "categories": [
      "sobremesas"
    ],
    "ingredients": [
      "200 ml de leite de coco",
      "2 colheres (sopa) de chia",
      "1 colher (sopa) de coco ralado sem açúcar",
      "80 g de morangos"
    ],
    "instructions": [
      "Misture leite de coco, chia e coco.",
      "Aguarde 10 minutos e mexa novamente.",
      "Tampe e refrigere por pelo menos 4 horas.",
      "Sirva com morangos picados."
    ],
    "prepTime": "10 min + 4 h de geladeira",
    "servings": 2,
    "difficulty": "Fácil",
    "substitutions": [
      "Troque os morangos por manga."
    ],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "sobremesa-zero-culpa-005",
    "name": "Cookies de aveia e banana",
    "description": "Cookies dourados com aveia, banana e cacau.",
    "image": "/receitas-fontes/sobremesa-zero-culpa-005.svg",
    "categories": [
      "sobremesas"
    ],
    "ingredients": [
      "2 bananas maduras",
      "80 g de aveia em flocos",
      "1 colher (sopa) de cacau em pó"
    ],
    "instructions": [
      "Amasse as bananas e misture aveia e cacau.",
      "Modele 8 porções achatadas em assadeira forrada.",
      "Asse a 180 °C por 15–20 minutos, até firmar.",
      "Deixe esfriar antes de retirar."
    ],
    "prepTime": "30 min",
    "servings": 8,
    "difficulty": "Fácil",
    "substitutions": [],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "sobremesa-zero-culpa-006",
    "name": "Barrinha de castanhas e cacau",
    "description": "Barrinhas compactas com castanhas, tâmara e cacau.",
    "image": "/receitas-fontes/sobremesa-zero-culpa-006.svg",
    "categories": [
      "sobremesas"
    ],
    "ingredients": [
      "100 g de castanhas sem sal",
      "100 g de tâmaras sem caroço",
      "2 colheres (sopa) de cacau em pó"
    ],
    "instructions": [
      "Processe as castanhas até obter pedaços pequenos.",
      "Junte tâmaras e cacau e processe até formar massa moldável.",
      "Pressione em recipiente forrado.",
      "Refrigere por 1 hora e corte em 6 barras."
    ],
    "prepTime": "15 min + 1 h de geladeira",
    "servings": 6,
    "difficulty": "Fácil",
    "substitutions": [],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "sobremesa-zero-culpa-007",
    "name": "Trufa de cacau 70%",
    "description": "Trufas de chocolate com acabamento de cacau em pó.",
    "image": "/receitas-fontes/sobremesa-zero-culpa-007.svg",
    "categories": [
      "sobremesas"
    ],
    "ingredients": [
      "100 g de chocolate 70% cacau",
      "50 g de creme de leite",
      "1 colher (sopa) de cacau em pó"
    ],
    "instructions": [
      "Pique o chocolate.",
      "Aqueça o creme sem ferver e despeje sobre o chocolate.",
      "Mexa até formar ganache lisa e refrigere por 2 horas.",
      "Modele 8 trufas e passe no cacau."
    ],
    "prepTime": "15 min + 2 h de geladeira",
    "servings": 8,
    "difficulty": "Fácil",
    "substitutions": [],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "sobremesa-zero-culpa-008",
    "name": "Mousse de maracujá light",
    "description": "Mousse amarela e leve com sementes de maracujá.",
    "image": "/receitas-fontes/sobremesa-zero-culpa-008.svg",
    "categories": [
      "sobremesas"
    ],
    "ingredients": [
      "170 g de iogurte natural desnatado",
      "80 g de polpa de maracujá",
      "3 g de gelatina incolor",
      "2 colheres (sopa) de água",
      "Adoçante a gosto (opcional)"
    ],
    "instructions": [
      "Reserve um pouco da polpa com sementes para finalizar.",
      "Hidrate e dissolva a gelatina conforme a embalagem.",
      "Bata o iogurte com o restante da polpa e a gelatina dissolvida.",
      "Distribua em taças e gele por 3 horas.",
      "Finalize com a polpa reservada."
    ],
    "prepTime": "15 min + 3 h de geladeira",
    "servings": 2,
    "difficulty": "Fácil",
    "substitutions": [],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "sobremesa-zero-culpa-009",
    "name": "Sorbet de frutas vermelhas",
    "description": "Sorbet vibrante de frutas vermelhas com hortelã.",
    "image": "/receitas-fontes/sobremesa-zero-culpa-009.svg",
    "categories": [
      "sobremesas"
    ],
    "ingredients": [
      "250 g de frutas vermelhas congeladas",
      "1 colher (sopa) de água",
      "3 folhas de hortelã"
    ],
    "instructions": [
      "Deixe as frutas amolecerem por 5 minutos.",
      "Processe com a água até obter textura de sorbet.",
      "Sirva com hortelã ou leve ao congelador por 20 minutos para firmar."
    ],
    "prepTime": "10 min",
    "servings": 2,
    "difficulty": "Fácil",
    "substitutions": [],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "sobremesa-zero-culpa-010",
    "name": "Beijinho fit de coco",
    "description": "Docinhos claros de coco finalizados com coco ralado.",
    "image": "/receitas-fontes/sobremesa-zero-culpa-010.svg",
    "categories": [
      "sobremesas"
    ],
    "ingredients": [
      "80 g de coco ralado sem açúcar",
      "60 g de leite em pó",
      "60 ml de leite (aproximadamente)",
      "Adoçante a gosto (opcional)",
      "2 colheres (sopa) de coco ralado para finalizar"
    ],
    "instructions": [
      "Misture coco e leite em pó.",
      "Adicione o leite aos poucos até formar massa moldável.",
      "Refrigere por 20 minutos.",
      "Modele 10 bolinhas e passe no coco."
    ],
    "prepTime": "15 min + 20 min de geladeira",
    "servings": 10,
    "difficulty": "Fácil",
    "substitutions": [],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  },
  {
    "id": "sobremesa-zero-culpa-011",
    "name": "Bolo de caneca proteico",
    "description": "Bolo individual de chocolate em caneca, recém-saído do micro-ondas.",
    "image": "/receitas-fontes/sobremesa-zero-culpa-011.svg",
    "categories": [
      "sobremesas"
    ],
    "ingredients": [
      "1 ovo",
      "1 scoop de Whey Protein chocolate",
      "2 col. sopa de aveia em flocos",
      "1 col. sopa de cacau em pó 100%",
      "1 col. chá de fermento"
    ],
    "instructions": [
      "Misture todos os ingredientes diretamente na caneca",
      "Mexa bem até ficar homogêneo",
      "Leve ao micro-ondas por 1-2 minutos",
      "Deixe esfriar um pouco antes de comer",
      "Opcional: cubra com iogurte ou frutas"
    ],
    "tips": [
      "Não passe de 2 minutos para não ressecar"
    ],
    "contentSource": {
      "file": "ReceitasData.js",
      "recipeId": "67",
      "note": "Conteúdo culinário recuperado da receita homônima do catálogo funcional."
    }
  },
  {
    "id": "sobremesa-zero-culpa-012",
    "name": "Gelatina de frutas com iogurte",
    "description": "Taça colorida de gelatina, frutas e camada de iogurte.",
    "image": "/receitas-fontes/sobremesa-zero-culpa-012.svg",
    "categories": [
      "sobremesas"
    ],
    "ingredients": [
      "1 pacote de gelatina sabor morango sem adição de açúcar",
      "Água conforme a embalagem",
      "150 g de morangos picados",
      "170 g de iogurte natural"
    ],
    "instructions": [
      "Prepare a gelatina conforme a embalagem.",
      "Distribua parte em taças com morangos e refrigere até firmar.",
      "Acrescente uma camada de iogurte e finalize com cubos da gelatina restante já firme.",
      "Mantenha refrigerado até servir."
    ],
    "prepTime": "15 min + cerca de 4 h de geladeira",
    "servings": 3,
    "difficulty": "Fácil",
    "substitutions": [],
    "contentSource": {
      "type": "editorial",
      "note": "Formulação nova baseada na descrição original; não testada em cozinha."
    }
  }
];
