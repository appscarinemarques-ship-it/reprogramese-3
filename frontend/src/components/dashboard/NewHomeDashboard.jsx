import React, { useState, useEffect } from 'react';
import {
  ChevronRight, Heart, Sparkles, Leaf, Sun, Brain, Users, Star, ArrowRight,
  Trophy, Target, Flame, Camera, Stethoscope, BookOpen, Zap, Play,
  Moon, Sunrise, TrendingUp, Award, Calendar, Wind, CheckCircle2,
  Activity, Thermometer, Home, ChevronDown, ChevronUp
} from 'lucide-react';
import { useGamification } from '@/hooks/useGamification';

// Card interativo com hover elegante
const InteractiveCard = ({ children, onClick, className = "", style = {}, testId }) => (
  <div
    onClick={onClick}
    className={`cursor-pointer transition-all duration-300 hover:scale-[1.01] hover:shadow-lg ${className}`}
    style={style}
    data-testid={testId}
  >
    {children}
  </div>
);

// Componente de Insight Lateral
const SideInsight = ({ icon: Icon, text, color }) => (
  <div className="flex items-start gap-2 p-3 bg-white/80 backdrop-blur rounded-lg border border-gray-100 animate-fadeIn">
    <Icon className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color }} />
    <p className="text-xs text-gray-600 leading-relaxed">{text}</p>
  </div>
);

// Seção Colapsável
const CollapsibleSection = ({ title, icon: Icon, color, children, defaultOpen = false }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-4">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
        data-testid={`collapse-${title.toLowerCase().replace(/\s/g, '-')}`}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${color}15` }}>
            <Icon className="w-5 h-5" style={{ color }} />
          </div>
          <span className="font-semibold text-gray-800">{title}</span>
        </div>
        {isOpen ? (
          <ChevronUp className="w-5 h-5 text-gray-400" />
        ) : (
          <ChevronDown className="w-5 h-5 text-gray-400" />
        )}
      </button>
      {isOpen && (
        <div className="px-4 pb-4 animate-fadeIn">
          {children}
        </div>
      )}
    </div>
  );
};

const NewHomeDashboard = ({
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
  const [showInsight, setShowInsight] = useState(true);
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

  // Features principais organizadas em categorias
  const mainFeatures = [
    {
      id: 'nutriscan',
      title: 'ReprogrAME-SE',
      subtitle: 'Diagnóstico NeuroMetabólico + Reprogramação Mental',
      icon: Brain,
      color: '#8E6BBF',
      highlight: true,
      points: '+20 pts'
    },
    {
      id: 'plenapausa',
      title: 'Nutrição Estratégica',
      subtitle: 'Receitas funcionais e escolhas práticas para a semana',
      icon: Sparkles,
      color: '#5A9E8C',
      points: '+15 pts'
    },
    {
      id: 'regulacao',
      title: 'Regulação',
      subtitle: 'Sistema nervoso e respiração',
      icon: Wind,
      color: '#0EA5E9',
      points: '+10 pts'
    },
  ];

  const quickActions = [
    { id: 'understand', icon: Target, label: 'Radar', color: '#8E6BBF', desc: 'Qual sua fase?' },
    { id: 'journey', icon: TrendingUp, label: 'Jornada', color: '#5A9E8C', desc: 'Seu progresso' },
    { id: 'gamification', icon: Trophy, label: 'Conquistas', color: '#6F3AA0', desc: 'Pontos e badges' },
    { id: 'comunidade', icon: Users, label: 'Comunidade', color: '#6F3AA0', desc: 'Apoio mútuo' },
  ];

  // Rituais de hoje
  const todayRituals = [
    { id: 'morningRitual', name: 'Ritual Matinal', done: gamificationData.todayRituals.morningRitual, icon: Sunrise, points: 10 },
    { id: 'logSymptoms', name: 'Registrar Sintomas', done: gamificationData.todayRituals.logSymptoms, icon: Activity, points: 10 },
    { id: 'useNutriScan', name: 'Usar NutriScan', done: gamificationData.todayRituals.useNutriScan, icon: Camera, points: 15 },
  ];
  const ritualsCompleted = todayRituals.filter(r => r.done).length;
  const progressPercent = (ritualsCompleted / todayRituals.length) * 100;

  // PRIMEIRA VISITA - Layout Wide
  if (isFirstVisit) {
    return (
      <div className="w-full px-4 lg:px-8 py-6">
        {/* Hero Full Width */}
        <div className="bg-gradient-to-br from-[#5A4D8B] to-[#4A3D7B] rounded-2xl p-6 lg:p-8 mb-6 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />

          <div className="grid lg:grid-cols-2 gap-6 items-center relative z-10">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-14 h-14 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center">
                  <Moon className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl lg:text-3xl font-serif font-bold">Bem-vinda ao</h1>
                  <p className="text-[#A8D651] font-serif text-lg lg:text-xl">ReprogrAme-se 4 Fases</p>
                </div>
              </div>

              <p className="text-white/90 text-base lg:text-lg leading-relaxed mb-6 max-w-xl">
                Um espaço criado para você se reconectar com seu corpo, entender suas mudanças
                e florescer nessa nova fase da vida.
              </p>

              <button
                onClick={onStartJourney}
                className="bg-[#A8D651] hover:bg-[#9BC548] text-[#5A4D8B] font-semibold px-6 py-3 rounded-xl flex items-center gap-2 transition-all shadow-lg"
                data-testid="btn-comecar-jornada"
              >
                <Play className="w-5 h-5" />
                Começar Minha Jornada
              </button>
            </div>

            {/* Stats Preview */}
            <div className="hidden lg:grid grid-cols-2 gap-4">
              <div className="bg-white/10 backdrop-blur rounded-xl p-4 text-center">
                <Trophy className="w-8 h-8 text-[#A8D651] mx-auto mb-2" />
                <p className="text-2xl font-bold text-white">{gamificationData.points}</p>
                <p className="text-white/70 text-sm">Pontos</p>
              </div>
              <div className="bg-white/10 backdrop-blur rounded-xl p-4 text-center">
                <Flame className="w-8 h-8 text-orange-400 mx-auto mb-2" />
                <p className="text-2xl font-bold text-white">{gamificationData.streak}</p>
                <p className="text-white/70 text-sm">Dias seguidos</p>
              </div>
            </div>
          </div>
        </div>

        {/* Citação */}
        <div className="bg-white rounded-xl p-4 mb-6 border-l-4 border-[#A8D651] shadow-sm">
          <p className="text-gray-700 italic leading-relaxed">
            "Seu corpo mudou. Sua força, não. Aqui você vai aprender a honrar
            essa transição com ciência, leveza e autocuidado."
          </p>
        </div>

        {/* Grid 3 colunas - Features Principais */}
        <h2 className="text-xl font-serif font-semibold text-[#5A4D8B] mb-4 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#A8D651]" />
          O que você encontra aqui
        </h2>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {mainFeatures.map((feature) => (
            <InteractiveCard
              key={feature.id}
              onClick={() => setActiveSection(feature.id)}
              className={`bg-white rounded-xl p-5 border-2 ${feature.highlight ? 'border-[#8E6BBF] shadow-md' : 'border-gray-100'}`}
              testId={`feature-${feature.id}`}
            >
              <div className="flex items-start gap-4">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${feature.color}15` }}
                >
                  <feature.icon className="w-6 h-6" style={{ color: feature.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-gray-800 truncate">{feature.title}</h3>
                    {feature.points && (
                      <span className="text-xs font-medium text-[#A8D651] bg-[#A8D651]/10 px-2 py-1 rounded-full flex-shrink-0">
                        {feature.points}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{feature.subtitle}</p>
                </div>
              </div>
            </InteractiveCard>
          ))}
        </div>

        {/* Quick Access Grid - 4 colunas */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {quickActions.map((item) => (
            <InteractiveCard
              key={item.id}
              onClick={() => setActiveSection(item.id)}
              className="bg-white rounded-xl p-4 text-center border border-gray-100 hover:border-gray-200"
              testId={`quick-${item.id}`}
            >
              <div className="w-10 h-10 rounded-lg mx-auto mb-2 flex items-center justify-center" style={{ backgroundColor: `${item.color}15` }}>
                <item.icon className="w-5 h-5" style={{ color: item.color }} />
              </div>
              <p className="font-semibold text-gray-800 text-sm">{item.label}</p>
              <p className="text-xs text-gray-500 mt-1">{item.desc}</p>
            </InteractiveCard>
          ))}
        </div>

        {/* Nota de Rodapé */}
        <p className="text-center text-gray-500 text-sm mt-6">
          15-30 min por dia · Ciência real · Sem milagres
        </p>
      </div>
    );
  }

  // VISITA DE RETORNO - Layout Wide com Grid
  return (
    <div className="w-full px-4 lg:px-8 py-4">
      {/* Header Full Width com Stats */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
            <TimeIcon className="w-4 h-4" />
            <span>{greeting}</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-serif font-bold text-[#5A4D8B]">
            Como você está hoje, {userName.split(' ')[0]}?
          </h1>
        </div>

        {/* Stats Globais */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-amber-50 px-4 py-2.5 rounded-xl border border-amber-200">
            <Flame className="w-5 h-5 text-amber-500" />
            <div>
              <span className="text-lg font-bold text-amber-700">{gamificationData.streak}</span>
              <span className="text-xs text-amber-600 ml-1">dias</span>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-[#5A4D8B]/10 px-4 py-2.5 rounded-xl">
            <Trophy className="w-5 h-5 text-[#5A4D8B]" />
            <div>
              <span className="text-lg font-bold text-[#5A4D8B]">{gamificationData.points}</span>
              <span className="text-xs text-[#5A4D8B]/70 ml-1">pts</span>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2 bg-emerald-50 px-4 py-2.5 rounded-xl border border-emerald-200">
            <Award className="w-5 h-5 text-emerald-600" />
            <span className="text-sm font-semibold text-emerald-700">{gamificationData.level.name}</span>
          </div>
        </div>
      </div>

      {/* Layout Principal em 2 Colunas */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Coluna Principal (2/3) */}
        <div className="lg:col-span-2 space-y-4">
          {/* CTA Principal - Ação do Dia */}
          <div
            onClick={() => setActiveSection('journey')}
            className="bg-gradient-to-r from-[#A8D651] to-[#8BC53F] rounded-2xl p-6 cursor-pointer hover:shadow-lg transition-all group"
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

          {/* Progresso do Dia - Visual Compacto */}
          <div className="bg-white rounded-xl p-5 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-[#6F3AA0]" />
                <h3 className="font-semibold text-[#5A4D8B]">Progresso Hoje</h3>
              </div>
              <span className="text-sm font-semibold text-[#5A4D8B]">{ritualsCompleted}/3</span>
            </div>

            {/* Multi-choice Grid - Rituais */}
            <div className="grid grid-cols-3 gap-3 mb-4">
              {todayRituals.map((ritual) => {
                const RitualIcon = ritual.icon;
                return (
                  <button
                    key={ritual.id}
                    onClick={() => {
                      if (ritual.id === 'useNutriScan') setActiveSection('nutriscan');
                      else setActiveSection('journey');
                    }}
                    className={`p-4 rounded-xl text-center transition-all border-2 ${
                      ritual.done
                        ? 'bg-[#A8D651]/10 border-[#A8D651] cursor-default'
                        : 'bg-gray-50 border-gray-200 hover:border-[#5A4D8B] hover:bg-[#5A4D8B]/5'
                    }`}
                    data-testid={`ritual-${ritual.id}`}
                  >
                    <div className={`w-10 h-10 rounded-full mx-auto mb-2 flex items-center justify-center ${
                      ritual.done ? 'bg-[#A8D651]' : 'bg-gray-200'
                    }`}>
                      {ritual.done ? (
                        <CheckCircle2 className="w-5 h-5 text-white" />
                      ) : (
                        <RitualIcon className="w-5 h-5 text-gray-500" />
                      )}
                    </div>
                    <p className={`text-sm font-medium ${ritual.done ? 'text-[#5A4D8B]' : 'text-gray-700'}`}>
                      {ritual.name}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">+{ritual.points} pts</p>
                  </button>
                );
              })}
            </div>

            {/* Barra de Progresso */}
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#A8D651] to-[#8BC53F] rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Features Principais - Grid 2 Colunas */}
          <div className="grid md:grid-cols-2 gap-4">
            {mainFeatures.slice(0, 2).map((feature) => (
              <InteractiveCard
                key={feature.id}
                onClick={() => setActiveSection(feature.id)}
                className={`bg-white rounded-xl p-5 border-2 ${feature.highlight ? 'border-[#8E6BBF]' : 'border-gray-100'}`}
                testId={`main-feature-${feature.id}`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: `${feature.color}15` }}
                  >
                    <feature.icon className="w-6 h-6" style={{ color: feature.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-800">{feature.title}</h3>
                    <p className="text-sm text-gray-600 mt-1">{feature.subtitle}</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                </div>
              </InteractiveCard>
            ))}
          </div>

          {/* Seções Colapsáveis */}
          <CollapsibleSection
            title="Explorar Mais"
            icon={BookOpen}
            color="#5A4D8B"
            defaultOpen={false}
          >
            <div className="grid md:grid-cols-2 gap-3">
              {[
                { id: 'understand', title: 'Radar Metabólico', desc: 'Descubra sua fase', icon: Target, color: '#8E6BBF' },
                { id: 'method', title: 'Fluxo 4D', desc: 'Jornada de 8 semanas', icon: Leaf, color: '#5A9E8C' },
                { id: 'dracecilia', title: 'Dra. Cecília', desc: 'Especialista em Saúde Hormonal', icon: Stethoscope, color: '#6F3AA0' },
                { id: 'planos', title: 'Planos', desc: 'Essencial e Pro', icon: Star, color: '#6F3AA0' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
                  className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors text-left"
                  data-testid={`explore-${item.id}`}
                >
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${item.color}15` }}>
                    <item.icon className="w-4 h-4" style={{ color: item.color }} />
                  </div>
                  <div>
                    <p className="font-medium text-gray-800 text-sm">{item.title}</p>
                    <p className="text-xs text-gray-500">{item.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </CollapsibleSection>
        </div>

        {/* Coluna Lateral (1/3) - Insights e Resumo */}
        <div className="space-y-4">
          {/* Citação do Dia */}
          <div className="bg-gradient-to-br from-[#5A4D8B] to-[#6B5B9A] rounded-xl p-5 text-white">
            <p className="text-white/90 italic text-sm leading-relaxed mb-3">
              "{currentQuote}"
            </p>
            <p className="text-white/60 text-xs">— Método Serena</p>
          </div>

          {/* Dica do Dia */}
          {showInsight && (
            <div className="bg-gradient-to-r from-violet-50 to-purple-50 rounded-xl p-4 border border-violet-100 relative">
              <button
                onClick={() => setShowInsight(false)}
                className="absolute top-2 right-2 text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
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
          )}

          {/* Nível e Progresso */}
          <div className="bg-white rounded-xl p-5 border border-gray-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-[#5A4D8B] rounded-xl flex items-center justify-center">
                <Award className="w-6 h-6 text-[#A8D651]" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Seu nível</p>
                <p className="font-bold text-[#5A4D8B]">{gamificationData.level.name}</p>
              </div>
            </div>

            <div className="mb-2">
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>{gamificationData.points} pts</span>
                <span>{gamificationData.level.maxPoints} pts</span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#5A4D8B] to-[#8E6BBF] rounded-full transition-all"
                  style={{ width: `${gamificationData.progressToNextLevel}%` }}
                />
              </div>
            </div>
            <p className="text-xs text-gray-500 text-center">
              Faltam {gamificationData.level.maxPoints - gamificationData.points} pts para o próximo nível
            </p>
          </div>

          {/* Acesso Rápido Vertical */}
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <h4 className="font-semibold text-gray-800 text-sm mb-3">Acesso Rápido</h4>
            <div className="space-y-2">
              {quickActions.slice(0, 3).map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
                  className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors text-left"
                  data-testid={`sidebar-quick-${item.id}`}
                >
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${item.color}15` }}>
                    <item.icon className="w-4 h-4" style={{ color: item.color }} />
                  </div>
                  <div>
                    <p className="font-medium text-gray-800 text-sm">{item.label}</p>
                    <p className="text-xs text-gray-500">{item.desc}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400 ml-auto" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NewHomeDashboard;
