import { accountStorage } from '@/utils/accountStorage';
import React, { useState, useEffect } from 'react';
import {
  ChevronRight, Heart, Sparkles, Leaf, Sun, Brain, Users, Star, ArrowRight,
  Trophy, Target, Flame, Camera, Stethoscope, BookOpen, Zap, Play,
  Moon, Sunrise, TrendingUp, Award, Calendar, Wind, Activity, Check
} from 'lucide-react';
import { useGamification } from '@/hooks/useGamification';
import DynamicCards from '@/components/DynamicCards';

// Card interativo com hover elegante
const InteractiveCard = ({ children, onClick, className = "", style = {} }) => {
  return (
    <div
      onClick={onClick}
      className={`cursor-pointer transition-all duration-300 hover:scale-[1.02] hover:shadow-lg ${className}`}
      style={style}
    >
      {children}
    </div>
  );
};

const HomeDashboard = ({
  isFirstVisit,
  currentStreak,
  userPoints,
  quoteIndex,
  motivationalQuotes,
  microLearnings,
  setActiveSection,
  onStartJourney
}) => {
  const [greeting, setGreeting] = useState('');
  const [timeIcon, setTimeIcon] = useState(null);
  const gamification = useGamification();
  const gamificationData = gamification.getGamificationData();

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      setGreeting('Bom dia');
      setTimeIcon(Sunrise);
    } else if (hour >= 12 && hour < 18) {
      setGreeting('Boa tarde');
      setTimeIcon(Sun);
    } else {
      setGreeting('Boa noite');
      setTimeIcon(Moon);
    }
  }, []);

  const userName = localStorage.getItem('menopausa_user_name') || 'Visitante';
  const todayTip = microLearnings[Math.floor(Date.now() / 86400000) % microLearnings.length];
  const currentQuote = motivationalQuotes[quoteIndex % motivationalQuotes.length];
  const TimeIcon = timeIcon || Sun;

  // Features principais do app
  const mainFeatures = [
    {
      id: 'reprograme',
      title: 'ReprogRAME-SE',
      subtitle: 'Mente e metabolismo + Diagnóstico NeuroMetabólico',
      icon: Brain,
      color: '#8E6BBF',
      bgColor: 'bg-violet-50',
      borderColor: 'border-violet-200',
      points: '+20 pts',
      highlight: true
    },
    {
      id: 'regulacao',
      title: 'Regulação Sistema Nervoso',
      subtitle: 'Técnicas para Equilíbrio e Bem-estar',
      icon: Wind,
      color: '#5A9E8C',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
      points: '+15 pts'
    },
    {
      id: 'nutriscan',
      title: 'Nutrição Estratégica 40+',
      subtitle: 'Receitas funcionais + NutriScan',
      icon: Camera,
      color: '#6F3AA0',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
      points: '+15 pts'
    },
    {
      id: 'method',
      title: 'Semana Desinflamar',
      subtitle: 'Jornada alimentar de 8 semanas',
      icon: Leaf,
      color: '#3D806E',
      bgColor: 'bg-teal-50',
      borderColor: 'border-teal-200',
      points: null
    },
    {
      id: 'dracecilia',
      title: 'Direção Clínica Dra. Cecília Figueira',
      subtitle: 'Especialista em Saúde Hormonal da Mulher',
      icon: Stethoscope,
      color: '#6F3AA0',
      bgColor: 'bg-pink-50',
      borderColor: 'border-pink-200',
      points: null
    },
  ];

  // Jornadas do programa
  const journeys = [
    {
      id: 'understand',
      title: 'Entenda',
      subtitle: 'Seu corpo fala',
      desc: 'Descubra o que seus sintomas significam',
      icon: Heart,
      color: '#E11D48',
      bgGradient: 'from-rose-50 to-rose-100'
    },
    {
      id: 'method',
      title: 'Transforme',
      subtitle: 'Fluxo 4D',
      desc: 'Jornada de 8 semanas em quatro fases',
      icon: Leaf,
      color: '#3D806E',
      bgGradient: 'from-emerald-50 to-emerald-100'
    },
    {
      id: 'journey',
      title: 'Evolua',
      subtitle: 'Minha Jornada',
      desc: 'Acompanhe seu progresso',
      icon: TrendingUp,
      color: '#7C3FB0',
      bgGradient: 'from-violet-50 to-violet-100'
    },
    {
      id: 'gamification',
      title: 'Conquiste',
      subtitle: 'Gamificação',
      desc: 'Ganhe pontos e desbloqueie conquistas',
      icon: Trophy,
      color: '#5C3B87',
      bgGradient: 'from-amber-50 to-amber-100'
    }
  ];

  // Rituais de hoje (integrado com gamificação)
  const todayRituals = [
    { id: 'morningRitual', name: 'Ritual Matinal', done: gamificationData.todayRituals.morningRitual },
    { id: 'logSymptoms', name: 'Registrar Sintomas', done: gamificationData.todayRituals.logSymptoms },
    { id: 'useNutriScan', name: 'Usar NutriScan', done: gamificationData.todayRituals.useNutriScan },
  ];
  const ritualsCompleted = todayRituals.filter(r => r.done).length;

  // Verificar se usuária já fez primeiro registro no Radar
  const hasFirstRadarEntry = accountStorage.getItem('menopausa_first_radar_complete') === 'true';
  const profileComplete = accountStorage.getItem('menopausa_config_complete') === 'true';

  // PRIMEIRA VISITA - Boas-vindas Personalizadas
  if (isFirstVisit && !profileComplete) {
    return (
      <div className="max-w-lg mx-auto px-4 py-8">
        {/* Boas-vindas Personalizada */}
        <div className="bg-gradient-to-br from-[#5A4D8B] to-[#4A3D7B] rounded-3xl p-8 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

          <div className="relative z-10 text-center">
            <div className="w-20 h-20 bg-white/20 backdrop-blur rounded-full flex items-center justify-center mx-auto mb-6">
              <Heart className="w-10 h-10 text-[#A8D651]" />
            </div>

            <h1 className="text-2xl font-serif font-bold mb-2">
              Oi {userName.split(' ')[0]}, seja bem-vinda!
            </h1>
            <p className="text-[#A8D651] font-medium text-lg mb-4">
              ReprogrAme-se 4 Fases
            </p>

            <p className="text-white/85 leading-relaxed mb-8">
              Vamos configurar seu perfil para começar sua jornada personalizada.
              São apenas alguns minutos e vai fazer toda diferença!
            </p>

            <button
              onClick={onStartJourney}
              className="bg-[#A8D651] hover:bg-[#9BC548] text-[#5A4D8B] font-semibold px-8 py-4 rounded-xl flex items-center gap-2 transition-all mx-auto"
              data-testid="btn-configurar-perfil"
            >
              <Target className="w-5 h-5" />
              Configurar Meu Perfil
            </button>
          </div>
        </div>

        {/* O que vamos configurar */}
        <div className="mt-6 bg-white rounded-2xl p-6 border border-gray-100">
          <h3 className="font-semibold text-[#5A4D8B] mb-4 text-center">O que vamos configurar:</h3>
          <div className="space-y-3">
            {[
              { icon: Calendar, text: 'Sua idade e fase do ReprogrAme-se 4 Fases' },
              { icon: Target, text: 'Seus objetivos (energia, sono, metabolismo)' },
              { icon: Heart, text: 'Como você está se sentindo' }
            ].map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 text-gray-600">
                <div className="w-8 h-8 bg-[#A8D651]/20 rounded-lg flex items-center justify-center">
                  <item.icon className="w-4 h-4 text-[#5A4D8B]" />
                </div>
                <span className="text-sm">{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-center text-gray-400 text-xs mt-6">
          Leva menos de 3 minutos
        </p>
      </div>
    );
  }

  // PERFIL CONFIGURADO MAS SEM RADAR - Direciona pro Radar
  if (profileComplete && !hasFirstRadarEntry) {
    return (
      <div className="max-w-lg mx-auto px-4 py-8">
        <div className="bg-gradient-to-br from-[#A8D651] to-[#8BC53F] rounded-3xl p-8 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />

          <div className="relative z-10 text-center">
            <div className="w-20 h-20 bg-white/30 backdrop-blur rounded-full flex items-center justify-center mx-auto mb-6">
              <Activity className="w-10 h-10 text-white" />
            </div>

            <h1 className="text-2xl font-serif font-bold mb-2">
              Perfil configurado, {userName.split(' ')[0]}!
            </h1>
            <p className="text-white/90 mb-6">
              Agora vamos fazer seu primeiro registro no Radar Metabólico.
              É aqui que a mágica acontece!
            </p>

            <button
              onClick={() => setActiveSection('journey')}
              className="bg-white text-[#5A4D8B] font-semibold px-8 py-4 rounded-xl flex items-center gap-2 transition-all mx-auto hover:bg-gray-50"
              data-testid="btn-primeiro-radar"
            >
              <TrendingUp className="w-5 h-5" />
              Fazer Meu Primeiro Registro
            </button>
          </div>
        </div>

        {/* O que o Radar faz */}
        <div className="mt-6 bg-white rounded-2xl p-6 border border-gray-100">
          <h3 className="font-semibold text-[#5A4D8B] mb-4">O Radar Metabólico vai:</h3>
          <div className="space-y-3">
            {[
              'Acompanhar seus sintomas diários',
              'Identificar padrões do seu corpo',
              'Gerar insights personalizados',
              'Desbloquear dicas e conteúdos para você'
            ].map((text, idx) => (
              <div key={idx} className="flex items-center gap-3 text-gray-600">
                <div className="w-6 h-6 bg-[#A8D651] rounded-full flex items-center justify-center">
                  <Check className="w-4 h-4 text-white" />
                </div>
                <span className="text-sm">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // VISITA DE RETORNO - Dashboard Principal (após Radar)
  return (
    <div className="max-w-4xl mx-auto px-4 py-4">
      {/* Header com Saudação e Stats Globais */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
            <TimeIcon className="w-4 h-4" />
            <span>{greeting}</span>
          </div>
          <h1 className="text-2xl font-serif font-bold text-[#5A4D8B]">
            Como você está hoje, {userName.split(' ')[0]}?
          </h1>
        </div>

        {/* Stats Globais Visíveis */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-amber-50 px-3 py-2 rounded-xl border border-amber-200">
            <Flame className="w-4 h-4 text-amber-500" />
            <span className="text-sm font-semibold text-amber-700">{gamificationData.streak} dias</span>
          </div>
          <div className="flex items-center gap-2 bg-[#5A4D8B]/10 px-3 py-2 rounded-xl">
            <Trophy className="w-4 h-4 text-[#5A4D8B]" />
            <span className="text-sm font-semibold text-[#5A4D8B]">{gamificationData.points} pts</span>
          </div>
        </div>
      </div>

      {/* CTA PRINCIPAL - Ação do Dia */}
      <div
        onClick={() => setActiveSection('journey')}
        className="bg-gradient-to-r from-[#A8D651] to-[#8BC53F] rounded-2xl p-6 mb-6 cursor-pointer hover:shadow-lg transition-all group"
        data-testid="cta-registrar-dia"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-white/30 rounded-2xl flex items-center justify-center">
              <Target className="w-7 h-7 text-white" />
            </div>
            <div>
              <p className="text-white/80 text-sm font-medium mb-1">Ação do dia</p>
              <h2 className="text-xl font-bold text-white">Registrar Meu Dia</h2>
              <p className="text-white/80 text-sm mt-1">Sintomas, humor e peso</p>
            </div>
          </div>
          <ChevronRight className="w-8 h-8 text-white/70 group-hover:translate-x-1 transition-transform" />
        </div>
      </div>

      {/* CARDS DINÂMICOS - Sugestões Personalizadas */}
      <DynamicCards
        userData={{ name: userName }}
        radarData={{ energia: 'moderada' }}
        fase4R="Desinflamar"
        onCardAction={(action) => {
          switch(action) {
            case 'radar': setActiveSection('journey'); break;
            case 'recipes': setActiveSection('nutricao'); break;
            case 'exercises': setActiveSection('exercicios'); break;
            case 'community': setActiveSection('comunidade'); break;
            case 'nutriscan': setActiveSection('nutriscan'); break;
            case 'audio': setActiveSection('audios'); break;
            case 'ranking': setActiveSection('comunidade'); break;
            default: break;
          }
        }}
      />

      {/* SEU FOCO HOJE - Card Destacado */}
      {ritualsCompleted < 3 && (
        <div className="bg-white rounded-2xl p-5 mb-6 shadow-md border-2 border-[#5A4D8B]/20">
          <div className="flex items-center gap-2 mb-4">
            <Star className="w-5 h-5 text-[#6F3AA0]" />
            <h2 className="font-semibold text-[#5A4D8B]">Seu Foco Hoje</h2>
          </div>

          {/* Próximo ritual não completado */}
          {todayRituals.find(r => !r.done) && (
            <div
              onClick={() => {
                const nextRitual = todayRituals.find(r => !r.done);
                if (nextRitual.id === 'useNutriScan') setActiveSection('nutriscan');
                else if (nextRitual.id === 'logSymptoms') setActiveSection('journey');
                else setActiveSection('journey');
              }}
              className="bg-gradient-to-r from-violet-50 to-purple-50 rounded-xl p-4 cursor-pointer hover:shadow-md transition-all border border-violet-100"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-violet-100 rounded-lg flex items-center justify-center">
                    {todayRituals.find(r => !r.done)?.id === 'useNutriScan' ? (
                      <Camera className="w-5 h-5 text-violet-600" />
                    ) : (
                      <TrendingUp className="w-5 h-5 text-violet-600" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-gray-800">{todayRituals.find(r => !r.done)?.name}</p>
                    <p className="text-xs text-gray-500">+{todayRituals.find(r => !r.done)?.id === 'useNutriScan' ? '15' : '10'} pontos</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs bg-violet-100 text-violet-700 px-2 py-1 rounded-full font-medium">
                    Fazer agora
                  </span>
                  <ChevronRight className="w-5 h-5 text-violet-400" />
                </div>
              </div>
            </div>
          )}

          {/* Barra de Progresso Visual */}
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-gray-500">Progresso do dia</span>
              <span className="text-xs font-semibold text-[#5A4D8B]">{ritualsCompleted}/3 rituais</span>
            </div>
            <div className="flex gap-2">
              {todayRituals.map((ritual) => (
                <div
                  key={ritual.id}
                  className={`flex-1 h-2 rounded-full transition-colors ${ritual.done ? 'bg-[#A8D651]' : 'bg-gray-200'}`}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Todos rituais completos - Celebração */}
      {ritualsCompleted === 3 && (
        <div className="bg-gradient-to-r from-[#A8D651]/20 to-[#8BC53F]/20 rounded-2xl p-5 mb-6 border-2 border-[#A8D651]">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-[#A8D651] rounded-full flex items-center justify-center">
              <Award className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-[#5A4D8B]">Parabéns! Dia completo!</h3>
              <p className="text-sm text-gray-600">Você completou todos os rituais de hoje</p>
            </div>
          </div>
        </div>
      )}

      {/* Citação do Dia - Menor */}
      <div className="bg-gradient-to-r from-[#5A4D8B] to-[#6B5B9A] rounded-xl p-4 mb-6 text-white">
        <p className="text-white/90 italic text-sm leading-relaxed">
          "{currentQuote}"
        </p>
      </div>

      {/* Dica do Dia */}
      <div className="bg-gradient-to-r from-violet-50 to-purple-50 rounded-xl p-4 mb-6 border border-violet-100">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 bg-violet-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <Zap className="w-4 h-4 text-violet-600" />
          </div>
          <div>
            <p className="text-xs font-semibold text-violet-600 uppercase tracking-wide mb-1">
              Sabia que...
            </p>
            <p className="text-gray-700 text-sm leading-relaxed">
              {todayTip.text}
            </p>
          </div>
        </div>
      </div>

      {/* Acesso Rápido - Grid Compacto */}
      <h2 className="text-base font-semibold text-[#5A4D8B] mb-3">
        Acesso Rápido
      </h2>

      <div className="grid grid-cols-4 gap-2 mb-6">
        {[
          { id: 'nutriscan', icon: Camera, label: 'Nutrição', color: '#6F3AA0', bg: 'bg-amber-50' },
          { id: 'gamification', icon: Trophy, label: 'Conquistas', color: '#A8D651', bg: 'bg-[#A8D651]/10' },
          { id: 'journey', icon: TrendingUp, label: 'Progresso', color: '#8E6BBF', bg: 'bg-violet-50' },
          { id: 'comunidade', icon: Users, label: 'Comunidade', color: '#6F3AA0', bg: 'bg-pink-50' },
        ].map((item) => (
          <InteractiveCard
            key={item.id}
            onClick={() => setActiveSection(item.id)}
            className={`${item.bg} rounded-xl p-3 text-center border border-gray-100`}
            data-testid={`quick-access-${item.id}`}
          >
            <item.icon className="w-5 h-5 mx-auto mb-1" style={{ color: item.color }} />
            <span className="text-xs font-medium text-gray-700">{item.label}</span>
          </InteractiveCard>
        ))}
      </div>

      {/* Explorar - Cards Secundários */}
      <h2 className="text-base font-semibold text-[#5A4D8B] mb-3 flex items-center gap-2">
        <BookOpen className="w-4 h-4 text-[#A8D651]" />
        Explorar
      </h2>

      <div className="grid md:grid-cols-2 gap-3 mb-6">
        {journeys.slice(0, 2).map((journey) => (
          <InteractiveCard
            key={journey.id}
            onClick={() => setActiveSection(journey.id)}
            className={`bg-gradient-to-br ${journey.bgGradient} rounded-xl p-4 border border-gray-100`}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: `${journey.color}20` }}
              >
                <journey.icon className="w-5 h-5" style={{ color: journey.color }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-800 text-sm truncate">{journey.title}</p>
                <p className="text-xs text-gray-500 truncate">{journey.desc}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
            </div>
          </InteractiveCard>
        ))}
      </div>

      {/* Card de Nível - Compacto */}
      <div className="bg-gradient-to-br from-[#5A4D8B] to-[#4A3D7B] rounded-xl p-4 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Award className="w-8 h-8 text-[#A8D651]" />
            <div>
              <p className="text-white/70 text-xs">Seu nível</p>
              <p className="font-bold text-[#A8D651]">{gamificationData.level.name}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-white/70 text-xs">Próximo nível</p>
            <p className="text-sm font-medium">{gamificationData.level.maxPoints - gamificationData.points} pts</p>
          </div>
        </div>
        {/* Barra de progresso do nível */}
        <div className="mt-3 h-1.5 bg-white/20 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#A8D651] rounded-full transition-all"
            style={{ width: `${gamificationData.progressToNextLevel}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export { HomeDashboard };
