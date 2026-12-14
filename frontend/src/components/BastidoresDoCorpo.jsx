import React, { useState } from 'react';
import { ChevronRight, ChevronDown, Thermometer, AlertTriangle } from 'lucide-react';

// Dados dos hormônios
const HORMONIOS = {
  eixoReprodutivo: [
    {
      nome: 'Estrogênio',
      apelido: 'A arquiteta da feminilidade',
      cor: '#C4785A',
      tendencia: 'down',
      tendenciaTexto: '↓ Cai',
      descricao: 'Vai muito além da reprodução. Distribui gordura, sustenta a elasticidade da pele e das mucosas, protege o sono, o humor, a memória e a saúde óssea. É também um poderoso protetor cardiovascular — sua queda duplica o risco de doenças do coração.',
      alerta: 'O corpo entra em modo defesa: retém gordura (especialmente abdominal), o humor oscila, o sono fragmenta, a pele perde firmeza e os ossos ficam vulneráveis.'
    },
    {
      nome: 'Progesterona',
      apelido: 'O hormônio do equilíbrio silencioso',
      cor: '#7A9E8A',
      tendencia: 'down',
      tendenciaTexto: '↓ Cai primeiro',
      descricao: 'Geralmente é o primeiro a cair, ainda na perimetabolismo. Ela equilibra os efeitos do estrogênio, acalma o sistema nervoso, melhora o sono profundo e reduz a retenção de líquido. Sua queda costuma ser o sinal de alerta mais precoce da transição hormonal.',
      alerta: 'Ansiedade, insônia, irritabilidade, inchaço e sensação de "tudo desregulado" — sintomas muitas vezes atribuídos ao estrogênio, mas que são, na raiz, da falta de progesterona.'
    },
    {
      nome: 'Testosterona',
      apelido: 'A força que ninguém comenta',
      cor: '#C9A84C',
      tendencia: 'down',
      tendenciaTexto: '↓ Cai',
      descricao: 'Mulheres também produzem testosterona, e ela importa muito. É responsável pela libido, disposição, força muscular, motivação e composição corporal.',
      alerta: 'Cansaço sem causa aparente, queda de libido, perda de massa muscular e sensação de "falta de gás" para o dia a dia.'
    },
    {
      nome: 'FSH e LH',
      apelido: 'Os mensageiros do alarme',
      cor: '#7A3B2E',
      tendencia: 'up',
      tendenciaTexto: '↑ Sobem muito',
      descricao: 'Quando os ovários param de responder, o cérebro grita mais alto. O FSH (hormônio folículo estimulante) sobe de forma marcante — é justamente ele o marcador laboratorial que confirma o metabolismo.',
      alerta: 'Indicam que o eixo reprodutivo está em transição. Valores persistentemente altos confirmam o diagnóstico de metabolismo.',
      alertaLabel: '↑ Quando elevados'
    }
  ],
  metabolismo: [
    {
      nome: 'Insulina',
      apelido: 'O porteiro da energia',
      cor: '#6A7FA8',
      tendencia: 'varies',
      tendenciaTexto: '↑ Resistência aumenta',
      descricao: 'Decide se o alimento vira combustível ou estoque de gordura. A queda do estrogênio aumenta a resistência à insulina — o corpo passa a precisar de mais insulina para fazer o mesmo trabalho. Resultado: mais acúmulo de gordura abdominal e mais inflamação metabólica.',
      alerta: 'Carboidratos viram gordura abdominal com mais facilidade, a energia oscila ao longo do dia e o risco de diabetes tipo 2 aumenta de forma silenciosa.'
    },
    {
      nome: 'Leptina',
      apelido: 'A voz da saciedade',
      cor: '#7A9E8A',
      tendencia: 'varies',
      tendenciaTexto: '↓ Resistência',
      descricao: 'É ela quem diz "já chega". No processo de emagrecimento, o cérebro pode passar a ignorar o sinal — fenômeno chamado de resistência à leptina.',
      alerta: 'Fome que não se encerra, dificuldade de perceber saciedade e frustração com dietas que "funcionavam antes".'
    },
    {
      nome: 'Grelina',
      apelido: 'O apetite em modo turbo',
      cor: '#C9A84C',
      tendencia: 'up',
      tendenciaTexto: '↑ Pode subir',
      descricao: 'O contraponto da leptina: é o hormônio da fome. Sobe com privação de sono e estresse alto — dois companheiros frequentes do metabolismo.',
      alerta: 'Fome desproporcional, especialmente à noite. A privação de sono alimenta um ciclo vicioso de mais fome e mais dificuldade de perder peso.'
    }
  ],
  estresseSono: [
    {
      nome: 'Cortisol',
      apelido: 'O gerente do caos',
      cor: '#B05070',
      tendencia: 'up',
      tendenciaTexto: '↑ Tende a subir',
      descricao: 'É o hormônio do estresse. Em doses certas, protege — dá energia, foco e resposta inflamatória. Mas no processo de emagrecimento, com o estrogênio baixo amortecendo menos o eixo do estresse, o cortisol tende a ficar cronicamente elevado. Ele influencia diretamente energia, inflamação, sono e o acúmulo de gordura abdominal.',
      alerta: 'Bloqueia o emagrecimento, estimula fome emocional, fragmenta o sono e mantém o corpo num estado de alerta que é fisicamente esgotante.'
    },
    {
      nome: 'Melatonina',
      apelido: 'A guardiã do sono',
      cor: '#9B7EC8',
      tendencia: 'down',
      tendenciaTexto: '↓ Cai com a idade',
      descricao: 'Regula o ciclo sono-vigília e tem ação antioxidante e imunológica. Sua produção já cai naturalmente com a idade — e o cortisol elevado a inibe ainda mais. No processo de emagrecimento, esse duplo impacto explica boa parte das queixas de insônia.',
      alerta: 'Dificuldade para adormecer, sono leve, acordar de madrugada sem conseguir voltar a dormir — e todo o impacto metabólico que a privação de sono gera em cascata.'
    },
    {
      nome: 'T3 e T4 (Tireoide)',
      apelido: 'O regulador do ritmo metabólico',
      cor: '#C4785A',
      tendencia: 'varies',
      tendenciaTexto: '⚠ Alta incidência',
      descricao: 'A tireoide não cai diretamente por causa do metabolismo, mas a janela do metabolismo é o período de maior incidência de disfunção tireoidiana em mulheres — especialmente hipotireoidismo. Os sintomas se sobrepõem quase completamente: cansaço, ganho de peso, humor baixo, queda de cabelo, ressecamento.',
      alerta: 'É impossível avaliar bem o metabolismo no processo de emagrecimento sem checar a tireoide. Muitas mulheres tratam sintomas hormonais sem perceber que há uma disfunção tireoidiana não diagnosticada por trás.',
      alertaLabel: '⚠ Atenção especial'
    }
  ]
};

// Resumo para a grid final
const RESUMO = [
  { nome: 'Estrogênio', seta: '↓', mudanca: 'Cai', cor: '#C4785A' },
  { nome: 'Progesterona', seta: '↓', mudanca: 'Cai primeiro', cor: '#7A9E8A' },
  { nome: 'Testosterona', seta: '↓', mudanca: 'Cai', cor: '#C9A84C' },
  { nome: 'FSH / LH', seta: '↑', mudanca: 'Sobem muito', cor: '#7A3B2E' },
  { nome: 'Cortisol', seta: '↑', mudanca: 'Tende a subir', cor: '#B05070' },
  { nome: 'Insulina', seta: '↑', mudanca: 'Resistência sobe', cor: '#6A7FA8' },
  { nome: 'Melatonina', seta: '↓', mudanca: 'Cai', cor: '#9B7EC8' },
  { nome: 'Leptina', seta: '↓', mudanca: 'Resistência', cor: '#7A9E8A' },
  { nome: 'Grelina', seta: '↑', mudanca: 'Pode subir', cor: '#C9A84C' }
];

// Card de Hormônio Compacto com Expansão
const HormoneCard = ({ hormonio, isExpanded, onToggle }) => {
  const getBadgeColors = () => {
    if (hormonio.tendencia === 'down') {
      return { bg: 'rgba(220, 38, 38, 0.1)', text: '#5C3B87' };
    } else if (hormonio.tendencia === 'up') {
      return { bg: 'rgba(22, 163, 74, 0.1)', text: '#16A34A' };
    }
    return { bg: 'rgba(217, 119, 6, 0.1)', text: '#5C3B87' };
  };

  const badge = getBadgeColors();

  return (
    <div
      style={{
        background: 'white',
        borderRadius: '12px',
        overflow: 'hidden',
        boxShadow: isExpanded ? '0 4px 20px rgba(0,0,0,0.08)' : '0 1px 4px rgba(0,0,0,0.04)',
        transition: 'all 0.3s ease',
        border: `1px solid ${isExpanded ? hormonio.cor : '#F5F2FA'}`
      }}
    >
      {/* Header - Sempre visível */}
      <button
        onClick={onToggle}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '1rem 1.25rem',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          gap: '1rem'
        }}
        data-testid={`hormone-card-${hormonio.nome.toLowerCase().replace(/\s/g, '-')}`}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
          {/* Indicador de cor */}
          <div style={{
            width: '4px',
            height: '36px',
            background: hormonio.cor,
            borderRadius: '4px',
            flexShrink: 0
          }} />

          <div style={{ textAlign: 'left' }}>
            <h4 style={{
              margin: 0,
              fontSize: '0.95rem',
              fontWeight: 600,
              color: '#1F2937',
              letterSpacing: '-0.01em'
            }}>
              {hormonio.nome}
            </h4>
            <p style={{
              margin: '2px 0 0',
              fontSize: '0.75rem',
              color: '#81788F',
              fontStyle: 'italic'
            }}>
              {hormonio.apelido}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {/* Badge de tendência */}
          <span style={{
            background: badge.bg,
            color: badge.text,
            padding: '0.3rem 0.625rem',
            borderRadius: '6px',
            fontSize: '0.7rem',
            fontWeight: 600,
            whiteSpace: 'nowrap'
          }}>
            {hormonio.tendenciaTexto}
          </span>

          {/* Ícone de expansão - mais visível */}
          <div style={{
            background: isExpanded ? `${hormonio.cor}15` : '#F5F2FA',
            borderRadius: '6px',
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.2s ease'
          }}>
            <ChevronDown
              size={20}
              color={isExpanded ? hormonio.cor : '#6B7280'}
              strokeWidth={2.5}
              style={{
                transition: 'transform 0.2s ease',
                transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)'
              }}
            />
          </div>
        </div>
      </button>

      {/* Conteúdo expandido */}
      <div style={{
        maxHeight: isExpanded ? '500px' : '0',
        overflow: 'hidden',
        transition: 'max-height 0.3s ease'
      }}>
        <div style={{
          padding: '0 1.25rem 1.25rem',
          borderTop: '1px solid #F5F2FA'
        }}>
          {/* Descrição */}
          <p style={{
            margin: '1rem 0',
            fontSize: '0.85rem',
            lineHeight: 1.75,
            color: '#5D5870'
          }}>
            {hormonio.descricao}
          </p>

          {/* Alerta */}
          <div style={{
            background: '#FEF2F2',
            borderRadius: '8px',
            padding: '0.875rem 1rem',
            display: 'flex',
            gap: '0.75rem',
            alignItems: 'flex-start'
          }}>
            <AlertTriangle size={16} color="#6A3A9F" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <p style={{
                margin: 0,
                fontSize: '0.7rem',
                fontWeight: 600,
                color: '#5C3B87',
                textTransform: 'uppercase',
                letterSpacing: '0.02em',
                marginBottom: '0.25rem'
              }}>
                {hormonio.alertaLabel || 'Quando desequilibrado'}
              </p>
              <p style={{
                margin: 0,
                fontSize: '0.8rem',
                lineHeight: 1.6,
                color: '#7F1D1D'
              }}>
                {hormonio.alerta}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Seção de Hormônios com título
const HormoneSection = ({ title, subtitle, hormones, expandedId, setExpandedId, startIndex }) => {
  return (
    <div style={{ marginBottom: '2rem' }}>
      {/* Título da seção */}
      <div style={{ marginBottom: '1rem' }}>
        <h3 style={{
          margin: 0,
          fontSize: '1rem',
          fontWeight: 700,
          color: '#374151',
          letterSpacing: '-0.01em'
        }}>
          {title}
        </h3>
        {subtitle && (
          <p style={{
            margin: '0.25rem 0 0',
            fontSize: '0.8rem',
            color: '#81788F'
          }}>
            {subtitle}
          </p>
        )}
      </div>

      {/* Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
        {hormones.map((h, idx) => {
          const cardId = startIndex + idx;
          return (
            <HormoneCard
              key={cardId}
              hormonio={h}
              isExpanded={expandedId === cardId}
              onToggle={() => setExpandedId(expandedId === cardId ? null : cardId)}
            />
          );
        })}
      </div>
    </div>
  );
};

// Componente Principal
const BastidoresDoCorpo = ({ onBack, onNavigateToFase }) => {
  const [expandedId, setExpandedId] = useState(null);

  return (
    <div style={{
      padding: '0',
      maxWidth: '680px',
      margin: '0 auto'
    }}>
      {/* Header */}
      <div style={{ marginBottom: '1.75rem' }}>
        <button
          onClick={onBack}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.375rem',
            background: 'none',
            border: 'none',
            color: '#6B7280',
            cursor: 'pointer',
            padding: '0.5rem 0',
            marginBottom: '1rem',
            fontSize: '0.85rem',
            fontWeight: 500
          }}
          data-testid="btn-voltar-bastidores"
        >
          <ChevronRight size={16} style={{ transform: 'rotate(180deg)' }} />
          Voltar
        </button>

        {/* Hero Card */}
        <div style={{
          background: 'linear-gradient(135deg, #3D806E 0%, #3D806E 100%)',
          borderRadius: '16px',
          padding: '1.5rem',
          color: 'white',
          position: 'relative',
          overflow: 'hidden'
        }}>
          {/* Decoração sutil */}
          <div style={{
            position: 'absolute',
            top: '-20px',
            right: '-20px',
            width: '120px',
            height: '120px',
            background: 'rgba(255,255,255,0.05)',
            borderRadius: '50%'
          }} />

          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '0.75rem'
            }}>
              <div style={{
                background: 'rgba(255,255,255,0.15)',
                borderRadius: '10px',
                padding: '0.625rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Thermometer size={22} />
              </div>
              <div>
                <h2 style={{ margin: 0, fontWeight: 700, fontSize: '1.2rem', letterSpacing: '-0.01em' }}>
                  Bastidores do Corpo
                </h2>
                <p style={{ margin: '0.15rem 0 0', opacity: 0.85, fontSize: '0.85rem' }}>
                  O Termômetro Hormonal que Move Tudo
                </p>
              </div>
            </div>

            <p style={{
              margin: 0,
              fontSize: '0.8rem',
              opacity: 0.9,
              lineHeight: 1.6,
              maxWidth: '90%'
            }}>
              Toque em cada hormônio para entender seu papel e o que acontece quando ele muda.
            </p>
          </div>
        </div>
      </div>

      {/* Seções de Hormônios */}
      <HormoneSection
        title="Eixo Reprodutivo"
        subtitle="Os protagonistas da transição hormonal"
        hormones={HORMONIOS.eixoReprodutivo}
        expandedId={expandedId}
        setExpandedId={setExpandedId}
        startIndex={0}
      />

      <HormoneSection
        title="Metabolismo e Energia"
        subtitle="O que controla peso, fome e disposição"
        hormones={HORMONIOS.metabolismo}
        expandedId={expandedId}
        setExpandedId={setExpandedId}
        startIndex={4}
      />

      <HormoneSection
        title="Estresse, Sono e Tireoide"
        subtitle="Os reguladores do bem-estar geral"
        hormones={HORMONIOS.estresseSono}
        expandedId={expandedId}
        setExpandedId={setExpandedId}
        startIndex={7}
      />

      {/* Resumo Visual Compacto */}
      <div style={{
        background: '#FBFAFD',
        borderRadius: '14px',
        padding: '1.25rem',
        marginBottom: '1.5rem',
        border: '1px solid #F5F2FA'
      }}>
        <h4 style={{
          margin: '0 0 1rem',
          fontSize: '0.9rem',
          fontWeight: 600,
          color: '#374151',
          textAlign: 'center'
        }}>
          Visão Geral
        </h4>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '0.5rem'
        }}>
          {RESUMO.map((item, idx) => (
            <div
              key={idx}
              style={{
                background: 'white',
                borderRadius: '8px',
                padding: '0.625rem 0.5rem',
                textAlign: 'center',
                border: '1px solid #F5F2FA'
              }}
            >
              <div style={{
                fontSize: '1rem',
                fontWeight: 700,
                color: item.seta === '↓' ? '#5C3B87' : '#16A34A',
                marginBottom: '0.125rem'
              }}>
                {item.seta}
              </div>
              <p style={{
                margin: 0,
                fontSize: '0.7rem',
                fontWeight: 600,
                color: '#374151'
              }}>
                {item.nome}
              </p>
              <p style={{
                margin: '1px 0 0',
                fontSize: '0.6rem',
                color: '#81788F'
              }}>
                {item.mudanca}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA Final */}
      <div style={{
        textAlign: 'center',
        background: 'linear-gradient(135deg, #5C3B87 0%, #6F3AA0 100%)',
        borderRadius: '14px',
        padding: '1.5rem',
        marginBottom: '2rem'
      }}>
        <p style={{
          color: 'rgba(255,255,255,0.9)',
          margin: '0 0 1rem',
          fontSize: '0.875rem',
          lineHeight: 1.6
        }}>
          Agora você conhece os bastidores do seu corpo.<br />
          <span style={{ opacity: 0.8, fontSize: '0.8rem' }}>
            Entender sua fase é o primeiro passo para uma jornada de equilíbrio.
          </span>
        </p>
        <button
          onClick={onNavigateToFase}
          style={{
            background: 'white',
            color: '#5C3B87',
            padding: '0.75rem 1.5rem',
            borderRadius: '8px',
            fontWeight: 600,
            cursor: 'pointer',
            border: 'none',
            fontSize: '0.85rem',
            transition: 'transform 0.2s ease'
          }}
          data-testid="btn-descobrir-fase"
        >
          Descobrir minha fase
        </button>
      </div>
    </div>
  );
};

export default BastidoresDoCorpo;
