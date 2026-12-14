// Semana 2 dentro da Fase 1 — Desinflamar.
// As sugestões privilegiam variedade, fontes de fibras e alimentos habituais,
// sem prometer efeitos no peso ou exigir alimentos específicos.
export const PLANO_SEMANA_2 = {
  1: {
    titulo: 'Dia 1 - Começar pela variedade',
    foco: 'Registe a variedade vegetal que já faz parte da rotina e acrescente uma opção apenas se for confortável.',
    refeicoes: {
      manha: { principal: 'Água ou infusão sem açúcar', substituicoes: [
        { nome: 'Água com rodelas de limão', beneficio: 'Alternativa simples para hidratação' },
        { nome: 'Chá de hortelã', beneficio: 'Infusão aromática, se for do seu agrado' },
        { nome: 'Água de coco', beneficio: 'Outra opção de bebida; confira o rótulo' }
      ] },
      cafe: { principal: 'Iogurte natural com chia', receitaId: 86, substituicoes: [
        { nome: 'Vitamina de banana com aveia', receitaId: 85, beneficio: 'Fruta e cereal com fibras' },
        { nome: 'Pudim de chia com frutas vermelhas', receitaId: 11, beneficio: 'Sementes e fruta numa opção preparada com antecedência' },
        { nome: 'Ovos de hotel com fruta', receitaId: 57, beneficio: 'Combina proteína com fruta' }
      ] },
      almoco: { principal: 'Salada mediterrânea com grão-de-bico', receitaId: 90, substituicoes: [
        { nome: 'Salada de grão-de-bico morna', receitaId: 93, beneficio: 'Leguminosa noutra preparação' },
        { nome: 'Salada de quinoa com legumes assados', receitaId: 5, beneficio: 'Grão e hortícolas variados' },
        { nome: 'Sopa de lentilha com cúrcuma', receitaId: 8, beneficio: 'Leguminosa numa refeição quente' }
      ] },
      lanche: { principal: 'Banana e um punhado de castanhas', substituicoes: [
        { nome: 'Maçã com iogurte natural', receitaId: 86, beneficio: 'Fruta acompanhada de uma fonte de proteína' },
        { nome: 'Cenoura com homus', receitaId: 71, beneficio: 'Hortícola e grão-de-bico' },
        { nome: 'Kiwi e sementes de abóbora', beneficio: 'Fruta e sementes, conforme a tolerância' }
      ] },
      jantar: { principal: 'Sopa de legumes com frango', receitaId: 84, substituicoes: [
        { nome: 'Sopa cremosa de abóbora com gengibre', receitaId: 38, beneficio: 'Hortícolas numa preparação reconfortante' },
        { nome: 'Sopa de lentilha com cúrcuma', receitaId: 8, beneficio: 'Leguminosa como ingrediente principal' },
        { nome: 'Omelete de legumes rápida', receitaId: 56, beneficio: 'Ovos e legumes numa preparação simples' }
      ] }
    }
  },
  2: {
    titulo: 'Dia 2 - Incluir cereais integrais',
    foco: 'Experimente uma fonte de cereal integral que já tolere bem; aumente as fibras gradualmente.',
    refeicoes: {
      manha: { principal: 'Água ao acordar', substituicoes: [
        { nome: 'Água com hortelã', beneficio: 'Variação de sabor' },
        { nome: 'Chá de erva-doce', beneficio: 'Infusão aromática' },
        { nome: 'Água simples ao longo da manhã', beneficio: 'Escolha a quantidade que lhe for confortável' }
      ] },
      cafe: { principal: 'Vitamina de banana com aveia', receitaId: 85, substituicoes: [
        { nome: 'Iogurte natural com chia', receitaId: 86, beneficio: 'Fonte de fibras da chia' },
        { nome: 'Iogurte grego com granola caseira', receitaId: 89, beneficio: 'Confira a quantidade de açúcar da granola' },
        { nome: 'Panqueca de banana fit', receitaId: 75, beneficio: 'Banana noutra preparação' }
      ] },
      almoco: { principal: 'Sopa de lentilha com cúrcuma', receitaId: 8, substituicoes: [
        { nome: 'Salada mediterrânea com grão-de-bico', receitaId: 90, beneficio: 'Outra leguminosa para variar' },
        { nome: 'Salada de quinoa com legumes assados', receitaId: 5, beneficio: 'Cereal e hortícolas variados' },
        { nome: 'Salada de grão-de-bico morna', receitaId: 93, beneficio: 'Leguminosa numa preparação morna' }
      ] },
      lanche: { principal: 'Maçã com iogurte natural', receitaId: 86, substituicoes: [
        { nome: 'Pera com algumas nozes', beneficio: 'Fruta e oleaginosas' },
        { nome: 'Mamão com aveia', beneficio: 'Fruta e cereal com fibras' },
        { nome: 'Homus com pepino', receitaId: 71, beneficio: 'Grão-de-bico e hortícola' }
      ] },
      jantar: { principal: 'Salada de grão-de-bico morna', receitaId: 93, substituicoes: [
        { nome: 'Sopa de legumes com frango', receitaId: 84, beneficio: 'Inclui hortícolas e uma fonte de proteína' },
        { nome: 'Salada mediterrânea com grão-de-bico', receitaId: 90, beneficio: 'Combina leguminosa e vegetais' },
        { nome: 'Legumes assados com ervas', receitaId: 94, beneficio: 'Variedade de hortícolas' }
      ] }
    }
  },
  3: {
    titulo: 'Dia 3 - Variar as cores do prato',
    foco: 'Escolha vegetais ou frutas de cores diferentes, sem necessidade de cumprir uma meta rígida.',
    refeicoes: {
      manha: { principal: 'Água ou chá sem açúcar', substituicoes: [
        { nome: 'Água com limão', beneficio: 'Uma opção de bebida simples' },
        { nome: 'Chá de camomila', beneficio: 'Infusão sem açúcar, se preferir' },
        { nome: 'Água com rodelas de pepino', beneficio: 'Variação de sabor' }
      ] },
      cafe: { principal: 'Iogurte grego com granola caseira', receitaId: 89, substituicoes: [
        { nome: 'Vitamina de banana com aveia', receitaId: 85, beneficio: 'Fruta e cereal integral' },
        { nome: 'Iogurte natural com chia', receitaId: 86, beneficio: 'Sementes com fibras' },
        { nome: 'Pudim de chia com frutas vermelhas', receitaId: 11, beneficio: 'Fruta e sementes numa opção prática' }
      ] },
      almoco: { principal: 'Salada de quinoa com legumes assados', receitaId: 5, substituicoes: [
        { nome: 'Salada mediterrânea com grão-de-bico', receitaId: 90, beneficio: 'Leguminosa e hortícolas' },
        { nome: 'Salada de grão-de-bico morna', receitaId: 93, beneficio: 'Leguminosa numa preparação quente' },
        { nome: 'Sopa de lentilha com cúrcuma', receitaId: 8, beneficio: 'Alternativa com leguminosas' }
      ] },
      lanche: { principal: 'Mamão com chia', substituicoes: [
        { nome: 'Kiwi e iogurte natural', receitaId: 86, beneficio: 'Fruta acompanhada de iogurte' },
        { nome: 'Banana com aveia', receitaId: 85, beneficio: 'Combinação de fruta e cereal' },
        { nome: 'Frutas vermelhas com algumas amêndoas', beneficio: 'Fruta e oleaginosas' }
      ] },
      jantar: { principal: 'Sopa cremosa de abóbora com gengibre', receitaId: 38, substituicoes: [
        { nome: 'Sopa de legumes com frango', receitaId: 84, beneficio: 'Hortícolas com uma fonte de proteína' },
        { nome: 'Sopa de lentilha com cúrcuma', receitaId: 8, beneficio: 'Leguminosa numa preparação quente' },
        { nome: 'Salada de grão-de-bico morna', receitaId: 93, beneficio: 'Leguminosa e vegetais' }
      ] }
    }
  },
  4: {
    titulo: 'Dia 4 - Introduzir fibras aos poucos',
    foco: 'Se fizer sentido para si, acrescente uma pequena porção de sementes ou leguminosas e observe a tolerância.',
    refeicoes: {
      manha: { principal: 'Água ao acordar', substituicoes: [
        { nome: 'Chá de hortelã', beneficio: 'Infusão aromática' },
        { nome: 'Água com rodelas de laranja', beneficio: 'Variação de sabor' },
        { nome: 'Água simples', beneficio: 'Bebida sem aditivos' }
      ] },
      cafe: { principal: 'Panqueca de banana fit', receitaId: 75, substituicoes: [
        { nome: 'Vitamina de banana com aveia', receitaId: 85, beneficio: 'Cereal com fibras' },
        { nome: 'Iogurte natural com chia', receitaId: 86, beneficio: 'Pode começar com uma pequena porção de chia' },
        { nome: 'Iogurte grego com granola caseira', receitaId: 89, beneficio: 'Opção com cereal; ajuste à sua tolerância' }
      ] },
      almoco: { principal: 'Salada de grão-de-bico morna', receitaId: 93, substituicoes: [
        { nome: 'Salada mediterrânea com grão-de-bico', receitaId: 90, beneficio: 'Leguminosa e vegetais' },
        { nome: 'Sopa de lentilha com cúrcuma', receitaId: 8, beneficio: 'Outra leguminosa em preparação quente' },
        { nome: 'Salada de quinoa com legumes assados', receitaId: 5, beneficio: 'Cereal e hortícolas variados' }
      ] },
      lanche: { principal: 'Kiwi com iogurte natural', receitaId: 86, substituicoes: [
        { nome: 'Pera com aveia', beneficio: 'Fruta e cereal com fibras' },
        { nome: 'Cenoura com homus', receitaId: 71, beneficio: 'Hortícola e grão-de-bico' },
        { nome: 'Banana e algumas castanhas', beneficio: 'Fruta e oleaginosas' }
      ] },
      jantar: { principal: 'Sopa de couve-flor com queijo', receitaId: 39, substituicoes: [
        { nome: 'Sopa de legumes com frango', receitaId: 84, beneficio: 'Hortícolas e uma fonte de proteína' },
        { nome: 'Sopa cremosa de abóbora com gengibre', receitaId: 38, beneficio: 'Outra preparação com hortícolas' },
        { nome: 'Salada de grão-de-bico morna', receitaId: 93, beneficio: 'Alternativa com leguminosa' }
      ] }
    }
  },
  5: {
    titulo: 'Dia 5 - Alimento fermentado, se tolerado',
    foco: 'Iogurte ou kefir são opcionais; não são necessários e não substituem a variedade de alimentos vegetais.',
    refeicoes: {
      manha: { principal: 'Água ou infusão sem açúcar', substituicoes: [
        { nome: 'Água com hortelã', beneficio: 'Variação simples de sabor' },
        { nome: 'Chá de erva-doce', beneficio: 'Infusão aromática' },
        { nome: 'Água simples ao longo da manhã', beneficio: 'Escolha conforme a sede e a rotina' }
      ] },
      cafe: { principal: 'Pudim de chia com frutas vermelhas', receitaId: 11, substituicoes: [
        { nome: 'Iogurte natural com chia', receitaId: 86, beneficio: 'Opção com iogurte, se tolerado' },
        { nome: 'Vitamina de banana com aveia', receitaId: 85, beneficio: 'Alternativa sem alimento fermentado' },
        { nome: 'Ovos de hotel com fruta', receitaId: 57, beneficio: 'Alternativa salgada com fruta' }
      ] },
      almoco: { principal: 'Salada de abobrinha e frango', receitaId: 34, substituicoes: [
        { nome: 'Salada mediterrânea com grão-de-bico', receitaId: 90, beneficio: 'Alternativa com leguminosa' },
        { nome: 'Salada de quinoa com legumes assados', receitaId: 5, beneficio: 'Cereal e vegetais variados' },
        { nome: 'Sopa de lentilha com cúrcuma', receitaId: 8, beneficio: 'Leguminosa numa preparação quente' }
      ] },
      lanche: { principal: 'Fruta da estação com linhaça moída', substituicoes: [
        { nome: 'Iogurte natural com fruta', receitaId: 86, beneficio: 'Opção com iogurte, se tolerado' },
        { nome: 'Maçã com algumas nozes', beneficio: 'Fruta e oleaginosas' },
        { nome: 'Homus com pepino', receitaId: 71, beneficio: 'Grão-de-bico e hortícola' }
      ] },
      jantar: { principal: 'Sopa de legumes', receitaId: 40, substituicoes: [
        { nome: 'Sopa de legumes com frango', receitaId: 84, beneficio: 'Inclui uma fonte de proteína' },
        { nome: 'Sopa de lentilha com cúrcuma', receitaId: 8, beneficio: 'Leguminosa em preparação quente' },
        { nome: 'Legumes assados com ervas', receitaId: 94, beneficio: 'Variedade de hortícolas' }
      ] }
    }
  },
  6: {
    titulo: 'Dia 6 - Variar as leguminosas',
    foco: 'Escolha feijão, lentilha ou grão-de-bico conforme a preferência; porções menores podem ser mais confortáveis.',
    refeicoes: {
      manha: { principal: 'Água ou chá sem açúcar', substituicoes: [
        { nome: 'Água com limão', beneficio: 'Variação de sabor' },
        { nome: 'Infusão de camomila', beneficio: 'Bebida sem açúcar, se preferir' },
        { nome: 'Água simples', beneficio: 'Opção de hidratação' }
      ] },
      cafe: { principal: 'Vitamina tropical mix', receitaId: 51, substituicoes: [
        { nome: 'Iogurte grego com granola caseira', receitaId: 89, beneficio: 'Inclui cereal; confira os ingredientes' },
        { nome: 'Iogurte natural com chia', receitaId: 86, beneficio: 'Opção com sementes e iogurte' },
        { nome: 'Panqueca de banana fit', receitaId: 75, beneficio: 'Fruta noutra preparação' }
      ] },
      almoco: { principal: 'Poke bowl caseiro', receitaId: 92, substituicoes: [
        { nome: 'Salada de quinoa com legumes assados', receitaId: 5, beneficio: 'Cereal e hortícolas' },
        { nome: 'Salada mediterrânea com grão-de-bico', receitaId: 90, beneficio: 'Leguminosa e vegetais' },
        { nome: 'Sopa de legumes com frango', receitaId: 84, beneficio: 'Alternativa quente com proteína' }
      ] },
      lanche: { principal: 'Cenoura com homus', receitaId: 71, substituicoes: [
        { nome: 'Pepino com homus', receitaId: 71, beneficio: 'Hortícola e grão-de-bico' },
        { nome: 'Pera e algumas amêndoas', beneficio: 'Fruta e oleaginosas' },
        { nome: 'Banana com aveia', receitaId: 85, beneficio: 'Fruta e cereal' }
      ] },
      jantar: { principal: 'Frango ao curry com couve-flor', receitaId: 4, substituicoes: [
        { nome: 'Salada de grão-de-bico morna', receitaId: 93, beneficio: 'Alternativa com leguminosa' },
        { nome: 'Sopa de lentilha com cúrcuma', receitaId: 8, beneficio: 'Leguminosa numa refeição quente' },
        { nome: 'Legumes assados com ervas e ovos', receitaId: 94, beneficio: 'Hortícolas com uma fonte de proteína à parte' }
      ] }
    }
  },
  7: {
    titulo: 'Dia 7 - Fechar a semana com flexibilidade',
    foco: 'Observe quais escolhas foram confortáveis e pense numa forma realista de manter variedade na próxima semana.',
    refeicoes: {
      manha: { principal: 'Água ou bebida habitual sem açúcar', substituicoes: [
        { nome: 'Água com fruta', beneficio: 'Variação de sabor' },
        { nome: 'Chá de hortelã', beneficio: 'Infusão aromática' },
        { nome: 'Água simples', beneficio: 'Uma opção prática' }
      ] },
      cafe: { principal: 'Ovos de hotel com fruta', receitaId: 57, substituicoes: [
        { nome: 'Iogurte natural com chia', receitaId: 86, beneficio: 'Opção com fibras e iogurte, se tolerado' },
        { nome: 'Vitamina de banana com aveia', receitaId: 85, beneficio: 'Fruta e cereal' },
        { nome: 'Iogurte grego com granola caseira', receitaId: 89, beneficio: 'Confira os ingredientes da granola' }
      ] },
      almoco: { principal: 'Legumes assados com ervas', receitaId: 94, substituicoes: [
        { nome: 'Salada mediterrânea com grão-de-bico', receitaId: 90, beneficio: 'Alternativa com leguminosa' },
        { nome: 'Poke bowl caseiro', receitaId: 92, beneficio: 'Cereal, vegetais e proteína conforme a receita' },
        { nome: 'Salada de quinoa com legumes assados', receitaId: 5, beneficio: 'Cereal e hortícolas variados' }
      ] },
      lanche: { principal: 'Fruta da estação e algumas castanhas', substituicoes: [
        { nome: 'Maçã com iogurte natural', receitaId: 86, beneficio: 'Fruta acompanhada de iogurte, se tolerado' },
        { nome: 'Kiwi com sementes', beneficio: 'Fruta e sementes, conforme a tolerância' },
        { nome: 'Pepino com homus', receitaId: 71, beneficio: 'Hortícola e grão-de-bico' }
      ] },
      jantar: { principal: 'Salada de grão-de-bico morna', receitaId: 93, substituicoes: [
        { nome: 'Sopa de legumes com frango', receitaId: 84, beneficio: 'Hortícolas e uma fonte de proteína' },
        { nome: 'Sopa cremosa de abóbora com gengibre', receitaId: 38, beneficio: 'Preparação quente com hortícolas' },
        { nome: 'Salada mediterrânea com grão-de-bico', receitaId: 90, beneficio: 'Leguminosa e vegetais' }
      ] }
    }
  }
};

export const COMPRAS_SEMANA_2 = [
  { id: 'frutas-horticolas', titulo: 'FRUTAS E HORTÍCOLAS', emoji: '🥬', itens: ['Banana', 'Maçã', 'Pera', 'Kiwi', 'Mamão', 'Frutas vermelhas ou da estação', 'Folhas verdes', 'Pepino', 'Cenoura', 'Abóbora', 'Abobrinha', 'Couve-flor', 'Tomate', 'Cebola', 'Alho', 'Limão', 'Hortelã', 'Gengibre'] },
  { id: 'leguminosas-cereais', titulo: 'LEGUMINOSAS, CEREAIS E SEMENTES', emoji: '🌾', itens: ['Grão-de-bico', 'Lentilha', 'Feijão à escolha', 'Aveia', 'Quinoa', 'Arroz integral', 'Granola com pouco açúcar ou aveia', 'Chia', 'Linhaça moída', 'Castanhas ou amêndoas'] },
  { id: 'proteinas-fermentados', titulo: 'PROTEÍNAS E OPÇÕES FERMENTADAS', emoji: '🥚', itens: ['Ovos', 'Frango', 'Peixe à escolha', 'Iogurte natural sem açúcar (opcional, se tolerado)', 'Tofu (opcional)'] },
  { id: 'despensa', titulo: 'TEMPEROS E DESPENSA', emoji: '🌿', itens: ['Azeite', 'Cúrcuma', 'Canela', 'Ervas frescas ou secas', 'Caldo ou tempero com teor de sal adequado à sua necessidade'] }
];
