import { accountStorage } from '@/utils/accountStorage';
import React, { useState, useEffect, useMemo } from 'react';
import {
  Activity, Droplets, Dumbbell, Utensils, Heart, Target, Trophy,
  MessageCircle, Wind, Users, Headphones, Video, Bell, Brain,
  ChevronRight, X, Sparkles, Flame, Moon, Star, Zap, Check
} from 'lucide-react';

const DynamicCards = ({ userData, onCardAction, radarData, fase4R }) => {
  const [visibleCards, setVisibleCards] = useState([]);
  const [dismissedCards, setDismissedCards] = useState(() => {
    const saved = accountStorage.getItem('menopausa_dismissed_cards');
    return saved ? JSON.parse(saved) : [];
  });
  const [currentStreak, setCurrentStreak] = useState(() => {
    const saved = accountStorage.getItem('menopausa_streak');
    return saved ? parseInt(saved) : 0;
  });

  // Dados dinâmicos baseados no contexto
  const dynamicData = {
    RadarHoje: radarData?.energia || 'moderada',
    Fase4R: fase4R || 'Desinflamar',
    StreakAtual: currentStreak,
    NutriScanHoje: 'equilibrado',
    HabitoHoje: 'hidratação',
    userName: userData?.name || 'você'
  };

  // Todos os cards disponíveis
  const allCards = useMemo(() => ([
    {
      id: 1,
      title: "Radar do Dia",
      text: `Seu Radar indica energia ${dynamicData.RadarHoje} hoje. ${dynamicData.RadarHoje === 'baixa' ? 'Tente o mini-desafio de 5 min para se reenergizar.' : 'Continue assim!'}`,
      type: "insight",
      icon: Activity,
      color: "#7C3FB0",
      bgColor: "#F3F0FF",
      priority: 1
    },
    {
      id: 2,
      title: `Dica Fase ${dynamicData.Fase4R}`,
      text: getFase4RTip(dynamicData.Fase4R),
      type: "dica",
      icon: Target,
      color: "#5A9E8C",
      bgColor: "#E7F5F1",
      priority: 2
    },
    {
      id: 3,
      title: "Micro-Treino",
      text: "7 min de Pilates + alongamento. Sem equipamentos, só energia! Perfeito para fazer em casa.",
      type: "micro-desafio",
      icon: Dumbbell,
      color: "#6F3AA0",
      bgColor: "#F0E9F8",
      priority: 3,
      action: "exercises"
    },
    {
      id: 4,
      title: "Receita do Dia",
      text: "Smoothie anti-inflamatório: abacate, espinafre, gengibre. Ideal para desinchar e dar energia!",
      type: "nutrição",
      icon: Utensils,
      color: "#6F3AA0",
      bgColor: "#FCE7F3",
      priority: 2,
      action: "recipes"
    },
    {
      id: 5,
      title: "Momento Serena",
      text: getMotivationalQuote(),
      type: "motivacional",
      icon: Heart,
      color: "#6A3A9F",
      bgColor: "#F0E9F8",
      priority: 4
    },
    {
      id: 6,
      title: "Desafio de Hidratação",
      text: "Meta: 2L de água hoje. Cada copo conta! Hidratação ajuda a reduzir inchaço e inchaço.",
      type: "micro-desafio",
      icon: Droplets,
      color: "#0EA5E9",
      bgColor: "#E0F2FE",
      priority: 3,
      action: "habit"
    },
    {
      id: 7,
      title: "Insight NutriScan",
      text: "Dica: inclua mais fibras na próxima refeição. Legumes e folhas verdes ajudam seu intestino.",
      type: "insight",
      icon: Sparkles,
      color: "#7C3FB0",
      bgColor: "#F3F0FF",
      priority: 2,
      action: "nutriscan"
    },
    {
      id: 8,
      title: currentStreak >= 3 ? "Streak de Fogo! 🔥" : "Comece seu Streak",
      text: currentStreak >= 3
        ? `Incrível! ${currentStreak} dias seguidos registrando. Você está arrasando!`
        : "Registre seu Radar por 3 dias seguidos e ganhe o badge de consistência!",
      type: "gamificação",
      icon: Flame,
      color: "#6F3AA0",
      bgColor: "#F0E9F8",
      priority: 1
    },
    {
      id: 9,
      title: "Enquete do Dia",
      text: "Qual seu maior desafio hoje: energia, sono ou alimentação? Veja o que a comunidade respondeu!",
      type: "enquete",
      icon: MessageCircle,
      color: "#6366F1",
      bgColor: "#EEF2FF",
      priority: 3,
      action: "community"
    },
    {
      id: 10,
      title: "Pausa de 3 Minutos",
      text: "Respire fundo: inspire 4s, segure 4s, expire 6s. Pequenas pausas equilibram corpo e mente.",
      type: "dica",
      icon: Wind,
      color: "#14B8A6",
      bgColor: "#CCFBF1",
      priority: 4
    },
    {
      id: 11,
      title: "Ranking Semanal",
      text: "Veja seu progresso comparado à comunidade. Você está entre as 50 mais engajadas!",
      type: "gamificação",
      icon: Users,
      color: "#6F3AA0",
      bgColor: "#F0E9F8",
      priority: 3,
      action: "ranking"
    },
    {
      id: 12,
      title: "Áudio Novo",
      text: "Disponível: 'Como o metabolismo muda após os 40'. Ouça enquanto faz outras atividades!",
      type: "conteudo",
      icon: Headphones,
      color: "#7C3FB0",
      bgColor: "#F3F0FF",
      priority: 2,
      action: "audio"
    },
    {
      id: 13,
      title: "Live com Dra. Cecília",
      text: "Próxima live: Estratégias práticas para inchaço e sono. Não perca!",
      type: "conteudo",
      icon: Video,
      color: "#6F3AA0",
      bgColor: "#FCE7F3",
      priority: 2
    },
    {
      id: 14,
      title: "Lembrete Serena",
      text: "Oi! Você registrou seu Radar hoje? São só 2 minutos e ajuda a entender seus padrões.",
      type: "alerta",
      icon: Bell,
      color: "#6F3AA0",
      bgColor: "#F0E9F8",
      priority: 1,
      action: "radar"
    },
    {
      id: 15,
      title: "Gratidão do Dia",
      text: "Escreva 3 coisas boas de hoje. Pequenos hábitos reprogramam mente e metabolismo.",
      type: "dica",
      icon: Brain,
      color: "#5A9E8C",
      bgColor: "#E7F5F1",
      priority: 4
    },
    {
      id: 16,
      title: "Progresso Semanal",
      text: "Você completou 5 de 7 dias esta semana! Falta pouco para o badge de dedicação.",
      type: "gamificação",
      icon: Trophy,
      color: "#6F3AA0",
      bgColor: "#F0E9F8",
      priority: 2
    },
    {
      id: 17,
      title: "Dica de Sono",
      text: "Evite telas 1h antes de dormir. Chá de camomila + erva-cidreira ajuda a desacelerar.",
      type: "dica",
      icon: Moon,
      color: "#6366F1",
      bgColor: "#EEF2FF",
      priority: 3
    },
    {
      id: 18,
      title: "Check-in Rápido",
      text: "Como você está se sentindo agora? 1 toque para registrar e acompanhar sua evolução.",
      type: "alerta",
      icon: Star,
      color: "#6F3AA0",
      bgColor: "#F0E9F8",
      priority: 1,
      action: "checkin"
    },
    {
      id: 19,
      title: "Meta de Proteína",
      text: "Proteína é essencial para manter massa muscular. Inclua ovos, frango ou leguminosas hoje!",
      type: "nutrição",
      icon: Zap,
      color: "#5A9E8C",
      bgColor: "#E7F5F1",
      priority: 3
    },
    {
      id: 20,
      title: "Comunidade Ativa",
      text: "12 novas postagens hoje! Veja o que outras mulheres estão compartilhando.",
      type: "enquete",
      icon: Users,
      color: "#7C3FB0",
      bgColor: "#F3F0FF",
      priority: 2,
      action: "community"
    }
  ]), [currentStreak, dynamicData.Fase4R, dynamicData.RadarHoje]);

  // Função para obter dica baseada na fase 4R
  function getFase4RTip(fase) {
    const tips = {
      'Desinflamar': 'Foque em hidratação e alimentos anti-inflamatórios. Evite ultraprocessados hoje.',
      'Reequilibrar': 'Priorize proteínas e fibras. Seu corpo está se ajustando!',
      'Fortalecer': 'Hora de construir força e consistência. Inclua proteínas, movimento possível e hábitos que caibam no seu dia.',
      'Sustentar': 'Mantenha a consistência. Você já construiu uma base sólida!'
    };
    return tips[fase] || tips['Desinflamar'];
  }

  // Função para obter frase motivacional aleatória
  function getMotivationalQuote() {
    const quotes = [
      "Pequenas vitórias diárias constroem grandes resultados. Como você vai cuidar de você hoje?",
      "Seu corpo é sábio. Ouça o que ele precisa hoje.",
      "Cada passo conta, mesmo os pequenos. Você está no caminho certo!",
      "Metabolismo não é o fim, é uma nova fase. E você está se preparando bem.",
      "Consistência supera intensidade. Continue, um dia de cada vez.",
      "Você merece se sentir bem no seu próprio corpo. Hoje é um bom dia para isso.",
      "A mudança começa com uma decisão. Você já deu o primeiro passo!"
    ];
    return quotes[Math.floor(Math.random() * quotes.length)];
  }

  // Selecionar cards para exibir (máximo 4, baseado em prioridade e contexto)
  useEffect(() => {
    const today = new Date().toDateString();
    const savedDate = accountStorage.getItem('menopausa_cards_date');

    // Se é um novo dia, resetar cards dispensados do dia anterior
    if (savedDate !== today) {
      accountStorage.setItem('menopausa_cards_date', today);
      setDismissedCards([]);
      accountStorage.setItem('menopausa_dismissed_cards', '[]');
    }

    // Filtrar cards não dispensados e ordenar por prioridade
    const availableCards = allCards
      .filter(card => !dismissedCards.includes(card.id))
      .sort((a, b) => a.priority - b.priority);

    // Selecionar mix de tipos diferentes
    const selected = [];
    const types = new Set();

    for (const card of availableCards) {
      if (selected.length >= 4) break;
      if (!types.has(card.type) || selected.length < 2) {
        selected.push(card);
        types.add(card.type);
      }
    }

    setVisibleCards(selected);
  }, [dismissedCards, currentStreak, allCards]);

  // Dispensar card
  const dismissCard = (cardId) => {
    const newDismissed = [...dismissedCards, cardId];
    setDismissedCards(newDismissed);
    accountStorage.setItem('menopausa_dismissed_cards', JSON.stringify(newDismissed));
  };

  // Ação do card
  const handleCardAction = (card) => {
    if (card.action && onCardAction) {
      onCardAction(card.action);
    }
  };

  if (visibleCards.length === 0) return null;

  return (
    <div className="space-y-3 mb-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles size={18} className="text-[#7C3FB0]" />
          <span className="text-sm font-medium text-[#5C3B87]">Para você hoje</span>
        </div>
        <span className="text-xs text-gray-400">{visibleCards.length} cards</span>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {visibleCards.map((card) => {
          const IconComponent = card.icon;
          return (
            <div
              key={card.id}
              className="relative bg-white rounded-xl p-4 border border-gray-100 shadow-sm hover:shadow-md transition-all cursor-pointer group"
              style={{ borderLeft: `4px solid ${card.color}` }}
              onClick={() => handleCardAction(card)}
              data-testid={`dynamic-card-${card.id}`}
            >
              {/* Dismiss Button */}
              <button
                onClick={(e) => { e.stopPropagation(); dismissCard(card.id); }}
                className="absolute top-2 right-2 w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                data-testid={`dismiss-card-${card.id}`}
              >
                <X size={12} className="text-gray-500" />
              </button>

              {/* Card Content */}
              <div className="flex gap-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: card.bgColor }}
                >
                  <IconComponent size={20} style={{ color: card.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="text-sm font-semibold text-[#5C3B87] truncate">{card.title}</h4>
                    <span
                      className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                      style={{ backgroundColor: card.bgColor, color: card.color }}
                    >
                      {card.type}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed line-clamp-2">{card.text}</p>
                </div>
              </div>

              {/* Action Indicator */}
              {card.action && (
                <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <ChevronRight size={16} className="text-gray-400" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Show More */}
      {allCards.filter(c => !dismissedCards.includes(c.id)).length > 4 && (
        <button
          className="w-full py-2 text-sm text-[#7C3FB0] font-medium hover:bg-[#F3F0FF] rounded-lg transition-colors"
          onClick={() => {
            const morCards = allCards
              .filter(c => !dismissedCards.includes(c.id) && !visibleCards.find(v => v.id === c.id))
              .slice(0, 2);
            setVisibleCards([...visibleCards, ...morCards]);
          }}
        >
          Ver mais sugestões
        </button>
      )}
    </div>
  );
};

export default DynamicCards;
