import { accountStorage } from '@/utils/accountStorage';
// Hook para gerenciar estado global da gamificação
// Conecta ações reais do app com o sistema de pontos

import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'serena_gamification';

// Estrutura inicial de dados
const getInitialState = () => ({
  points: 0,
  streak: 0,
  lastActiveDate: null,
  level: 'Bronze',
  
  // Rituais completados hoje
  todayRituals: {
    morningRitual: false,
    logWeight: false,
    logSymptoms: false,
    useNutriScan: false,
    eveningRitual: false,
  },
  
  // Contadores totais
  totalStats: {
    nutriscanUses: 0,
    symptomsLogged: 0,
    weightsLogged: 0,
    checkIns: 0,
    daysActive: 0,
  },
  
  // Conquistas desbloqueadas
  unlockedAchievements: [],
  
  // Desafio semanal
  weeklyChallenge: {
    startDate: null,
    progress: 0,
    completed: false,
  },
  
  // Atividades recentes
  recentActivities: [],
});

// Níveis e pontos necessários
const LEVELS = [
  { name: 'Bronze', minPoints: 0, maxPoints: 500 },
  { name: 'Prata', minPoints: 500, maxPoints: 1500 },
  { name: 'Ouro', minPoints: 1500, maxPoints: 3000 },
  { name: 'Platina', minPoints: 3000, maxPoints: 5000 },
  { name: 'Diamante', minPoints: 5000, maxPoints: 999999 },
];

// Pontos por ação
const POINTS_CONFIG = {
  morningRitual: 10,
  logWeight: 5,
  logSymptoms: 5,
  useNutriScan: 15,
  eveningRitual: 10,
  dailyCheckIn: 5,
  weeklyChallenge: 100,
  achievementCommon: 25,
  achievementRare: 50,
  achievementEpic: 100,
  achievementLegendary: 200,
};

// Conquistas disponíveis
const ACHIEVEMENTS = [
  {
    id: 'first-week',
    title: 'Primeira Semana',
    description: 'Complete 7 dias consecutivos',
    icon: 'calendar-check',
    rarity: 'common',
    condition: (stats) => stats.streak >= 7,
  },
  {
    id: 'nutri-master',
    title: 'Mestre Nutri',
    description: 'Use o NutriScan 30 vezes',
    icon: 'utensils',
    rarity: 'rare',
    condition: (stats) => stats.totalStats.nutriscanUses >= 30,
    progress: (stats) => ({ current: stats.totalStats.nutriscanUses, total: 30 }),
  },
  {
    id: 'symptom-tracker',
    title: 'Autoconhecimento',
    description: 'Registre sintomas 14 vezes',
    icon: 'heart',
    rarity: 'rare',
    condition: (stats) => stats.totalStats.symptomsLogged >= 14,
    progress: (stats) => ({ current: stats.totalStats.symptomsLogged, total: 14 }),
  },
  {
    id: 'transformation',
    title: 'Transformação Real',
    description: 'Alcance 1000 pontos',
    icon: 'trophy',
    rarity: 'legendary',
    condition: (stats) => stats.points >= 1000,
    progress: (stats) => ({ current: stats.points, total: 1000 }),
  },
  {
    id: 'consistency-queen',
    title: 'Rainha da Constância',
    description: 'Mantenha uma sequência de 14 dias',
    icon: 'award',
    rarity: 'epic',
    condition: (stats) => stats.streak >= 14,
    progress: (stats) => ({ current: stats.streak, total: 14 }),
  },
  {
    id: 'early-bird',
    title: 'Madrugadora',
    description: 'Complete o ritual matinal por 7 dias seguidos',
    icon: 'sunrise',
    rarity: 'rare',
    condition: (stats) => stats.totalStats.checkIns >= 7,
    progress: (stats) => ({ current: stats.totalStats.checkIns, total: 7 }),
  },
];

export const useGamification = () => {
  const [state, setState] = useState(() => {
    try {
      const saved = accountStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Reset diário dos rituais se for um novo dia
        const today = new Date().toDateString();
        if (parsed.lastActiveDate !== today) {
          parsed.todayRituals = getInitialState().todayRituals;
        }
        return { ...getInitialState(), ...parsed };
      }
    } catch (e) {
      console.error('Error loading gamification state:', e);
    }
    return getInitialState();
  });

  // Salvar no localStorage quando estado muda
  useEffect(() => {
    try {
      accountStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Error saving gamification state:', e);
    }
  }, [state]);

  // Calcular nível atual baseado nos pontos
  const getCurrentLevel = useCallback(() => {
    for (let i = LEVELS.length - 1; i >= 0; i--) {
      if (state.points >= LEVELS[i].minPoints) {
        return LEVELS[i];
      }
    }
    return LEVELS[0];
  }, [state.points]);

  // Adicionar pontos
  const addPoints = useCallback((points, reason) => {
    setState(prev => {
      const newPoints = prev.points + points;
      const newActivities = [
        {
          id: Date.now(),
          action: reason,
          points: points,
          timestamp: new Date().toLocaleString('pt-BR', { 
            day: '2-digit', 
            month: '2-digit',
            hour: '2-digit', 
            minute: '2-digit' 
          }),
        },
        ...prev.recentActivities.slice(0, 19), // Manter últimas 20
      ];
      
      return {
        ...prev,
        points: newPoints,
        recentActivities: newActivities,
        lastActiveDate: new Date().toDateString(),
      };
    });
  }, []);

  // Registrar uso do NutriScan
  const trackNutriScan = useCallback(() => {
    setState(prev => {
      // Verificar se já usou hoje
      if (prev.todayRituals.useNutriScan) {
        // Ainda conta para o total, mas não dá pontos novamente
        return {
          ...prev,
          totalStats: {
            ...prev.totalStats,
            nutriscanUses: prev.totalStats.nutriscanUses + 1,
          },
        };
      }
      
      return {
        ...prev,
        todayRituals: { ...prev.todayRituals, useNutriScan: true },
        totalStats: {
          ...prev.totalStats,
          nutriscanUses: prev.totalStats.nutriscanUses + 1,
        },
      };
    });
    
    // Dar pontos apenas se ainda não completou hoje
    if (!state.todayRituals.useNutriScan) {
      addPoints(POINTS_CONFIG.useNutriScan, 'Usou NutriScan');
    }
  }, [state.todayRituals.useNutriScan, addPoints]);

  // Registrar sintomas
  const trackSymptoms = useCallback(() => {
    setState(prev => {
      if (prev.todayRituals.logSymptoms) {
        return {
          ...prev,
          totalStats: {
            ...prev.totalStats,
            symptomsLogged: prev.totalStats.symptomsLogged + 1,
          },
        };
      }
      
      return {
        ...prev,
        todayRituals: { ...prev.todayRituals, logSymptoms: true },
        totalStats: {
          ...prev.totalStats,
          symptomsLogged: prev.totalStats.symptomsLogged + 1,
        },
      };
    });
    
    if (!state.todayRituals.logSymptoms) {
      addPoints(POINTS_CONFIG.logSymptoms, 'Registrou sintomas');
    }
  }, [state.todayRituals.logSymptoms, addPoints]);

  // Registrar peso
  const trackWeight = useCallback(() => {
    setState(prev => {
      if (prev.todayRituals.logWeight) {
        return {
          ...prev,
          totalStats: {
            ...prev.totalStats,
            weightsLogged: prev.totalStats.weightsLogged + 1,
          },
        };
      }
      
      return {
        ...prev,
        todayRituals: { ...prev.todayRituals, logWeight: true },
        totalStats: {
          ...prev.totalStats,
          weightsLogged: prev.totalStats.weightsLogged + 1,
        },
      };
    });
    
    if (!state.todayRituals.logWeight) {
      addPoints(POINTS_CONFIG.logWeight, 'Registrou peso');
    }
  }, [state.todayRituals.logWeight, addPoints]);

  // Completar ritual manualmente
  const completeRitual = useCallback((ritualId) => {
    const pointsMap = {
      morningRitual: POINTS_CONFIG.morningRitual,
      logWeight: POINTS_CONFIG.logWeight,
      logSymptoms: POINTS_CONFIG.logSymptoms,
      useNutriScan: POINTS_CONFIG.useNutriScan,
      eveningRitual: POINTS_CONFIG.eveningRitual,
    };
    
    const nameMap = {
      morningRitual: 'Ritual Matinal',
      logWeight: 'Registrar Peso',
      logSymptoms: 'Registrar Sintomas',
      useNutriScan: 'Usar NutriScan',
      eveningRitual: 'Ritual Noturno',
    };
    
    setState(prev => {
      if (prev.todayRituals[ritualId]) {
        // Toggle off
        return {
          ...prev,
          todayRituals: { ...prev.todayRituals, [ritualId]: false },
          points: Math.max(0, prev.points - pointsMap[ritualId]),
        };
      }
      
      return {
        ...prev,
        todayRituals: { ...prev.todayRituals, [ritualId]: true },
      };
    });
    
    if (!state.todayRituals[ritualId]) {
      addPoints(pointsMap[ritualId], `${nameMap[ritualId]} completado`);
    }
  }, [state.todayRituals, addPoints]);

  // Atualizar streak
  const updateStreak = useCallback(() => {
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    
    setState(prev => {
      if (prev.lastActiveDate === today) {
        return prev; // Já ativo hoje
      }
      
      if (prev.lastActiveDate === yesterday) {
        // Continua a sequência
        return {
          ...prev,
          streak: prev.streak + 1,
          lastActiveDate: today,
          totalStats: {
            ...prev.totalStats,
            daysActive: prev.totalStats.daysActive + 1,
          },
        };
      }
      
      // Quebrou a sequência, reinicia
      return {
        ...prev,
        streak: 1,
        lastActiveDate: today,
        totalStats: {
          ...prev.totalStats,
          daysActive: prev.totalStats.daysActive + 1,
        },
      };
    });
  }, []);

  // Verificar conquistas
  const checkAchievements = useCallback(() => {
    const newUnlocked = [];
    
    ACHIEVEMENTS.forEach(achievement => {
      if (!state.unlockedAchievements.includes(achievement.id)) {
        if (achievement.condition(state)) {
          newUnlocked.push(achievement);
        }
      }
    });
    
    if (newUnlocked.length > 0) {
      setState(prev => ({
        ...prev,
        unlockedAchievements: [
          ...prev.unlockedAchievements,
          ...newUnlocked.map(a => a.id),
        ],
      }));
      
      // Dar pontos por cada conquista
      newUnlocked.forEach(achievement => {
        const pointsKey = `achievement${achievement.rarity.charAt(0).toUpperCase() + achievement.rarity.slice(1)}`;
        addPoints(POINTS_CONFIG[pointsKey], `Conquista: ${achievement.title}`);
      });
    }
    
    return newUnlocked;
  }, [state, addPoints]);

  // Obter dados formatados para a UI
  const getGamificationData = useCallback(() => {
    const currentLevel = getCurrentLevel();
    const nextLevel = LEVELS.find(l => l.minPoints > state.points) || currentLevel;
    
    const achievementsWithStatus = ACHIEVEMENTS.map(achievement => ({
      ...achievement,
      unlocked: state.unlockedAchievements.includes(achievement.id),
      unlockedDate: state.unlockedAchievements.includes(achievement.id) 
        ? new Date().toLocaleDateString('pt-BR') 
        : null,
      ...(achievement.progress ? achievement.progress(state) : {}),
    }));
    
    const completedRitualsCount = Object.values(state.todayRituals).filter(Boolean).length;
    
    return {
      points: state.points,
      streak: state.streak,
      level: currentLevel,
      nextLevel,
      progressToNextLevel: ((state.points - currentLevel.minPoints) / (currentLevel.maxPoints - currentLevel.minPoints)) * 100,
      todayRituals: state.todayRituals,
      completedRitualsCount,
      totalRituals: 5,
      achievements: achievementsWithStatus,
      recentActivities: state.recentActivities,
      totalStats: state.totalStats,
    };
  }, [state, getCurrentLevel]);

  // Inicializar/atualizar streak ao carregar
  useEffect(() => {
    updateStreak();
  }, [updateStreak]);

  return {
    ...state,
    addPoints,
    trackNutriScan,
    trackSymptoms,
    trackWeight,
    completeRitual,
    checkAchievements,
    getGamificationData,
    updateStreak,
    POINTS_CONFIG,
  };
};

export default useGamification;
