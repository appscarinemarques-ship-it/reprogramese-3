// ============== MOTOR DE PERSONALIZAÇÃO ==============
// Lógica centralizada para cálculos nutricionais e recomendações

// Calcular TMB (Taxa Metabólica Basal) - Fórmula Mifflin-St Jeor
export const calcularTMB = (peso, altura, idade, sexo = 'feminino') => {
  if (sexo === 'masculino') {
    return Math.round(10 * peso + 6.25 * altura - 5 * idade + 5);
  }
  return Math.round(10 * peso + 6.25 * altura - 5 * idade - 161);
};

// Multiplicadores de atividade
const MULTIPLICADORES_ATIVIDADE = {
  sedentario: 1.2,
  leve: 1.375,
  moderado: 1.55,
  ativo: 1.725,
  muito_ativo: 1.9
};

// Calcular calorias diárias baseado no objetivo
export const calcularCaloriasDiarias = (perfil) => {
  if (!perfil || !perfil.weight || !perfil.height || !perfil.age) {
    return null;
  }

  const { weight, height, age, activityLevel = 'leve', goal } = perfil;
  
  const tmb = calcularTMB(weight, height, age, 'feminino');
  const multiplicador = MULTIPLICADORES_ATIVIDADE[activityLevel] || 1.375;
  const tdee = Math.round(tmb * multiplicador); // Total Daily Energy Expenditure

  // Ajustar baseado no objetivo
  let caloriasDiarias = tdee;
  
  switch (goal) {
    case 'lose':
      // Déficit de 15-20% para perda sustentável
      caloriasDiarias = Math.round(tdee * 0.82);
      break;
    case 'maintain':
      caloriasDiarias = tdee;
      break;
    case 'gain':
      // Superávit de 10-15%
      caloriasDiarias = Math.round(tdee * 1.12);
      break;
    default:
      caloriasDiarias = tdee;
  }

  // Mínimo seguro para mulheres
  return Math.max(caloriasDiarias, 1200);
};

// Calcular proteína diária (1.6 a 2.2g/kg baseado no objetivo)
export const calcularProteinaDiaria = (peso, objetivo) => {
  if (!peso) return null;

  let gramas_por_kg = 1.6; // Padrão

  switch (objetivo) {
    case 'lose':
      // Preservar massa magra durante déficit
      gramas_por_kg = 2.0;
      break;
    case 'maintain':
      gramas_por_kg = 1.6;
      break;
    case 'gain':
      // Construir massa magra
      gramas_por_kg = 2.2;
      break;
    default:
      gramas_por_kg = 1.8;
  }

  return Math.round(peso * gramas_por_kg);
};

// Calcular macros completos
export const calcularMacros = (calorias, proteina) => {
  if (!calorias || !proteina) return null;

  // Proteína já calculada
  const caloriasProteina = proteina * 4;
  
  // Gordura: 25-30% das calorias
  const caloriasGordura = Math.round(calorias * 0.28);
  const gordura = Math.round(caloriasGordura / 9);
  
  // Carboidratos: restante
  const caloriasCarboidratos = calorias - caloriasProteina - caloriasGordura;
  const carboidratos = Math.round(caloriasCarboidratos / 4);

  return {
    proteina,
    carboidratos: Math.max(carboidratos, 50), // Mínimo 50g
    gordura: Math.max(gordura, 30) // Mínimo 30g
  };
};

// Mapear objetivo metabólico para goals das receitas
export const mapearObjetivoParaGoals = (objetivoMetabolico) => {
  const mapeamento = {
    'lose': ['inflamação', 'abdômen', 'energia'],
    'maintain': ['energia', 'sono', 'inflamação'],
    'gain': ['energia', 'abdômen'],
    'desinflamar': ['inflamação'],
    'acelerar': ['abdômen', 'energia'],
    'reequilibrar': ['inflamação', 'sono'],
    'sustentar': ['energia', 'sono'],
    'mais-energia': ['energia'],
    'melhor-sono': ['sono']
  };
  
  return mapeamento[objetivoMetabolico] || [];
};

// Filtrar receitas por objetivo
export const filtrarReceitasPorObjetivo = (receitas, objetivoMetabolico) => {
  if (!objetivoMetabolico || objetivoMetabolico === 'all') {
    return receitas;
  }

  const goalsCompativeis = mapearObjetivoParaGoals(objetivoMetabolico);
  
  if (goalsCompativeis.length === 0) {
    return receitas;
  }

  return receitas.filter(receita => {
    if (!receita.goals) return false;
    return receita.goals.some(goal => goalsCompativeis.includes(goal));
  });
};

// Priorizar receitas favoritas
export const priorizarFavoritas = (receitas, favoritos = []) => {
  if (!favoritos || favoritos.length === 0) return receitas;

  const favoritasSet = new Set(favoritos);
  
  return [...receitas].sort((a, b) => {
    const aFavorita = favoritasSet.has(a.id);
    const bFavorita = favoritasSet.has(b.id);
    
    if (aFavorita && !bFavorita) return -1;
    if (!aFavorita && bFavorita) return 1;
    return 0;
  });
};

// Calcular totais do dia
export const calcularTotaisDia = (refeicoesDia, receitas) => {
  let totalCalorias = 0;
  let totalProteina = 0;
  let totalCarboidratos = 0;
  let totalGordura = 0;

  Object.values(refeicoesDia).forEach(receitaId => {
    if (!receitaId) return;
    
    const receita = receitas.find(r => r.id === receitaId);
    if (receita) {
      totalCalorias += receita.calories || 0;
      // Estimar macros se não disponíveis
      if (receita.protein) {
        totalProteina += receita.protein;
      } else if (receita.calories) {
        // Estimativa: ~25% das calorias de proteína
        totalProteina += Math.round((receita.calories * 0.25) / 4);
      }
    }
  });

  return {
    calorias: totalCalorias,
    proteina: totalProteina,
    carboidratos: totalCarboidratos,
    gordura: totalGordura
  };
};

// Verificar status das metas
export const verificarStatusMetas = (totais, metas) => {
  const status = {
    calorias: 'ok',
    proteina: 'ok'
  };

  if (metas.calorias) {
    if (totais.calorias > metas.calorias * 1.1) {
      status.calorias = 'acima';
    } else if (totais.calorias < metas.calorias * 0.8) {
      status.calorias = 'abaixo';
    }
  }

  if (metas.proteina) {
    if (totais.proteina >= metas.proteina) {
      status.proteina = 'atingida';
    } else if (totais.proteina >= metas.proteina * 0.8) {
      status.proteina = 'quase';
    } else {
      status.proteina = 'abaixo';
    }
  }

  return status;
};

// Sugerir receitas para refeição baseado no objetivo
export const sugerirReceitasParaRefeicao = (refeicao, objetivo, receitas, favoritos = []) => {
  // Filtrar por objetivo
  let receitasFiltradas = filtrarReceitasPorObjetivo(receitas, objetivo);
  
  // Filtrar por tipo de refeição
  const categoriasPorRefeicao = {
    cafe: ['lanche', 'lanches', 'bebidas'],
    almoco: ['refeições', 'saladas', 'sopas', 'sopa'],
    lanche: ['lanche', 'lanches', 'doce', 'bebidas'],
    jantar: ['refeições', 'saladas', 'sopas', 'sopa']
  };

  const categoriasRefeicao = categoriasPorRefeicao[refeicao] || [];
  
  if (categoriasRefeicao.length > 0) {
    receitasFiltradas = receitasFiltradas.filter(r => 
      r.categories && r.categories.some(cat => categoriasRefeicao.includes(cat))
    );
  }

  // Priorizar favoritas
  return priorizarFavoritas(receitasFiltradas, favoritos);
};

// Gerar plano automático baseado no perfil
export const gerarPlanoAutomatico = (perfil, receitas, favoritos = []) => {
  if (!perfil || !perfil.goal) {
    return null;
  }

  const plano = {};
  const diasSemana = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'];
  const refeicoes = ['cafe', 'almoco', 'lanche', 'jantar'];

  diasSemana.forEach(dia => {
    plano[dia] = {};
    refeicoes.forEach(refeicao => {
      const sugestoes = sugerirReceitasParaRefeicao(refeicao, perfil.goal, receitas, favoritos);
      // Pegar uma receita aleatória das sugestões para variar
      if (sugestoes.length > 0) {
        const indice = Math.floor(Math.random() * Math.min(sugestoes.length, 5));
        plano[dia][refeicao] = sugestoes[indice]?.id || null;
      } else {
        plano[dia][refeicao] = null;
      }
    });
  });

  return plano;
};

// Aplicar recomendações da jornada às receitas
export const aplicarRecomendacoesJornada = (receitas, recomendacoes) => {
  if (!recomendacoes || !recomendacoes.goals_prioritarios || recomendacoes.goals_prioritarios.length === 0) {
    return receitas;
  }

  const goalsPrioritarios = recomendacoes.goals_prioritarios;
  
  // Ordenar receitas priorizando os goals recomendados
  return [...receitas].sort((a, b) => {
    const aMatch = a.goals ? a.goals.some(g => goalsPrioritarios.includes(g)) : false;
    const bMatch = b.goals ? b.goals.some(g => goalsPrioritarios.includes(g)) : false;
    
    if (aMatch && !bMatch) return -1;
    if (!aMatch && bMatch) return 1;
    return 0;
  });
};

// Buscar recomendações da API de jornada
export const buscarRecomendacoesJornada = async (userId, apiUrl) => {
  try {
    const response = await fetch(`${apiUrl}/api/jornada/recomendacoes/${userId}`);
    if (response.ok) {
      return await response.json();
    }
    return null;
  } catch (error) {
    console.error('Erro ao buscar recomendações:', error);
    return null;
  }
};

export default {
  calcularTMB,
  calcularCaloriasDiarias,
  calcularProteinaDiaria,
  calcularMacros,
  mapearObjetivoParaGoals,
  filtrarReceitasPorObjetivo,
  priorizarFavoritas,
  calcularTotaisDia,
  verificarStatusMetas,
  sugerirReceitasParaRefeicao,
  gerarPlanoAutomatico,
  aplicarRecomendacoesJornada,
  buscarRecomendacoesJornada
};
