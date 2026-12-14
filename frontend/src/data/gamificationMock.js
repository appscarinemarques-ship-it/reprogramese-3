// Mock data para gamificação - Serena App

export const userProgress = {
  name: "Maria",
  currentLevel: "Prata",
  currentPoints: 1250,
  nextLevelPoints: 1500,
  totalPoints: 1250,
  streak: 7, // dias consecutivos
  memberSince: "2025-01-15",
};

export const levels = [
  { name: "Bronze", minPoints: 0, maxPoints: 500, color: "#CD7F32" },
  { name: "Prata", minPoints: 500, maxPoints: 1500, color: "#C0C0C0" },
  { name: "Ouro", minPoints: 1500, maxPoints: 3000, color: "#FFD700" },
  { name: "Platina", minPoints: 3000, maxPoints: 5000, color: "#E5E4E2" },
  { name: "Diamante", minPoints: 5000, maxPoints: 999999, color: "#B9F2FF" },
];

export const premiumActions = [
  {
    id: "rate-app",
    title: "Avalie o App",
    description: "Deixe sua avaliação na Google Play e ganhe pontos extras",
    points: 500,
    icon: "star",
    completed: false,
    highlighted: true,
  },
  {
    id: "refer-friend",
    title: "Indique Amigas",
    description: "Ganhe 300 pontos para cada amiga que assinar um plano",
    points: 300,
    icon: "users",
    completed: false,
    highlighted: true,
    repeatable: true,
    referrals: 2,
  },
];

export const dailyRituals = [
  {
    id: "morning-ritual",
    title: "Ritual Matinal",
    description: "Complete sua meditação guiada",
    points: 10,
    completed: true,
    time: "06:30",
  },
  {
    id: "log-weight",
    title: "Registrar Peso",
    description: "Acompanhe sua evolução",
    points: 5,
    completed: true,
    time: "07:00",
  },
  {
    id: "log-symptoms",
    title: "Registrar Sintomas",
    description: "Como você está se sentindo hoje?",
    points: 5,
    completed: false,
    time: "Pendente",
  },
  {
    id: "nutriscan",
    title: "Usar NutriScan",
    description: "Registre suas refeições",
    points: 15,
    completed: false,
    time: "Pendente",
  },
  {
    id: "evening-ritual",
    title: "Ritual Noturno",
    description: "Encerre o dia com reflexão",
    points: 10,
    completed: false,
    time: "21:00",
  },
];

export const achievements = [
  {
    id: "first-week",
    title: "Primeira Semana",
    description: "Complete 7 dias consecutivos",
    icon: "calendar-check",
    unlocked: true,
    unlockedDate: "2025-01-22",
    rarity: "common",
    points: 25,
  },
  {
    id: "nutri-master",
    title: "Mestre Nutri",
    description: "Use o NutriScan 30 vezes",
    icon: "utensils",
    unlocked: true,
    unlockedDate: "2025-02-01",
    rarity: "rare",
    progress: 30,
    total: 30,
    points: 50,
  },
  {
    id: "community-star",
    title: "Estrela da Comunidade",
    description: "Receba 50 curtidas em suas postagens",
    icon: "heart",
    unlocked: false,
    rarity: "epic",
    progress: 23,
    total: 50,
    points: 100,
  },
  {
    id: "transformation",
    title: "Transformação Real",
    description: "Alcance sua meta de peso",
    icon: "trophy",
    unlocked: false,
    rarity: "legendary",
    progress: 65,
    total: 100,
    points: 200,
  },
  {
    id: "ambassador",
    title: "Embaixadora",
    description: "Indique 5 amigas que assinaram",
    icon: "award",
    unlocked: false,
    rarity: "epic",
    progress: 2,
    total: 5,
    points: 100,
  },
  {
    id: "early-bird",
    title: "Madrugadora",
    description: "Complete o ritual matinal por 30 dias seguidos",
    icon: "sunrise",
    unlocked: false,
    rarity: "rare",
    progress: 7,
    total: 30,
    points: 50,
  },
];

export const weeklyChallenge = {
  title: "Desafio da Semana",
  description: "Complete todos os rituais por 5 dias",
  progress: 3,
  total: 5,
  reward: 100,
  endsIn: "4 dias",
  completed: false,
};

export const recentActivities = [
  {
    id: 1,
    action: "Completou Ritual Matinal",
    points: 10,
    timestamp: "Hoje, 06:30",
  },
  {
    id: 2,
    action: "Registrou Peso",
    points: 5,
    timestamp: "Hoje, 07:00",
  },
  {
    id: 3,
    action: "Conquistou badge 'Mestre Nutri'",
    points: 50,
    timestamp: "Ontem, 14:20",
  },
  {
    id: 4,
    action: "Completou Desafio Semanal",
    points: 100,
    timestamp: "3 dias atrás",
  },
];

export const pointsBreakdown = {
  rituais: 450,
  registros: 200,
  nutriscan: 300,
  comunidade: 100,
  indicacoes: 600,
  avaliacoes: 500,
  desafios: 300,
};
