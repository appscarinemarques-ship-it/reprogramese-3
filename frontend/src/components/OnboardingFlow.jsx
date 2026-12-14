import { accountStorage } from '@/utils/accountStorage';
import React, { useState, useEffect } from 'react';
import {
  ChevronRight, ChevronLeft, Sparkles, Heart, Moon, Sun,
  CloudRain, Zap, Scale, Brain, Flame, Check, Star, Target,
  Camera, TrendingUp, Users, BookOpen
} from 'lucide-react';

const ONBOARDING_KEY = 'serena_onboarding_complete';
const ONBOARDING_DATA_KEY = 'serena_onboarding_data';
const ONBOARDING_STEP_KEY = 'serena_onboarding_step';

// Fases disponíveis
const MENOPAUSE_PHASES = [
  { id: 'pre', label: 'Preparação metabólica', desc: '35-44 anos, ciclos regulares' },
  { id: 'peri', label: 'Perimetabolismo', desc: 'Ciclos irregulares, primeiros sintomas' },
  { id: 'meno', label: 'Metabolismo', desc: '12+ meses sem menstruação' },
  { id: 'pos', label: 'Manutenção metabólica', desc: 'Após confirmação do metabolismo' },
  { id: 'nao_sei', label: 'Não tenho certeza', desc: 'Vou descobrir durante a jornada' },
];

// Sintomas
const SYMPTOMS = [
  { id: 'inchaço', label: 'Desconfortos e Inchaço', icon: Flame, color: '#6A3A9F' },
  { id: 'insonia', label: 'Dificuldade de sono', icon: Moon, color: '#6366F1' },
  { id: 'humor', label: 'Oscilações de humor', icon: CloudRain, color: '#8E6BBF' },
  { id: 'energia', label: 'Falta de energia', icon: Zap, color: '#6F3AA0' },
  { id: 'peso', label: 'Ganho de peso', icon: Scale, color: '#5A9E8C' },
  { id: 'memoria', label: 'Problemas de memória', icon: Brain, color: '#6F3AA0' },
];

// Desafios principais
const CHALLENGES = [
  { id: 'peso', label: 'Controlar o peso', icon: Scale, color: '#5A9E8C' },
  { id: 'sono', label: 'Dormir melhor', icon: Moon, color: '#6366F1' },
  { id: 'humor', label: 'Estabilizar humor', icon: Heart, color: '#6F3AA0' },
  { id: 'energia', label: 'Ter mais energia', icon: Zap, color: '#6F3AA0' },
];

const OnboardingFlow = ({ onComplete, userName }) => {
  const [step, setStep] = useState(() => {
    // Recuperar passo salvo
    const savedStep = accountStorage.getItem(ONBOARDING_STEP_KEY);
    return savedStep ? parseInt(savedStep, 10) : 1;
  });
  const [data, setData] = useState(() => {
    // Recuperar dados salvos
    const savedData = accountStorage.getItem(ONBOARDING_DATA_KEY);
    if (savedData) {
      try {
        return JSON.parse(savedData);
      } catch (e) {}
    }
    return {
      name: userName || '',
      age: '',
      phase: '',
      symptoms: [],
      mainChallenge: '',
    };
  });
  const [isAnimating, setIsAnimating] = useState(false);

  const totalSteps = 5;
  const progress = (step / totalSteps) * 100;

  // Atualizar nome se fornecido via prop
  useEffect(() => {
    if (userName && !data.name) {
      setData(prev => ({ ...prev, name: userName }));
    }
  }, [userName, data.name]);

  const handleNext = () => {
    if (step < totalSteps) {
      setIsAnimating(true);
      setTimeout(() => {
        const newStep = step + 1;
        setStep(newStep);
        accountStorage.setItem(ONBOARDING_STEP_KEY, newStep.toString());
        setIsAnimating(false);
      }, 200);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setIsAnimating(true);
      setTimeout(() => {
        const newStep = step - 1;
        setStep(newStep);
        accountStorage.setItem(ONBOARDING_STEP_KEY, newStep.toString());
        setIsAnimating(false);
      }, 200);
    }
  };

  const handleComplete = () => {
    accountStorage.setItem(ONBOARDING_KEY, 'true');
    accountStorage.setItem(ONBOARDING_DATA_KEY, JSON.stringify(data));
    accountStorage.removeItem(ONBOARDING_STEP_KEY); // Limpar passo ao completar
    if (data.name) {
      localStorage.setItem('menopausa_user_name', data.name);
    }
    onComplete(data);
  };

  const updateData = (key, value) => {
    setData(prev => {
      const newData = { ...prev, [key]: value };
      // Salvar dados parciais para não perder progresso
      accountStorage.setItem(ONBOARDING_DATA_KEY, JSON.stringify(newData));
      return newData;
    });
  };

  const toggleSymptom = (symptomId) => {
    setData(prev => {
      const newData = {
        ...prev,
        symptoms: prev.symptoms.includes(symptomId)
          ? prev.symptoms.filter(s => s !== symptomId)
          : [...prev.symptoms, symptomId]
      };
      // Salvar dados parciais para não perder progresso
      accountStorage.setItem(ONBOARDING_DATA_KEY, JSON.stringify(newData));
      return newData;
    });
  };

  // Verifica se pode avançar
  const canProceed = () => {
    switch (step) {
      case 1: return data.name.trim().length >= 2;
      case 2: return data.symptoms.length >= 1;
      case 3: return data.mainChallenge !== '';
      case 4: return true;
      case 5: return true;
      default: return false;
    }
  };

  // Sugestões personalizadas baseadas nas respostas
  const getPersonalizedSuggestions = () => {
    const suggestions = [];

    if (data.mainChallenge === 'peso') {
      suggestions.push({ id: 'nutriscan', title: 'NutriScan', desc: 'Análise de refeições por IA', icon: Camera });
      suggestions.push({ id: 'method', title: 'Fluxo 4D', desc: 'Plano para desinflamar', icon: Sparkles });
    }
    if (data.mainChallenge === 'sono' || data.symptoms.includes('insonia')) {
      suggestions.push({ id: 'reprograme', title: 'ReprogRAME-SE', desc: 'Técnicas para dormir melhor', icon: Brain });
    }
    if (data.mainChallenge === 'humor' || data.symptoms.includes('humor')) {
      suggestions.push({ id: 'journey', title: 'Minha Jornada', desc: 'Rastreie seus sintomas', icon: TrendingUp });
    }
    if (data.mainChallenge === 'energia') {
      suggestions.push({ id: 'method', title: 'Fluxo 4D', desc: 'Acelere seu metabolismo', icon: Zap });
    }

    return suggestions.slice(0, 3);
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-[#5A4D8B] to-[#3D3560] z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl" data-testid="onboarding-modal">
        {/* Header com Progresso */}
        <div className="bg-gradient-to-r from-[#5A4D8B] to-[#6B5B9A] p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium opacity-80">Passo {step} de {totalSteps}</span>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#A8D651]" />
              <span className="font-semibold">Serena</span>
            </div>
          </div>
          <div className="h-2 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#A8D651] rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Conteúdo */}
        <div className={`p-6 min-h-[400px] transition-opacity duration-200 ${isAnimating ? 'opacity-0' : 'opacity-100'}`}>

          {/* STEP 1: Nome e Boas-vindas */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-[#A8D651]/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Heart className="w-8 h-8 text-[#A8D651]" />
                </div>
                <h2 className="text-2xl font-serif font-bold text-[#5A4D8B] mb-2">
                  Bem-vinda ao Serena!
                </h2>
                <p className="text-gray-600">
                  Vamos personalizar sua jornada em 30 segundos
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Como você gostaria de ser chamada?
                </label>
                <input
                  type="text"
                  value={data.name}
                  onChange={(e) => updateData('name', e.target.value)}
                  placeholder="Seu nome ou apelido"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-[#5A4D8B] focus:outline-none transition-colors text-lg"
                  data-testid="onboarding-name-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: '35-44 anos', value: '35-44' },
                  { label: '45-50 anos', value: '45-50' },
                  { label: '51-55 anos', value: '51-55' },
                  { label: '56+ anos', value: '56+' },
                ].map((age) => (
                  <button
                    key={age.value}
                    onClick={() => updateData('age', age.value)}
                    className={`p-3 rounded-xl border-2 text-sm font-medium transition-all ${
                      data.age === age.value
                        ? 'border-[#5A4D8B] bg-[#5A4D8B]/10 text-[#5A4D8B]'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                    data-testid={`age-${age.value}`}
                  >
                    {age.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STEP 2: Sintomas */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="text-center">
                <h2 className="text-xl font-serif font-bold text-[#5A4D8B] mb-2">
                  Como você está se sentindo?
                </h2>
                <p className="text-gray-600 text-sm">
                  Selecione os sintomas que mais te afetam
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {SYMPTOMS.map((symptom) => {
                  const Icon = symptom.icon;
                  const isSelected = data.symptoms.includes(symptom.id);
                  return (
                    <button
                      key={symptom.id}
                      onClick={() => toggleSymptom(symptom.id)}
                      className={`p-4 rounded-xl border-2 text-left transition-all ${
                        isSelected
                          ? 'border-[#5A4D8B] bg-[#5A4D8B]/5'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      data-testid={`symptom-${symptom.id}`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
                            isSelected ? 'bg-[#5A4D8B]/20' : 'bg-gray-100'
                          }`}
                        >
                          <Icon
                            className="w-5 h-5"
                            style={{ color: isSelected ? symptom.color : '#81788F' }}
                          />
                        </div>
                        <span className={`text-sm font-medium ${isSelected ? 'text-[#5A4D8B]' : 'text-gray-700'}`}>
                          {symptom.label}
                        </span>
                      </div>
                      {isSelected && (
                        <div className="mt-2 flex justify-end">
                          <Check className="w-5 h-5 text-[#A8D651]" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-center text-gray-500">
                {data.symptoms.length}/6 selecionados
              </p>
            </div>
          )}

          {/* STEP 3: Maior Desafio */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="text-center">
                <h2 className="text-xl font-serif font-bold text-[#5A4D8B] mb-2">
                  Qual é seu maior desafio?
                </h2>
                <p className="text-gray-600 text-sm">
                  Vamos focar no que mais importa para você
                </p>
              </div>

              <div className="space-y-3">
                {CHALLENGES.map((challenge) => {
                  const Icon = challenge.icon;
                  const isSelected = data.mainChallenge === challenge.id;
                  return (
                    <button
                      key={challenge.id}
                      onClick={() => updateData('mainChallenge', challenge.id)}
                      className={`w-full p-4 rounded-xl border-2 flex items-center gap-4 transition-all ${
                        isSelected
                          ? 'border-[#5A4D8B] bg-[#5A4D8B]/5'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      data-testid={`challenge-${challenge.id}`}
                    >
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center"
                        style={{ backgroundColor: `${challenge.color}20` }}
                      >
                        <Icon className="w-6 h-6" style={{ color: challenge.color }} />
                      </div>
                      <span className={`text-base font-medium ${isSelected ? 'text-[#5A4D8B]' : 'text-gray-700'}`}>
                        {challenge.label}
                      </span>
                      {isSelected && (
                        <Check className="w-5 h-5 text-[#A8D651] ml-auto" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: Plano Personalizado */}
          {step === 4 && (
            <div className="space-y-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-[#A8D651]/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Star className="w-8 h-8 text-[#A8D651]" />
                </div>
                <h2 className="text-xl font-serif font-bold text-[#5A4D8B] mb-2">
                  Seu plano está pronto, {data.name.split(' ')[0]}!
                </h2>
                <p className="text-gray-600 text-sm">
                  Baseado no que você compartilhou, recomendamos:
                </p>
              </div>

              <div className="space-y-3">
                {getPersonalizedSuggestions().map((suggestion, idx) => {
                  const Icon = suggestion.icon;
                  return (
                    <div
                      key={suggestion.id}
                      className="bg-gradient-to-r from-gray-50 to-white p-4 rounded-xl border border-gray-100 flex items-center gap-4"
                    >
                      <div className="w-10 h-10 bg-[#5A4D8B]/10 rounded-lg flex items-center justify-center text-[#5A4D8B] font-bold">
                        {idx + 1}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-[#5A4D8B]">{suggestion.title}</p>
                        <p className="text-sm text-gray-600">{suggestion.desc}</p>
                      </div>
                      <Icon className="w-5 h-5 text-gray-400" />
                    </div>
                  );
                })}
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <p className="text-amber-800 text-sm">
                  <strong>Foco inicial:</strong> {
                    data.mainChallenge === 'peso' ? 'Vamos trabalhar seu metabolismo de forma gentil.' :
                    data.mainChallenge === 'sono' ? 'Vamos criar rituais para um sono reparador.' :
                    data.mainChallenge === 'humor' ? 'Vamos equilibrar seu bem-estar emocional.' :
                    'Vamos recarregar sua vitalidade.'
                  }
                </p>
              </div>
            </div>
          )}

          {/* STEP 5: Tutorial Rápido */}
          {step === 5 && (
            <div className="space-y-6">
              <div className="text-center">
                <h2 className="text-xl font-serif font-bold text-[#5A4D8B] mb-2">
                  Comece por aqui
                </h2>
                <p className="text-gray-600 text-sm">
                  3 ações simples para sua primeira semana
                </p>
              </div>

              <div className="space-y-4">
                {[
                  {
                    num: 1,
                    title: 'Registre seus sintomas',
                    desc: 'Em "Minha Jornada" → rastreie como você se sente',
                    icon: TrendingUp,
                    color: '#8E6BBF'
                  },
                  {
                    num: 2,
                    title: 'Escaneie uma refeição',
                    desc: 'No "NutriScan" → tire foto do seu prato',
                    icon: Camera,
                    color: '#6F3AA0'
                  },
                  {
                    num: 3,
                    title: 'Explore o Fluxo 4D',
                    desc: 'Conheça a jornada de 12 semanas e quatro fases',
                    icon: BookOpen,
                    color: '#5A9E8C'
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.num}
                      className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl"
                    >
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm"
                        style={{ backgroundColor: item.color }}
                      >
                        {item.num}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-gray-800">{item.title}</p>
                        <p className="text-sm text-gray-600">{item.desc}</p>
                      </div>
                      <Icon className="w-5 h-5" style={{ color: item.color }} />
                    </div>
                  );
                })}
              </div>

              <div className="bg-gradient-to-r from-[#5A4D8B]/10 to-[#A8D651]/10 rounded-xl p-4 text-center">
                <p className="text-[#5A4D8B] text-sm font-medium">
                  +50 pontos de boas-vindas te esperam! 🎉
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer com Botões */}
        <div className="p-6 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
          {step > 1 ? (
            <button
              onClick={handleBack}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors"
              data-testid="onboarding-back-btn"
            >
              <ChevronLeft className="w-5 h-5" />
              Voltar
            </button>
          ) : (
            <div />
          )}

          {step < totalSteps ? (
            <button
              onClick={handleNext}
              disabled={!canProceed()}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${
                canProceed()
                  ? 'bg-[#5A4D8B] text-white hover:bg-[#4A3D7B]'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }`}
              data-testid="onboarding-next-btn"
            >
              Continuar
              <ChevronRight className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={handleComplete}
              className="flex items-center gap-2 px-6 py-3 bg-[#A8D651] text-[#5A4D8B] rounded-xl font-semibold hover:bg-[#9BC548] transition-all"
              data-testid="onboarding-complete-btn"
            >
              Começar Jornada
              <Sparkles className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// Hook para verificar se precisa mostrar onboarding
export const useOnboarding = () => {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingData, setOnboardingData] = useState(null);

  useEffect(() => {
    const isComplete = accountStorage.getItem(ONBOARDING_KEY);
    const savedData = accountStorage.getItem(ONBOARDING_DATA_KEY);

    if (!isComplete) {
      setShowOnboarding(true);
    }

    if (savedData) {
      try {
        setOnboardingData(JSON.parse(savedData));
      } catch (e) {}
    }
  }, []);

  const completeOnboarding = (data) => {
    setOnboardingData(data);
    setShowOnboarding(false);
  };

  const resetOnboarding = () => {
    accountStorage.removeItem(ONBOARDING_KEY);
    accountStorage.removeItem(ONBOARDING_DATA_KEY);
    accountStorage.removeItem(ONBOARDING_STEP_KEY);
    setShowOnboarding(true);
    setOnboardingData(null);
  };

  return {
    showOnboarding,
    onboardingData,
    completeOnboarding,
    resetOnboarding,
  };
};

export default OnboardingFlow;
