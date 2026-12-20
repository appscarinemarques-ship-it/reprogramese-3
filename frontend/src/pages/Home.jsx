import {MOVEMENT_ENABLED} from '@/utils/movement';
import { accountStorage } from '@/utils/accountStorage';
import {EssentialDashboardOffer} from '@/components/FreemiumOffer';
import {isEssential} from '@/utils/freemium.mjs';
import React, { useState, useEffect } from 'react';
import { Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Clock, ChevronRight, ChevronLeft, ChevronDown, Moon, Sun, BookOpen, Target, Heart, Sparkles, CheckCircle2, Check, Star, Calendar, Coffee, Utensils, Droplet, Droplets, Bed, Zap, Menu, X, Home, TrendingUp, Brain, Flame, Leaf, CloudMoon, MessageCircle, RotateCcw, Award, Trophy, Bell, Lock, Stethoscope, Users, Wind, LogOut, Timer, Sunrise, Footprints, Crown, Activity, Scale, RefreshCw, CloudSun, Settings, ChevronUp, Thermometer, Pill, Ruler, HelpCircle, ShieldCheck } from 'lucide-react';
import DynamicCards from '@/components/DynamicCards';
import NutriScan from '@/pages/NutriScan';
import CatalogoAlimentacaoFuncional from '@/pages/CatalogoAlimentacaoFuncional';
import NotificationSettings from '@/components/NotificationSettings';
import UpgradeModal from '@/components/UpgradeModal';
import { LogoCompacto, LogoIcon } from '@/components/Logo';
import OnboardingFlow, { useOnboarding } from '@/components/OnboardingFlow';
import Jornada12Semanas from '@/components/Jornada12Semanas';
import Calculadoras from '@/components/Calculadoras';
import FluxoConfiguracaoObrigatorio from '@/components/FluxoConfiguracaoObrigatorio';
import MinhaContaPage from '@/components/MinhaContaPage';
import BastidoresDoCorpo from '@/components/BastidoresDoCorpo';
import GLP1TrackingPage from '@/components/GLP1Tracking';
import { toast } from '@/components/ui/sonner';
import { setNutritionMode, isAutonomyWeek, nutritionShortcutRoute } from '@/utils/nutricaoMode';
import useMeuMomentoAccess from '@/hooks/useMeuMomentoAccess';
import { dailyRoute } from '@/utils/dailyHome';
import { formatarNome } from '@/utils/nome';
import { includeEditorialProgress, readJourneyProgress } from '@/utils/journeyProgress';
import './MeuMomento.css';

// Imagens elegantes para substituir emojis
const ELEGANT_IMAGES = {
  brain: "https://images.unsplash.com/photo-1549925245-f20a1bac6454?w=80&h=80&fit=crop",
  sunrise: "https://images.unsplash.com/photo-1660226837343-e9897d19b167?w=80&h=80&fit=crop",
  protein: "https://images.unsplash.com/photo-1642689690565-bf0afb7eb41e?w=80&h=80&fit=crop",
  water: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=80&h=80&fit=crop",
  walking: "https://images.unsplash.com/photo-1586180502907-c167893fa612?w=80&h=80&fit=crop",
  sleep: "https://images.unsplash.com/photo-1517912191359-67659f8690a2?w=80&h=80&fit=crop",
};

// Componente para ícone elegante (Lucide)
const ElegantIcon = ({ icon: Icon, color = "#5C3B87", size = 24 }) => (
  <div style={{
    width: size + 12,
    height: size + 12,
    borderRadius: '12px',
    background: `${color}15`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  }}>
    <Icon size={size} color={color} strokeWidth={1.5} />
  </div>
);

const OFFICIAL_SECTIONS = new Set(['inicio', 'home', 'alimentacao-funcional', 'nutriscan', 'glp1', 'glp1-seguranca']);

const normalizeSection = (section) => {
  if (['plenapausa', 'nutricao-estrategica', 'nutricao-funcional', 'nutrition'].includes(section)) return 'alimentacao-funcional';
  if (['reprograme', 'reprograme-se', 'regulacao'].includes(section)) return 'home';
  if (['method', 'fluxo4d', 'journey', 'jornada', 'dashboard-fase'].includes(section)) return 'home';
  return OFFICIAL_SECTIONS.has(section) ? section : 'home';
};

const ReprogrameSeApp = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const abrirSemana = React.useCallback((numero, view) => {
    const semana = Number(numero);
    if (Number.isInteger(semana) && semana >= 1 && semana <= 12) {
      navigate(`/semana-${semana}?conteudos=1${view==='semana'?'&visao=semana':''}`);
    }
  }, [navigate]);
  const abrirNutriçãoSemanal = React.useCallback((numero, modo) => {
    const semana = Number(numero);
    if (Number.isInteger(semana) && semana >= 1 && semana <= 12 && ['guiada', 'livre'].includes(modo)) {
      const modoEfetivo = isAutonomyWeek(semana) ? "livre" : modo;
      setNutritionMode(semana, modoEfetivo);
      navigate(`/nutricao-${modoEfetivo}/${semana}`);
    }
  }, [navigate]);
  const abrirFase = React.useCallback((fase) => {
    const semanaInicial = { 1: 1, 2: 4, 3: 7, 4: 10 }[Number(fase)];
    if (semanaInicial > 12) {
      navigate('/');
      return;
    }
    abrirSemana(semanaInicial || fase);
  }, [abrirSemana, navigate]);
  const activeSection = normalizeSection(new URLSearchParams(location.search).get('section'));
  const goToSection = React.useCallback((section) => {
    const next = normalizeSection(section);
    if (next === 'glp1-seguranca') { navigate('/glp1-seguranca'); return; }
    const params = new URLSearchParams(location.search);
    params.set('section', next);
    params.delete('view');
    navigate({ pathname: '/fluxo-4d', search: '?' + params.toString() });
  }, [location.search, navigate]);
  useEffect(() => {
    if (activeSection === 'glp1-seguranca') navigate('/glp1-seguranca', { replace: true });
  }, [activeSection, navigate]);
  const [showQuote, setShowQuote] = useState(false);
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [dailyProgress, setDailyProgress] = useState({});
  const [menuOpen, setMenuOpen] = useState(false);
  const [userPoints, setUserPoints] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(12);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showNotificationSettings, setShowNotificationSettings] = useState(false);
  const [showPerfilMetabolico, setShowPerfilMetabolico] = useState(false);
  const [showConfigSubmenu, setShowConfigSubmenu] = useState(false);
  const [userId] = useState(() => localStorage.getItem('menopausa_user_id') || 'guest');
  const momentAccess = useMeuMomentoAccess(userId);
  const semanaAtualAlimentacao = isEssential(user) ? 1 : includeEditorialProgress(readJourneyProgress(userId)).currentWeek;
  const [nomePreferido, setNomePreferido] = useState(() => accountStorage.getItem('nome_preferido') || '');
  const [dadosPerfil, setDadosPerfil] = useState(null);

  // Estados para Fluxo de Configuração Obrigatória
  const [configComplete, setConfigComplete] = useState(true); // Default true, será verificado
  const [checkingConfig, setCheckingConfig] = useState(true);
  const [showMinhaContaPage, setShowMinhaContaPage] = useState(false);

  // Estado para Resumo de Onboarding (antes do Diagnóstico NeuroMetabólico)
  const [showOnboardingResumo, setShowOnboardingResumo] = useState(false);
  const [onboardingDadosPerfil, setOnboardingDadosPerfil] = useState(null);

  const [hormonioAtivo, setHormonioAtivo] = useState(0);
  const [fluxoTab, setFluxoTab] = useState('ciclo');
  const [faseTab, setFaseTab] = useState('menu'); // menu = tela inicial com cards
  const [testeRespostas, setTesteRespostas] = useState({});
  const [faseResultado, setFaseResultado] = useState(null);
  const [testeStep, setTesteStep] = useState(1); // 1=perguntas fase, 2=sintomas, 3=desafio, 4=resultado
  const [sintomasSelecionados, setSintomasSelecionados] = useState([]);
  const [desafiosSelecionados, setDesafiosSelecionados] = useState([]);
  const [desafiosPrincipais, setDesafiosPrincipais] = useState([]);

  // Estado para modal de primeiro acesso ao Radar (REMOVIDO)

  // Estado para Minha Jornada Personalizada
  const [showJornadaPersonalizada, setShowJornadaPersonalizada] = useState(false);
  const [resultadoQuizJornada, setResultadoQuizJornada] = useState(null);

  // Estados para Home Dinâmica
  const [faseAtiva, setFaseAtiva] = useState(null);
  const [favoritos, setFavoritos] = useState(() => {
    const saved = accountStorage.getItem('home_favoritos');
    return saved ? JSON.parse(saved) : [];
  });
  const [ferramentasMaisUsadas, setFerramentasMaisUsadas] = useState([]);
  const [receitasFavoritas, setReceitasFavoritas] = useState([]);

  // Onboarding hook
  const { showOnboarding, onboardingData, completeOnboarding } = useOnboarding();

  // Verificar se é primeira visita

  // Estado do plano do usuário e modal de upgrade
  const [userPlan, setUserPlan] = useState(() => accountStorage.getItem('menopausa_user_plan') || 'essencial');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeFeature, setUpgradeFeature] = useState('default');

  // Handler para completar onboarding com Quick Win
  const handleOnboardingComplete = (data) => {
    completeOnboarding(data);
    accountStorage.setItem('menopausa_first_visit_done', 'true');
    // Quick Win: +50 pontos de boas-vindas
    setTimeout(() => {
      toast.success('Parabéns! +50 pontos de boas-vindas!', {
        description: 'Seu perfil foi criado com sucesso!',
        duration: 4000,
      });
    }, 500);
  };

  // ========== FUNÇÕES PARA HOME DINÂMICA ==========

  // Detectar fase ativa atual
  useEffect(() => {
    const detectarFaseAtiva = () => {
      const faseData = accountStorage.getItem('fase_ativa');
      if (faseData) {
        const fase = JSON.parse(faseData);
        setFaseAtiva(fase);
      } else if (faseResultado && faseResultado.fase) {
        // Usar resultado do teste se não houver fase salva
        setFaseAtiva({
          nome: faseResultado.fase,
          tipo: faseResultado.fase.toLowerCase(),
          dataInicio: new Date().toISOString()
        });
      }
    };
    detectarFaseAtiva();
  }, [faseResultado]);

  // Carregar dados do perfil
  useEffect(() => {
    const carregarPerfil = async () => {
      try {
        const response = await fetch(`${process.env.REACT_APP_BACKEND_URL || ''}/api/configuracao/dados-completos/${userId}`);
        if (response.ok) {
          const data = await response.json();
          setDadosPerfil(data);
          if (data.perfil?.nome) {
            setNomePreferido(data.perfil.nome);
          }
        }
      } catch (error) {
        console.error('Erro ao carregar perfil:', error);
      }
    };
    if (userId && userId !== 'guest') {
      carregarPerfil();
    }
  }, [userId]);

  // Adicionar/remover favoritos
  const toggleFavorito = (item) => {
    const newFavoritos = favoritos.find(f => f.id === item.id)
      ? favoritos.filter(f => f.id !== item.id)
      : [...favoritos, item];

    setFavoritos(newFavoritos);
    accountStorage.setItem('home_favoritos', JSON.stringify(newFavoritos));

    toast.success(
      favoritos.find(f => f.id === item.id)
        ? 'Removido dos favoritos'
        : 'Adicionado aos favoritos!'
    );
  };

  // Rastrear ferramentas mais usadas
  const registrarUsoFerramenta = (ferramenta) => {
    const uso = JSON.parse(accountStorage.getItem('ferramentas_uso') || '{}');
    uso[ferramenta] = (uso[ferramenta] || 0) + 1;
    accountStorage.setItem('ferramentas_uso', JSON.stringify(uso));

    // Atualizar lista de mais usadas
    const sorted = Object.entries(uso)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([nome, count]) => ({ nome, count }));
    setFerramentasMaisUsadas(sorted);
  };

  // Buscar nome preferido do usuário ao carregar
  useEffect(() => {
    const fetchNomePreferido = async () => {
      if (!userId || userId === 'guest') return;

      try {
        // Buscar do backend
        const response = await fetch(`${process.env.REACT_APP_BACKEND_URL || ''}/api/auth/me`, {
          credentials: 'include'
        });

        if (response.ok) {
          const userData = await response.json();
          const nome = userData.nome_preferido || userData.name || '';
          if (nome) {
            setNomePreferido(nome);
            accountStorage.setItem('nome_preferido', nome);
          }
        }
      } catch (error) {
        console.error('Erro ao buscar nome preferido:', error);
        // Tentar do localStorage como fallback
        const nomeLocal = accountStorage.getItem('nome_preferido');
        if (nomeLocal) setNomePreferido(nomeLocal);
      }
    };

    fetchNomePreferido();
  }, [userId]);

  // Verificar se usuário completou configuração inicial
  useEffect(() => {
    const verificarConfiguracao = async () => {
      if (!userId || userId === 'guest') {
        setCheckingConfig(false);
        setConfigComplete(true); // Guest pode acessar
        return;
      }

      try {
        const API_URL = process.env.REACT_APP_BACKEND_URL || '';
        const response = await fetch(`${API_URL}/api/configuracao/status/${userId}`);
        const data = await response.json();

        setConfigComplete(data.config_complete || false);
      } catch (error) {
        console.error('Erro ao verificar configuração:', error);
        // Em caso de erro, permitir acesso (fallback)
        setConfigComplete(true);
      } finally {
        setCheckingConfig(false);
      }
    };

    verificarConfiguracao();
  }, [userId]);

  // Carregar ferramentas mais usadas
  useEffect(() => {
    const uso = JSON.parse(accountStorage.getItem('ferramentas_uso') || '{}');
    const sorted = Object.entries(uso)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([nome, count]) => ({ nome, count }));
    setFerramentasMaisUsadas(sorted);
  }, []);

  // ========== DETECTAR SE DEVE ABRIR RADAR QUIZ AUTOMATICAMENTE ==========
  useEffect(() => {
    const abrirRadarQuiz = accountStorage.getItem('abrir_radar_quiz');

    if (abrirRadarQuiz === 'true') {
      // Limpar flags antigas de onboarding; a entrada agora é o ReprogrAme-se 4 Fases
      accountStorage.removeItem('abrir_radar_quiz');
      accountStorage.removeItem('onboarding_em_andamento');
      accountStorage.removeItem('onboarding_etapa');
      accountStorage.removeItem('abrir_radar_automatico');

      // 'home' agora apresenta diretamente o ReprogrAme-se 4 Fases
      goToSection('home');
    }
  }, [goToSection]);

  // ========== MOSTRAR MODAL PRIMEIRO ACESSO AO RADAR (REMOVIDO) ==========

  // ========== DETECTAR FASE RECOMENDADA DO DIAGNÓSTICO ==========
  // Se veio do Diagnóstico NeuroMetabólico, abrir fase recomendada automaticamente
  useEffect(() => {
    const faseRecomendada = accountStorage.getItem('fase_recomendada');

    if (faseRecomendada) {
      const faseNum = parseInt(faseRecomendada);

      // Recomendações legadas de fase agora abrem a primeira semana correspondente.
      abrirFase(faseNum);

      // Limpar o localStorage para não abrir novamente
      accountStorage.removeItem('fase_recomendada');
    }

    // Listener para evento customizado de abrir fase
    const handleAbrirFase = (event) => {
      const { fase } = event.detail;
      if (fase) {
        abrirFase(fase);
        accountStorage.removeItem('fase_recomendada');
      }
    };

    window.addEventListener('abrirFaseRecomendada', handleAbrirFase);

    return () => {
      window.removeEventListener('abrirFaseRecomendada', handleAbrirFase);
    };
  }, [abrirFase]);

  // Definir fase ativa manualmente
  const setarFaseAtiva = (fase) => {
    const faseData = {
      nome: fase,
      tipo: fase.toLowerCase(),
      dataInicio: new Date().toISOString()
    };
    setFaseAtiva(faseData);
    accountStorage.setItem('fase_ativa', JSON.stringify(faseData));
    toast.success(`Fase ${fase} ativada!`);
  };

  // Função para verificar se feature é PRO
  const isProFeature = (feature) => {
    const proFeatures = ['semana2', 'semana3', 'semana4', 'hormonios_completo', 'rituais_avancados'];
    return proFeatures.includes(feature);
  };

  // Função para mostrar modal de upgrade
  const handleProFeatureClick = (feature) => {
    // Durante o beta, não travar - apenas mostrar modal informativo
    setUpgradeFeature(feature);
    setShowUpgradeModal(true);
  };

  // Array de frases motivacionais para rodízio
  const motivationalQuotes = [
    "Mesmo em silêncio, mesmo sem aplausos, eu sigo.",
    "A leveza que eu quero nasce da rotina que eu escolho.",
    "Meu corpo não é o inimigo. Ele é o registro da minha história.",
    "Vontade oscila. Decisão sustenta.",
    "Eu não controlo meu corpo pela força. Eu lidero meu corpo pela clareza.",
    "No silêncio, na repetição e sem aplausos, o corpo aprende.",
    "O metabolismo não é o fim de uma era, é o começo de uma nova liberdade.",
    "Você é mais forte, mais sábia e mais você mesma do que nunca.",
    "Desistir é reação. Eu ajo por direção.",
    "Exaustão não é fracasso. É sinal de ajuste.",
    "Recuperar energia também é estratégia.",
    "Eu escolho consciência, não anestesia.",
  ];
  const quoteCount = motivationalQuotes.length;

  useEffect(() => {
    const interval = setInterval(() => {
      setShowQuote(prev => !prev);
      if (showQuote) {
        setQuoteIndex((prev) => (prev + 1) % quoteCount);
      }
    }, 8000);
    return () => clearInterval(interval);
  }, [showQuote, quoteCount]);

  // Micro-aprendizados (Sabia que...?) - Com ícones elegantes
  const microLearnings = [
    { icon: Brain, color: "#5C3B87", text: "A luz natural pela manhã pode ajudar a organizar o ritmo do dia. Escolha um hábito simples que caiba na sua rotina." },
    { icon: Sunrise, color: "#6F3AA0", text: "Luz solar matinal regula seu relógio biológico e melhora o sono à noite. Apenas 10 minutos funcionam!" },
    { icon: Activity, color: "#5A9E8C", text: "Proteína acelera seu metabolismo em até 30% por 3 horas. Coma no café da manhã!" },
    { icon: Droplet, color: "#7C3FB0", text: "Água com limão ativa o sistema digestivo e acelera a queima de gordura. Comece o dia assim!" },
    { icon: Footprints, color: "#EDE5F7", text: "Caminhada leve após as refeições reduz picos de açúcar em 30%. Apenas 3 minutos funcionam!" },
    { icon: Moon, color: "#6366F1", text: "Uma rotina de sono regular pode apoiar disposição e bem-estar. Ajuste os horários à sua realidade." }
  ];

  // Badges conquistados - Com ícones Lucide elegantes
  const badges = [
    { id: 1, name: "Primeira Semana", icon: Target, color: "#5A9E8C", unlocked: true, points: 50 },
    { id: 2, name: "Rainha da Constância", icon: Crown, color: "#6F3AA0", unlocked: currentStreak >= 7, points: 100 },
    { id: 3, name: "Mês Perfeito", icon: Star, color: "#EDE5F7", unlocked: false, points: 500 },
    { id: 4, name: "Transformação Visível", icon: Sparkles, color: "#6F3AA0", unlocked: false, points: 250 }
  ];

  // Navegação lateral: jornada ReprogrAme-se e página única de Nutrição Estratégica.
  const sections = [
    { id: 'alimentacao-funcional', title: "Escolher e registrar", subtitle: "Nutrição Guiada e Livre", icon: Utensils, gradient: "var(--rp-t1)", textColor: "var(--rp-plum)" },
    { id: 'glp1-seguranca', title: 'Scan Seguro das canetas emagrecedoras (GLP-1)', subtitle: 'Conferência demonstrativa de lotes', icon: ShieldCheck, gradient: 'linear-gradient(135deg, #5A9E8C 0%, #2F7D68 100%)', textColor: '#FFFFFF' },
  ];

  const toggleDailyProgress = (activity) => {
    const newProgress = { ...dailyProgress, [activity]: !dailyProgress[activity] };
    setDailyProgress(newProgress);

    if (!dailyProgress[activity]) {
      setUserPoints(prev => prev + 10);
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 1500);
    }
  };

  const weeklyProgress = [
    { day: 'Seg', completed: 7, total: 9, percentage: 78 },
    { day: 'Ter', completed: 8, total: 9, percentage: 89 },
    { day: 'Qua', completed: 6, total: 9, percentage: 67 },
    { day: 'Qui', completed: 9, total: 9, percentage: 100 },
    { day: 'Sex', completed: 7, total: 9, percentage: 78 },
    { day: 'Sab', completed: 5, total: 9, percentage: 56 },
    { day: 'Dom', completed: 8, total: 9, percentage: 89 }
  ];


  const currentSection = sections.find(s => s.id === activeSection) || null;

  // Handler para iniciar jornada (primeira visita)
  const handleStartJourney = () => {
    accountStorage.setItem('menopausa_first_visit_done', 'true');
    accountStorage.setItem('menopausa_last_visit', new Date().toISOString());
    goToSection('journey');
  };

  // Informações das fases do metabolismo (definido fora do switch para uso global)
  const faseInfo = {
    desinflamar: { titulo: 'Desinflamar', cor: '#7C3FB0', corTexto: '#6A3A9F', descricao: 'Organize a rotina de sono, alimentação e autocuidado para iniciar a jornada com constância.', boaNoticia: 'Mudanças graduais começam com passos possíveis.', bastidores: ['Sono e ritmo diário', 'Hidratação e variedade', 'Pausas e relaxamento'], sinais: ['Rotina mais organizada', 'Mais atenção à fome e saciedade', 'Pequenos hábitos em andamento'], dicas: ['Defina horários realistas', 'Inclua alimentos variados', 'Escolha uma prática de relaxamento'], frase: 'Começar com o que é possível cria espaço para avançar.' },
    reequilibrar: { titulo: 'Reequilibrar', cor: '#6F3AA0', corTexto: '#5C3B87', descricao: 'Observe fome, saciedade, escolhas alimentares e padrões da rotina com curiosidade e sem julgamento.', boaNoticia: 'Compreender seus padrões ajuda a planejar mudanças sustentáveis.', bastidores: ['Saúde intestinal', 'Curva glicêmica e mente', 'Fome e saciedade'], sinais: ['Refeições mais regulares', 'Variedade alimentar', 'Percepção dos sinais do corpo'], dicas: ['Aumente fibras gradualmente', 'Planeje opções simples', 'Faça pausas durante as refeições'], frase: 'Reequilibrar é ajustar sem recorrer a regras extremas.' },
    fortalecer: { titulo: 'Fortalecer', cor: '#6A3A9F', corTexto: '#5C3B87', descricao: 'Fortaleça hábitos de alimentação e movimento que apoiem sua energia e sua rotina.', boaNoticia: 'A consistência permite construir avanços ao longo do tempo.', bastidores: ['Fortalecimento', 'Movimento possível', 'Recuperação e energia'], sinais: ['Mais regularidade', 'Atividades adequadas à sua condição', 'Hábitos que cabem no dia a dia'], dicas: ['Escolha movimento seguro', 'Planeje refeições satisfatórias', 'Respeite descanso e recuperação'], frase: 'Fortalecer é avançar com estratégia e respeito ao seu ritmo.' },
    sustentar: { titulo: 'Sustentar', cor: '#8D6BB5', corTexto: '#6F3AA0', descricao: 'Pratique flexibilidade, autonomia e ajustes para manter o que funciona na vida real.', boaNoticia: 'A manutenção se constrói com escolhas adaptáveis.', bastidores: ['Flexibilidade alimentar', 'Planejamento possível', 'Continuidade sem perfeccionismo'], sinais: ['Capacidade de retomar após imprevistos', 'Hábitos flexíveis', 'Autonomia nas escolhas'], dicas: ['Prepare alternativas para dias difíceis', 'Observe bem-estar além do peso', 'Busque apoio individual quando necessário'], frase: 'Sustentar é continuar ajustando a jornada à sua vida.' }
  };

  const renderContent = () => {
    switch(activeSection) {
      case 'inicio':
      case 'home':
        return (
          <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 1rem' }}>
            <Jornada12Semanas
              key={userId}
              view={activeSection === 'inicio' ? 'inicio' : 'jornada'}
              onOpenWeek={abrirSemana}
              onOpenToday={(week) => navigate(dailyRoute(week))}
              onOpenCora={() => window.dispatchEvent(new Event("reprograme:open-cora"))}
              onOpenProgress={() => navigate("/progresso")}
              onOpenMovement={MOVEMENT_ENABLED ? () => navigate("/meu-ritmo") : undefined}
              onOpenLibrary={() => navigate("/biblioteca")}
              onOpenJourney={() => goToSection("home")}
              onOpenMoment={momentAccess.enabled ? () => navigate("/meu-momento") : undefined}
              onReviewMoment={momentAccess.enabled ? () => navigate("/meu-momento?ferramenta=quiz") : undefined}
              onOpenContinuity={() => navigate("/semana-12?conteudos=1&plano=1")}
              onBrowseRecipes={(week) => navigate(`/nutricao-livre/${week}?view=alimentacao&origem=metodo`)}
              onOpenFreePlan={(week) => navigate(`/nutricao-livre/${week}?view=planning&origem=metodo`)}
              onOpenNutriScan={() => goToSection('nutriscan')}
              onOpenStrategy={() => goToSection('alimentacao-funcional')}
              userScope={userId}
            />
          </div>
        );

      case 'nutriscan':
        return <NutriScan afterScanner={<button type="button" className="jf-entry" data-testid="nutriscan-abrir-jejum" onClick={()=>navigate('/jejum-inteligente')}><Clock size={28} aria-hidden="true"/><span><strong>Jejum Inteligente</strong><small>Conheça seu ritmo. Organize seus intervalos alimentares com segurança.</small></span><ChevronRight size={20} aria-hidden="true"/></button>} />;
      case 'glp1':
        return <GLP1TrackingPage onBack={() => goToSection('home')} onOpenScan={() => goToSection('glp1-seguranca')} />;
      case 'glp1-seguranca':
        return null;
      case 'alimentacao-funcional':
        return <Navigate to={nutritionShortcutRoute(semanaAtualAlimentacao, location.search)} replace />;
      case 'alimentacao-funcional-legado':
        return <div><div className="rp-week-plan-grid">{Array.from({length:12},(_,i)=>i+1).map(w=><div key={w} className={'rp-week-plan-card' + (w === semanaAtualAlimentacao ? ' is-current' : '')} aria-current={w === semanaAtualAlimentacao ? 'step' : undefined} data-testid={`alimentacao-semana-${w}`}><strong>Semana {w}{w === semanaAtualAlimentacao && <span className="rp-week-plan-badge" data-testid="alimentacao-semana-atual">Semana atual</span>}</strong><div className="rp-week-plan-actions">{w<10 && <button type="button" className="rp-week-plan-btn is-primary" data-testid={`alimentacao-semana-${w}-guiada`} onClick={()=>abrirNutriçãoSemanal(w,'guiada')}>Guiada</button>}<button type="button" className="rp-week-plan-btn" data-testid={`alimentacao-semana-${w}-livre`} onClick={()=>abrirNutriçãoSemanal(w,'livre')}>Nutrição Livre</button></div></div>)}</div><CatalogoAlimentacaoFuncional /></div>;

      default:
        return <div className="text-gray-500">Seção em desenvolvimento...</div>;
    }
  };


  // Render Rituais Diários - Seção existente (manter como está)
  // A nova versão expandida está em RituaisDiarios.jsx e pode ser usada se necessário

  return (
    <div className="min-h-screen" style={{background: 'var(--rp-bg)'}}>
      {/* Verificação de Configuração Obrigatória */}
      {checkingConfig && (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #FBFAFD 0%, #F5F2FA 100%)'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: '60px',
              height: '60px',
              border: '4px solid #E9E2F2',
              borderTop: '4px solid #7C3FB0',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 1rem'
            }} />
            <p style={{ color: '#6B7280', fontSize: '1rem' }}>
              Carregando...
            </p>
          </div>
        </div>
      )}

      {/* Fluxo de Configuração Obrigatória - Bloqueia tudo até completar */}
      {!checkingConfig && !configComplete && (
        <FluxoConfiguracaoObrigatorio
          userId={userId}
          onComplete={() => {
            setConfigComplete(true);
            toast.success('🎉 Configuração completa! Bem-vinda ao ReprogrAme-se!');
          }}
        />
      )}

      {/* Página Minha Conta (separada) */}
      {!checkingConfig && configComplete && showMinhaContaPage && (
        <MinhaContaPage
          userId={userId}
          onBack={() => setShowMinhaContaPage(false)}
        />
      )}

      {/* Conteúdo Principal - Só aparece após config_complete = true */}
      {!checkingConfig && configComplete && !showMinhaContaPage && (
        <>

      {/* ========== CONTEÚDO PRINCIPAL ========== */}

      {/* ========== TELA DE RESUMO DE ONBOARDING (Antes do Diagnóstico Metabólico) ========== */}
      {showOnboardingResumo && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'linear-gradient(180deg, #E7F5F1 0%, #E7F5F1 50%, #E7F5F1 100%)',
          zIndex: 9999,
          overflowY: 'auto',
          padding: '2rem 1rem'
        }}>
          <div style={{ width: '100%', maxWidth: '600px', margin: '0 auto' }}>
            <div style={{
              background: 'white',
              borderRadius: '24px',
              padding: '2rem',
              boxShadow: '0 8px 32px rgba(0,0,0,0.08)'
            }}>
              <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                <div style={{
                  width: '70px',
                  height: '70px',
                  margin: '0 auto 1rem',
                  background: 'linear-gradient(135deg, #5A9E8C, #5A9E8C)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Sparkles size={35} color="white" />
                </div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#5C3B87', margin: '0 0 0.5rem' }}>
                  Olá, {onboardingDadosPerfil?.nome?.split(' ')[0] || nomePreferido?.split(' ')[0] || 'Querida'}!
                </h2>
                <p style={{ fontSize: '0.95rem', color: '#6B7280', margin: 0 }}>
                  Bem-vinda ao ReprogrAME-SE
                </p>
              </div>

              <div style={{
                background: '#E7F5F1',
                borderRadius: '16px',
                padding: '1.5rem',
                marginBottom: '1.5rem'
              }}>
                <p style={{ fontSize: '0.95rem', fontWeight: 600, color: '#2F5E54', margin: '0 0 1rem' }}>
                  Já sabemos algumas informações importantes sobre você:
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {onboardingDadosPerfil?.data_nascimento && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.9rem', color: '#5D5870' }}>Idade:</span>
                      <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#2F5E54' }}>
                        {new Date().getFullYear() - new Date(onboardingDadosPerfil.data_nascimento).getFullYear()} anos
                      </span>
                    </div>
                  )}

                  {onboardingDadosPerfil?.peso && onboardingDadosPerfil?.altura && (() => {
                    const alturaM = parseFloat(onboardingDadosPerfil.altura) / 100;
                    const imc = (parseFloat(onboardingDadosPerfil.peso) / (alturaM * alturaM)).toFixed(1);
                    const classificacao = imc < 18.5 ? 'Abaixo do peso' : imc < 25 ? 'Peso normal' : imc < 30 ? 'Sobrepeso' : 'Obesidade';
                    return (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.9rem', color: '#5D5870' }}>IMC:</span>
                        <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#2F5E54' }}>{imc} — {classificacao}</span>
                      </div>
                    );
                  })()}

                  {faseResultado && faseInfo[faseResultado] && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.9rem', color: '#5D5870' }}>Fase do ReprogrAme-se:</span>
                      <span style={{ fontSize: '0.9rem', fontWeight: 600, color: faseInfo[faseResultado].corTexto || faseInfo[faseResultado].cor }}>
                        {faseInfo[faseResultado].titulo}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div style={{ fontSize: '0.95rem', lineHeight: '1.8', color: '#5D5870', marginBottom: '1.5rem' }}>
                <p style={{ margin: '0 0 1rem 0' }}>
                  Esses dados já ajudam a entender como seu corpo está funcionando neste momento.
                </p>

                <p style={{ margin: '0 0 1rem 0' }}>
                  Agora você pode explorar todas as funcionalidades da plataforma para alcançar seu objetivo: <strong style={{ color: '#5A9E8C' }}>{onboardingDadosPerfil?.objetivo || 'Bem-estar geral'}</strong>.
                </p>
              </div>

              <button
                onClick={() => {
                  // Limpar estado de onboarding
                  accountStorage.removeItem('onboarding_em_andamento');
                  accountStorage.removeItem('onboarding_etapa');

                  // Fechar resumo e voltar para Home
                  setShowOnboardingResumo(false);
                  goToSection('home');

                  // Reset do quiz para não mostrar resultado antigo
                  setFaseTab('menu');
                  setTesteStep(1);
                }}
                data-testid="btn-finalizar-onboarding"
                style={{
                  width: '100%',
                  padding: '1.25rem',
                  background: 'linear-gradient(135deg, #5A9E8C, #5A9E8C)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '1.1rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  boxShadow: '0 8px 24px rgba(16, 185, 129, 0.3)'
                }}
              >
                Continuar <ChevronRight size={22} />
              </button>
            </div>
          </div>
        </div>
      )}


      {/* Estilos Unificados */}
      <style>{`
        .unified-card {
          background: #FFFFFF;
          padding: 2rem;
          border-radius: 12px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.08);
          margin-bottom: 2rem;
        }
        .unified-heading {
          font-size: 1.75rem;
          font-weight: 600;
          color: #5C3B87;
          margin-bottom: 1.5rem;
          font-family: 'Playfair Display', serif;
        }
        .unified-text {
          font-size: 1rem;
          color: #5D5870;
          line-height: 1.7;
        }
        .unified-accent-box {
          background: #F5F2FA;
          padding: 1.5rem;
          border-radius: 12px;
          border-left: 4px solid #5C3B87;
          margin-bottom: 1.5rem;
        }
      `}</style>
      {showConfetti && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-[100]">
          {[...Array(30)].map((_, i) => (
            <div key={i} className="absolute" style={{
              left: Math.random() * 100 + '%',
              top: '-10px',
              animation: `fall ${2 + Math.random()}s linear forwards`,
              fontSize: '24px'
            }}>
              ⭐
            </div>
          ))}
        </div>
      )}

      <style>{`
        @keyframes fall {
          to {
            transform: translateY(100vh) rotate(360deg);
            opacity: 0;
          }
        }
        .hero {
          background: linear-gradient(135deg, #5C3B87 0%, #7C3FB0 100%);
          color: white;
          padding: 3rem 2rem;
          border-radius: 1rem;
          text-align: center;
        }
        .hero h2 { font-size: 2.5rem; font-weight: 800; margin-bottom: 1rem; }
        .hero p { font-size: 1.25rem; opacity: 0.9; }
        .hero .subtitle { margin-top: 1rem; font-weight: 600; color: #CCFF00; }

        .card {
          background: white;
          padding: 2rem;
          border-radius: 1rem;
          box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
        }
        .card h3 { font-size: 1.5rem; font-weight: 700; margin-bottom: 1rem; color: #1F2937; }
        .card ul { list-style: disc; padding-left: 1.5rem; color: #5D5870; }

        .info-box {
          padding: 1.5rem;
          border-radius: 0.75rem;
          border-left: 4px solid;
        }
        .info-box.info { background: #EFF6FF; border-color: #7C3FB0; color: #5C3B87; }
        .info-box.warning { background: #F0E9F8; border-color: #6F3AA0; color: #5C3B87; }
        .info-box.success { background: #E7F5F1; border-color: #22C55E; color: #2F5E54; }

        .timeline { border-left: 2px solid #E9E2F2; padding-left: 1.5rem; margin-left: 0.5rem; }
        .timeline-item { position: relative; margin-bottom: 1.5rem; }
        .timeline-item::before {
          content: '';
          position: absolute;
          left: -1.9rem;
          top: 0.25rem;
          width: 0.75rem;
          height: 0.75rem;
          background: #5C3B87;
          border-radius: 50%;
        }

        .cta-button {
          background: #5C3B87;
          color: white;
          padding: 1rem 2rem;
          border-radius: 9999px;
          font-weight: 700;
          transition: all 0.2s;
          cursor: pointer;
        }
        .cta-button:hover { transform: scale(1.05); background: #4A3F6B; }

        .accordion-item { border: 1px solid #E9E2F2; border-radius: 0.5rem; margin-bottom: 0.5rem; overflow: hidden; }
        .accordion-header { padding: 1rem; background: #FBFAFD; display: flex; justify-content: space-between; cursor: pointer; font-weight: 600; }
        .accordion-content { padding: 1rem; background: white; border-top: 1px solid #E9E2F2; }

        .weeks-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1.5rem; }
        .week-card { background: white; padding: 1.5rem; border-radius: 1rem; border: 1px solid #E9E2F2; position: relative; }
        .week-number { position: absolute; top: -0.75rem; left: 1rem; background: #5A9E8C; color: white; padding: 0.25rem 0.75rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 700; }

        .quiz { background: #F5F2FA; padding: 2rem; border-radius: 1rem; }
        .checklist { display: grid; gap: 0.75rem; }
        .checklist-item { display: flex; items-center: center; gap: 0.75rem; cursor: pointer; }

        .affirmation { text-align: center; font-style: italic; color: #5C3B87; font-size: 1.25rem; margin: 2rem 0; }
      `}</style>


      <div className="flex">
        <main className="flex-1">
          {currentSection && (
            <div className="p-4 md:p-8 lg:p-12 flex items-center gap-4 md:gap-6" style={{ background: currentSection.gradient }}>
              {React.createElement(currentSection.icon, { size: 32, className: 'md:w-12 md:h-12', color: currentSection.textColor || 'white' })}
              <div className="min-w-0 flex-1">
                <h1 className="text-xl md:text-2xl lg:text-3xl" style={{ color: currentSection.textColor || '#FFFFFF', fontWeight: 700, wordBreak: 'break-word' }}>
                  {currentSection.title.includes('AME-SE') ? (
                    <>
                      {currentSection.title.split('AME-SE')[0]}
                      <span style={{ color: '#C9B5E5', fontWeight: 800 }}>AME-SE</span>
                    </>
                  ) : currentSection.title}
                </h1>
                <p className="text-sm md:text-base" style={{ color: currentSection.textColor || '#FFFFFF', opacity: 0.9, marginTop: '0.25rem' }}>{currentSection.subtitle}</p>

              </div>
              {activeSection === 'dracecilia' && (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <a href="https://www.instagram.com/draceciliafigueira" target="_blank" rel="noopener noreferrer" style={{ background: 'rgba(255,255,255,0.2)', padding: '0.5rem', borderRadius: '50%', display: 'flex' }}><svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg></a>
                  <a href="https://www.tiktok.com/@draceciliafigueira" target="_blank" rel="noopener noreferrer" style={{ background: 'rgba(255,255,255,0.2)', padding: '0.5rem', borderRadius: '50%', display: 'flex' }}><svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg></a>
                  <a href="https://www.facebook.com/draceciliafigueira" target="_blank" rel="noopener noreferrer" style={{ background: 'rgba(255,255,255,0.2)', padding: '0.5rem', borderRadius: '50%', display: 'flex' }}><svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg></a>
                  <a href="https://www.linkedin.com/in/draceciliafigueira" target="_blank" rel="noopener noreferrer" style={{ background: 'rgba(255,255,255,0.2)', padding: '0.5rem', borderRadius: '50%', display: 'flex' }}><svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg></a>
                </div>
              )}
            </div>
          )}
          <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 md:py-12">
            {renderContent()}
            {isEssential(user)&&['home','inicio'].includes(activeSection)&&!includeEditorialProgress(readJourneyProgress(userId)).completedWeeks.includes(1)&&<EssentialDashboardOffer/>}
          </div>
        </main>
      </div>

      {/* Modal de Configuração de Notificações */}
      {showNotificationSettings && (
        <NotificationSettings
          userId={userId}
          onClose={() => setShowNotificationSettings(false)}
        />
      )}

      {/* Página do Perfil Metabólico (Calculadoras) */}
      {showPerfilMetabolico && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: '#F5F2FA', overflow: 'auto' }}>
          <div style={{ maxWidth: '900px', margin: '0 auto', padding: '1rem' }}>
            {/* Header */}
            <div style={{ marginBottom: '1.5rem' }}>
              <button
                onClick={() => setShowPerfilMetabolico(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: 'transparent',
                  border: 'none',
                  color: '#5D5870',
                  cursor: 'pointer',
                  marginBottom: '1rem',
                  fontSize: '0.9rem'
                }}
              >
                <ChevronLeft size={20} />
                Voltar ao ReprogrAme-se 4 Fases
              </button>

              <div style={{
                background: 'linear-gradient(135deg, #5C3B87 0%, #5C3B87 100%)',
                borderRadius: '16px',
                padding: '1.5rem',
                color: 'white'
              }}>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                  Meu Perfil Metabólico
                </h1>
                <p style={{ fontSize: '0.9rem', opacity: 0.9, margin: 0 }}>
                  Configure suas metas personalizadas para o ReprogrAme-se 4 Fases
                </p>
              </div>
            </div>

            {/* Calculadoras */}
            <div style={{
              background: 'white',
              borderRadius: '16px',
              padding: '1.25rem',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
              border: '1px solid #DED4ED',
              marginBottom: '1.5rem'
            }}>
              <Calculadoras
                onIniciarFase={() => {
                  setShowPerfilMetabolico(false);
                  abrirSemana(1);
                }}
              />
            </div>

            {/* Botão para continuar para as fases */}
            <div style={{ textAlign: 'center', marginTop: '2rem', paddingBottom: '3rem' }}>
              <button
                onClick={() => {
                  setShowPerfilMetabolico(false);
                  abrirSemana(1);
                }}
                style={{
                  padding: '1.25rem 2.5rem',
                  background: 'linear-gradient(135deg, #5A9E8C 0%, #5A9E8C 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '50px',
                  fontSize: '1.1rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  boxShadow: '0 4px 20px rgba(16, 185, 129, 0.4)',
                }}
                data-testid="iniciar-fase1-btn"
              >
                Iniciar Fase 1 — Desinflamar
                <ChevronRight size={22} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Upgrade - Desabilitado para Beta */}
      {/*
      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        onUpgrade={() => {
          setShowUpgradeModal(false);
          goToSection('planos');
        }}
        feature={upgradeFeature}
      />
      */}

      {/* Página de Planos */}
      {/* Seção de Planos temporariamente desabilitada - será refeita */}
      {/* {activeSection === 'planos' && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: '#F5F2FA', overflow: 'auto' }}>
          <PlanosAssinatura
            onBack={() => goToSection('home')}
            onSelectPlan={(planId, billingPeriod) => {
              const planNames = { free: 'Gratuito', essencial: 'Essencial', pro: 'Pro' };
              const billingNames = { monthly: 'mensal', yearly: 'anual' };
              toast.success(`Obrigada pelo interesse no plano ${planNames[planId]} (${billingNames[billingPeriod]})!`, { description: 'Durante o período beta, você tem acesso total gratuito. Guardaremos sua escolha para quando o beta encerrar.' });
              goToSection('home');
            }}
          />
        </div>
      )} */}

      {/* A entrada principal agora abre diretamente o ReprogrAme-se 4 Fases. */}
        </>
      )}

      {/* CSS para animação de loading */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>

      {/* Cora - Assistente IA Contextual */}

    </div>
  );
};


export default ReprogrameSeApp;
