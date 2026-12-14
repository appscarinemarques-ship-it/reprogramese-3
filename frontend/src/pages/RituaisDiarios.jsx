import { accountStorage } from '@/utils/accountStorage';
import React, { useState, useEffect } from 'react';
import { Check, ChevronDown, ChevronUp, Sun, Coffee, Salad, PersonStanding, Leaf, Moon, Bed, Dumbbell, Heart, Sparkles, Feather, MessageCircle
 } from 'lucide-react';

export default function RituaisDiarios() {
  const [rituaisExpandidos, setRituaisExpandidos] = useState({});
  const [rituaisConcluidos, setRituaisConcluidos] = useState([]);
  const [showPlano3x3, setShowPlano3x3] = useState(false);
  const [plano3x3, setPlano3x3] = useState(() => {
    const saved = accountStorage.getItem('menopausa_plano_3x3');
    return saved ? JSON.parse(saved) : {
      corpo: ['', '', ''],
      mente: ['', '', ''],
      prazer: ['', '', '']
    };
  });
  const [celebracoes, setCelebracoes] = useState(() => {
    const saved = accountStorage.getItem('menopausa_celebracoes');
    return saved ? JSON.parse(saved) : ['', '', ''];
  });
  const [cartaCorpo, setCartaCorpo] = useState(() => {
    return accountStorage.getItem('menopausa_carta_corpo') || '';
  });

  const toggleRitual = (id) => {
    setRituaisExpandidos(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const marcarConcluido = (id, e) => {
    e.stopPropagation();
    setRituaisConcluidos(prev =>
      prev.includes(id) ? prev.filter(r => r !== id) : [...prev, id]
    );
  };

  const rituais = [
    {
      id: 1,
      periodo: "MANHÃ",
      nome: "Despertar Consciente",
      descricao: "Água + Sol + Movimento",
      emoji: "🌅",
      icon: Sun,
      cor: '#6F3AA0',
      corBg: '#F0E9F8',
      subtitulo: "Sua primeira hora define o metabolismo do dia",
      oQue: "Beber água morna + Exposição à luz solar + Movimento suave",
      porQue: "Cortisol está 40% mais alto ao acordar no processo de emagrecimento. Sol regula seu relógio biológico e reduz cortisol em 15 minutos. Água morna ativa o sistema digestivo.",
      como: [
        "Ao acordar: 1 copo (300ml) de água morna (pode adicionar limão ou gengibre)",
        "Saia para tomar sol por 10-15 minutos (mesmo nublado funciona)",
        "Faça alongamentos suaves ou caminhada leve por 5-10 minutos"
      ],
      evite: "Celular, notícias, café antes do sol"
    },
    {
      id: 2,
      periodo: "MANHÃ",
      nome: "Primeira Refeição",
      descricao: "20-30g de proteína",
      emoji: "🥚",
      icon: Coffee,
      cor: '#6F3AA0',
      corBg: '#F0E9F8',
      subtitulo: "Acelera o metabolismo em até 30% por 3 horas",
      oQue: "20-30g de proteína + Gordura saudável + Carboidrato opcional",
      porQue: "Proteína é termogênica (gasta energia para ser digerida). No processo de emagrecimento, a sensibilidade à insulina cai — proteína ajuda a estabilizar.",
      como: [
        "Opção 1: 2-3 ovos + abacate + 1 fatia de pão integral",
        "Opção 2: Iogurte grego (170g) + castanhas + frutas vermelhas",
        "Opção 3: Omelete de claras + vegetais + azeite"
      ],
      evite: "Café da manhã só com carboidrato (pão, tapioca, frutas isoladas)"
    },
    {
      id: 3,
      periodo: "TARDE",
      nome: "Almoço Balanceado",
      descricao: "Prato Serena",
      emoji: "🥗",
      icon: Salad,
      cor: '#7C3FB0',
      corBg: '#F0E9F8',
      subtitulo: "Saciedade real sem pico de insulina",
      oQue: "Prato Serena: Proteína (palma da mão) + Vegetais (metade do prato) + Carboidrato complexo (1 punho fechado) + Gordura boa",
      porQue: "Evita o crash de energia das 15h. Fibras dos vegetais + gordura desaceleram absorção de carboidrato.",
      como: [
        "Proteína: Frango, peixe, carne vermelha magra, ovo, tofu",
        "Vegetais: Salada crua + legumes cozidos",
        "Carboidrato: Arroz integral, batata-doce, quinoa",
        "Gordura: Azeite, abacate, castanhas"
      ],
      evite: "Almoço rápido só com massa/arroz. Refrigerante. Sobremesa açucarada."
    },
    {
      id: 4,
      periodo: "TARDE",
      nome: "Caminhada Pós-Refeição",
      descricao: "10 minutos de movimento",
      emoji: "🚶‍♀️",
      icon: PersonStanding,
      cor: '#7C3FB0',
      corBg: '#F0E9F8',
      subtitulo: "Reduz pico de glicose em 30%",
      oQue: "10 minutos de caminhada leve após almoço",
      porQue: "Músculos usam a glicose do sangue, evitando que vire gordura. Melhora digestão e disposição.",
      como: [
        "Imediatamente após comer (ou até 30 min depois)",
        "Caminhe em ritmo confortável (não precisa suar)",
        "Pode ser dentro de casa, no corredor, volta no quarteirão"
      ],
      evite: "Deitar ou sentar direto após comer"
    },
    {
      id: 5,
      periodo: "TARDE",
      nome: "Pausa Energética",
      descricao: "Chá + Respiração",
      emoji: "🍵",
      icon: Leaf,
      cor: '#7C3FB0',
      corBg: '#F0E9F8',
      subtitulo: "Evita o crash de energia + controla compulsão",
      oQue: "Chá termogênico + Respiração consciente (5 min)",
      porQue: "O meio da tarde é o horário do cortisol baixo + queda de energia. Cafeína moderada + respiração regula sistema nervoso.",
      como: [
        "Prepare chá verde, hibisco ou gengibre",
        "Sente-se, respire fundo 5 vezes (inspire 4 seg, segure 4, expire 6)",
        "Se sentir fome, coma: castanhas (10 unidades) ou fruta com pasta de amendoim"
      ],
      evite: "Doces, café com açúcar, guloseimas processadas"
    },
    {
      id: 6,
      periodo: "NOITE",
      nome: "Jantar Leve",
      descricao: "Proteína + Vegetais",
      emoji: "🍽️",
      icon: Moon,
      cor: '#8E6BBF',
      corBg: '#E9D5FF',
      subtitulo: "Melhor digestão + Sono profundo",
      oQue: "Jantar mais leve que o almoço, algumas horas antes de dormir",
      porQue: "Digestão pesada à noite aumenta temperatura corporal e atrapalha sono. Metabolismo já causa desconfortos e inchaço — jantar leve ajuda.",
      como: [
        "Proteína magra (peixe, frango, ovo) + Vegetais cozidos/salada",
        "Evite carboidrato pesado (reduz para 1/2 punho ou elimina)",
        "Mastigue devagar, saboreie"
      ],
      evite: "Jantar muito tarde. Fritura. Queijos pesados. Sobremesa açucarada."
    },
    {
      id: 7,
      periodo: "NOITE",
      nome: "Encerramento do Dia",
      descricao: "Desconexão + Preparação sono",
      emoji: "🌙",
      icon: Moon,
      cor: '#8E6BBF',
      corBg: '#E9D5FF',
      subtitulo: "Sinaliza ao corpo que é hora de regenerar",
      oQue: "Rotina de desaceleração: Luz baixa + Desconexão digital + Higiene do sono",
      porQue: "Melatonina (hormônio do sono) só é produzida no escuro. Tela emite luz azul que engana o cérebro achando que ainda é dia.",
      como: [
        "Desligue TV, celular ou use filtro de luz azul",
        "Luz baixa, ambiente fresco (18-22°C ideal)",
        "Leia, tome banho morno, ouça música calma",
        "Escreva 3 coisas boas do dia (gratidão)"
      ],
      evite: "Tela brilhante. Discussões estressantes. Comer pesado. Exercício intenso."
    },
    {
      id: 8,
      periodo: "NOITE",
      nome: "Sono Sagrado",
      descricao: "8h de regeneração",
      emoji: "😴",
      icon: Bed,
      cor: '#8E6BBF',
      corBg: '#E9D5FF',
      subtitulo: "8h de sono = Emagrecimento + Equilíbrio hormonal",
      oQue: "Dormir cedo e acordar cedo, mantendo consistência",
      porQue: "Sono antes das 23h sincroniza hormônios. Cada hora antes da meia-noite vale ouro para regeneração hormonal.",
      como: [
        "Quarto escuro (cortina blackout ou máscara)",
        "Silencioso (tampão de ouvido se necessário)",
        "Fresco (ventilador, ar condicionado ou janela aberta)",
        "Colchão confortável, roupa leve"
      ],
      evite: "Dormir tarde. Celular no quarto. Ambiente quente."
    },
    {
      id: 9,
      periodo: "SEMANAL",
      nome: "Movimento Intencional",
      descricao: "Treino de força 3-4x por semana",
      emoji: "🔥",
      icon: Dumbbell,
      cor: '#5A9E8C',
      corBg: '#E7F5F1',
      subtitulo: "Treino de força > Aeróbico paro metabolismo",
      oQue: "30-40 min de exercício resistido + 10 min de alongamento",
      porQue: "Sarcopenia (perda muscular) acelera no processo de emagrecimento. Músculo queima gordura mesmo em repouso. Força > Esteira.",
      como: [
        "2-3x semana: Musculação, pilates, yoga com peso",
        "1-2x semana: Caminhada rápida ou dança",
        "Sempre: Alongamento pós-treino"
      ],
      evite: "Só aeróbico. Overtraining (exercício excessivo aumenta cortisol)."
    }
  ];

  const rituaisPorPeriodo = {
    MANHÃ: rituais.filter(r => r.periodo === 'MANHÃ'),
    TARDE: rituais.filter(r => r.periodo === 'TARDE'),
    NOITE: rituais.filter(r => r.periodo === 'NOITE'),
    SEMANAL: rituais.filter(r => r.periodo === 'SEMANAL')
  };

  const progressoTotal = Math.round((rituaisConcluidos.length / rituais.length) * 100);

  return (
    <div style={{
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      background: '#F5F2FA',
      minHeight: '100vh'
    }}>
      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '2rem' }}>

        {/* Introdução */}
        <div style={{
          background: '#FFFFFF',
          padding: '2rem',
          marginBottom: '2rem',
          borderRadius: '12px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          borderLeft: '4px solid #5C3B87'
        }}>
          <h2 style={{
            fontSize: '1.75rem',
            marginBottom: '1rem',
            color: '#5C3B87',
            fontFamily: "'Playfair Display', serif",
            fontWeight: 600
          }}>Por que rituais funcionam</h2>
          <p style={{ marginBottom: '1rem', fontSize: '1rem', color: '#5D5870', lineHeight: 1.7 }}>
            No processo de emagrecimento, o corpo perde previsibilidade hormonal. <strong style={{color: '#5C3B87'}}>Rituais criam a estrutura externa que seu corpo precisa para funcionar bem mesmo com hormônios oscilando.</strong>
          </p>
          <p style={{ fontSize: '1rem', color: '#5D5870', lineHeight: 1.7, margin: 0 }}>
            Não são sobre perfeição. São sobre <strong style={{color: '#5C3B87'}}>constância inteligente</strong>. Adapte os horários à sua rotina!
          </p>
        </div>

        {/* Barra de Progresso */}
        <div style={{
          background: '#FFFFFF',
          padding: '1.5rem 2rem',
          marginBottom: '2rem',
          borderRadius: '12px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#5C3B87' }}>Seu progresso de hoje</span>
            <span style={{ fontSize: '0.95rem', color: '#5D5870' }}>{rituaisConcluidos.length} de {rituais.length} rituais</span>
          </div>
          <div style={{
            height: '10px',
            background: '#DED4ED',
            borderRadius: '5px',
            overflow: 'hidden'
          }}>
            <div style={{
              height: '100%',
              background: 'linear-gradient(90deg, #5C3B87, #6F3AA0)',
              width: `${progressoTotal}%`,
              borderRadius: '5px',
              transition: 'width 0.3s ease'
            }} />
          </div>
        </div>

        {/* Rituais por Período */}
        {Object.entries(rituaisPorPeriodo).map(([periodo, rituaisDoPeriodo]) => (
          <div key={periodo} style={{ marginBottom: '2rem' }}>
            {/* Header do Período */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '1rem',
              padding: '0.5rem 0'
            }}>
              <div style={{
                background: periodo === 'MANHÃ' ? '#F0E9F8' : periodo === 'TARDE' ? '#F0E9F8' : periodo === 'NOITE' ? '#E9D5FF' : '#E7F5F1',
                color: periodo === 'MANHÃ' ? '#B45309' : periodo === 'TARDE' ? '#6A3A9F' : periodo === 'NOITE' ? '#7C3FB0' : '#3D806E',
                padding: '0.5rem 1rem',
                borderRadius: '20px',
                fontSize: '0.85rem',
                fontWeight: 700,
                letterSpacing: '1px'
              }}>
                {periodo === 'MANHÃ' && '☀️'}
                {periodo === 'TARDE' && '🌤️'}
                {periodo === 'NOITE' && '🌙'}
                {periodo === 'SEMANAL' && '📅'}
                {' '}{periodo}
              </div>
              <div style={{ flex: 1, height: '1px', background: '#DED4ED' }} />
            </div>

            {/* Cards dos Rituais */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {rituaisDoPeriodo.map((ritual) => {
                const isExpanded = rituaisExpandidos[ritual.id];
                const isConcluido = rituaisConcluidos.includes(ritual.id);
                const IconComponent = ritual.icon;

                return (
                  <div
                    key={ritual.id}
                    data-testid={`ritual-card-${ritual.id}`}
                    style={{
                      background: '#FFFFFF',
                      borderRadius: '12px',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                      border: isConcluido ? '2px solid #5A9E8C' : '1px solid #DED4ED',
                      overflow: 'hidden',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {/* Header Clicável */}
                    <div
                      onClick={() => toggleRitual(ritual.id)}
                      style={{
                        padding: '1.25rem 1.5rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        background: isConcluido ? '#E7F5F1' : 'transparent'
                      }}
                    >
                      {/* Botão de Concluído */}
                      <button
                        onClick={(e) => marcarConcluido(ritual.id, e)}
                        data-testid={`ritual-check-${ritual.id}`}
                        style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '50%',
                          border: isConcluido ? 'none' : `2px solid ${ritual.cor}`,
                          background: isConcluido ? '#5A9E8C' : 'transparent',
                          color: isConcluido ? 'white' : ritual.cor,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          flexShrink: 0,
                          transition: 'all 0.2s'
                        }}
                      >
                        {isConcluido ? <Check size={20} /> : <IconComponent size={18} />}
                      </button>

                      {/* Info */}
                      <div style={{ flex: 1 }}>
                        <h3 style={{
                          fontSize: '1.1rem',
                          fontWeight: 600,
                          color: isConcluido ? '#3D806E' : '#5C3B87',
                          marginBottom: '0.25rem',
                          textDecoration: isConcluido ? 'line-through' : 'none'
                        }}>
                          {ritual.emoji} {ritual.nome}
                        </h3>
                        <p style={{
                          fontSize: '0.9rem',
                          color: '#5D5870',
                          margin: 0
                        }}>
                          {ritual.descricao}
                        </p>
                      </div>

                      {/* Expand Icon */}
                      <div style={{ color: '#5D5870' }}>
                        {isExpanded ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
                      </div>
                    </div>

                    {/* Conteúdo Expandido */}
                    {isExpanded && (
                      <div style={{
                        padding: '0 1.5rem 1.5rem 1.5rem',
                        borderTop: '1px solid #DED4ED'
                      }}>
                        <p style={{
                          fontSize: '0.95rem',
                          fontStyle: 'italic',
                          color: '#B8977C',
                          margin: '1rem 0',
                          paddingLeft: '1rem',
                          borderLeft: '3px solid #B8977C'
                        }}>
                          {ritual.subtitulo}
                        </p>

                        {/* O que fazer */}
                        <div style={{
                          background: '#F0F9FF',
                          padding: '1.25rem',
                          borderRadius: '10px',
                          marginBottom: '0.75rem',
                          borderLeft: `4px solid ${ritual.cor}`
                        }}>
                          <h4 style={{ fontSize: '0.85rem', marginBottom: '0.5rem', color: '#5C3B87', fontWeight: 600 }}>
                            💡 O QUE FAZER:
                          </h4>
                          <p style={{ color: '#1A1A1A', fontSize: '0.95rem', lineHeight: 1.6, margin: 0 }}>{ritual.oQue}</p>
                        </div>

                        {/* Por que funciona */}
                        <div style={{
                          background: '#F0E9F8',
                          padding: '1.25rem',
                          borderRadius: '10px',
                          marginBottom: '0.75rem',
                          borderLeft: '4px solid #B8977C'
                        }}>
                          <h4 style={{ fontSize: '0.85rem', marginBottom: '0.5rem', color: '#5C3B87', fontWeight: 600 }}>
                            🧬 POR QUE FUNCIONA:
                          </h4>
                          <p style={{ color: '#1A1A1A', fontSize: '0.95rem', lineHeight: 1.6, margin: 0 }}>{ritual.porQue}</p>
                        </div>

                        {/* Como fazer */}
                        {ritual.como && (
                          <div style={{
                            background: '#E7F5F1',
                            padding: '1.25rem',
                            borderRadius: '10px',
                            marginBottom: '0.75rem',
                            borderLeft: '4px solid #22C55E'
                          }}>
                            <h4 style={{ fontSize: '0.85rem', marginBottom: '0.75rem', color: '#5C3B87', fontWeight: 600 }}>
                              ✅ EXEMPLOS PRÁTICOS:
                            </h4>
                            <ul style={{ paddingLeft: '1.25rem', color: '#1A1A1A', margin: 0 }}>
                              {ritual.como.map((passo, i) => (
                                <li key={i} style={{ marginBottom: '0.5rem', fontSize: '0.95rem', lineHeight: 1.6 }}>{passo}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* O que evitar */}
                        <div style={{
                          background: '#F0E9F8',
                          padding: '1.25rem',
                          borderRadius: '10px',
                          borderLeft: '4px solid #6A3A9F'
                        }}>
                          <h4 style={{ fontSize: '0.85rem', marginBottom: '0.5rem', color: '#5C3B87', fontWeight: 600 }}>
                            ❌ O QUE EVITAR:
                          </h4>
                          <p style={{ color: '#1A1A1A', fontSize: '0.95rem', lineHeight: 1.6, margin: 0 }}>{ritual.evite}</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {/* Encerramento */}
        <div style={{
          background: 'linear-gradient(135deg, #5C3B87 0%, #1a1425 100%)',
          color: '#FFFFFF',
          padding: '2.5rem',
          borderRadius: '12px',
          textAlign: 'center',
          marginTop: '2rem'
        }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#FFFFFF', fontFamily: "'Playfair Display', serif", fontWeight: 600 }}>
            💎 Lembre-se
          </h2>
          <p style={{ fontSize: '1rem', lineHeight: 1.7, opacity: 0.95, margin: 0 }}>
            Você não precisa fazer tudo perfeitamente desde o primeiro dia.<br />
            <strong>Comece com 2-3 rituais e vá adicionando conforme se tornam automáticos.</strong><br />
            <br />
            O corpo ama consistência, não intensidade.
          </p>
        </div>

        {/* SEÇÃO: Ação com Leveza e Constância */}
        <div style={{
          background: '#FFFFFF',
          borderRadius: '16px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
          padding: '2.5rem',
          marginTop: '2rem',
          borderTop: '4px solid #5A9E8C'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{
              width: '50px',
              height: '50px',
              borderRadius: '50%',
              background: '#E7F5F1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Feather size={28} color="#5A9E8C" />
            </div>
            <div>
              <h2 style={{ fontSize: '1.5rem', color: '#5C3B87', fontFamily: "'Playfair Display', serif", fontWeight: 600, margin: 0 }}>
                Ação com Leveza e Constância
              </h2>
              <p style={{ fontSize: '0.9rem', color: '#5D5870', margin: 0 }}>Desbloqueie o medo da perfeição</p>
            </div>
          </div>

          {/* Reflexão */}
          <div style={{
            background: 'linear-gradient(135deg, #E7F5F1 0%, #E7F5F1 100%)',
            padding: '1.5rem',
            borderRadius: '12px',
            marginBottom: '1.5rem',
            borderLeft: '4px solid #5A9E8C'
          }}>
            <p style={{ fontSize: '1rem', color: '#2F5E54', lineHeight: 1.7, margin: 0, fontStyle: 'italic' }}>
              "Resultados vêm de <strong>movimento</strong>, não de rigidez. O corpo se transforma quando se sente <strong>seguro e consistente</strong>."
            </p>
          </div>

          {/* Microação é Potência */}
          <h3 style={{ fontSize: '1.1rem', color: '#5C3B87', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={20} color="#6F3AA0" /> Microação é Potência
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '2rem' }}>
            {[
              { icon: '🏃‍♀️', text: '5 min de movimento vale mais do que 1h idealizada e nunca feita' },
              { icon: '🥗', text: 'Comer melhor em 2 das 5 refeições já muda seu padrão' },
              { icon: '😴', text: 'Dormir 30min antes é melhor que esperar a noite perfeita' }
            ].map((item, idx) => (
              <div key={idx} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                padding: '1rem',
                background: '#F5F2FA',
                borderRadius: '10px'
              }}>
                <span style={{ fontSize: '1.5rem' }}>{item.icon}</span>
                <p style={{ fontSize: '0.95rem', color: '#5C3B87', margin: 0, lineHeight: 1.6 }}>{item.text}</p>
              </div>
            ))}
          </div>

          {/* Plano 3x3 Serena */}
          <div style={{
            background: '#F0F9FF',
            padding: '2rem',
            borderRadius: '12px',
            marginBottom: '1.5rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.2rem', color: '#5C3B87', margin: 0, fontFamily: "'Playfair Display', serif" }}>
                🎯 Ferramenta: Plano 3x3 Serena
              </h3>
              <button
                onClick={() => setShowPlano3x3(!showPlano3x3)}
                style={{
                  background: '#5C3B87',
                  color: 'white',
                  border: 'none',
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
                data-testid="toggle-plano-3x3"
              >
                {showPlano3x3 ? 'Fechar' : 'Criar Meu Plano'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1rem' }}>
              <div style={{ textAlign: 'center', padding: '1rem', background: 'white', borderRadius: '10px' }}>
                <p style={{ fontSize: '2rem', fontWeight: 700, color: '#5C3B87', margin: 0 }}>3</p>
                <p style={{ fontSize: '0.85rem', color: '#5D5870', margin: 0 }}>atitudes por dia</p>
              </div>
              <div style={{ textAlign: 'center', padding: '1rem', background: 'white', borderRadius: '10px' }}>
                <p style={{ fontSize: '2rem', fontWeight: 700, color: '#5C3B87', margin: 0 }}>3</p>
                <p style={{ fontSize: '0.85rem', color: '#5D5870', margin: 0 }}>dias por semana (mínimo)</p>
              </div>
              <div style={{ textAlign: 'center', padding: '1rem', background: 'white', borderRadius: '10px' }}>
                <p style={{ fontSize: '2rem', fontWeight: 700, color: '#5C3B87', margin: 0 }}>3</p>
                <p style={{ fontSize: '0.85rem', color: '#5D5870', margin: 0 }}>áreas: corpo, mente, prazer</p>
              </div>
            </div>

            {showPlano3x3 && (
              <div style={{ marginTop: '1.5rem' }}>
                {[
                  { area: 'corpo', label: '💪 Corpo', color: '#6A3A9F', examples: 'Ex: Caminhar 10min, Beber 2L água, Alongar' },
                  { area: 'mente', label: '🧠 Mente', color: '#8E6BBF', examples: 'Ex: Meditar 5min, Ler 10 páginas, Gratidão' },
                  { area: 'prazer', label: '✨ Prazer', color: '#6F3AA0', examples: 'Ex: Ouvir música, Conversar com amiga, Banho relaxante' }
                ].map(({ area, label, color, examples }) => (
                  <div key={area} style={{ marginBottom: '1.5rem' }}>
                    <p style={{ fontSize: '1rem', fontWeight: 600, color: color, marginBottom: '0.5rem' }}>{label}</p>
                    <p style={{ fontSize: '0.8rem', color: '#5D5870', marginBottom: '0.5rem' }}>{examples}</p>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      {[0, 1, 2].map(idx => (
                        <input
                          key={idx}
                          type="text"
                          placeholder={`Atitude ${idx + 1}`}
                          value={plano3x3[area][idx]}
                          onChange={(e) => {
                            const newPlano = { ...plano3x3 };
                            newPlano[area][idx] = e.target.value;
                            setPlano3x3(newPlano);
                            accountStorage.setItem('menopausa_plano_3x3', JSON.stringify(newPlano));
                          }}
                          style={{
                            flex: 1,
                            padding: '0.75rem',
                            borderRadius: '8px',
                            border: '1px solid #DED4ED',
                            fontSize: '0.9rem'
                          }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Frase de Fechamento */}
          <div style={{
            background: '#5C3B87',
            padding: '1.5rem',
            borderRadius: '12px',
            textAlign: 'center'
          }}>
            <p style={{ fontSize: '1.1rem', color: 'white', margin: 0, fontStyle: 'italic', lineHeight: 1.6 }}>
              "A constância constrói. O exagero esgota."
            </p>
            <p style={{ fontSize: '0.95rem', color: '#B8977C', marginTop: '1rem', marginBottom: 0, fontWeight: 600 }}>
              🌟 Ativação: "Hoje eu escolho avançar, mesmo que seja um passo de cada vez."
            </p>
          </div>
        </div>

        {/* SEÇÃO: Integração com Prazer de Viver */}
        <div style={{
          background: '#FFFFFF',
          borderRadius: '16px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
          padding: '2.5rem',
          marginTop: '2rem',
          borderTop: '4px solid #6F3AA0'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{
              width: '50px',
              height: '50px',
              borderRadius: '50%',
              background: '#FCE7F3',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Heart size={28} color="#6F3AA0" />
            </div>
            <div>
              <h2 style={{ fontSize: '1.5rem', color: '#5C3B87', fontFamily: "'Playfair Display', serif", fontWeight: 600, margin: 0 }}>
                Integração com Prazer de Viver
              </h2>
              <p style={{ fontSize: '0.9rem', color: '#5D5870', margin: 0 }}>Seu corpo é morada, não projeto</p>
            </div>
          </div>

          {/* Compreensão Final */}
          <div style={{
            background: 'linear-gradient(135deg, #FCE7F3 0%, #FBCFE8 100%)',
            padding: '1.5rem',
            borderRadius: '12px',
            marginBottom: '2rem',
            borderLeft: '4px solid #6F3AA0'
          }}>
            <p style={{ fontSize: '1rem', color: '#831843', lineHeight: 1.7, margin: 0, fontStyle: 'italic' }}>
              "O emagrecimento real acontece quando você <strong>não se abandona mais</strong>. Quando <strong>viver bem vale mais que pesar pouco</strong>."
            </p>
          </div>

          {/* Exercício 1: Celebrações */}
          <div style={{
            background: '#F5F2FA',
            padding: '1.5rem',
            borderRadius: '12px',
            marginBottom: '1.5rem'
          }}>
            <h3 style={{ fontSize: '1.1rem', color: '#5C3B87', marginBottom: '1rem' }}>
              🎉 Liste 3 momentos do seu dia que merecem ser celebrados
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {[0, 1, 2].map(idx => (
                <input
                  key={idx}
                  type="text"
                  placeholder={`Momento ${idx + 1} para celebrar...`}
                  value={celebracoes[idx]}
                  onChange={(e) => {
                    const newCelebracoes = [...celebracoes];
                    newCelebracoes[idx] = e.target.value;
                    setCelebracoes(newCelebracoes);
                    accountStorage.setItem('menopausa_celebracoes', JSON.stringify(newCelebracoes));
                  }}
                  style={{
                    padding: '1rem',
                    borderRadius: '10px',
                    border: '2px solid #DED4ED',
                    fontSize: '0.95rem',
                    background: 'white'
                  }}
                  data-testid={`celebracao-${idx}`}
                />
              ))}
            </div>
          </div>

          {/* Exercício 2: Carta ao Corpo */}
          <div style={{
            background: '#F5F2FA',
            padding: '1.5rem',
            borderRadius: '12px',
            marginBottom: '1.5rem'
          }}>
            <h3 style={{ fontSize: '1.1rem', color: '#5C3B87', marginBottom: '0.5rem' }}>
              💌 Escreva uma carta ao seu corpo como se fosse a uma amiga
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#5D5870', marginBottom: '1rem' }}>
              O que você diria a ela? Agradeça, peça desculpas, faça promessas...
            </p>
            <textarea
              placeholder="Querido corpo, eu queria te dizer que..."
              value={cartaCorpo}
              onChange={(e) => {
                setCartaCorpo(e.target.value);
                accountStorage.setItem('menopausa_carta_corpo', e.target.value);
              }}
              style={{
                width: '100%',
                minHeight: '150px',
                padding: '1rem',
                borderRadius: '10px',
                border: '2px solid #DED4ED',
                fontSize: '0.95rem',
                fontFamily: 'inherit',
                resize: 'vertical',
                background: 'white'
              }}
              data-testid="carta-corpo"
            />
          </div>

          {/* Exercício 3: Ritual Simbólico */}
          <div style={{
            background: '#F0F9FF',
            padding: '1.5rem',
            borderRadius: '12px',
            marginBottom: '2rem'
          }}>
            <h3 style={{ fontSize: '1.1rem', color: '#5C3B87', marginBottom: '1rem' }}>
              ✨ Crie um ritual simbólico para selar essa nova versão
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
              {[
                { icon: '🛁', title: 'Banho Especial', desc: 'Com sais, óleos e música' },
                { icon: '🚶‍♀️', title: 'Caminhada de Honra', desc: 'Celebrando seu corpo' },
                { icon: '📸', title: 'Foto com Significado', desc: 'Registrando esse momento' }
              ].map((ritual, idx) => (
                <div key={idx} style={{
                  background: 'white',
                  padding: '1.25rem',
                  borderRadius: '10px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  border: '2px solid transparent'
                }}
                onMouseOver={(e) => e.currentTarget.style.borderColor = '#7C3FB0'}
                onMouseOut={(e) => e.currentTarget.style.borderColor = 'transparent'}
                >
                  <span style={{ fontSize: '2rem', display: 'block', marginBottom: '0.5rem' }}>{ritual.icon}</span>
                  <p style={{ fontWeight: 600, color: '#5C3B87', fontSize: '0.9rem', marginBottom: '0.25rem' }}>{ritual.title}</p>
                  <p style={{ fontSize: '0.8rem', color: '#5D5870', margin: 0 }}>{ritual.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Afirmação Final */}
          <div style={{
            background: 'linear-gradient(135deg, #6F3AA0 0%, #BE185D 100%)',
            padding: '2rem',
            borderRadius: '12px',
            textAlign: 'center',
            color: 'white'
          }}>
            <p style={{ fontSize: '1.2rem', margin: 0, marginBottom: '1rem', lineHeight: 1.6 }}>
              "O corpo que eu tenho é <strong>suficiente</strong> para viver a vida que eu desejo."
            </p>
            <div style={{
              background: 'rgba(255,255,255,0.2)',
              padding: '1rem',
              borderRadius: '10px',
              marginTop: '1rem'
            }}>
              <p style={{ fontSize: '0.95rem', margin: 0, fontWeight: 600 }}>
                🦋 Ativação Final: "Eu me escolho. Com leveza, com verdade e com coragem."
              </p>
            </div>
          </div>
        </div>

        {/* RODAPÉ - Card Dra. Cecília */}
        <div style={{
          background: 'linear-gradient(135deg, #E7F5EE 0%, #E7F5F1 100%)',
          borderRadius: '16px',
          padding: '2rem',
          marginTop: '2rem',
          border: '1px solid #5A9E8C'
        }} data-testid="rituais-dra-cecilia-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
            <div style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              overflow: 'hidden',
              flexShrink: 0,
              border: '3px solid #5A9E8C'
            }}>
              <img
                src="https://customer-assets.emergentagent.com/job_pro-feature-launch/artifacts/6sdxtw3s_428012683_969995438031130_7311123699565202182_n.jpg"
                alt="Dra. Cecília"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <p style={{ fontWeight: 700, color: '#2F5E54', fontSize: '1.1rem', marginBottom: '0.5rem' }}>
                Precisa de suporte para manter seus rituais?
              </p>
              <p style={{ color: '#3D806E', fontSize: '0.95rem', margin: 0, lineHeight: 1.6 }}>
                Se a insônia ou os inchaço noturnos estão dificultando sua rotina,
                a Dra. Cecília pode ajudar a entender o que está acontecendo com seu corpo.
              </p>
            </div>
            <a
              href={`https://wa.me/5527995087158?text=${encodeURIComponent(`Olá! Meu nome é ${localStorage.getItem('menopausa_user_name') || 'Visitante'} e vim pelo app Menopausa Sem Peso. Estou com dificuldade nos rituais de sono e gostaria de conversar sobre isso.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                background: '#5A9E8C',
                color: 'white',
                border: 'none',
                padding: '1rem 2rem',
                borderRadius: '10px',
                fontWeight: 600,
                cursor: 'pointer',
                flexShrink: 0,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '1rem'
              }}
              data-testid="rituais-whatsapp-footer-cta"
            >
              <MessageCircle size={20} />
              Falar com a Dra. Cecília
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
