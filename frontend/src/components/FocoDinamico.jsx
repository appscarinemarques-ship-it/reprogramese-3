import React, { useState, useEffect } from 'react';
import { Target, AlertCircle, Loader2, ChevronDown, ChevronUp, Zap, Apple, Ban } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

/**
 * Componente de Foco Dinâmico - substitui texto estático
 * Mostra sugestões personalizadas baseadas no objetivo do perfil
 */
const FocoDinamico = ({ nutritionProfile, userId }) => {
  const [loading, setLoading] = useState(false);
  const [sugestoes, setSugestoes] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState('');

  // Verificar se tem perfil configurado
  const temPerfil = nutritionProfile && (
    nutritionProfile.objetivo_metabolico ||
    nutritionProfile.goal ||
    nutritionProfile.calorias_diarias_meta ||
    nutritionProfile.targetCalories
  );

  const objetivo = nutritionProfile?.objetivo_metabolico || nutritionProfile?.goal || null;

  // Buscar sugestões do backend
  useEffect(() => {
    const fetchSugestoes = async () => {
      if (!userId || !temPerfil) return;

      setLoading(true);
      try {
        const response = await fetch(`${API_URL}/api/planejamento/sugestao-foco/${userId}`);
        if (response.ok) {
          const data = await response.json();
          if (data.has_profile) {
            setSugestoes(data);
          }
        }
      } catch (err) {
        console.error('Erro ao buscar sugestões:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchSugestoes();
  }, [userId, temPerfil]);

  // Fallback local se não conseguir do backend
  const getSugestoesLocais = () => {
    const sugestoesBase = {
      'lose': {
        foco: 'Déficit calórico sustentável com alta proteína',
        cor: '#5A9E8C',
        beneficios: [
          'Preservação de massa muscular',
          'Controle de fome',
          'Redução de inflamação'
        ],
        dicas: [
          'Proteína em TODAS as refeições',
          'Jantar leve até 3h antes de dormir',
          'Evitar jejuns longos'
        ],
        alimentos: ['Frango', 'Peixe', 'Ovos', 'Vegetais verdes'],
        evitar: ['Ultraprocessados', 'Açúcar refinado']
      },
      'lose_slow': {
        foco: 'Perda gradual com hábitos duradouros',
        cor: '#6F3AA0',
        beneficios: [
          'Menor risco de rebote',
          'Adaptação metabólica',
          'Energia estável'
        ],
        dicas: [
          'Redução de 250-300 kcal do TDEE',
          'Comer devagar',
          'Priorizar sono'
        ],
        alimentos: ['Proteínas magras', 'Grãos integrais', 'Frutas'],
        evitar: ['Fast food', 'Bebidas açucaradas']
      },
      'lose_moderate': {
        foco: 'Déficit moderado com preservação muscular',
        cor: '#7C3FB0',
        beneficios: [
          '~0.5kg por semana',
          'Resultados visíveis',
          'Melhora da composição corporal'
        ],
        dicas: [
          '2g de proteína por kg',
          'Treino de força 3x/semana',
          'Hidratação adequada'
        ],
        alimentos: ['Peito de frango', 'Batata doce', 'Vegetais'],
        evitar: ['Álcool', 'Frituras']
      },
      'maintain': {
        foco: 'Reequilíbrio hormonal e estabilidade',
        cor: '#7C3FB0',
        beneficios: [
          'Manutenção do peso',
          'Equilíbrio hormonal',
          'Energia estável'
        ],
        dicas: [
          'Horários regulares',
          'Balancear macros',
          'Gerenciar estresse'
        ],
        alimentos: ['Alimentos integrais', 'Gorduras boas'],
        evitar: ['Restrições extremas', 'Pular refeições']
      },
      'gain': {
        foco: 'Ganho de massa magra',
        cor: '#6A3A9F',
        beneficios: [
          'Aumento do metabolismo',
          'Melhora da força',
          'Definição muscular'
        ],
        dicas: [
          'Superávit de 200-300 kcal',
          '2.2g de proteína por kg',
          'Treino progressivo'
        ],
        alimentos: ['Carne magra', 'Ovos', 'Arroz', 'Aveia'],
        evitar: ['Exagero calórico', 'Junk food']
      }
    };

    return sugestoesBase[objetivo] || null;
  };

  const dadosFoco = sugestoes || getSugestoesLocais();

  // Se não tem perfil configurado
  if (!temPerfil) {
    return (
      <div style={{
        background: 'linear-gradient(135deg, #F0E9F8 0%, #DCC9F0 100%)',
        borderRadius: '16px',
        padding: '1.5rem',
        border: '2px solid #6F3AA0'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <AlertCircle size={24} color="#5C3B87" />
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: '#5C3B87' }}>
            Seu Foco Nesta Fase
          </h2>
        </div>

        <div style={{
          background: 'white',
          borderRadius: '12px',
          padding: '1.25rem',
          textAlign: 'center'
        }}>
          <AlertCircle size={40} color="#6F3AA0" style={{ marginBottom: '0.75rem' }} />
          <p style={{ fontSize: '1rem', fontWeight: 600, color: '#5C3B87', marginBottom: '0.5rem' }}>
            Objetivo não definido
          </p>
          <p style={{ fontSize: '0.85rem', color: '#B45309', lineHeight: 1.6, margin: 0 }}>
            Defina sua meta para receber sugestões personalizadas de alimentação e foco estratégico.
          </p>
        </div>
      </div>
    );
  }

  // Loading
  if (loading) {
    return (
      <div style={{
        background: '#F8F6FF',
        borderRadius: '16px',
        padding: '2rem',
        textAlign: 'center'
      }}>
        <Loader2 size={32} color="#7C3FB0" className="animate-spin" style={{ marginBottom: '0.5rem' }} />
        <p style={{ color: '#5D5870', margin: 0 }}>Carregando seu foco...</p>
      </div>
    );
  }

  // Se não tem dados
  if (!dadosFoco) {
    return null;
  }

  const objetivoLabel = {
    'lose': 'Perda de Peso',
    'lose_slow': 'Perda Gradual',
    'lose_moderate': 'Perda Moderada',
    'maintain': 'Manutenção',
    'gain': 'Ganho de Massa'
  }[objetivo] || 'Objetivo';

  return (
    <div style={{
      background: `linear-gradient(135deg, ${dadosFoco.cor}10 0%, ${dadosFoco.cor}20 100%)`,
      borderRadius: '16px',
      padding: '1.5rem',
      border: `1px solid ${dadosFoco.cor}40`
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
        <Target size={24} color={dadosFoco.cor} />
        <div>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: dadosFoco.cor }}>
            Seu Foco: {objetivoLabel}
          </h2>
          <p style={{ fontSize: '0.8rem', color: '#5D5870', margin: 0 }}>
            Baseado no seu perfil e objetivo
          </p>
        </div>
      </div>

      {/* Foco Principal */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '1rem',
        marginBottom: '1rem',
        border: `1px solid ${dadosFoco.cor}30`
      }}>
        <p style={{
          fontSize: '1.1rem',
          fontWeight: 600,
          margin: 0,
          textAlign: 'center',
          color: dadosFoco.cor
        }}>
          {dadosFoco.foco || dadosFoco.foco_principal}
        </p>
      </div>

      {/* Benefícios */}
      <div style={{ marginBottom: '1rem' }}>
        <p style={{ fontWeight: 600, color: dadosFoco.cor, fontSize: '0.9rem', marginBottom: '0.5rem' }}>
          Benefícios desta estratégia:
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {(dadosFoco.beneficios || []).map((beneficio, idx) => (
            <div key={idx} style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.5rem 0.75rem',
              background: 'white',
              borderRadius: '8px'
            }}>
              <Zap size={14} color={dadosFoco.cor} />
              <span style={{ fontSize: '0.85rem', color: '#5C3B87' }}>{beneficio}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Expandir para ver mais */}
      <button
        onClick={() => setExpanded(!expanded)}
        data-testid="btn-expandir-foco"
        style={{
          width: '100%',
          padding: '0.75rem',
          background: 'white',
          border: `1px solid ${dadosFoco.cor}30`,
          borderRadius: '10px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
          color: dadosFoco.cor,
          fontWeight: 600,
          fontSize: '0.85rem'
        }}
      >
        {expanded ? (
          <>
            Menos detalhes <ChevronUp size={16} />
          </>
        ) : (
          <>
            Ver dicas práticas <ChevronDown size={16} />
          </>
        )}
      </button>

      {/* Conteúdo expandido */}
      {expanded && (
        <div style={{ marginTop: '1rem', animation: 'fadeIn 0.3s ease' }}>
          {/* Dicas Práticas */}
          <div style={{ marginBottom: '1rem' }}>
            <p style={{ fontWeight: 600, color: '#5C3B87', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
              Na prática, isso significa:
            </p>
            <ul style={{
              margin: 0,
              paddingLeft: '1.25rem',
              color: '#5C5470',
              fontSize: '0.85rem',
              lineHeight: 1.8
            }}>
              {(dadosFoco.dicas || dadosFoco.dicas_praticas || []).map((dica, idx) => (
                <li key={idx}>{dica}</li>
              ))}
            </ul>
          </div>

          {/* Alimentos */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div style={{
              background: '#E7F5F1',
              padding: '1rem',
              borderRadius: '12px',
              border: '1px solid #5A9E8C'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <Apple size={16} color="#5A9E8C" />
                <span style={{ fontWeight: 600, color: '#2F5E54', fontSize: '0.85rem' }}>Priorize</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                {(dadosFoco.alimentos || dadosFoco.alimentos_priorizar || []).slice(0, 4).map((alimento, idx) => (
                  <span key={idx} style={{
                    background: 'white',
                    padding: '0.25rem 0.5rem',
                    borderRadius: '4px',
                    fontSize: '0.75rem',
                    color: '#3D806E'
                  }}>
                    {alimento}
                  </span>
                ))}
              </div>
            </div>

            <div style={{
              background: '#FEF2F2',
              padding: '1rem',
              borderRadius: '12px',
              border: '1px solid #6A3A9F'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <Ban size={16} color="#6A3A9F" />
                <span style={{ fontWeight: 600, color: '#991B1B', fontSize: '0.85rem' }}>Evite</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                {(dadosFoco.evitar || dadosFoco.alimentos_evitar || []).slice(0, 3).map((alimento, idx) => (
                  <span key={idx} style={{
                    background: 'white',
                    padding: '0.25rem 0.5rem',
                    borderRadius: '4px',
                    fontSize: '0.75rem',
                    color: '#5C3B87'
                  }}>
                    {alimento}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FocoDinamico;
