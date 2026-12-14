import { accountStorage } from '@/utils/accountStorage';
import React, { useState, useEffect } from 'react';
import { ChevronRight, ChevronLeft, Heart, Activity, Brain, Leaf, Users, Trophy, Stethoscope, Sparkles, Target, Thermometer, Check, AlertCircle, Scale, Moon, Zap, Flame } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

/**
 * FLUXO DE PRIMEIRO ACESSO - JORNADA DIAGNÓSTICA COMPLETA:
 * 1. CARDS "Conheça o Aplicativo"
 * 2. CONFIGURAÇÃO DO PERFIL (dados básicos)
 * 3. BOAS-VINDAS (texto explicativo)
 * 4. JORNADA DIAGNÓSTICA:
 *    4.1 Radar Metabólico (introdução)
 *    4.2 Mapa dos Sintomas
 *    4.3 Bastidores do Corpo (hormônios)
 *    4.4 Quiz: Em que fase estou?
 * 5. RESULTADO DO QUIZ (fase identificada)
 * 6. TELA DE RESUMO (antes do diagnóstico metabólico)
 * 7. DIAGNÓSTICO METABÓLICO COMPLETO → Dashboard
 */
const OnboardingCompleto = ({ userId, onComplete }) => {
  // Etapas principais do fluxo
  const [etapa, setEtapa] = useState(1);
  // 1: Cards apresentação
  // 2: Perfil básico
  // 3: Boas-vindas
  // 4: Jornada diagnóstica (subetapas)
  // 5: Resultado quiz fase
  // 6: Resumo pré-diagnóstico
  // 7: Finalização

  const [subEtapaDiagnostico, setSubEtapaDiagnostico] = useState(1);
  // 1: Radar (intro)
  // 2: Mapa Sintomas
  // 3: Bastidores Corpo
  // 4: Quiz Fase

  const [cardAtual, setCardAtual] = useState(0);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  // Dados do perfil
  const [dados, setDados] = useState({
    nome: '',
    data_nascimento: '',
    whatsapp: '',
    peso: '',
    altura: '',
    terapia_hormonal: null,
    medicacao: '',
    sintomas: [],
    objetivo: ''
  });

  // Dados da jornada diagnóstica
  const [sintomasSelecionados, setSintomasSelecionados] = useState([]);
  const [quizRespostas, setQuizRespostas] = useState({});
  const [quizStep, setQuizStep] = useState(1);
  const [faseIdentificada, setFaseIdentificada] = useState(null);
  const [hormonioAtivo, setHormonioAtivo] = useState(0);

  // ============== CONSTANTES ==============

  const SINTOMAS = [
    'Desconfortos e Inchaço',
    'Insônia',
    'Ganho de peso',
    'Fadiga',
    'Mudanças de humor',
    'Ansiedade',
    'Dor de cabeça',
    'Ressecamento',
    'Perda de memória',
    'Dores articulares',
    'Irritabilidade',
    'Baixa libido'
  ];

  const CARDS = [
    {
      icon: Activity,
      titulo: 'Radar Metabólico',
      descricao: 'Entenda como seus hormônios influenciam sintomas, energia, sono e metabolismo.',
      subdescricao: 'Monitore seu corpo e descubra padrões ao longo dos dias.',
      cor: '#6F3AA0'
    },
    {
      icon: Brain,
      titulo: 'ReprogRAME-SE',
      descricao: 'Corpo e mente precisam caminhar juntos.',
      subdescricao: 'Respiração guiada, técnicas de regulação emocional e rituais metabólicos. Inclui o Método 4R® — Reset Feminino.',
      cor: '#7C3FB0'
    },
    {
      icon: Leaf,
      titulo: 'Nutrição Estratégica',
      descricao: 'Descubra suas necessidades metabólicas reais alinhadas ao seu momento hormonal.',
      subdescricao: 'Inclui NutriScan (análise por foto) e Jejum Serena (adaptado paro metabolismo).',
      cor: '#5A9E8C'
    },
    {
      icon: Stethoscope,
      titulo: 'Dra. Cecília Figueira',
      descricao: 'Supervisão clínica de médica dedicada à saúde da mulher após os 40 anos.',
      subdescricao: 'Direcionamentos baseados em ciência e experiência clínica.',
      cor: '#6A3A9F'
    },
    {
      icon: Trophy,
      titulo: 'Gamificação Inteligente',
      descricao: 'Cada pequena conquista conta.',
      subdescricao: 'O app celebra consistência com pontos, badges e streaks.',
      cor: '#6F3AA0'
    },
    {
      icon: Users,
      titulo: 'Comunidade',
      descricao: 'Você não está sozinha.',
      subdescricao: 'Troca, acolhimento e apoio entre mulheres vivendo a mesma fase.',
      cor: '#7C3FB0'
    }
  ];

  const QUIZ_PERGUNTAS = [
    {
      id: 'ciclo',
      pergunta: 'Como está seu ciclo menstrual atualmente?',
      opcoes: [
        { valor: 'regular', texto: 'Regular (a cada 21-35 dias)', pontos: { pre: 3 } },
        { valor: 'irregular_leve', texto: 'Levemente irregular (variação de até 7 dias)', pontos: { peri_inicial: 3 } },
        { valor: 'irregular_forte', texto: 'Muito irregular ou intervalos longos', pontos: { peri_avancada: 3 } },
        { valor: 'ausente_menos_12', texto: 'Ausente há menos de 12 meses', pontos: { peri_avancada: 2, metabolismo: 2 } },
        { valor: 'ausente_mais_12', texto: 'Ausente há mais de 12 meses', pontos: { metabolismo: 3, pos: 2 } }
      ]
    },
    {
      id: 'idade',
      pergunta: 'Qual a sua faixa etária?',
      opcoes: [
        { valor: '35-40', texto: '35 a 40 anos', pontos: { pre: 3 } },
        { valor: '41-45', texto: '41 a 45 anos', pontos: { pre: 1, peri_inicial: 3 } },
        { valor: '46-50', texto: '46 a 50 anos', pontos: { peri_inicial: 2, peri_avancada: 3 } },
        { valor: '51-55', texto: '51 a 55 anos', pontos: { peri_avancada: 2, metabolismo: 3 } },
        { valor: '56+', texto: '56 anos ou mais', pontos: { metabolismo: 2, pos: 3 } }
      ]
    },
    {
      id: 'sintomas_principais',
      pergunta: 'Quais sintomas você mais sente?',
      opcoes: [
        { valor: 'leves', texto: 'TPM mais intensa, irritabilidade ocasional', pontos: { pre: 3, peri_inicial: 1 } },
        { valor: 'moderados', texto: 'Desconfortos e Inchaço, alterações de sono', pontos: { peri_inicial: 2, peri_avancada: 3 } },
        { valor: 'intensos', texto: 'Desconfortos e Inchaço frequentes, secura, fadiga', pontos: { peri_avancada: 2, metabolismo: 3 } },
        { valor: 'estabilizando', texto: 'Sintomas diminuindo, mas presentes', pontos: { metabolismo: 2, pos: 3 } }
      ]
    },
    {
      id: 'energia',
      pergunta: 'Como está sua energia e disposição?',
      opcoes: [
        { valor: 'boa', texto: 'Geralmente boa, com oscilações', pontos: { pre: 3 } },
        { valor: 'irregular', texto: 'Muito variável durante o mês', pontos: { peri_inicial: 3 } },
        { valor: 'baixa', texto: 'Frequentemente baixa', pontos: { peri_avancada: 3, metabolismo: 2 } },
        { valor: 'adaptando', texto: 'Melhorando com ajustes', pontos: { metabolismo: 2, pos: 3 } }
      ]
    }
  ];

  const HORMONIOS = [
    {
      nome: 'Estrogênio',
      icon: Heart,
      cor: '#6F3AA0',
      descricao: 'Controla ciclo, pele, ossos e humor. Na perimetabolismo, oscila causando desconfortos e inchaço e alterações emocionais.'
    },
    {
      nome: 'Progesterona',
      icon: Moon,
      cor: '#7C3FB0',
      descricao: 'Regula sono, ansiedade e prepara o útero. Sua queda afeta sono e aumenta ansiedade.'
    },
    {
      nome: 'Cortisol',
      icon: Zap,
      cor: '#6F3AA0',
      descricao: 'Hormônio do estresse. Com a queda hormonal, pode ficar cronicamente elevado, dificultando emagrecimento.'
    },
    {
      nome: 'Insulina',
      icon: Scale,
      cor: '#5A9E8C',
      descricao: 'Controla açúcar no sangue. A resistência insulínica aumenta no processo de emagrecimento, favorecendo acúmulo de gordura abdominal.'
    }
  ];

  const FASES_INFO = {
    pre: {
      nome: 'Preparação metabólica',
      cor: '#5A9E8C',
      descricao: 'Ciclos ainda regulares, mas com sinais sutis de mudança. Fase ideal para prevenção.',
      caracteristicas: ['Ciclos regulares', 'TPM pode intensificar', 'Energia oscilante'],
      recomendacao: 'Momento estratégico para construir hábitos que farão diferença nas próximas etapas.'
    },
    peri_inicial: {
      nome: 'Reorganização metabólica',
      cor: '#6F3AA0',
      descricao: 'Início das irregularidades. Hormônios começam a oscilar de forma mais perceptível.',
      caracteristicas: ['Ciclos começando a variar', 'Primeiras desconfortos e inchaço', 'Alterações de humor'],
      recomendacao: 'Fase com grande capacidade de resposta. Pequenos ajustes geram grandes resultados.'
    },
    peri_avancada: {
      nome: 'Ajuste metabólico',
      cor: '#6A3A9F',
      descricao: 'Oscilações hormonais intensas. Sintomas mais frequentes e impactantes.',
      caracteristicas: ['Ciclos muito irregulares', 'Desconfortos e Inchaço frequentes', 'Alterações de sono'],
      recomendacao: 'Não é falta de disciplina, é impacto hormonal real. Com a estratégia certa, é possível atravessar com equilíbrio.'
    },
    menopausa: {
      nome: 'Metabolismo',
      cor: '#7C3FB0',
      descricao: 'Confirmação após 12 meses sem menstruação. Corpo buscando novo equilíbrio.',
      caracteristicas: ['Ausência de menstruação', 'Sintomas podem persistir', 'Metabolismo desacelerando'],
      recomendacao: 'Disciplina deixa de ser estética. Passa a ser proteção metabólica.'
    },
    pos: {
      nome: 'Manutenção metabólica',
      cor: '#6366F1',
      descricao: 'Nova fase de estabilidade hormonal. Sintomas tendem a diminuir gradualmente.',
      caracteristicas: ['Hormônios estabilizados em níveis baixos', 'Sintomas diminuindo', 'Foco em manutenção'],
      recomendacao: 'Esta não é uma fase para combater o corpo. É uma fase para acolher e direcionar.'
    }
  };

  // ============== FUNÇÕES ==============

  const toggleSintoma = (sintoma) => {
    setDados(prev => ({
      ...prev,
      sintomas: prev.sintomas.includes(sintoma)
        ? prev.sintomas.filter(s => s !== sintoma)
        : [...prev.sintomas, sintoma]
    }));
  };

  const toggleSintomaDiagnostico = (sintoma) => {
    setSintomasSelecionados(prev =>
      prev.includes(sintoma)
        ? prev.filter(s => s !== sintoma)
        : [...prev, sintoma]
    );
  };

  const calcularFase = () => {
    const pontos = { pre: 0, peri_inicial: 0, peri_avancada: 0, menopausa: 0, pos: 0 };

    Object.values(quizRespostas).forEach(resposta => {
      if (resposta.pontos) {
        Object.entries(resposta.pontos).forEach(([fase, pts]) => {
          pontos[fase] += pts;
        });
      }
    });

    const fases = ['pre', 'peri_inicial', 'peri_avancada', 'metabolismo', 'pos'];
    let maxPontos = 0;
    let faseResultante = 'pre';

    fases.forEach(fase => {
      if (pontos[fase] > maxPontos) {
        maxPontos = pontos[fase];
        faseResultante = fase;
      }
    });

    return faseResultante;
  };

  const calcularIMC = () => {
    if (dados.peso && dados.altura) {
      const alturaM = parseFloat(dados.altura) / 100;
      const imc = parseFloat(dados.peso) / (alturaM * alturaM);
      return imc.toFixed(1);
    }
    return null;
  };

  const classificarIMC = (imc) => {
    if (!imc) return '';
    const valor = parseFloat(imc);
    if (valor < 18.5) return 'Abaixo do peso';
    if (valor < 25) return 'Peso normal';
    if (valor < 30) return 'Sobrepeso';
    if (valor < 35) return 'Obesidade grau I';
    return 'Obesidade grau II+';
  };

  const calcularIdade = () => {
    if (!dados.data_nascimento) return null;
    const hoje = new Date();
    const nascimento = new Date(dados.data_nascimento);
    let idade = hoje.getFullYear() - nascimento.getFullYear();
    const m = hoje.getMonth() - nascimento.getMonth();
    if (m < 0 || (m === 0 && hoje.getDate() < nascimento.getDate())) {
      idade--;
    }
    return idade;
  };

  // Navegação cards
  const proximoCard = () => {
    if (cardAtual < CARDS.length - 1) {
      setCardAtual(cardAtual + 1);
    } else {
      setEtapa(2);
    }
  };

  const anteriorCard = () => {
    if (cardAtual > 0) {
      setCardAtual(cardAtual - 1);
    }
  };

  // Salvar perfil e ir para boas-vindas
  const salvarPerfil = async () => {
    if (!dados.nome || !dados.data_nascimento || !dados.whatsapp || !dados.peso || !dados.altura) {
      setErro('Preencha todos os campos obrigatórios');
      return;
    }
    if (dados.terapia_hormonal === null) {
      setErro('Informe se faz terapia hormonal');
      return;
    }
    if (dados.sintomas.length === 0) {
      setErro('Selecione pelo menos um sintoma');
      return;
    }

    setLoading(true);
    setErro('');

    try {
      // Salvar Etapa 1 - Perfil básico
      await fetch(`${API_URL}/api/configuracao/etapa1/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: dados.nome,
          data_nascimento: dados.data_nascimento,
          whatsapp: dados.whatsapp,
          objetivo_principal: dados.objetivo || 'Bem-estar geral'
        })
      });

      // Salvar Etapa 2 - Saúde
      await fetch(`${API_URL}/api/configuracao/etapa2/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          peso: parseFloat(dados.peso),
          altura: parseFloat(dados.altura),
          terapia_hormonal: dados.terapia_hormonal,
          medicacao: dados.medicacao,
          sintomas: dados.sintomas
        })
      });

      toast.success('Perfil configurado!');
      setEtapa(3); // Ir para Boas-vindas
    } catch (error) {
      setErro('Erro ao conectar com servidor');
    }
    setLoading(false);
  };

  // Finalizar quiz e mostrar resultado
  const finalizarQuiz = () => {
    const fase = calcularFase();
    setFaseIdentificada(fase);
    setEtapa(5); // Ir para resultado
  };

  // Finalizar tudo
  const finalizarOnboarding = async () => {
    try {
      await fetch(`${API_URL}/api/configuracao/etapa3/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          meta_selecionada: dados.objetivo || 'Bem-estar geral',
          frase_intencao: 'Pronta para começar minha jornada'
        })
      });

      // Salvar fase identificada
      if (faseIdentificada) {
        accountStorage.setItem('fase_identificada', faseIdentificada);
        accountStorage.setItem('fase_ativa', JSON.stringify({
          nome: FASES_INFO[faseIdentificada]?.nome,
          tipo: faseIdentificada,
          dataInicio: new Date().toISOString()
        }));
      }

      accountStorage.setItem('abrir_radar_automatico', 'true');
      onComplete();
    } catch (error) {
      console.error('Erro ao finalizar:', error);
      onComplete();
    }
  };

  // ============== ETAPA 1: CARDS "CONHEÇA O APLICATIVO" ==============
  if (etapa === 1) {
    const card = CARDS[cardAtual];
    const IconComponent = card.icon;

    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #FBFAFD 0%, #FFFFFF 100%)',
        padding: '2rem 1rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{ width: '100%', maxWidth: '500px' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#5C3B87', margin: '0 0 0.5rem' }}>
              Conheça as ferramentas
            </h1>
            <p style={{ fontSize: '0.9rem', color: '#6B7280', margin: 0 }}>
              Este aplicativo foi criado para ajudar você
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginBottom: '2rem' }}>
            {CARDS.map((_, idx) => (
              <div
                key={idx}
                style={{
                  width: idx === cardAtual ? '24px' : '8px',
                  height: '8px',
                  borderRadius: '4px',
                  background: idx === cardAtual ? '#6F3AA0' : '#E9E2F2',
                  transition: 'all 0.3s'
                }}
              />
            ))}
          </div>

          <div style={{
            background: 'white',
            borderRadius: '24px',
            padding: '2.5rem 2rem',
            boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
            textAlign: 'center',
            minHeight: '300px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <div style={{
              width: '80px',
              height: '80px',
              background: `${card.cor}15`,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1.5rem'
            }}>
              <IconComponent size={40} color={card.cor} />
            </div>

            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#5C3B87', margin: '0 0 1rem' }}>
              {card.titulo}
            </h2>

            <p style={{ fontSize: '1rem', color: '#5D5870', margin: '0 0 0.75rem', lineHeight: '1.6' }}>
              {card.descricao}
            </p>

            <p style={{ fontSize: '0.875rem', color: '#81788F', margin: 0, lineHeight: '1.5' }}>
              {card.subdescricao}
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem', gap: '1rem' }}>
            <button
              onClick={anteriorCard}
              disabled={cardAtual === 0}
              style={{
                padding: '0.875rem 1.5rem',
                background: cardAtual === 0 ? '#F5F2FA' : 'white',
                color: cardAtual === 0 ? '#81788F' : '#5C3B87',
                border: '2px solid #E9E2F2',
                borderRadius: '12px',
                fontWeight: 600,
                cursor: cardAtual === 0 ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              <ChevronLeft size={18} /> Anterior
            </button>

            <button
              onClick={proximoCard}
              style={{
                padding: '0.875rem 1.5rem',
                background: 'linear-gradient(135deg, #6F3AA0, #F472B6)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                boxShadow: '0 4px 16px rgba(236, 72, 153, 0.3)'
              }}
            >
              {cardAtual === CARDS.length - 1 ? 'Continuar' : 'Próximo'} <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============== ETAPA 2: CONFIGURAÇÃO DO PERFIL ==============
  if (etapa === 2) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #FBFAFD 0%, #FFFFFF 100%)',
        padding: '2rem 1rem',
        overflowY: 'auto'
      }}>
        <div style={{ width: '100%', maxWidth: '520px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{
              width: '70px',
              height: '70px',
              margin: '0 auto 1rem',
              background: 'linear-gradient(135deg, #6F3AA0, #F472B6)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Heart size={35} color="white" fill="white" />
            </div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#5C3B87', margin: '0 0 0.5rem' }}>
              Configure seu Perfil
            </h1>
            <p style={{ fontSize: '0.95rem', color: '#6B7280', margin: 0 }}>
              Precisamos entender um pouco sobre você para personalizar sua experiência.
            </p>
          </div>

          <div style={{
            background: 'white',
            borderRadius: '24px',
            padding: '1.75rem',
            boxShadow: '0 4px 24px rgba(0,0,0,0.08)'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#5C3B87', marginBottom: '0.5rem' }}>
                  Nome *
                </label>
                <input
                  type="text"
                  value={dados.nome}
                  onChange={(e) => setDados({ ...dados, nome: e.target.value })}
                  placeholder="Como gostaria de ser chamada?"
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    border: '2px solid #F3E8FF',
                    borderRadius: '12px',
                    fontSize: '1rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#5C3B87', marginBottom: '0.5rem' }}>
                  Data de Nascimento *
                </label>
                <input
                  type="date"
                  value={dados.data_nascimento}
                  onChange={(e) => setDados({ ...dados, data_nascimento: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    border: '2px solid #F3E8FF',
                    borderRadius: '12px',
                    fontSize: '1rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#5C3B87', marginBottom: '0.5rem' }}>
                  WhatsApp *
                </label>
                <input
                  type="tel"
                  value={dados.whatsapp}
                  onChange={(e) => setDados({ ...dados, whatsapp: e.target.value })}
                  placeholder="(00) 00000-0000"
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    border: '2px solid #F3E8FF',
                    borderRadius: '12px',
                    fontSize: '1rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#5C3B87', marginBottom: '0.5rem' }}>
                    Peso (kg) *
                  </label>
                  <input
                    type="number"
                    value={dados.peso}
                    onChange={(e) => setDados({ ...dados, peso: e.target.value })}
                    placeholder="Ex: 65"
                    style={{
                      width: '100%',
                      padding: '0.875rem',
                      border: '2px solid #F3E8FF',
                      borderRadius: '12px',
                      fontSize: '1rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#5C3B87', marginBottom: '0.5rem' }}>
                    Altura (cm) *
                  </label>
                  <input
                    type="number"
                    value={dados.altura}
                    onChange={(e) => setDados({ ...dados, altura: e.target.value })}
                    placeholder="Ex: 165"
                    style={{
                      width: '100%',
                      padding: '0.875rem',
                      border: '2px solid #F3E8FF',
                      borderRadius: '12px',
                      fontSize: '1rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#5C3B87', marginBottom: '0.5rem' }}>
                  Qual seu principal objetivo? *
                </label>
                <select
                  value={dados.objetivo}
                  onChange={(e) => setDados({ ...dados, objetivo: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    border: '2px solid #F3E8FF',
                    borderRadius: '12px',
                    fontSize: '1rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                    background: 'white'
                  }}
                >
                  <option value="">Selecione...</option>
                  <option value="Perder peso">Perder peso</option>
                  <option value="Ter mais energia">Ter mais energia</option>
                  <option value="Dormir melhor">Dormir melhor</option>
                  <option value="Equilibrar humor">Equilibrar humor</option>
                  <option value="Bem-estar geral">Bem-estar geral</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#5C3B87', marginBottom: '0.5rem' }}>
                  Faz terapia hormonal? *
                </label>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  {['Sim', 'Não'].map(opcao => (
                    <button
                      key={opcao}
                      type="button"
                      onClick={() => setDados({ ...dados, terapia_hormonal: opcao === 'Sim' })}
                      style={{
                        flex: 1,
                        padding: '0.875rem',
                        border: '2px solid',
                        borderColor: dados.terapia_hormonal === (opcao === 'Sim') ? '#6F3AA0' : '#F3E8FF',
                        borderRadius: '12px',
                        background: dados.terapia_hormonal === (opcao === 'Sim') ? '#FDF2F8' : 'white',
                        color: dados.terapia_hormonal === (opcao === 'Sim') ? '#6F3AA0' : '#6B7280',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      {opcao}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#5C3B87', marginBottom: '0.5rem' }}>
                  Medicações (opcional)
                </label>
                <input
                  type="text"
                  value={dados.medicacao}
                  onChange={(e) => setDados({ ...dados, medicacao: e.target.value })}
                  placeholder="Liste medicações que usa regularmente"
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    border: '2px solid #F3E8FF',
                    borderRadius: '12px',
                    fontSize: '1rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#5C3B87', marginBottom: '0.5rem' }}>
                  Sintomas principais *
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {SINTOMAS.map(sintoma => (
                    <button
                      key={sintoma}
                      type="button"
                      onClick={() => toggleSintoma(sintoma)}
                      style={{
                        padding: '0.5rem 0.875rem',
                        border: '2px solid',
                        borderColor: dados.sintomas.includes(sintoma) ? '#6F3AA0' : '#E9E2F2',
                        borderRadius: '20px',
                        background: dados.sintomas.includes(sintoma) ? '#FDF2F8' : 'white',
                        color: dados.sintomas.includes(sintoma) ? '#6F3AA0' : '#6B7280',
                        fontSize: '0.8rem',
                        fontWeight: 500,
                        cursor: 'pointer'
                      }}
                    >
                      {sintoma}
                    </button>
                  ))}
                </div>
              </div>

              {erro && (
                <div style={{
                  padding: '0.875rem',
                  background: '#F0E9F8',
                  borderRadius: '12px',
                  color: '#5C3B87',
                  fontSize: '0.875rem',
                  textAlign: 'center'
                }}>
                  {erro}
                </div>
              )}

              <button
                onClick={salvarPerfil}
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '1rem',
                  background: loading ? '#E9E2F2' : 'linear-gradient(135deg, #6F3AA0, #F472B6)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '1rem',
                  fontWeight: 600,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  marginTop: '0.5rem'
                }}
              >
                {loading ? 'Salvando...' : <>Salvar e Continuar <ChevronRight size={20} /></>}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============== ETAPA 3: BOAS-VINDAS ==============
  if (etapa === 3) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #FFF7ED 0%, #F0E9F8 50%, #F0E9F8 100%)',
        padding: '2rem 1rem',
        overflowY: 'auto'
      }}>
        <div style={{ width: '100%', maxWidth: '600px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{
              width: '90px',
              height: '90px',
              margin: '0 auto 1.5rem',
              background: 'linear-gradient(135deg, #6F3AA0, #FBBF24)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Sparkles size={45} color="white" />
            </div>

            <h1 style={{ fontSize: '2rem', fontWeight: 700, color: '#5C3B87', margin: 0, lineHeight: '1.2' }}>
              Bem-vinda ao<br/>Método 4R
            </h1>
          </div>

          <div style={{
            background: 'white',
            borderRadius: '24px',
            padding: '2rem',
            boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
            marginBottom: '2rem'
          }}>
            <div style={{ fontSize: '1rem', lineHeight: '1.8', color: '#5D5870' }}>
              <p style={{ margin: '0 0 1.25rem 0', fontWeight: 500 }}>
                A partir dos 40 anos o corpo muda o ritmo.
              </p>

              <p style={{ margin: '0 0 1.25rem 0', paddingLeft: '1rem', borderLeft: '3px solid #6F3AA0', fontSize: '0.95rem' }}>
                O metabolismo desacelera. O sono oscila. O humor varia. A composição corporal muda.
              </p>

              <p style={{ margin: '0 0 1.25rem 0', fontSize: '1.1rem', fontWeight: 600, color: '#5C3B87' }}>
                Este aplicativo não é sobre culpa ou restrição.
              </p>

              <div style={{ background: '#FFF7ED', padding: '1.25rem', borderRadius: '16px', margin: '1.25rem 0' }}>
                <p style={{ margin: '0 0 0.75rem 0', fontWeight: 600, color: '#EA580C', fontSize: '0.95rem' }}>
                  "Sem Peso" significa retirar o peso invisível dessa fase.
                </p>
                <p style={{ margin: 0, fontSize: '0.9rem' }}>
                  O peso das mudanças físicas, do cansaço constante, da insônia, do inchaço, da culpa.
                </p>
              </div>

              <p style={{ margin: '0 0 1.25rem 0', fontWeight: 500 }}>
                Agora você vai iniciar sua <strong>Jornada Diagnóstica</strong>.
              </p>

              <p style={{ margin: 0, fontSize: '0.9rem', color: '#6B7280' }}>
                Vamos entender como seu corpo está funcionando para personalizar completamente sua experiência.
              </p>
            </div>
          </div>

          <button
            onClick={() => setEtapa(4)}
            style={{
              width: '100%',
              maxWidth: '400px',
              margin: '0 auto',
              display: 'block',
              padding: '1.25rem 2rem',
              background: 'linear-gradient(135deg, #6F3AA0, #F472B6)',
              color: 'white',
              border: 'none',
              borderRadius: '16px',
              fontSize: '1.125rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 8px 24px rgba(236, 72, 153, 0.3)'
            }}
          >
            Iniciar Jornada Diagnóstica
          </button>
        </div>
      </div>
    );
  }

  // ============== ETAPA 4: JORNADA DIAGNÓSTICA ==============
  if (etapa === 4) {
    const progressoJornada = (subEtapaDiagnostico / 4) * 100;

    // 4.1 - RADAR DA MÉTODO 4R (Introdução)
    if (subEtapaDiagnostico === 1) {
      return (
        <div style={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #7C3FB0 0%, #7C3FB0 100%)',
          padding: '2rem 1rem',
          overflowY: 'auto'
        }}>
          <div style={{ width: '100%', maxWidth: '520px', margin: '0 auto' }}>
            {/* Progresso */}
            <div style={{ marginBottom: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.875rem' }}>Jornada Diagnóstica</span>
                <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.875rem' }}>Etapa 1 de 4</span>
              </div>
              <div style={{ height: '6px', background: 'rgba(255,255,255,0.2)', borderRadius: '3px' }}>
                <div style={{ height: '100%', width: `${progressoJornada}%`, background: '#A8D651', borderRadius: '3px', transition: 'width 0.3s' }} />
              </div>
            </div>

            <div style={{
              background: 'white',
              borderRadius: '24px',
              padding: '2rem',
              boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
            }}>
              <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                <div style={{
                  width: '80px',
                  height: '80px',
                  margin: '0 auto 1rem',
                  background: 'linear-gradient(135deg, #7C3FB0, #7C3FB0)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Target size={40} color="white" />
                </div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#5C3B87', margin: '0 0 0.5rem' }}>
                  Radar Metabólico
                </h2>
                <p style={{ fontSize: '0.95rem', color: '#6B7280', margin: 0 }}>
                  O primeiro passo é entender onde você está
                </p>
              </div>

              <div style={{ fontSize: '0.95rem', lineHeight: '1.8', color: '#5D5870' }}>
                <p style={{ margin: '0 0 1rem 0' }}>
                  Cada mulher vive o metabolismo de forma única. Por isso, antes de qualquer estratégia, precisamos <strong>mapear seu momento atual</strong>.
                </p>

                <div style={{ background: '#F3E8FF', padding: '1rem', borderRadius: '12px', marginBottom: '1rem' }}>
                  <p style={{ margin: 0, fontSize: '0.9rem' }}>
                    <strong>Nas próximas etapas você vai:</strong>
                  </p>
                  <ul style={{ margin: '0.5rem 0 0 0', paddingLeft: '1.25rem', lineHeight: '1.8' }}>
                    <li>Identificar seus sintomas principais</li>
                    <li>Entender como os hormônios afetam seu corpo</li>
                    <li>Descobrir em qual fase do Método 4R você está</li>
                  </ul>
                </div>

                <p style={{ margin: 0, fontSize: '0.9rem', color: '#6B7280' }}>
                  Isso nos permitirá criar um plano 100% personalizado para você.
                </p>
              </div>

              <button
                onClick={() => setSubEtapaDiagnostico(2)}
                style={{
                  width: '100%',
                  marginTop: '1.5rem',
                  padding: '1rem',
                  background: 'linear-gradient(135deg, #7C3FB0, #7C3FB0)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '1rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}
              >
                Continuar <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </div>
      );
    }

    // 4.2 - MAPA DOS SINTOMAS
    if (subEtapaDiagnostico === 2) {
      const sintomasLista = [
        { id: 'inchaço', label: 'Desconfortos e Inchaço', icon: Flame, cor: '#6A3A9F' },
        { id: 'suores', label: 'Sono irregular', icon: Thermometer, cor: '#8D6BB5' },
        { id: 'insonia', label: 'Insônia', icon: Moon, cor: '#6366F1' },
        { id: 'fadiga', label: 'Fadiga', icon: Zap, cor: '#6F3AA0' },
        { id: 'humor', label: 'Oscilações de humor', icon: Heart, cor: '#6F3AA0' },
        { id: 'ansiedade', label: 'Ansiedade', icon: AlertCircle, cor: '#7C3FB0' },
        { id: 'memoria', label: 'Lapsos de memória', icon: Brain, cor: '#5A9E8C' },
        { id: 'peso', label: 'Ganho de peso', icon: Scale, cor: '#14B8A6' }
      ];

      return (
        <div style={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #6F3AA0 0%, #5C3B87 100%)',
          padding: '2rem 1rem',
          overflowY: 'auto'
        }}>
          <div style={{ width: '100%', maxWidth: '520px', margin: '0 auto' }}>
            {/* Progresso */}
            <div style={{ marginBottom: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.875rem' }}>Jornada Diagnóstica</span>
                <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.875rem' }}>Etapa 2 de 4</span>
              </div>
              <div style={{ height: '6px', background: 'rgba(255,255,255,0.2)', borderRadius: '3px' }}>
                <div style={{ height: '100%', width: '50%', background: '#A8D651', borderRadius: '3px' }} />
              </div>
            </div>

            <div style={{
              background: 'white',
              borderRadius: '24px',
              padding: '2rem',
              boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
            }}>
              <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                <div style={{
                  width: '70px',
                  height: '70px',
                  margin: '0 auto 1rem',
                  background: 'linear-gradient(135deg, #6F3AA0, #5C3B87)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Activity size={35} color="white" />
                </div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#5C3B87', margin: '0 0 0.5rem' }}>
                  Mapa dos Sintomas
                </h2>
                <p style={{ fontSize: '0.9rem', color: '#6B7280', margin: 0 }}>
                  Quais sintomas você mais sente no dia a dia?
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                {sintomasLista.map(sintoma => {
                  const Icon = sintoma.icon;
                  const selecionado = sintomasSelecionados.includes(sintoma.id);
                  return (
                    <button
                      key={sintoma.id}
                      onClick={() => toggleSintomaDiagnostico(sintoma.id)}
                      style={{
                        padding: '1rem',
                        border: '2px solid',
                        borderColor: selecionado ? sintoma.cor : '#E9E2F2',
                        borderRadius: '12px',
                        background: selecionado ? `${sintoma.cor}10` : 'white',
                        cursor: 'pointer',
                        textAlign: 'left',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        transition: 'all 0.2s'
                      }}
                    >
                      <Icon size={22} color={selecionado ? sintoma.cor : '#81788F'} />
                      <span style={{
                        fontSize: '0.85rem',
                        fontWeight: selecionado ? 600 : 500,
                        color: selecionado ? sintoma.cor : '#5D5870'
                      }}>
                        {sintoma.label}
                      </span>
                      {selecionado && <Check size={16} color={sintoma.cor} style={{ marginLeft: 'auto' }} />}
                    </button>
                  );
                })}
              </div>

              <p style={{ textAlign: 'center', fontSize: '0.8rem', color: '#81788F', margin: '1rem 0 0' }}>
                {sintomasSelecionados.length} sintomas selecionados
              </p>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button
                  onClick={() => setSubEtapaDiagnostico(1)}
                  style={{
                    flex: 1,
                    padding: '1rem',
                    background: 'white',
                    color: '#6B7280',
                    border: '2px solid #E9E2F2',
                    borderRadius: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <ChevronLeft size={18} /> Voltar
                </button>
                <button
                  onClick={() => setSubEtapaDiagnostico(3)}
                  disabled={sintomasSelecionados.length === 0}
                  style={{
                    flex: 2,
                    padding: '1rem',
                    background: sintomasSelecionados.length > 0 ? 'linear-gradient(135deg, #6F3AA0, #5C3B87)' : '#E9E2F2',
                    color: sintomasSelecionados.length > 0 ? 'white' : '#81788F',
                    border: 'none',
                    borderRadius: '12px',
                    fontWeight: 600,
                    cursor: sintomasSelecionados.length > 0 ? 'pointer' : 'not-allowed',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem'
                  }}
                >
                  Continuar <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // 4.3 - BASTIDORES DO CORPO (Hormônios)
    if (subEtapaDiagnostico === 3) {
      const hormonio = HORMONIOS[hormonioAtivo];
      const IconHormonio = hormonio.icon;

      return (
        <div style={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #5A9E8C 0%, #3D806E 100%)',
          padding: '2rem 1rem',
          overflowY: 'auto'
        }}>
          <div style={{ width: '100%', maxWidth: '520px', margin: '0 auto' }}>
            {/* Progresso */}
            <div style={{ marginBottom: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.875rem' }}>Jornada Diagnóstica</span>
                <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.875rem' }}>Etapa 3 de 4</span>
              </div>
              <div style={{ height: '6px', background: 'rgba(255,255,255,0.2)', borderRadius: '3px' }}>
                <div style={{ height: '100%', width: '75%', background: '#A8D651', borderRadius: '3px' }} />
              </div>
            </div>

            <div style={{
              background: 'white',
              borderRadius: '24px',
              padding: '2rem',
              boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
            }}>
              <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                <div style={{
                  width: '70px',
                  height: '70px',
                  margin: '0 auto 1rem',
                  background: 'linear-gradient(135deg, #5A9E8C, #3D806E)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Thermometer size={35} color="white" />
                </div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#5C3B87', margin: '0 0 0.5rem' }}>
                  Bastidores do Corpo
                </h2>
                <p style={{ fontSize: '0.9rem', color: '#6B7280', margin: 0 }}>
                  Entenda como os hormônios afetam seu corpo
                </p>
              </div>

              {/* Seletor de hormônios */}
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
                {HORMONIOS.map((h, idx) => {
                  const Icon = h.icon;
                  return (
                    <button
                      key={h.nome}
                      onClick={() => setHormonioAtivo(idx)}
                      style={{
                        padding: '0.75rem 1rem',
                        border: '2px solid',
                        borderColor: idx === hormonioAtivo ? h.cor : '#E9E2F2',
                        borderRadius: '12px',
                        background: idx === hormonioAtivo ? `${h.cor}10` : 'white',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        whiteSpace: 'nowrap',
                        flexShrink: 0
                      }}
                    >
                      <Icon size={18} color={idx === hormonioAtivo ? h.cor : '#81788F'} />
                      <span style={{
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        color: idx === hormonioAtivo ? h.cor : '#6B7280'
                      }}>
                        {h.nome}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Conteúdo do hormônio */}
              <div style={{
                background: `${hormonio.cor}10`,
                borderRadius: '16px',
                padding: '1.5rem',
                borderLeft: `4px solid ${hormonio.cor}`
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                  <div style={{
                    width: '50px',
                    height: '50px',
                    background: `${hormonio.cor}20`,
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <IconHormonio size={26} color={hormonio.cor} />
                  </div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#5C3B87', margin: 0 }}>
                    {hormonio.nome}
                  </h3>
                </div>
                <p style={{ fontSize: '0.95rem', lineHeight: '1.7', color: '#5D5870', margin: 0 }}>
                  {hormonio.descricao}
                </p>
              </div>

              <p style={{ fontSize: '0.85rem', color: '#6B7280', textAlign: 'center', margin: '1rem 0 0' }}>
                Deslize para conhecer todos os hormônios
              </p>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button
                  onClick={() => setSubEtapaDiagnostico(2)}
                  style={{
                    flex: 1,
                    padding: '1rem',
                    background: 'white',
                    color: '#6B7280',
                    border: '2px solid #E9E2F2',
                    borderRadius: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <ChevronLeft size={18} /> Voltar
                </button>
                <button
                  onClick={() => setSubEtapaDiagnostico(4)}
                  style={{
                    flex: 2,
                    padding: '1rem',
                    background: 'linear-gradient(135deg, #5A9E8C, #3D806E)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem'
                  }}
                >
                  Descobrir minha fase <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // 4.4 - QUIZ: EM QUE FASE ESTOU?
    if (subEtapaDiagnostico === 4) {
      const perguntaAtual = QUIZ_PERGUNTAS[quizStep - 1];
      const totalPerguntas = QUIZ_PERGUNTAS.length;

      return (
        <div style={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #8E6BBF 0%, #6D28D9 100%)',
          padding: '2rem 1rem',
          overflowY: 'auto'
        }}>
          <div style={{ width: '100%', maxWidth: '520px', margin: '0 auto' }}>
            {/* Progresso */}
            <div style={{ marginBottom: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.875rem' }}>Quiz: Qual sua fase?</span>
                <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.875rem' }}>Pergunta {quizStep} de {totalPerguntas}</span>
              </div>
              <div style={{ height: '6px', background: 'rgba(255,255,255,0.2)', borderRadius: '3px' }}>
                <div style={{ height: '100%', width: `${(quizStep / totalPerguntas) * 100}%`, background: '#A8D651', borderRadius: '3px', transition: 'width 0.3s' }} />
              </div>
            </div>

            <div style={{
              background: 'white',
              borderRadius: '24px',
              padding: '2rem',
              boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
            }}>
              <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                <div style={{
                  width: '60px',
                  height: '60px',
                  margin: '0 auto 1rem',
                  background: 'linear-gradient(135deg, #8E6BBF, #6D28D9)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Target size={30} color="white" />
                </div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#5C3B87', margin: 0 }}>
                  {perguntaAtual.pergunta}
                </h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {perguntaAtual.opcoes.map((opcao, idx) => {
                  const selecionada = quizRespostas[perguntaAtual.id]?.valor === opcao.valor;
                  return (
                    <button
                      key={idx}
                      onClick={() => setQuizRespostas(prev => ({
                        ...prev,
                        [perguntaAtual.id]: opcao
                      }))}
                      style={{
                        padding: '1rem 1.25rem',
                        border: '2px solid',
                        borderColor: selecionada ? '#8E6BBF' : '#E9E2F2',
                        borderRadius: '12px',
                        background: selecionada ? '#F3E8FF' : 'white',
                        cursor: 'pointer',
                        textAlign: 'left',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        border: '2px solid',
                        borderColor: selecionada ? '#8E6BBF' : '#E9E2F2',
                        background: selecionada ? '#8E6BBF' : 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        {selecionada && <Check size={14} color="white" />}
                      </div>
                      <span style={{
                        fontSize: '0.95rem',
                        fontWeight: selecionada ? 600 : 500,
                        color: selecionada ? '#6D28D9' : '#5D5870'
                      }}>
                        {opcao.texto}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button
                  onClick={() => {
                    if (quizStep > 1) {
                      setQuizStep(quizStep - 1);
                    } else {
                      setSubEtapaDiagnostico(3);
                    }
                  }}
                  style={{
                    flex: 1,
                    padding: '1rem',
                    background: 'white',
                    color: '#6B7280',
                    border: '2px solid #E9E2F2',
                    borderRadius: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <ChevronLeft size={18} /> Voltar
                </button>
                <button
                  onClick={() => {
                    if (quizStep < totalPerguntas) {
                      setQuizStep(quizStep + 1);
                    } else {
                      finalizarQuiz();
                    }
                  }}
                  disabled={!quizRespostas[perguntaAtual.id]}
                  style={{
                    flex: 2,
                    padding: '1rem',
                    background: quizRespostas[perguntaAtual.id] ? 'linear-gradient(135deg, #8E6BBF, #6D28D9)' : '#E9E2F2',
                    color: quizRespostas[perguntaAtual.id] ? 'white' : '#81788F',
                    border: 'none',
                    borderRadius: '12px',
                    fontWeight: 600,
                    cursor: quizRespostas[perguntaAtual.id] ? 'pointer' : 'not-allowed',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem'
                  }}
                >
                  {quizStep === totalPerguntas ? 'Ver Resultado' : 'Próxima'} <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }
  }

  // ============== ETAPA 5: RESULTADO DO QUIZ ==============
  if (etapa === 5 && faseIdentificada) {
    const fase = FASES_INFO[faseIdentificada];

    return (
      <div style={{
        minHeight: '100vh',
        background: `linear-gradient(135deg, ${fase.cor}20 0%, ${fase.cor}10 100%)`,
        padding: '2rem 1rem',
        overflowY: 'auto'
      }}>
        <div style={{ width: '100%', maxWidth: '520px', margin: '0 auto' }}>
          <div style={{
            background: 'white',
            borderRadius: '24px',
            padding: '2rem',
            boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
          }}>
            <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
              <div style={{
                width: '80px',
                height: '80px',
                margin: '0 auto 1rem',
                background: fase.cor,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Target size={40} color="white" />
              </div>
              <p style={{ fontSize: '0.9rem', color: '#6B7280', margin: '0 0 0.5rem' }}>
                Sua fase identificada:
              </p>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: fase.cor, margin: 0 }}>
                {fase.nome}
              </h2>
            </div>

            <div style={{
              background: `${fase.cor}10`,
              borderRadius: '16px',
              padding: '1.25rem',
              marginBottom: '1.5rem'
            }}>
              <p style={{ fontSize: '0.95rem', lineHeight: '1.7', color: '#5D5870', margin: 0 }}>
                {fase.descricao}
              </p>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <h4 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#5C3B87', marginBottom: '0.75rem' }}>
                Características desta fase:
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {fase.caracteristicas.map((c, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Check size={18} color={fase.cor} />
                    <span style={{ fontSize: '0.9rem', color: '#5D5870' }}>{c}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{
              background: '#F0E9F8',
              borderRadius: '12px',
              padding: '1rem',
              borderLeft: `4px solid #6F3AA0`
            }}>
              <p style={{ fontSize: '0.9rem', lineHeight: '1.6', color: '#5C3B87', margin: 0 }}>
                <strong>Recomendação:</strong> {fase.recomendacao}
              </p>
            </div>

            <button
              onClick={() => setEtapa(6)}
              style={{
                width: '100%',
                marginTop: '1.5rem',
                padding: '1.25rem',
                background: `linear-gradient(135deg, ${fase.cor}, ${fase.cor}CC)`,
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontSize: '1rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem'
              }}
            >
              Continuar para o Diagnóstico Completo <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============== ETAPA 6: RESUMO PRÉ-DIAGNÓSTICO ==============
  if (etapa === 6) {
    const imc = calcularIMC();
    const classificacaoIMC = classificarIMC(imc);
    const idade = calcularIdade();
    const fase = faseIdentificada ? FASES_INFO[faseIdentificada] : null;

    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #E7F5F1 0%, #E7F5F1 50%, #E7F5F1 100%)',
        padding: '2rem 1rem',
        overflowY: 'auto'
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
                background: 'linear-gradient(135deg, #5A9E8C, #3D806E)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Sparkles size={35} color="white" />
              </div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#5C3B87', margin: '0 0 0.5rem' }}>
                Olá, {dados.nome.split(' ')[0]}!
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
                Já sabemos algumas coisas importantes sobre você:
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {idade && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.9rem', color: '#5D5870' }}>Idade:</span>
                    <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#2F5E54' }}>{idade} anos</span>
                  </div>
                )}

                {imc && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.9rem', color: '#5D5870' }}>IMC:</span>
                    <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#2F5E54' }}>{imc} — {classificacaoIMC}</span>
                  </div>
                )}

                {fase && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.9rem', color: '#5D5870' }}>Fase do Método 4R:</span>
                    <span style={{ fontSize: '0.9rem', fontWeight: 600, color: fase.cor }}>{fase.nome}</span>
                  </div>
                )}

                {sintomasSelecionados.length > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.9rem', color: '#5D5870' }}>Sintomas principais:</span>
                    <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#2F5E54' }}>{sintomasSelecionados.length} identificados</span>
                  </div>
                )}

                {dados.objetivo && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.9rem', color: '#5D5870' }}>Seu objetivo:</span>
                    <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#2F5E54' }}>{dados.objetivo}</span>
                  </div>
                )}
              </div>
            </div>

            <div style={{ fontSize: '0.95rem', lineHeight: '1.8', color: '#5D5870', marginBottom: '1.5rem' }}>
              <p style={{ margin: '0 0 1rem 0' }}>
                Essas informações já nos ajudam a entender como seu corpo está funcionando neste momento.
              </p>

              <p style={{ margin: '0 0 1rem 0' }}>
                Agora vamos mapear com mais profundidade o seu metabolismo para entender o que está <strong>bloqueando ou favorecendo</strong> o seu objetivo: <strong style={{ color: '#5A9E8C' }}>{dados.objetivo || 'Bem-estar geral'}</strong>.
              </p>

              <div style={{
                background: '#F0E9F8',
                borderRadius: '12px',
                padding: '1rem',
                borderLeft: '4px solid #6F3AA0'
              }}>
                <p style={{ margin: 0, fontSize: '0.9rem', color: '#5C3B87' }}>
                  <strong>Próximo passo:</strong> As próximas perguntas fazem parte de um diagnóstico metabólico completo que vai personalizar toda a sua experiência no app.
                </p>
              </div>
            </div>

            <button
              onClick={finalizarOnboarding}
              style={{
                width: '100%',
                padding: '1.25rem',
                background: 'linear-gradient(135deg, #5A9E8C, #3D806E)',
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
              Começar minha Jornada <Sparkles size={22} />
            </button>

            <p style={{ textAlign: 'center', fontSize: '0.8rem', color: '#81788F', marginTop: '1rem' }}>
              Você pode acessar o Diagnóstico Metabólico Completo a qualquer momento no app
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Fallback - não deveria chegar aqui
  return null;
};

export default OnboardingCompleto;
