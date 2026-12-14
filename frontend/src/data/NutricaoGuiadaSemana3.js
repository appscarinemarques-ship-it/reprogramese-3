// Semana 3 dentro da Fase 1 — Desinflamar.
// Foco: estresse, regulação e rotinas alimentares possíveis.
// As sugestões são flexíveis e não prometem efeitos sobre o peso ou sobre o estresse.
export const PLANO_SEMANA_3 = {
  1: {
    titulo: 'Dia 1 - Começar com uma pausa',
    foco: 'Observe o ritmo do dia e escolha refeições simples, sem transformar a alimentação numa tarefa perfeita.',
    refeicoes: {
      manha: { principal: 'Água ou infusão sem açúcar', substituicoes: [
        { nome: 'Água com rodelas de limão', beneficio: 'Variação simples de sabor' },
        { nome: 'Chá de camomila', beneficio: 'Infusão para começar o dia, se gostar' },
        { nome: 'Água simples', beneficio: 'Opção prática conforme a sede' }
      ] },
      cafe: { principal: 'Omelete de espinafre com queijo', receitaId: 1, substituicoes: [
        { nome: 'Omelete de legumes rápida', receitaId: 56, beneficio: 'Preparação simples com ovos e legumes' },
        { nome: 'Pão de minuto com ovo', receitaId: 106, beneficio: 'Alternativa rápida e familiar' },
        { nome: 'Iogurte natural com fruta e aveia', receitaId: 86, beneficio: 'Opção fria para dias com menos tempo' }
      ] },
      almoco: { principal: 'Salmão grelhado com legumes', receitaId: 2, substituicoes: [
        { nome: 'Wrap de alface com frango', receitaId: 10, beneficio: 'Refeição prática com proteína' },
        { nome: 'Salada de quinoa com legumes assados', receitaId: 5, beneficio: 'Opção sem peixe com cereal e vegetais' },
        { nome: 'Omelete de legumes com salada', receitaId: 56, beneficio: 'Alternativa simples e adaptável' }
      ] },
      lanche: { principal: 'Fruta e algumas castanhas', substituicoes: [
        { nome: 'Pudim de chia com frutas vermelhas', receitaId: 11, beneficio: 'Lanche preparado com antecedência' },
        { nome: 'Banana com aveia', receitaId: 85, beneficio: 'Combinação prática' },
        { nome: 'Iogurte natural com fruta', receitaId: 86, beneficio: 'Opção conforme a tolerância' }
      ] },
      jantar: { principal: 'Sopa de lentilha com cúrcuma', receitaId: 8, substituicoes: [
        { nome: 'Sopa de legumes com frango', receitaId: 84, beneficio: 'Refeição quente e simples' },
        { nome: 'Salada de quinoa com legumes assados', receitaId: 5, beneficio: 'Alternativa com cereal e vegetais' },
        { nome: 'Omelete de espinafre com queijo', receitaId: 1, beneficio: 'Preparação rápida para o fim do dia' }
      ] }
    }
  },
  2: {
    titulo: 'Dia 2 - Facilitar as escolhas',
    foco: 'Deixe uma opção simples preparada e reduza decisões quando o dia estiver mais exigente.',
    refeicoes: {
      manha: { principal: 'Água ao acordar', substituicoes: [
        { nome: 'Água com hortelã', beneficio: 'Variação de sabor' },
        { nome: 'Chá de erva-cidreira', beneficio: 'Infusão aromática, se preferir' },
        { nome: 'Água simples ao longo da manhã', beneficio: 'Escolha flexível' }
      ] },
      cafe: { principal: 'Pudim de chia com frutas vermelhas', receitaId: 11, substituicoes: [
        { nome: 'Omelete de espinafre com queijo', receitaId: 1, beneficio: 'Alternativa salgada' },
        { nome: 'Vitamina de banana com aveia', receitaId: 85, beneficio: 'Opção rápida' },
        { nome: 'Iogurte grego com granola caseira', receitaId: 89, beneficio: 'Use a granola que já conhece' }
      ] },
      almoco: { principal: 'Salada de quinoa com legumes assados', receitaId: 5, substituicoes: [
        { nome: 'Salmão grelhado com legumes', receitaId: 2, beneficio: 'Alternativa com peixe' },
        { nome: 'Sopa de lentilha com cúrcuma', receitaId: 8, beneficio: 'Refeição quente' },
        { nome: 'Wrap de alface com frango', receitaId: 10, beneficio: 'Opção para preparar antes' }
      ] },
      lanche: { principal: 'Chá calmante e uma fruta', receitaId: 6, substituicoes: [
        { nome: 'Maçã com algumas nozes', beneficio: 'Fruta e oleaginosas' },
        { nome: 'Cenoura com homus', receitaId: 71, beneficio: 'Hortícola e grão-de-bico' },
        { nome: 'Pudim de chia com fruta', receitaId: 11, beneficio: 'Opção preparada' }
      ] },
      jantar: { principal: 'Frango ao curry com couve-flor', receitaId: 4, substituicoes: [
        { nome: 'Sopa de legumes com frango', receitaId: 84, beneficio: 'Alternativa quente' },
        { nome: 'Salada de grão-de-bico morna', receitaId: 93, beneficio: 'Opção com leguminosa' },
        { nome: 'Omelete de legumes rápida', receitaId: 56, beneficio: 'Preparação curta' }
      ] }
    }
  },
  3: {
    titulo: 'Dia 3 - Criar um ritmo possível',
    foco: 'Escolha horários aproximados para as refeições, mantendo espaço para adaptar o plano à sua realidade.',
    refeicoes: {
      manha: { principal: 'Água ou chá sem açúcar', substituicoes: [
        { nome: 'Água com rodelas de pepino', beneficio: 'Variação de sabor' },
        { nome: 'Chá de hortelã', beneficio: 'Infusão aromática' },
        { nome: 'Água simples', beneficio: 'Opção prática' }
      ] },
      cafe: { principal: 'Vitamina de banana com aveia', receitaId: 85, substituicoes: [
        { nome: 'Omelete de legumes rápida', receitaId: 56, beneficio: 'Alternativa salgada' },
        { nome: 'Iogurte natural com chia', receitaId: 86, beneficio: 'Opção simples' },
        { nome: 'Pão de minuto com ovo', receitaId: 106, beneficio: 'Preparação rápida' }
      ] },
      almoco: { principal: 'Wrap de alface com frango', receitaId: 10, substituicoes: [
        { nome: 'Salada de quinoa com legumes assados', receitaId: 5, beneficio: 'Cereal e hortícolas' },
        { nome: 'Salmão grelhado com legumes', receitaId: 2, beneficio: 'Alternativa com peixe' },
        { nome: 'Sopa de lentilha com cúrcuma', receitaId: 8, beneficio: 'Refeição de colher' }
      ] },
      lanche: { principal: 'Iogurte natural com fruta', receitaId: 86, substituicoes: [
        { nome: 'Fruta e castanhas', beneficio: 'Opção sem preparação' },
        { nome: 'Chá calmante para dormir', receitaId: 6, beneficio: 'Infusão para acompanhar o lanche' },
        { nome: 'Banana com aveia', receitaId: 85, beneficio: 'Combinação simples' }
      ] },
      jantar: { principal: 'Sopa de legumes com frango', receitaId: 84, substituicoes: [
        { nome: 'Sopa de lentilha com cúrcuma', receitaId: 8, beneficio: 'Alternativa com leguminosa' },
        { nome: 'Omelete de espinafre com queijo', receitaId: 1, beneficio: 'Refeição rápida' },
        { nome: 'Legumes assados com ervas', receitaId: 94, beneficio: 'Opção sem carne' }
      ] }
    }
  },
  4: {
    titulo: 'Dia 4 - Comer com presença',
    foco: 'Faça uma refeição sem ecrãs quando for possível e observe o ritmo, o sabor e a saciedade.',
    refeicoes: {
      manha: { principal: 'Água ou infusão sem açúcar', substituicoes: [
        { nome: 'Água com limão', beneficio: 'Variação simples' },
        { nome: 'Chá de camomila', beneficio: 'Infusão aromática' },
        { nome: 'Água simples', beneficio: 'Opção flexível' }
      ] },
      cafe: { principal: 'Ovos mexidos com espinafre', receitaId: 72, substituicoes: [
        { nome: 'Omelete de espinafre com queijo', receitaId: 1, beneficio: 'Preparação semelhante' },
        { nome: 'Iogurte com fruta e aveia', receitaId: 86, beneficio: 'Alternativa fria' },
        { nome: 'Pão de minuto com ovo', receitaId: 106, beneficio: 'Opção rápida' }
      ] },
      almoco: { principal: 'Salmão grelhado com legumes', receitaId: 2, substituicoes: [
        { nome: 'Frango ao curry com couve-flor', receitaId: 4, beneficio: 'Alternativa com frango' },
        { nome: 'Salada de quinoa com legumes assados', receitaId: 5, beneficio: 'Opção sem peixe' },
        { nome: 'Wrap de alface com frango', receitaId: 10, beneficio: 'Refeição prática' }
      ] },
      lanche: { principal: 'Pudim de chia com frutas vermelhas', receitaId: 11, substituicoes: [
        { nome: 'Fruta da estação', beneficio: 'Escolha simples' },
        { nome: 'Iogurte natural com fruta', receitaId: 86, beneficio: 'Opção conforme a tolerância' },
        { nome: 'Chá de hortelã e castanhas', beneficio: 'Lanche leve e flexível' }
      ] },
      jantar: { principal: 'Sopa cremosa de abóbora com gengibre', receitaId: 38, substituicoes: [
        { nome: 'Sopa de legumes com frango', receitaId: 84, beneficio: 'Opção quente com proteína' },
        { nome: 'Omelete de legumes rápida', receitaId: 56, beneficio: 'Preparação simples' },
        { nome: 'Sopa de lentilha com cúrcuma', receitaId: 8, beneficio: 'Alternativa com leguminosa' }
      ] }
    }
  },
  5: {
    titulo: 'Dia 5 - Preparar para dias exigentes',
    foco: 'Separe uma base de refeição ou um lanche para ter uma alternativa disponível quando faltar tempo.',
    refeicoes: {
      manha: { principal: 'Água ou chá sem açúcar', substituicoes: [
        { nome: 'Água com hortelã', beneficio: 'Variação de sabor' },
        { nome: 'Chá de erva-cidreira', beneficio: 'Infusão opcional' },
        { nome: 'Água simples', beneficio: 'Opção prática' }
      ] },
      cafe: { principal: 'Omelete de legumes rápida', receitaId: 56, substituicoes: [
        { nome: 'Omelete de espinafre com queijo', receitaId: 1, beneficio: 'Alternativa com espinafre' },
        { nome: 'Pudim de chia com frutas vermelhas', receitaId: 11, beneficio: 'Opção preparada na véspera' },
        { nome: 'Vitamina de banana com aveia', receitaId: 85, beneficio: 'Preparação rápida' }
      ] },
      almoco: { principal: 'Frango ao curry com couve-flor', receitaId: 4, substituicoes: [
        { nome: 'Salmão grelhado com legumes', receitaId: 2, beneficio: 'Alternativa com peixe' },
        { nome: 'Wrap de alface com frango', receitaId: 10, beneficio: 'Opção prática' },
        { nome: 'Salada de quinoa com legumes assados', receitaId: 5, beneficio: 'Opção sem carne' }
      ] },
      lanche: { principal: 'Chá calmante e fruta', receitaId: 6, substituicoes: [
        { nome: 'Maçã com nozes', beneficio: 'Fruta e oleaginosas' },
        { nome: 'Banana com aveia', receitaId: 85, beneficio: 'Lanche simples' },
        { nome: 'Iogurte natural com fruta', receitaId: 86, beneficio: 'Opção conforme a tolerância' }
      ] },
      jantar: { principal: 'Sopa de lentilha com cúrcuma', receitaId: 8, substituicoes: [
        { nome: 'Sopa de legumes com frango', receitaId: 84, beneficio: 'Alternativa quente' },
        { nome: 'Sopa cremosa de abóbora com gengibre', receitaId: 38, beneficio: 'Opção de legumes' },
        { nome: 'Omelete de legumes rápida', receitaId: 56, beneficio: 'Preparação curta' }
      ] }
    }
  },
  6: {
    titulo: 'Dia 6 - Dar espaço à flexibilidade',
    foco: 'Se o dia mudar, adapte a refeição sem compensações. Retomar a próxima escolha também faz parte do plano.',
    refeicoes: {
      manha: { principal: 'Água ou bebida habitual sem açúcar', substituicoes: [
        { nome: 'Água com fruta', beneficio: 'Variação de sabor' },
        { nome: 'Chá de camomila', beneficio: 'Infusão opcional' },
        { nome: 'Água simples', beneficio: 'Escolha prática' }
      ] },
      cafe: { principal: 'Pão de minuto com ovo', receitaId: 106, substituicoes: [
        { nome: 'Omelete de espinafre com queijo', receitaId: 1, beneficio: 'Alternativa salgada' },
        { nome: 'Iogurte com fruta e aveia', receitaId: 86, beneficio: 'Opção sem pão' },
        { nome: 'Pudim de chia com frutas vermelhas', receitaId: 11, beneficio: 'Preparação antecipada' }
      ] },
      almoco: { principal: 'Salada de quinoa com legumes assados', receitaId: 5, substituicoes: [
        { nome: 'Frango ao curry com couve-flor', receitaId: 4, beneficio: 'Alternativa quente' },
        { nome: 'Wrap de alface com frango', receitaId: 10, beneficio: 'Opção portátil' },
        { nome: 'Salmão grelhado com legumes', receitaId: 2, beneficio: 'Alternativa com peixe' }
      ] },
      lanche: { principal: 'Fruta e castanhas', substituicoes: [
        { nome: 'Chá calmante', receitaId: 6, beneficio: 'Infusão para acompanhar' },
        { nome: 'Cenoura com homus', receitaId: 71, beneficio: 'Hortícola e leguminosa' },
        { nome: 'Iogurte natural com fruta', receitaId: 86, beneficio: 'Opção conforme a tolerância' }
      ] },
      jantar: { principal: 'Omelete de espinafre com queijo', receitaId: 1, substituicoes: [
        { nome: 'Sopa de legumes com frango', receitaId: 84, beneficio: 'Refeição quente' },
        { nome: 'Sopa de lentilha com cúrcuma', receitaId: 8, beneficio: 'Alternativa com leguminosa' },
        { nome: 'Legumes assados com ervas', receitaId: 94, beneficio: 'Opção sem omelete' }
      ] }
    }
  },
  7: {
    titulo: 'Dia 7 - Rever sem julgamento',
    foco: 'Observe o que foi fácil, difícil ou agradável e escolha um pequeno ajuste realista para a próxima semana.',
    refeicoes: {
      manha: { principal: 'Água ou infusão sem açúcar', substituicoes: [
        { nome: 'Água com rodelas de limão', beneficio: 'Variação simples' },
        { nome: 'Chá de hortelã', beneficio: 'Infusão aromática' },
        { nome: 'Água simples', beneficio: 'Opção flexível' }
      ] },
      cafe: { principal: 'Iogurte natural com fruta e aveia', receitaId: 86, substituicoes: [
        { nome: 'Omelete de legumes rápida', receitaId: 56, beneficio: 'Alternativa salgada' },
        { nome: 'Vitamina de banana com aveia', receitaId: 85, beneficio: 'Opção rápida' },
        { nome: 'Pão de minuto com ovo', receitaId: 106, beneficio: 'Preparação simples' }
      ] },
      almoco: { principal: 'Salmão grelhado com legumes', receitaId: 2, substituicoes: [
        { nome: 'Salada de quinoa com legumes assados', receitaId: 5, beneficio: 'Opção sem peixe' },
        { nome: 'Frango ao curry com couve-flor', receitaId: 4, beneficio: 'Alternativa com frango' },
        { nome: 'Wrap de alface com frango', receitaId: 10, beneficio: 'Refeição prática' }
      ] },
      lanche: { principal: 'Chá calmante e uma fruta', receitaId: 6, substituicoes: [
        { nome: 'Fruta e castanhas', beneficio: 'Lanche sem preparação' },
        { nome: 'Pudim de chia com frutas vermelhas', receitaId: 11, beneficio: 'Opção preparada' },
        { nome: 'Iogurte natural com fruta', receitaId: 86, beneficio: 'Opção conforme a tolerância' }
      ] },
      jantar: { principal: 'Sopa de legumes com frango', receitaId: 84, substituicoes: [
        { nome: 'Sopa cremosa de abóbora com gengibre', receitaId: 38, beneficio: 'Alternativa de legumes' },
        { nome: 'Omelete de espinafre com queijo', receitaId: 1, beneficio: 'Preparação rápida' },
        { nome: 'Sopa de lentilha com cúrcuma', receitaId: 8, beneficio: 'Opção com leguminosa' }
      ] }
    }
  }
};

export const COMPRAS_SEMANA_3 = [
  { id: 'frutas-horticolas', titulo: 'FRUTAS E HORTÍCOLAS', emoji: '🥬', itens: ['Banana', 'Maçã', 'Pera ou fruta da estação', 'Frutas vermelhas', 'Folhas verdes', 'Espinafre', 'Pepino', 'Cenoura', 'Abóbora', 'Abobrinha', 'Couve-flor', 'Brócolos', 'Limão', 'Hortelã', 'Gengibre', 'Alho', 'Cebola'] },
  { id: 'proteinas', titulo: 'PROTEÍNAS E OPÇÕES BASE', emoji: '🥚', itens: ['Ovos', 'Frango', 'Salmão ou outro peixe', 'Iogurte natural sem açúcar (opcional, se tolerado)', 'Queijo branco'] },
  { id: 'cereais-leguminosas', titulo: 'CEREAIS, LEGUMINOSAS E SEMENTES', emoji: '🌾', itens: ['Aveia', 'Quinoa', 'Lentilha', 'Grão-de-bico', 'Chia', 'Castanhas ou nozes', 'Pão ou farinha para a preparação escolhida'] },
  { id: 'despensa', titulo: 'INFUSÕES E DESPENSA', emoji: '🌿', itens: ['Camomila', 'Hortelã', 'Erva-cidreira', 'Azeite', 'Cúrcuma', 'Caril', 'Ervas frescas ou secas', 'Caldo ou tempero com teor de sal adequado à sua necessidade'] }
];
