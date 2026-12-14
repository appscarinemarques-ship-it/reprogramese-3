/**
 * CardapioDinamico4R - Componente para exibir cardápio dinâmico por fase
 * Integrado com a Biblioteca de Receitas do Método 4R
 *
 * NÃO exibe receitas avulsas - tudo vem da API
 */
import React, { useState, useEffect, useCallback } from 'react';
import { Coffee, UtensilsCrossed, Cookie, Moon, ChevronRight, Clock, Flame, Loader2, ExternalLink } from 'lucide-react';
import ReceitaMetodo4R from '@/components/ReceitaMetodo4R';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

// Mapeamento das fases
const FASES_MAP = {
  'desinflamar': 'reorganizar',
  'acelerar': 'reduzir',
  'reequilibrar': 'restaurar',
  'sustentar': 'reequilibrar',
  // Aliases diretos
  'reorganizar': 'reorganizar',
  'reduzir': 'reduzir',
  'restaurar': 'restaurar'
};

const REFEICOES_CONFIG = [
  { id: 'cafe', nome: 'Café da Manhã', icon: Coffee, emoji: '☀️', cor: '#6F3AA0' },
  { id: 'almoco', nome: 'Almoço', icon: UtensilsCrossed, emoji: '🍽️', cor: '#5A9E8C' },
  { id: 'lanche', nome: 'Lanche', icon: Cookie, emoji: '🥤', cor: '#7C3FB0' },
  { id: 'jantar', nome: 'Jantar', icon: Moon, emoji: '🌙', cor: '#7C3FB0' }
];

const CardapioDinamico4R = ({
  fase,
  onVerReceita,
  onIrParaBiblioteca,
  diaAtivo = 1,
  restricoesAlimentares = [],
  objetivoMetabolico = null
}) => {
  const [cardapio, setCardapio] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [receitaExpandida, setReceitaExpandida] = useState(null);

  // Normalizar fase
  const faseNormalizada = FASES_MAP[fase?.toLowerCase()] || fase?.toLowerCase();

  const carregarCardapio = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/receitas/cardapio-fase/${faseNormalizada}`);

      if (!response.ok) {
        throw new Error('Erro ao carregar cardápio');
      }

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('O serviço de cardápio não está disponível neste ambiente');
      }

      const data = await response.json();
      setCardapio(data.cardapio || {});
    } catch (err) {
      console.warn('Cardápio indisponível:', err.message);
      setError('Não foi possível carregar o cardápio. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [faseNormalizada]);

  useEffect(() => {
    if (faseNormalizada) {
      carregarCardapio();
    }
  }, [faseNormalizada, carregarCardapio]);

  const handleVerReceita = (receita) => {
    if (onVerReceita) {
      onVerReceita(receita);
    } else if (onIrParaBiblioteca) {
      onIrParaBiblioteca(receita.id);
    }
  };

  const renderReceitaCard = (receita, refeicaoConfig) => {
    const isExpanded = receitaExpandida === receita.id;

    return (
      <div
        key={receita.id}
        style={{
          background: 'white',
          borderRadius: '16px',
          overflow: 'hidden',
          border: '1px solid #E8E6E3',
          transition: 'all 0.3s ease',
          marginBottom: '0.75rem'
        }}
      >
        {/* Header da Receita */}
        <div
          onClick={() => setReceitaExpandida(isExpanded ? null : receita.id)}
          style={{
            padding: '1rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}
        >
          {/* Imagem */}
          <div style={{
            width: '60px',
            height: '60px',
            borderRadius: '12px',
            overflow: 'hidden',
            flexShrink: 0
          }}>
            <img
              src={receita.image}
              alt={receita.name}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover'
              }}
              onError={(e) => {
                e.target.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200';
              }}
            />
          </div>

          {/* Info */}
          <div style={{ flex: 1 }}>
            <h4 style={{
              margin: 0,
              fontSize: '0.95rem',
              fontWeight: 600,
              color: '#5C3B87'
            }}>
              {receita.name}
            </h4>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              marginTop: '0.25rem'
            }}>
              <span style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                fontSize: '0.75rem',
                color: '#8B8B8B'
              }}>
                <Clock size={12} />
                {receita.prepTime} min
              </span>
              <span style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                fontSize: '0.75rem',
                color: '#8B8B8B'
              }}>
                <Flame size={12} />
                {receita.nutrition?.calories || 0} kcal
              </span>
            </div>
          </div>

          <ChevronRight
            size={20}
            color="#D1D1D1"
            style={{
              transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s ease'
            }}
          />
        </div>

        {/* Conteúdo Expandido */}
        {isExpanded && (
          <div style={{
            padding: '0 1rem 1rem',
            borderTop: '1px solid #F5F2FA'
          }}>
            <p style={{
              fontSize: '0.85rem',
              color: '#5D5870',
              margin: '0.75rem 0',
              lineHeight: 1.5
            }}>
              {receita.description}
            </p>

            <ReceitaMetodo4R receita={receita} compact />

            {/* Botão Ver Receita */}
            <button
              onClick={() => handleVerReceita(receita)}
              data-testid={`ver-receita-${receita.id}`}
              style={{
                width: '100%',
                padding: '0.75rem',
                background: 'linear-gradient(135deg, #8E6BBF 0%, #6D28D9 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontSize: '0.9rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem'
              }}
            >
              <ExternalLink size={16} />
              Ver Receita Completa
            </button>
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '3rem',
        gap: '1rem'
      }}>
        <Loader2 size={32} color="#8E6BBF" className="animate-spin" style={{ animation: 'spin 1s linear infinite' }} />
        <p style={{ color: '#5D5870', fontSize: '0.9rem' }}>Carregando cardápio da fase...</p>
        <style>{`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{
        padding: '2rem',
        textAlign: 'center',
        background: '#FEF2F2',
        borderRadius: '16px'
      }}>
        <p style={{ color: '#5C3B87', marginBottom: '1rem' }}>{error}</p>
        <button
          onClick={carregarCardapio}
          style={{
            padding: '0.5rem 1.5rem',
            background: '#8E6BBF',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer'
          }}
        >
          Tentar Novamente
        </button>
      </div>
    );
  }

  return (
    <div style={{ marginTop: '1rem' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '1rem'
      }}>
        <span style={{
          fontSize: '0.75rem',
          color: '#8E6BBF',
          background: '#F5F2FA',
          padding: '0.25rem 0.75rem',
          borderRadius: '20px'
        }}>
          Fase: {faseNormalizada?.charAt(0).toUpperCase() + faseNormalizada?.slice(1)}
        </span>
      </div>

      {/* Refeições */}
      {REFEICOES_CONFIG.map(refeicao => {
        const receitas = cardapio[refeicao.id] || [];

        if (receitas.length === 0) return null;

        return (
          <div key={refeicao.id} style={{ marginBottom: '1.5rem' }}>
            {/* Título da Refeição */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '0.75rem'
            }}>
              <span style={{ fontSize: '1.2rem' }}>{refeicao.emoji}</span>
              <h4 style={{
                margin: 0,
                fontSize: '1rem',
                fontWeight: 600,
                color: refeicao.cor
              }}>
                {refeicao.nome}
              </h4>
              <span style={{
                fontSize: '0.7rem',
                color: '#8B8B8B',
                marginLeft: 'auto'
              }}>
                {receitas.length} {receitas.length === 1 ? 'opção' : 'opções'}
              </span>
            </div>

            {/* Lista de Receitas */}
            {receitas.map(receita => renderReceitaCard(receita, refeicao))}
          </div>
        );
      })}

      {/* Link para Biblioteca */}
      {onIrParaBiblioteca && (
        <button
          onClick={() => onIrParaBiblioteca()}
          data-testid="ir-para-biblioteca"
          style={{
            width: '100%',
            padding: '1rem',
            background: 'transparent',
            border: '2px dashed #D1D1D1',
            borderRadius: '12px',
            color: '#5D5870',
            fontSize: '0.9rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            marginTop: '1rem'
          }}
        >
          <ExternalLink size={16} />
          Ver Todas as Receitas na Biblioteca
        </button>
      )}
    </div>
  );
};

export default CardapioDinamico4R;
