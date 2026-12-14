import { accountStorage } from '@/utils/accountStorage';
import React, { useState, useEffect } from "react";
import { toast } from '@/components/ui/sonner';
import { Check, Lightbulb, ChefHat, Flame, Heart, Brain, Moon, Sun, Sparkles, RefreshCw, Star, ShoppingCart, X, Copy, Trash2, Plus } from 'lucide-react';

/* ─────────────────────────────────────────────────────────────
   DATA - Refeições com Ingredientes Diversificados
───────────────────────────────────────────────────────────── */
const mealsData = {
  cafe: {
    id: "cafe",
    icon: "☀️",
    label: "Café da Manhã",
    tagline: "Energia estável e proteção óssea",
    color: "#D946EF",
    lightColor: "#FDF4FF",
    structure: [
      { pct: 40, label: "Proteína + Cálcio", bg: "#FECDD3", cor: "#BE123C", porque: "Constrói músculos, fortalece ossos e mantém você saciada por horas" },
      { pct: 35, label: "Fibras + Sementes", bg: "#BBF7D0", cor: "#15803D", porque: "Regula intestino, equilibra hormônios com lignanas e ômega-3" },
      { pct: 25, label: "Carboidrato Lento", bg: "#FEF08A", cor: "#A16207", porque: "Energia gradual sem picos de glicose - mantém foco e humor" },
    ],
    groups: [
      {
        title: "Proteína + Cálcio",
        emoji: "🥛",
        cor: "#BE123C",
        dica: "Escolha 1-2 fontes",
        items: [
          { nome: "Iogurte Grego Natural", beneficio: "Probióticos + 10g proteína" },
          { nome: "Ovos (2 unid.)", beneficio: "Colina para cérebro" },
          { nome: "Queijo Cottage", beneficio: "Caseína de absorção lenta" },
          { nome: "Ricota Fresca", beneficio: "Leve e versátil" },
          { nome: "Kefir", beneficio: "30+ tipos de probióticos" },
          { nome: "Tofu Firme", beneficio: "Isoflavonas (vegano)" },
          { nome: "Leite Vegetal Fortificado", beneficio: "Cálcio + B12" },
          { nome: "Queijo Minas Frescal", beneficio: "Baixa gordura, alto cálcio" },
        ]
      },
      {
        title: "Fibras + Sementes",
        emoji: "🌾",
        cor: "#15803D",
        dica: "Adicione 1-2 colheres",
        items: [
          { nome: "Linhaça Dourada Moída", beneficio: "Lignanas para hormônios" },
          { nome: "Chia", beneficio: "Ômega-3 vegetal + fibra" },
          { nome: "Semente de Abóbora", beneficio: "Zinco e magnésio" },
          { nome: "Semente de Girassol", beneficio: "Vitamina E antioxidante" },
          { nome: "Gergelim", beneficio: "Cálcio vegetal" },
          { nome: "Psyllium", beneficio: "Fibra solúvel máxima" },
          { nome: "Farelo de Aveia", beneficio: "Beta-glucana" },
          { nome: "Mix de Castanhas", beneficio: "Selênio + gorduras boas" },
        ]
      },
      {
        title: "Carboidrato Lento",
        emoji: "🍞",
        cor: "#A16207",
        dica: "Escolha 1 base",
        items: [
          { nome: "Aveia em Flocos", beneficio: "Baixo índice glicêmico" },
          { nome: "Pão Integral Artesanal", beneficio: "Fibras + saciedade" },
          { nome: "Tapioca com Chia", beneficio: "Sem glúten + fibra" },
          { nome: "Banana (madura ou verde)", beneficio: "Potássio + energia" },
          { nome: "Mamão Papaia", beneficio: "Enzimas digestivas" },
          { nome: "Frutas Vermelhas", beneficio: "Antioxidantes + baixo açúcar" },
          { nome: "Granola Caseira", beneficio: "Sem açúcar adicionado" },
          { nome: "Batata Doce Assada", beneficio: "Vitamina A + fibras" },
        ]
      },
    ],
    preparos: {
      rapido: "Iogurte com sementes e frutas - pronto em 2 min",
      elaborado: "Omelete com vegetais + torrada integral",
      doce: "Mingau de aveia com canela e frutas",
      salgado: "Tapioca recheada com queijo e ovo"
    }
  },
  lanche: {
    id: "lanche",
    icon: "🍎",
    label: "Lanche Estratégico",
    tagline: "Trilogia anti-fome compulsiva",
    color: "#6F3AA0",
    lightColor: "#F0E9F8",
    structure: [
      { pct: 33, label: "Proteína", bg: "#FECDD3", cor: "#BE123C", porque: "Sinal de saciedade para o cérebro - evita beliscar" },
      { pct: 33, label: "Gordura Boa", bg: "#FED7AA", cor: "#C2410C", porque: "Desacelera digestão - energia por mais tempo" },
      { pct: 34, label: "Fibra Natural", bg: "#BBF7D0", cor: "#15803D", porque: "Volume no estômago - satisfação física" },
    ],
    groups: [
      {
        title: "Proteína",
        emoji: "🧀",
        cor: "#BE123C",
        dica: "Escolha 1 fonte",
        items: [
          { nome: "Ovo Cozido", beneficio: "Prático e completo" },
          { nome: "Queijo em Cubos", beneficio: "Cálcio portátil" },
          { nome: "Iogurte Natural", beneficio: "Probióticos" },
          { nome: "Hummus (2 col.)", beneficio: "Proteína vegetal" },
          { nome: "Edamame", beneficio: "Isoflavonas" },
          { nome: "Cottage com Ervas", beneficio: "Baixa caloria" },
          { nome: "Rolinhos de Peru", beneficio: "Magro e prático" },
          { nome: "Tofu Defumado", beneficio: "Sabor intenso" },
        ]
      },
      {
        title: "Gordura Boa",
        emoji: "🥜",
        cor: "#C2410C",
        dica: "Porção de 20-30g",
        items: [
          { nome: "Castanha-do-Pará (2)", beneficio: "Selênio para tireoide" },
          { nome: "Amêndoas (10)", beneficio: "Vitamina E" },
          { nome: "Nozes (4 metades)", beneficio: "Ômega-3 para cérebro" },
          { nome: "Castanha de Caju (8)", beneficio: "Magnésio" },
          { nome: "Pasta de Amendoim", beneficio: "Proteína + gordura" },
          { nome: "Abacate (1/4)", beneficio: "Potássio + fibra" },
          { nome: "Azeitonas (6)", beneficio: "Gordura monoinsaturada" },
          { nome: "Tahine (1 col.)", beneficio: "Cálcio vegetal" },
        ]
      },
      {
        title: "Fibra Natural",
        emoji: "🍏",
        cor: "#15803D",
        dica: "Fruta ou vegetal",
        items: [
          { nome: "Maçã com Casca", beneficio: "Pectina - saciedade" },
          { nome: "Pera", beneficio: "Fibras + hidratação" },
          { nome: "Cenoura em Palitos", beneficio: "Crocância + beta-caroteno" },
          { nome: "Pepino Fatiado", beneficio: "Hidratante" },
          { nome: "Tomate Cereja", beneficio: "Licopeno" },
          { nome: "Aipo (Salsão)", beneficio: "Quase zero caloria" },
          { nome: "Kiwi", beneficio: "Vitamina C máxima" },
          { nome: "Goiaba", beneficio: "Fibra + vitamina C" },
        ]
      },
    ],
    preparos: {
      rapido: "Fruta + punhado de castanhas - 30 segundos",
      elaborado: "Palitinhos de vegetais com hummus",
      doce: "Iogurte com mel e nozes",
      salgado: "Queijo + tomate cereja + azeitonas"
    }
  },
  almoco: {
    id: "almoco",
    icon: "🥗",
    label: "Almoço Completo",
    tagline: "Anti-inflamatório e vitalidade",
    color: "#3D806E",
    lightColor: "#E7F5F1",
    structure: [
      { pct: 50, label: "Vegetais Coloridos", bg: "#BBF7D0", cor: "#15803D", porque: "Fitoquímicos que combatem inflamação e inchaço" },
      { pct: 25, label: "Proteína Magra", bg: "#FECDD3", cor: "#BE123C", porque: "Aminoácidos para músculos, pele e produção hormonal" },
      { pct: 25, label: "Carboidrato Complexo", bg: "#FEF08A", cor: "#A16207", porque: "Energia sustentada + fibras para intestino saudável" },
    ],
    groups: [
      {
        title: "Vegetais (Metade do Prato)",
        emoji: "🥦",
        cor: "#15803D",
        dica: "Mínimo 3 cores diferentes",
        items: [
          { nome: "Brócolis", beneficio: "Sulforafano anticâncer" },
          { nome: "Couve Refogada", beneficio: "Cálcio + vitamina K" },
          { nome: "Rúcula", beneficio: "Nitratos para circulação" },
          { nome: "Espinafre", beneficio: "Ferro + magnésio" },
          { nome: "Cenoura", beneficio: "Beta-caroteno para pele" },
          { nome: "Beterraba", beneficio: "Nitratos + energia" },
          { nome: "Tomate", beneficio: "Licopeno antioxidante" },
          { nome: "Pimentão Colorido", beneficio: "Vitamina C máxima" },
          { nome: "Abobrinha", beneficio: "Leve e versátil" },
          { nome: "Berinjela", beneficio: "Antocianinas" },
          { nome: "Couve-flor", beneficio: "Baixo carbo + versátil" },
          { nome: "Aspargos", beneficio: "Prebiótico natural" },
        ]
      },
      {
        title: "Proteína (1/4 do Prato)",
        emoji: "🍗",
        cor: "#BE123C",
        dica: "Palma da mão = porção",
        items: [
          { nome: "Frango Grelhado", beneficio: "Magro e versátil" },
          { nome: "Salmão", beneficio: "Ômega-3 anti-inflamatório" },
          { nome: "Sardinha", beneficio: "Cálcio + ômega-3" },
          { nome: "Atum Fresco", beneficio: "Selênio + proteína" },
          { nome: "Carne Magra (Patinho)", beneficio: "Ferro heme" },
          { nome: "Ovos (2-3)", beneficio: "Completo e acessível" },
          { nome: "Tofu Grelhado", beneficio: "Isoflavonas (vegano)" },
          { nome: "Grão-de-bico", beneficio: "Proteína + fibra" },
          { nome: "Lentilha", beneficio: "Ferro vegetal + B9" },
          { nome: "Feijão Preto", beneficio: "Antocianinas + proteína" },
          { nome: "Camarão", beneficio: "Iodo + baixa caloria" },
          { nome: "Peru Desfiado", beneficio: "Triptofano" },
        ]
      },
      {
        title: "Carboidrato (1/4 do Prato)",
        emoji: "🍠",
        cor: "#A16207",
        dica: "Punho fechado = porção",
        items: [
          { nome: "Arroz Integral", beneficio: "Fibras + magnésio" },
          { nome: "Quinoa", beneficio: "Proteína completa" },
          { nome: "Batata Doce", beneficio: "Baixo IG + vitamina A" },
          { nome: "Inhame", beneficio: "Energia gradual" },
          { nome: "Mandioquinha", beneficio: "Digestão fácil" },
          { nome: "Macarrão Integral", beneficio: "Fibras + saciedade" },
          { nome: "Cuscuz de Milho", beneficio: "Sem glúten" },
          { nome: "Arroz Negro", beneficio: "Antocianinas" },
          { nome: "Trigo Sarraceno", beneficio: "Sem glúten + proteína" },
          { nome: "Lentilha (dupla função)", beneficio: "Carbo + proteína" },
          { nome: "Abóbora Assada", beneficio: "Betacaroteno" },
          { nome: "Milho Cozido", beneficio: "Fibras + energia" },
        ]
      },
    ],
    preparos: {
      rapido: "Bowl: base pronta + proteína + vegetais crus",
      elaborado: "Prato montado com vegetais refogados",
      doce: "Salada com frutas secas e proteína",
      salgado: "Wrap integral com recheio completo"
    }
  },
  janta: {
    id: "janta",
    icon: "🌙",
    label: "Jantar Leve",
    tagline: "Sono profundo e recuperação",
    color: "#4F46E5",
    lightColor: "#EEF2FF",
    structure: [
      { pct: 60, label: "Vegetais Cozidos", bg: "#C7D2FE", cor: "#4338CA", porque: "Mais fáceis de digerir à noite - não sobrecarrega" },
      { pct: 40, label: "Proteína Leve", bg: "#FECDD3", cor: "#BE123C", porque: "Triptofano que vira melatonina - melhora sono" },
    ],
    groups: [
      {
        title: "Vegetais Cozidos/Leves",
        emoji: "🥣",
        cor: "#4338CA",
        dica: "Prefira cozidos ou salteados",
        items: [
          { nome: "Abóbora Cozida", beneficio: "Triptofano + digestão" },
          { nome: "Abobrinha Grelhada", beneficio: "Leve e hidratante" },
          { nome: "Cenoura no Vapor", beneficio: "Doçura natural" },
          { nome: "Brócolis Levemente Cozido", beneficio: "Nutrientes preservados" },
          { nome: "Espinafre Refogado", beneficio: "Magnésio para relaxar" },
          { nome: "Couve-flor Assada", beneficio: "Crocante e leve" },
          { nome: "Chuchu", beneficio: "Hidratante + suave" },
          { nome: "Ervilha Torta", beneficio: "Doce e crocante" },
          { nome: "Palmito", beneficio: "Fibra + baixa caloria" },
          { nome: "Cogumelos Salteados", beneficio: "Vitamina D + umami" },
        ]
      },
      {
        title: "Proteína Leve",
        emoji: "🐟",
        cor: "#BE123C",
        dica: "Porção menor que no almoço",
        items: [
          { nome: "Peixe Branco Assado", beneficio: "Digestão rápida" },
          { nome: "Ovos Mexidos Cremosos", beneficio: "Triptofano" },
          { nome: "Omelete de Claras", beneficio: "Proteína pura" },
          { nome: "Frango ao Vapor", beneficio: "Magro e leve" },
          { nome: "Tofu Sedoso", beneficio: "Suave e rápido" },
          { nome: "Sopa de Legumes c/ Frango", beneficio: "Hidratação + proteína" },
          { nome: "Ricota Temperada", beneficio: "Leve e versátil" },
          { nome: "Caldo de Legumes com Ovo", beneficio: "Reconfortante" },
          { nome: "Atum em Água", beneficio: "Prático" },
          { nome: "Queijo Branco", beneficio: "Cálcio noturno" },
        ]
      },
    ],
    preparos: {
      rapido: "Omelete com vegetais - 10 min",
      elaborado: "Peixe assado com legumes",
      doce: "Creme de abóbora com especiarias",
      salgado: "Sopa cremosa de legumes"
    }
  }
};

// Dicas de preparo baseadas nas combinações
const gerarDicaPreparo = (refeicao, selecoes) => {
  const itens = Object.values(selecoes).filter(Boolean);
  if (itens.length < 2) return null;

  const nomes = itens.map(i => i.nome);

  // Combinações específicas
  if (refeicao === 'cafe') {
    if (nomes.some(n => n.includes('Iogurte')) && nomes.some(n => n.includes('Aveia'))) {
      return {
        preparo: "Overnight Oats: misture iogurte + aveia + sementes na noite anterior. Pela manhã está cremoso e pronto!",
        variacao: "Adicione canela e mel, ou cacau em pó para versão chocolate."
      };
    }
    if (nomes.some(n => n.includes('Ovo')) && nomes.some(n => n.includes('Pão'))) {
      return {
        preparo: "Torrada com ovo: toste o pão, prepare o ovo como preferir (mexido, frito ou pochê) e monte.",
        variacao: "Adicione abacate amassado ou tomate para mais nutrientes."
      };
    }
    if (nomes.some(n => n.includes('Tapioca'))) {
      return {
        preparo: "Tapioca: hidrate a goma, coloque na frigideira quente sem óleo. Recheie após virar.",
        variacao: "Recheios: queijo + ovo, banana + canela, ou cottage com tomate."
      };
    }
  }

  if (refeicao === 'lanche') {
    if (nomes.some(n => n.includes('Pasta de Amendoim')) && nomes.some(n => n.includes('Maçã'))) {
      return {
        preparo: "Corte a maçã em fatias (com casca!) e use a pasta de amendoim para mergulhar.",
        variacao: "Polvilhe canela por cima ou troque por banana fatiada."
      };
    }
    if (nomes.some(n => n.includes('Hummus'))) {
      return {
        preparo: "Sirva o hummus em um pote pequeno com palitinhos de vegetais ou torrada integral.",
        variacao: "Adicione páprica defumada ou azeite com ervas por cima."
      };
    }
  }

  if (refeicao === 'almoco') {
    if (nomes.some(n => n.includes('Salmão') || n.includes('Sardinha'))) {
      return {
        preparo: "Tempere com limão, sal e ervas. Asse em forno alto (200°C) por 15-20 min. Não passe do ponto!",
        variacao: "Versão oriental: molho de soja + gengibre + gergelim."
      };
    }
    if (nomes.some(n => n.includes('Quinoa'))) {
      return {
        preparo: "Lave bem a quinoa, cozinhe 2:1 (água:quinoa) por 15 min. Solte com garfo.",
        variacao: "Cozinhe em caldo de legumes para mais sabor, ou adicione açafrão."
      };
    }
    if (nomes.some(n => n.includes('Grão-de-bico') || n.includes('Lentilha'))) {
      return {
        preparo: "Deixe de molho 8h, cozinhe até macio. Tempere com alho, cebola e ervas.",
        variacao: "Amasse para fazer hambúrguer vegetal ou use em saladas frias."
      };
    }
  }

  if (refeicao === 'janta') {
    if (nomes.some(n => n.includes('Sopa') || n.includes('Caldo'))) {
      return {
        preparo: "Refogue alho e cebola, adicione vegetais picados e água/caldo. Cozinhe 20 min, bata se quiser cremoso.",
        variacao: "Finalize com um fio de azeite e ervas frescas."
      };
    }
    if (nomes.some(n => n.includes('Omelete') || n.includes('Ovo'))) {
      return {
        preparo: "Bata os ovos levemente, cozinhe em fogo baixo. Adicione vegetais já cozidos no recheio.",
        variacao: "Para mais leve: use só claras. Para mais rico: adicione queijo."
      };
    }
  }

  // Dica genérica baseada nos itens
  return {
    preparo: `Combine ${nomes.slice(0, 2).join(' + ')} de forma simples: cozido, grelhado ou cru conforme o ingrediente.`,
    variacao: "Tempere com azeite, limão, ervas frescas e especiarias a gosto."
  };
};

export default function CardapioSerena() {
  const [activeMeal, setActiveMeal] = useState(mealsData.almoco);
  const [selectedItems, setSelectedItems] = useState({});
  const [favoritos, setFavoritos] = useState(() => {
    const saved = accountStorage.getItem('cardapio_serena_favoritos');
    return saved ? JSON.parse(saved) : [];
  });
  const [listaCompras, setListaCompras] = useState(() => {
    const saved = accountStorage.getItem('cardapio_serena_lista_compras');
    return saved ? JSON.parse(saved) : [];
  });
  const [showFavoritos, setShowFavoritos] = useState(false);
  const [showListaCompras, setShowListaCompras] = useState(false);
  const [waterCups, setWaterCups] = useState(() => {
    const saved = accountStorage.getItem('cardapio_serena_hidratacao');
    if (saved) {
      const parsed = JSON.parse(saved);
      const hoje = new Date().toISOString().split('T')[0];
      return parsed.data === hoje ? parsed.copos : 0;
    }
    return 0;
  });

  // Salvar hidratação
  useEffect(() => {
    const hoje = new Date().toISOString().split('T')[0];
    accountStorage.setItem('cardapio_serena_hidratacao', JSON.stringify({ data: hoje, copos: waterCups }));
  }, [waterCups]);

  // Salvar favoritos
  useEffect(() => {
    accountStorage.setItem('cardapio_serena_favoritos', JSON.stringify(favoritos));
  }, [favoritos]);

  // Salvar lista de compras
  useEffect(() => {
    accountStorage.setItem('cardapio_serena_lista_compras', JSON.stringify(listaCompras));
  }, [listaCompras]);

  // Resetar seleção ao trocar refeição
  useEffect(() => {
    setSelectedItems({});
  }, [activeMeal]);

  // Dados nutricionais base por ingrediente (valores aproximados)
  const dadosNutricionais = {
    // Proteínas
    "Iogurte Grego Natural": { calorias: 100, proteina: 10, carbo: 6, gordura: 0.4, porcao: "150g", tempo: 0 },
    "Ovos (2 unid.)": { calorias: 140, proteina: 12, carbo: 1, gordura: 10, porcao: "2 unid", tempo: 10 },
    "Queijo Cottage": { calorias: 80, proteina: 14, carbo: 3, gordura: 1, porcao: "100g", tempo: 0 },
    "Ricota Fresca": { calorias: 174, proteina: 14, carbo: 3, gordura: 13, porcao: "100g", tempo: 0 },
    "Kefir": { calorias: 60, proteina: 4, carbo: 6, gordura: 2, porcao: "150ml", tempo: 0 },
    "Tofu Firme": { calorias: 70, proteina: 8, carbo: 2, gordura: 4, porcao: "100g", tempo: 5 },
    "Frango Grelhado (100g)": { calorias: 165, proteina: 31, carbo: 0, gordura: 3.6, porcao: "100g", tempo: 15 },
    "Salmão (100g)": { calorias: 206, proteina: 22, carbo: 0, gordura: 13, porcao: "100g", tempo: 12 },
    "Atum em Lata": { calorias: 120, proteina: 26, carbo: 0, gordura: 1, porcao: "1 lata", tempo: 0 },
    "Camarão Grelhado": { calorias: 99, proteina: 24, carbo: 0, gordura: 1, porcao: "100g", tempo: 10 },

    // Carboidratos
    "Aveia em Flocos": { calorias: 150, proteina: 5, carbo: 27, gordura: 3, porcao: "40g", tempo: 5 },
    "Pão Integral Artesanal": { calorias: 80, proteina: 4, carbo: 15, gordura: 1, porcao: "1 fatia", tempo: 2 },
    "Arroz Integral (1 xíc.)": { calorias: 216, proteina: 5, carbo: 45, gordura: 2, porcao: "1 xícara", tempo: 25 },
    "Batata Doce Assada": { calorias: 112, proteina: 2, carbo: 26, gordura: 0.1, porcao: "100g", tempo: 20 },
    "Quinoa Cozida (1 xíc.)": { calorias: 222, proteina: 8, carbo: 39, gordura: 4, porcao: "1 xícara", tempo: 15 },
    "Tapioca com Chia": { calorias: 70, proteina: 0, carbo: 17, gordura: 0, porcao: "1 unid", tempo: 5 },
    "Banana (madura ou verde)": { calorias: 105, proteina: 1, carbo: 27, gordura: 0.4, porcao: "1 unid", tempo: 0 },
    "Mamão Papaia": { calorias: 60, proteina: 1, carbo: 15, gordura: 0.2, porcao: "1 fatia", tempo: 0 },
    "Frutas Vermelhas": { calorias: 50, proteina: 1, carbo: 12, gordura: 0.3, porcao: "1 xíc", tempo: 0 },

    // Gorduras Boas
    "Abacate (1/2 unid.)": { calorias: 160, proteina: 2, carbo: 9, gordura: 15, porcao: "1/2 unid", tempo: 0 },
    "Azeite (1 col.)": { calorias: 120, proteina: 0, carbo: 0, gordura: 14, porcao: "1 col", tempo: 0 },
    "Castanhas (30g)": { calorias: 180, proteina: 5, carbo: 5, gordura: 16, porcao: "30g", tempo: 0 },
    "Pasta de Amendoim (1 col.)": { calorias: 95, proteina: 4, carbo: 4, gordura: 8, porcao: "1 col", tempo: 0 },
    "Amêndoas": { calorias: 164, proteina: 6, carbo: 6, gordura: 14, porcao: "30g", tempo: 0 },

    // Vegetais
    "Brócolis Cozido": { calorias: 35, proteina: 3, carbo: 7, gordura: 0.4, porcao: "1 xíc", tempo: 8 },
    "Salada Verde Mix": { calorias: 20, proteina: 1, carbo: 4, gordura: 0.2, porcao: "1 prato", tempo: 5 },
    "Tomate": { calorias: 22, proteina: 1, carbo: 5, gordura: 0.2, porcao: "1 unid", tempo: 0 },
    "Cenoura Ralada": { calorias: 25, proteina: 1, carbo: 6, gordura: 0.1, porcao: "1/2 xíc", tempo: 0 },
    "Espinafre": { calorias: 7, proteina: 1, carbo: 1, gordura: 0.1, porcao: "1 xíc", tempo: 2 },

    // Sementes
    "Linhaça Dourada Moída": { calorias: 55, proteina: 2, carbo: 3, gordura: 4, porcao: "1 col", tempo: 0 },
    "Chia": { calorias: 58, proteina: 2, carbo: 5, gordura: 4, porcao: "1 col", tempo: 0 },
    "Semente de Abóbora": { calorias: 126, proteina: 5, carbo: 15, gordura: 6, porcao: "2 col", tempo: 0 },
    "Semente de Girassol": { calorias: 51, proteina: 2, carbo: 2, gordura: 5, porcao: "1 col", tempo: 0 }
  };

  // Função para calcular informações nutricionais totais
  const calcularNutricao = () => {
    let total = {
      calorias: 0,
      proteina: 0,
      carbo: 0,
      gordura: 0,
      tempoMax: 0,
      porcoes: []
    };

    Object.values(selectedItems).flat().forEach(item => {
      const nutri = dadosNutricionais[item];
      if (nutri) {
        total.calorias += nutri.calorias;
        total.proteina += nutri.proteina;
        total.carbo += nutri.carbo;
        total.gordura += nutri.gordura;
        total.tempoMax = Math.max(total.tempoMax, nutri.tempo);
        if (nutri.porcao) {
          total.porcoes.push(`${item}: ${nutri.porcao}`);
        }
      }
    });

    return total;
  };

  // Função para gerar substituições inteligentes
  const gerarSubstituicoes = (ingrediente) => {
    const substituicoes = {
      "Iogurte Grego Natural": ["Kefir", "Queijo Cottage", "Iogurte de Coco"],
      "Ovos (2 unid.)": ["Tofu Mexido", "Queijo Cottage", "Iogurte Grego"],
      "Frango Grelhado (100g)": ["Salmão", "Camarão", "Tofu Firme", "Carne Magra"],
      "Arroz Integral (1 xíc.)": ["Quinoa Cozida", "Batata Doce", "Macarrão Integral"],
      "Abacate (1/2 unid.)": ["Castanhas", "Azeite", "Pasta de Amendoim"],
      "Pão Integral Artesanal": ["Tapioca", "Batata Doce", "Aveia"],
      "Salmão (100g)": ["Atum", "Camarão", "Frango"],
      "Aveia em Flocos": ["Quinoa", "Granola Caseira", "Pão Integral"]
    };

    return substituicoes[ingrediente] || ["Veja outras opções do mesmo grupo"];
  };

  const getPlateGradient = (structure) => {
    let currentPct = 0;
    const stops = structure.map((s) => {
      const start = currentPct;
      currentPct += s.pct;
      return `${s.bg} ${start}% ${currentPct}%`;
    });
    return `conic-gradient(from 0deg, ${stops.join(", ")})`;
  };

  const toggleItem = (groupTitle, item) => {
    setSelectedItems(prev => {
      const current = prev[groupTitle] || [];
      const exists = current.find(i => i.nome === item.nome);
      if (exists) {
        return { ...prev, [groupTitle]: current.filter(i => i.nome !== item.nome) };
      } else {
        return { ...prev, [groupTitle]: [...current, item] };
      }
    });
  };

  const isSelected = (groupTitle, itemNome) => {
    return (selectedItems[groupTitle] || []).some(i => i.nome === itemNome);
  };

  const totalSelecionados = Object.values(selectedItems).flat().length;

  const dicaPreparo = gerarDicaPreparo(activeMeal.id,
    Object.values(selectedItems).flat().reduce((acc, item, idx) => ({ ...acc, [idx]: item }), {})
  );

  const resetarSelecao = () => setSelectedItems({});

  // Funções de Favoritos
  const salvarFavorito = () => {
    const itens = Object.values(selectedItems).flat();
    if (itens.length < 2) return;

    const novoFavorito = {
      id: Date.now(),
      refeicao: activeMeal.id,
      refeicaoLabel: activeMeal.label,
      refeicaoIcon: activeMeal.icon,
      itens: itens,
      data: new Date().toLocaleDateString('pt-BR')
    };
    setFavoritos(prev => [novoFavorito, ...prev].slice(0, 20)); // máximo 20 favoritos
  };

  const removerFavorito = (id) => {
    setFavoritos(prev => prev.filter(f => f.id !== id));
  };

  const carregarFavorito = (favorito) => {
    // Mudar para a refeição correta
    setActiveMeal(mealsData[favorito.refeicao]);
    // Reconstruir seleção
    const novaSelecao = {};
    favorito.itens.forEach(item => {
      const grupo = mealsData[favorito.refeicao].groups.find(g =>
        g.items.some(i => i.nome === item.nome)
      );
      if (grupo) {
        if (!novaSelecao[grupo.title]) novaSelecao[grupo.title] = [];
        novaSelecao[grupo.title].push(item);
      }
    });
    setSelectedItems(novaSelecao);
    setShowFavoritos(false);
  };

  // Funções de Lista de Compras
  const adicionarListaCompras = () => {
    const itens = Object.values(selectedItems).flat();
    if (itens.length === 0) return;

    const novosItens = itens.filter(item =>
      !listaCompras.some(i => i.nome === item.nome)
    ).map(item => ({
      ...item,
      id: Date.now() + Math.random(),
      comprado: false,
      refeicao: activeMeal.label
    }));

    setListaCompras(prev => [...prev, ...novosItens]);
  };

  const toggleComprado = (id) => {
    setListaCompras(prev => prev.map(item =>
      item.id === id ? { ...item, comprado: !item.comprado } : item
    ));
  };

  const removerDaLista = (id) => {
    setListaCompras(prev => prev.filter(i => i.id !== id));
  };

  const limparComprados = () => {
    setListaCompras(prev => prev.filter(i => !i.comprado));
  };

  const copiarListaCompras = () => {
    const texto = listaCompras
      .filter(i => !i.comprado)
      .map(i => `☐ ${i.nome}`)
      .join('\n');
    navigator.clipboard.writeText(texto).then(() => {
      toast.success('Lista copiada! Cole no WhatsApp ou notas.');
    }).catch(() => {
      toast.error('Não foi possível copiar a lista. Tente novamente.');
    });
  };

  return (
    <div data-testid="cardapio-serena" style={{ maxWidth: '100%' }}>

      {/* Modais de Favoritos e Lista de Compras */}
      {showFavoritos && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem'
        }}>
          <div style={{
            background: 'white',
            borderRadius: '24px',
            width: '100%',
            maxWidth: '400px',
            maxHeight: '80vh',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{
              padding: '1.25rem',
              borderBottom: '1px solid #DED4ED',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#5C3B87', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Star size={20} color="#E4B64C" fill="#E4B64C" /> Meus Favoritos
              </h3>
              <button onClick={() => setShowFavoritos(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}>
                <X size={24} color="#5D5870" />
              </button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
              {favoritos.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#81788F' }}>
                  <Star size={48} color="#E9E2F2" style={{ marginBottom: '1rem' }} />
                  <p style={{ fontSize: '0.95rem', margin: 0 }}>Nenhum favorito ainda</p>
                  <p style={{ fontSize: '0.8rem', marginTop: '0.5rem' }}>Monte um prato e salve para usar depois!</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {favoritos.map(fav => (
                    <div
                      key={fav.id}
                      style={{
                        background: '#FBFAFD',
                        borderRadius: '12px',
                        padding: '1rem',
                        border: '1px solid #DED4ED'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#5C3B87' }}>
                          {fav.refeicaoIcon} {fav.refeicaoLabel}
                        </span>
                        <span style={{ fontSize: '0.7rem', color: '#81788F' }}>{fav.data}</span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '10px' }}>
                        {fav.itens.map((item, idx) => (
                          <span key={idx} style={{
                            background: 'white',
                            padding: '4px 8px',
                            borderRadius: '12px',
                            fontSize: '0.75rem',
                            color: '#5D5870'
                          }}>
                            {item.nome}
                          </span>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => carregarFavorito(fav)}
                          style={{
                            flex: 1,
                            padding: '8px',
                            background: '#5C3B87',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          Usar este prato
                        </button>
                        <button
                          onClick={() => removerFavorito(fav.id)}
                          style={{
                            padding: '8px',
                            background: '#F0E9F8',
                            color: '#5C3B87',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer'
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showListaCompras && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem'
        }}>
          <div style={{
            background: 'white',
            borderRadius: '24px',
            width: '100%',
            maxWidth: '400px',
            maxHeight: '80vh',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{
              padding: '1.25rem',
              borderBottom: '1px solid #DED4ED',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#5C3B87', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShoppingCart size={20} color="#3D806E" /> Lista de Compras
              </h3>
              <button onClick={() => setShowListaCompras(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}>
                <X size={24} color="#5D5870" />
              </button>
            </div>

            {listaCompras.length > 0 && (
              <div style={{
                padding: '0.75rem 1rem',
                background: '#FBFAFD',
                borderBottom: '1px solid #DED4ED',
                display: 'flex',
                gap: '8px'
              }}>
                <button
                  onClick={copiarListaCompras}
                  style={{
                    flex: 1,
                    padding: '8px',
                    background: 'white',
                    color: '#5C3B87',
                    border: '1px solid #DED4ED',
                    borderRadius: '8px',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  <Copy size={14} /> Copiar
                </button>
                <button
                  onClick={limparComprados}
                  style={{
                    flex: 1,
                    padding: '8px',
                    background: '#F0E9F8',
                    color: '#5C3B87',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Limpar comprados
                </button>
              </div>
            )}

            <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
              {listaCompras.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#81788F' }}>
                  <ShoppingCart size={48} color="#E9E2F2" style={{ marginBottom: '1rem' }} />
                  <p style={{ fontSize: '0.95rem', margin: 0 }}>Lista vazia</p>
                  <p style={{ fontSize: '0.8rem', marginTop: '0.5rem' }}>Selecione ingredientes e adicione à lista!</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {listaCompras.map(item => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '10px 12px',
                        background: item.comprado ? '#E7F5F1' : '#FBFAFD',
                        borderRadius: '10px',
                        border: item.comprado ? '1px solid #86EFAC' : '1px solid #DED4ED'
                      }}
                    >
                      <button
                        onClick={() => toggleComprado(item.id)}
                        style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '6px',
                          border: item.comprado ? 'none' : '2px solid #E9E2F2',
                          background: item.comprado ? '#5A9E8C' : 'white',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        {item.comprado && <Check size={14} color="white" />}
                      </button>
                      <div style={{ flex: 1 }}>
                        <p style={{
                          fontSize: '0.9rem',
                          fontWeight: 500,
                          color: item.comprado ? '#6B7280' : '#5C3B87',
                          textDecoration: item.comprado ? 'line-through' : 'none',
                          margin: 0
                        }}>
                          {item.nome}
                        </p>
                        <p style={{ fontSize: '0.7rem', color: '#81788F', margin: 0 }}>
                          {item.refeicao}
                        </p>
                      </div>
                      <button
                        onClick={() => removerDaLista(item.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: '4px',
                          opacity: 0.5
                        }}
                      >
                        <X size={16} color="#5D5870" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{
              padding: '1rem',
              borderTop: '1px solid #DED4ED',
              background: '#FBFAFD'
            }}>
              <p style={{ fontSize: '0.8rem', color: '#5D5870', textAlign: 'center', margin: 0 }}>
                {listaCompras.filter(i => !i.comprado).length} itens pendentes • {listaCompras.filter(i => i.comprado).length} comprados
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Texto Explicativo */}
      <p style={{
        fontSize: '0.95rem',
        color: '#5D5870',
        lineHeight: 1.7,
        marginBottom: '1.5rem',
        textAlign: 'center',
        maxWidth: '700px',
        margin: '0 auto 1.5rem auto'
      }}>
        Aprenda a estrutura perfeita de cada refeição. Escolha ingredientes, entenda o porquê de cada proporção e receba dicas de preparo personalizadas.
      </p>

      {/* Seletor de Refeição */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        gap: '12px',
        marginBottom: '1.5rem',
        flexWrap: 'wrap'
      }}>
        {Object.values(mealsData).map((m) => (
          <button
            key={m.id}
            onClick={() => setActiveMeal(m)}
            data-testid={`meal-btn-${m.id}`}
            style={{
              padding: '12px 20px',
              borderRadius: '30px',
              border: activeMeal.id === m.id ? `2px solid ${m.color}` : '2px solid #DED4ED',
              background: activeMeal.id === m.id ? m.lightColor : 'white',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: activeMeal.id === m.id ? `0 4px 12px ${m.color}30` : 'none'
            }}
          >
            <span style={{ fontSize: '1.25rem' }}>{m.icon}</span>
            <span style={{
              fontSize: '0.85rem',
              fontWeight: 600,
              color: activeMeal.id === m.id ? m.color : '#5D5870'
            }}>
              {m.label}
            </span>
          </button>
        ))}
      </div>

      {/* Painel de Resumo Nutricional */}
      {Object.keys(selectedItems).length > 0 && (() => {
        const nutricao = calcularNutricao();
        return (
          <div style={{
            background: 'linear-gradient(135deg, #8E6BBF 0%, #A78BCA 100%)',
            borderRadius: '16px',
            padding: '1.5rem',
            marginBottom: '1.5rem',
            color: 'white'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Flame size={20} /> Resumo Nutricional
              </h3>
              <span style={{ fontSize: '0.85rem', opacity: 0.9 }}>
                ⏱️ {nutricao.tempoMax} min preparo
              </span>
            </div>

            {/* Macros */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1rem' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                  {Math.round(nutricao.calorias)}
                </div>
                <div style={{ fontSize: '0.75rem', opacity: 0.9 }}>kcal</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                  {Math.round(nutricao.proteina)}g
                </div>
                <div style={{ fontSize: '0.75rem', opacity: 0.9 }}>proteína</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                  {Math.round(nutricao.carbo)}g
                </div>
                <div style={{ fontSize: '0.75rem', opacity: 0.9 }}>carboidrato</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                  {Math.round(nutricao.gordura)}g
                </div>
                <div style={{ fontSize: '0.75rem', opacity: 0.9 }}>gordura</div>
              </div>
            </div>

            {/* Porções */}
            {nutricao.porcoes.length > 0 && (
              <div style={{
                background: 'rgba(255,255,255,0.15)',
                borderRadius: '8px',
                padding: '0.75rem',
                marginBottom: '1rem'
              }}>
                <p style={{ fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.5rem', opacity: 0.9 }}>
                  📏 Porções Recomendadas:
                </p>
                <div style={{ fontSize: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  {nutricao.porcoes.slice(0, 3).map((p, idx) => (
                    <div key={idx}>• {p}</div>
                  ))}
                  {nutricao.porcoes.length > 3 && (
                    <div>+ {nutricao.porcoes.length - 3} mais</div>
                  )}
                </div>
              </div>
            )}

            {/* Dica Nutricional */}
            <div style={{
              background: 'rgba(255,255,255,0.15)',
              borderRadius: '8px',
              padding: '0.75rem',
              display: 'flex',
              gap: '0.5rem'
            }}>
              <Lightbulb size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
              <p style={{ fontSize: '0.8rem', margin: 0, lineHeight: 1.5 }}>
                {nutricao.calorias < 300
                  ? "Refeição leve ideal para lanches entre refeições principais"
                  : nutricao.calorias < 500
                  ? "Refeição equilibrada com bom balance de macronutrientes"
                  : "Refeição completa com energia suficiente para período prolongado"}
              </p>
            </div>
          </div>
        );
      })()}

      {/* Título da Refeição */}
      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        <h3 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#5C3B87', marginBottom: '0.25rem' }}>
          {activeMeal.label}
        </h3>
        <p style={{ color: '#5D5870', fontSize: '0.95rem', fontStyle: 'italic' }}>
          "{activeMeal.tagline}"
        </p>
      </div>

      {/* Diagrama de Pizza com Explicações */}
      <div style={{
        background: 'white',
        borderRadius: '24px',
        padding: '1.5rem',
        marginBottom: '1.5rem',
        border: '1px solid #DED4ED',
        boxShadow: '0 4px 12px rgba(0,0,0,0.04)'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          marginBottom: '1rem'
        }}>
          <Lightbulb size={18} color="#E4B64C" />
          <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#5C3B87', margin: 0 }}>
            Estrutura do Prato Perfeito
          </h4>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          {/* Prato Visual */}
          <div style={{ position: 'relative', width: '160px', height: '160px' }}>
            <div style={{
              position: 'absolute',
              inset: '-6px',
              borderRadius: '50%',
              background: 'white',
              boxShadow: '0 6px 20px rgba(0,0,0,0.1)'
            }} />
            <div style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              background: getPlateGradient(activeMeal.structure),
              boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.08)'
            }} />
          </div>

          {/* Legenda Explicativa */}
          <div style={{ flex: 1, minWidth: '250px' }}>
            {activeMeal.structure.map((s, i) => (
              <div key={i} style={{
                display: 'flex',
                gap: '12px',
                alignItems: 'flex-start',
                marginBottom: i < activeMeal.structure.length - 1 ? '12px' : 0,
                padding: '10px 12px',
                background: `${s.bg}50`,
                borderRadius: '12px',
                borderLeft: `4px solid ${s.cor}`
              }}>
                <div style={{
                  minWidth: '40px',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  color: s.cor
                }}>
                  {s.pct}%
                </div>
                <div>
                  <p style={{
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    color: s.cor,
                    marginBottom: '2px'
                  }}>
                    {s.label}
                  </p>
                  <p style={{
                    fontSize: '0.75rem',
                    color: '#5D5870',
                    lineHeight: 1.4,
                    margin: 0
                  }}>
                    {s.porque}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Seleção de Ingredientes */}
      <div style={{
        background: 'white',
        borderRadius: '24px',
        padding: '1.5rem',
        marginBottom: '1.5rem',
        border: '1px solid #DED4ED'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1.25rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ChefHat size={18} color={activeMeal.color} />
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#5C3B87', margin: 0 }}>
              Escolha seus Ingredientes
            </h4>
          </div>
          {totalSelecionados > 0 && (
            <button
              onClick={resetarSelecao}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 12px',
                background: '#F5F2FA',
                border: 'none',
                borderRadius: '20px',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: '#5D5870',
                cursor: 'pointer'
              }}
            >
              <RefreshCw size={12} /> Limpar
            </button>
          )}
        </div>

        {activeMeal.groups.map((group, groupIdx) => (
          <div key={groupIdx} style={{ marginBottom: groupIdx < activeMeal.groups.length - 1 ? '1.5rem' : 0 }}>
            {/* Header do Grupo */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              marginBottom: '12px',
              paddingBottom: '8px',
              borderBottom: `2px solid ${group.cor}20`
            }}>
              <span style={{ fontSize: '1.5rem' }}>{group.emoji}</span>
              <div>
                <h5 style={{
                  fontSize: '0.9rem',
                  fontWeight: 700,
                  color: group.cor,
                  margin: 0
                }}>
                  {group.title}
                </h5>
                <p style={{
                  fontSize: '0.7rem',
                  color: '#81788F',
                  margin: 0
                }}>
                  {group.dica}
                </p>
              </div>
            </div>

            {/* Grid de Ingredientes */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
              gap: '8px'
            }}>
              {group.items.map((item, itemIdx) => {
                const selected = isSelected(group.title, item.nome);
                return (
                  <button
                    key={itemIdx}
                    onClick={() => toggleItem(group.title, item)}
                    data-testid={`item-${item.nome.toLowerCase().replace(/\s/g, '-')}`}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '12px',
                      border: selected ? `2px solid ${group.cor}` : '1px solid #DED4ED',
                      background: selected ? `${group.cor}10` : '#FAFAFA',
                      textAlign: 'left',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      position: 'relative'
                    }}
                  >
                    {selected && (
                      <div style={{
                        position: 'absolute',
                        top: '-6px',
                        right: '-6px',
                        background: group.cor,
                        borderRadius: '50%',
                        width: '18px',
                        height: '18px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <Check size={12} color="white" />
                      </div>
                    )}
                    <p style={{
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: selected ? group.cor : '#5C3B87',
                      marginBottom: '2px'
                    }}>
                      {item.nome}
                    </p>
                    <p style={{
                      fontSize: '0.65rem',
                      color: '#81788F',
                      margin: 0,
                      lineHeight: 1.3
                    }}>
                      {item.beneficio}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Dica de Preparo Baseada na Seleção */}
      {totalSelecionados >= 2 && dicaPreparo && (
        <div style={{
          background: 'linear-gradient(135deg, #F0E9F8 0%, #DCC9F0 100%)',
          borderRadius: '20px',
          padding: '1.5rem',
          marginBottom: '1.5rem',
          border: '1px solid #6F3AA040'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1rem' }}>
            <div style={{
              background: '#6F3AA0',
              borderRadius: '12px',
              padding: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Sparkles size={20} color="white" />
            </div>
            <h4 style={{ fontSize: '1rem', fontWeight: 700, color: '#5C3B87', margin: 0 }}>
              Dica de Preparo para sua Combinação
            </h4>
          </div>

          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '1rem',
            marginBottom: '1rem'
          }}>
            <p style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              color: '#6F3AA0',
              textTransform: 'uppercase',
              marginBottom: '6px'
            }}>
              Como preparar:
            </p>
            <p style={{
              fontSize: '0.9rem',
              color: '#5C3B87',
              lineHeight: 1.6,
              margin: 0
            }}>
              {dicaPreparo.preparo}
            </p>
          </div>

          <div style={{
            background: 'rgba(255,255,255,0.7)',
            borderRadius: '12px',
            padding: '1rem'
          }}>
            <p style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              color: '#5C3B87',
              textTransform: 'uppercase',
              marginBottom: '6px'
            }}>
              💡 Variações:
            </p>
            <p style={{
              fontSize: '0.85rem',
              color: '#78350F',
              lineHeight: 1.6,
              margin: 0
            }}>
              {dicaPreparo.variacao}
            </p>
          </div>
        </div>
      )}

      {/* Resumo da Seleção */}
      {totalSelecionados > 0 && (
        <div style={{
          background: activeMeal.lightColor,
          borderRadius: '20px',
          padding: '1.25rem',
          border: `2px solid ${activeMeal.color}40`
        }}>
          <p style={{
            fontSize: '0.8rem',
            fontWeight: 700,
            color: activeMeal.color,
            marginBottom: '10px',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            ✓ Seu prato ({totalSelecionados} {totalSelecionados === 1 ? 'item' : 'itens'}):
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {Object.entries(selectedItems).map(([group, items]) =>
              items.map((item, idx) => (
                <span
                  key={`${group}-${idx}`}
                  style={{
                    background: 'white',
                    padding: '6px 12px',
                    borderRadius: '20px',
                    fontSize: '0.8rem',
                    fontWeight: 500,
                    color: '#5C3B87',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.08)'
                  }}
                >
                  {item.nome}
                </span>
              ))
            )}
          </div>

          {totalSelecionados >= 2 && (
            <p style={{
              fontSize: '0.75rem',
              color: '#5D5870',
              marginTop: '12px',
              fontStyle: 'italic'
            }}>
              Continue selecionando para receber dicas de preparo personalizadas!
            </p>
          )}
        </div>
      )}

      {/* Sugestões Rápidas */}
      <div style={{
        background: '#FBFAFD',
        borderRadius: '16px',
        padding: '1.25rem',
        marginTop: '1.5rem',
        border: '1px solid #E9E2F2'
      }}>
        <p style={{
          fontSize: '0.75rem',
          fontWeight: 700,
          color: '#6B7280',
          textTransform: 'uppercase',
          marginBottom: '10px'
        }}>
          ⚡ Ideias rápidas para {activeMeal.label.toLowerCase()}:
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
          {Object.entries(activeMeal.preparos).map(([tipo, descricao]) => (
            <div
              key={tipo}
              style={{
                background: 'white',
                padding: '10px',
                borderRadius: '10px',
                border: '1px solid #E9E2F2'
              }}
            >
              <p style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                color: activeMeal.color,
                textTransform: 'uppercase',
                marginBottom: '4px'
              }}>
                {tipo === 'rapido' ? '🏃 Rápido' : tipo === 'elaborado' ? '👨‍🍳 Elaborado' : tipo === 'doce' ? '🍯 Doce' : '🧂 Salgado'}
              </p>
              <p style={{
                fontSize: '0.75rem',
                color: '#5D5870',
                margin: 0,
                lineHeight: 1.4
              }}>
                {descricao}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
