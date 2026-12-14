import { RECEITAS_EBOOKS_V19, ATUALIZACOES_EBOOKS_V19 } from '@/data/ReceitasEbooksV19';
import { RECEITAS_IMAGENS_V14 } from '@/data/ReceitasImagensV14';
import { RECEITAS_CHAS_V14 } from '@/data/ReceitasChasV14';
import { RECEITAS_IMPORTADAS_V13 } from '@/data/ReceitasImportadasV13';
import { RECEITAS_IMPORTADAS_V12 } from '@/data/ReceitasImportadasV12';
import { RECEITAS_IMPORTADAS_V11 } from '@/data/ReceitasImportadasV11';
import { RECEITAS_IMPORTADAS_V10 } from '@/data/ReceitasImportadasV10';
import { RECEITAS_IMPORTADAS, ATUALIZACOES_IMPORTADAS } from '@/data/ReceitasImportadasData';
import { RECEITAS_FUNCIONAIS } from '@/data/ReceitasData';
import { RECEITAS_WHEY } from '@/data/ReceitasWheyData';
import { RECEITAS_PACOTE_NUTRIENTES } from '@/data/ReceitasPacoteNutrientes';
import { RECEITAS_SEM_TRIGO } from '@/data/ReceitasSemTrigoData';
import { RECEITAS_LANCHES_PROTEICOS } from '@/data/ReceitasLanchesProteicosData';
import { RECEITAS_LOW_CARB } from '@/data/ReceitasLowCarbData';
import { RECEITAS_FONTES } from '@/data/ReceitasFontesData';
import { RECIPE_ALIASES, resolveRecipeId } from '@/data/RecipeAliases';
import { RECEITAS_PDF_CANDIDATAS } from '@/data/ReceitasPDFCandidatas';
import { RECEITAS_EDITORIAL_V18 } from '@/data/ReceitasEditorialV18';
import orientacoesRevisadas from '@/data/ReceitasOrientacoesRevisadas';
export const NOVAS_RECEITAS = [
  {
    "id": "v7-001",
    "name": "Salada morna de lentilha com abóbora e tahine",
    "description": "Formulação editorial para revisão culinária.",
    "ingredients": [
      "150 g de lentilha cozida",
      "200 g de abóbora",
      "1 colher (sopa) de tahine",
      "1 colher (sopa) de azeite",
      "1 limão"
    ],
    "instructions": [
      "Corte a abóbora em cubos e asse a 200 °C até macia.",
      "Misture a lentilha cozida com a abóbora.",
      "Dilua o tahine com limão e azeite e sirva."
    ],
    "prepTime": 35,
    "difficulty": "Fácil",
    "servings": 1,
    "categories": [
      "refeições"
    ],
    "goals": [],
    "nutrition": {
      "calories": null,
      "protein": null,
      "carbs": null,
      "fat": null
    },
    "tips": [],
    "substitutions": [],
    "weeks": [
      "s12-autonomia",
      "s11-retomada"
    ],
    "image": "/receitas-v18/v7-001.webp"
  },
  {
    "id": "v7-002",
    "name": "Barquinhas de endívia com sardinha e maçã",
    "description": "Formulação editorial para revisão culinária.",
    "ingredients": [
      "6 folhas de endívia",
      "100 g de sardinha em conserva",
      "1 maçã",
      "2 colheres (sopa) de iogurte natural"
    ],
    "instructions": [
      "Escorra a sardinha e amasse.",
      "Pique a maçã e misture com sardinha e iogurte.",
      "Distribua nas folhas lavadas."
    ],
    "prepTime": 10,
    "difficulty": "Fácil",
    "servings": 1,
    "categories": [
      "refeições"
    ],
    "goals": [],
    "nutrition": {
      "calories": null,
      "protein": null,
      "carbs": null,
      "fat": null
    },
    "tips": [],
    "substitutions": [],
    "weeks": [
      "s12-autonomia",
      "s11-retomada"
    ],
    "image": "/receitas-v18/v7-002.webp"
  },
  {
    "id": "v7-003",
    "name": "Pera assada com ricota e cardamomo",
    "description": "Formulação editorial para revisão culinária.",
    "ingredients": [
      "1 pera",
      "60 g de ricota",
      "1 colher (chá) de mel",
      "Cardamomo a gosto"
    ],
    "instructions": [
      "Corte a pera ao meio e retire as sementes.",
      "Asse a 180 °C por 20 minutos ou até macia.",
      "Sirva com ricota, mel e cardamomo."
    ],
    "prepTime": 25,
    "difficulty": "Fácil",
    "servings": 1,
    "categories": [
      "sobremesas"
    ],
    "goals": [],
    "nutrition": {
      "calories": null,
      "protein": null,
      "carbs": null,
      "fat": null
    },
    "tips": [],
    "substitutions": [],
    "weeks": [
      "s12-autonomia",
      "s11-retomada"
    ],
    "image": "/receitas-v18/v7-003.webp"
  },
  {
    "id": "v7-004",
    "name": "Panqueca salgada de grão-de-bico com alho-poró",
    "description": "Formulação editorial para revisão culinária.",
    "ingredients": [
      "60 g de farinha de grão-de-bico",
      "100 ml de água",
      "1 alho-poró",
      "1 colher (chá) de azeite"
    ],
    "instructions": [
      "Misture farinha e água e deixe repousar 10 minutos.",
      "Refogue o alho-poró fatiado no azeite.",
      "Cozinhe a massa em frigideira dos dois lados e recheie."
    ],
    "prepTime": 25,
    "difficulty": "Fácil",
    "servings": 1,
    "categories": [
      "refeições"
    ],
    "goals": [],
    "nutrition": {
      "calories": null,
      "protein": null,
      "carbs": null,
      "fat": null
    },
    "tips": [],
    "substitutions": [],
    "weeks": [
      "s12-autonomia",
      "s11-retomada"
    ],
    "image": "/receitas-v18/v7-004.webp"
  },
  {
    "id": "v7-005",
    "name": "Creme gelado de manga com kefir e pistache",
    "description": "Formulação editorial para revisão culinária.",
    "ingredients": [
      "150 g de manga congelada",
      "100 ml de kefir",
      "15 g de pistache"
    ],
    "instructions": [
      "Bata manga e kefir até cremoso.",
      "Pique o pistache e distribua por cima.",
      "Sirva imediatamente."
    ],
    "prepTime": 5,
    "difficulty": "Fácil",
    "servings": 1,
    "categories": [
      "sobremesas"
    ],
    "goals": [],
    "nutrition": {
      "calories": null,
      "protein": null,
      "carbs": null,
      "fat": null
    },
    "tips": [],
    "substitutions": [],
    "weeks": [
      "s12-autonomia",
      "s11-retomada"
    ],
    "image": "/receitas-v18/v7-005.webp"
  },
  {
    "id": "v7-006",
    "name": "Infusão gelada de capim-limão com goiaba",
    "description": "Formulação editorial para revisão culinária.",
    "ingredients": [
      "250 ml de água",
      "1 colher (sopa) de capim-limão",
      "1 goiaba"
    ],
    "instructions": [
      "Ferva a água, desligue e infusione o capim-limão por 5 minutos.",
      "Coe e deixe esfriar.",
      "Bata com a goiaba lavada e sirva gelado."
    ],
    "prepTime": 15,
    "difficulty": "Fácil",
    "servings": 1,
    "categories": [
      "bebidas"
    ],
    "goals": [],
    "nutrition": {
      "calories": null,
      "protein": null,
      "carbs": null,
      "fat": null
    },
    "tips": [],
    "substitutions": [],
    "weeks": [
      "s12-autonomia",
      "s11-retomada"
    ],
    "image": "/receitas-v18/v7-006.webp"
  }
];
export const CATALOGO_RECEITAS = [...RECEITAS_FUNCIONAIS, ...RECEITAS_WHEY, ...RECEITAS_PACOTE_NUTRIENTES, ...RECEITAS_SEM_TRIGO, ...RECEITAS_LANCHES_PROTEICOS, ...RECEITAS_LOW_CARB, ...RECEITAS_FONTES, ...NOVAS_RECEITAS, ...RECEITAS_PDF_CANDIDATAS, ...RECEITAS_IMPORTADAS, ...RECEITAS_IMPORTADAS_V10, ...RECEITAS_IMPORTADAS_V11, ...RECEITAS_IMPORTADAS_V12, ...RECEITAS_IMPORTADAS_V13, ...RECEITAS_CHAS_V14, ...RECEITAS_IMAGENS_V14, ...RECEITAS_EBOOKS_V19].map(r => {
  const updates = ATUALIZACOES_IMPORTADAS[r.id] || {};
  const editorial = RECEITAS_EDITORIAL_V18[r.id] || {};
  return {
    ...r,
    ...updates,
    ...editorial,
    ...(ATUALIZACOES_EBOOKS_V19[r.id] || {}),
    ...orientacoesRevisadas[r.id],
    name: r.name,
    categories: r.categories,
    goals: r.goals,
  };
}).filter(r => !Object.hasOwn(RECIPE_ALIASES, String(r.id)));
export const findRecipe = id => CATALOGO_RECEITAS.find(r => String(r.id) === resolveRecipeId(id));
