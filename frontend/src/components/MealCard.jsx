import {hasRestrictions,suggestible,restrictionMessage} from '@/utils/foodRestrictions.mjs';
import RecipeImage from '@/components/RecipeImage';
import React, { useEffect, useRef, useCallback, useState } from 'react';
import { ChevronDown, ChevronUp, ChevronRight, Sparkles, Sun, Coffee, Utensils, Apple, Moon, Star } from 'lucide-react';
import AnimatedAccordion from './AnimatedAccordion';

// Configuração de ícones e cores por tipo de refeição
const MEAL_CONFIG = {
  manha: { icon: Sun, cor: '#6F3AA0', label: 'Ao Acordar' },
  cafe: { icon: Coffee, cor: '#7C3FB0', label: 'Café da Manhã' },
  lanche1: { icon: Apple, cor: '#6A3A9F', label: 'Lanche 1' },
  almoco: { icon: Utensils, cor: '#5A9E8C', label: 'Almoço' },
  lanche: { icon: Apple, cor: '#6A3A9F', label: 'Lanche' },
  lanche2: { icon: Apple, cor: '#8D6BB5', label: 'Lanche 2' },
  jantar: { icon: Moon, cor: '#5C3B87', label: 'Jantar' }
};

/**
 * Card de Refeição com Acordeão Animado
 * Mostra refeição principal e as opções de substituição disponíveis
 */
const MealCard = ({
  mealKey,
  refeicao,
  isExpanded,
  onToggle,
  onSelectRecipe,
  getReceita,
  setActiveView,
  receitasFavoritas = [],
  toggleFavorito,
  selectedOptionId,
  onSelectOption, foodProfile, foodUnavailable=false
}) => {
  const expandedRef = useRef(null);
  const config = MEAL_CONFIG[mealKey];
  const IconComponent = config.icon;
  const options = [
    { id: refeicao.receitaId ? String(refeicao.receitaId) : `text:${refeicao.principal}`, nome: refeicao.principal, beneficio: 'Sugestão do plano', receitaId: refeicao.receitaId },
    ...(refeicao.substituicoes || []).map((sub, index) => ({ ...sub, id: sub.receitaId ? String(sub.receitaId) : `text:${sub.nome}:${index}`, receitaId: sub.receitaId }))
  ];
  const selectedIndex = Math.max(0, options.findIndex(option => option.id === String(selectedOptionId || '')));
  const [previewIndex, setPreviewIndex] = useState(selectedIndex);
  const previewOption = options[previewIndex] || options[0];
  const selectedOption = options[selectedIndex] || options[0];
  const receitaPrincipal = previewOption?.receitaId ? getReceita(previewOption.receitaId) : null;
  const selectedRecipe=selectedOption?.receitaId?getReceita(selectedOption.receitaId):null;
  const restricted=hasRestrictions(foodProfile);
  const canChoose=!foodUnavailable&&(!restricted||!!receitaPrincipal&&suggestible(receitaPrincipal,foodProfile));
  const touchStart = useRef(null);
  const getPoint = event => event.touches?.[0] || event.changedTouches?.[0] || event;
  const handleSwipeStart = event => {
    const point = getPoint(event);
    touchStart.current = { x: point.clientX, y: point.clientY };
  };
  const handleSwipeEnd = event => {
    if (!touchStart.current) return;
    const point = getPoint(event);
    const dx = point.clientX - touchStart.current.x;
    const dy = point.clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy)) {
      setPreviewIndex(current => Math.min(options.length - 1, Math.max(0, current + (dx < 0 ? 1 : -1))));
    }
  };

  useEffect(() => setPreviewIndex(selectedIndex), [selectedIndex]);

  // Callback quando animação de abertura completa
  const handleOpenComplete = useCallback(() => {
    if (expandedRef.current) {
      setTimeout(() => {
        expandedRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest'
        });
      }, 50);
    }
  }, []);

  return (
    <div
      style={{
        background: 'white',
        borderRadius: '12px',
        marginBottom: '1rem',
        border: isExpanded ? `2px solid ${config.cor}` : '1px solid #DED4ED',
        overflow: 'hidden',
        transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
        boxShadow: isExpanded ? `0 4px 12px ${config.cor}20` : 'none'
      }}
    >
      {/* Header da Refeição - Clicável */}
      <div
        onClick={onToggle}
        role="button"
        tabIndex={0}
        aria-expanded={isExpanded}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onToggle();
          }
        }}
        style={{
          padding: '1rem',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          transition: 'background 0.2s ease',
          background: isExpanded ? `${config.cor}08` : 'white'
        }}
      >
        {/* Ícone da Refeição */}
        <div style={{
          width: '44px',
          height: '44px',
          background: `${config.cor}15`,
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'transform 0.2s ease',
          transform: isExpanded ? 'scale(1.05)' : 'scale(1)'
        }}>
          <IconComponent size={22} style={{ color: config.cor }} />
        </div>

        {/* Título e Nome da Refeição */}
        <div style={{ flex: 1 }}>
          <p style={{
            fontSize: '0.75rem',
            color: config.cor,
            fontWeight: 600,
            marginBottom: '0.25rem',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            {config.label}
          </p>
          <p style={{
            fontSize: '0.95rem',
            fontWeight: 600,
            color: '#5C3B87',
            margin: 0
          }}>
            {selectedOption?.nome}{restricted&&<small style={{display:"block",color:"#7d4222"}}>{restrictionMessage(selectedRecipe,foodProfile)}</small>}
          </p>
        </div>

        {/* Badge Ver Receita + Chevron */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {receitaPrincipal && <span style={{ color: config.cor, fontSize: '0.72rem', fontWeight: 700, whiteSpace: 'nowrap' }}>Ver Receita</span>}
          <div style={{
            width: '28px',
            height: '28px',
            borderRadius: '50%',
            background: isExpanded ? config.cor : '#F5F2FA',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.3s ease',
            transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)'
          }}>
            <ChevronDown
              size={18}
              color={isExpanded ? 'white' : '#5D5870'}
            />
          </div>
        </div>
      </div>

      {/* Conteúdo Expandido com Animação */}
      <AnimatedAccordion
        isOpen={isExpanded}
        onOpenComplete={handleOpenComplete}
        duration={350}
      >
        <div
          ref={expandedRef}
          onPointerDown={handleSwipeStart}
          onPointerUp={handleSwipeEnd}
          onTouchStart={handleSwipeStart}
          onTouchEnd={handleSwipeEnd}
          data-testid={`expanded-content-${mealKey}`}
          style={{
            borderTop: '1px solid #DED4ED',
            padding: '1.25rem',
            background: '#F5F2FA'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
            <span style={{ fontSize: '0.78rem', color: config.cor, fontWeight: 700 }}>{previewIndex + 1} de {options.length} opções</span>
            <span style={{ fontSize: '0.75rem', color: '#5D5870' }}>Deslize para ver alternativas</span>
          </div>

          {/* Receita atual */}
          {receitaPrincipal && (
            <div
                onClick={() => onSelectRecipe(receitaPrincipal)}
              style={{
                background: 'white',
                borderRadius: '12px',
                padding: '1rem',
                marginBottom: '1.25rem',
                cursor: 'pointer',
                border: `2px solid ${config.cor}`,
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.05)';
              }}
            >
              <RecipeImage
                src={receitaPrincipal.imagem}
                alt={receitaPrincipal.nome}
                style={{
                  width: '65px',
                  height: '65px',
                  borderRadius: '10px',
                  objectFit: 'cover'
                }}
              />
              <div style={{ flex: 1 }}>
                <p style={{
                  fontWeight: 600,
                  color: '#5C3B87',
                  marginBottom: '0.25rem',
                  fontSize: '1rem'
                }}>
                  {receitaPrincipal.nome}
                </p>
                <p style={{
                  fontSize: '0.8rem',
                  color: '#5D5870',
                  margin: 0
                }}>
                  {receitaPrincipal.tempo} • {receitaPrincipal.porcoes} porção(ões)
                </p>
                <span style={{ display: 'inline-block', marginTop: '0.35rem', color: config.cor, fontSize: '0.78rem', fontWeight: 700 }}>Ver Receita</span>
              </div>
              <ChevronRight size={22} color={config.cor} />
            </div>
          )}

          {!receitaPrincipal && <div style={{ background: 'white', borderRadius: 12, padding: '1rem', marginBottom: '1.25rem', border: `2px solid ${config.cor}` }}>
            <p style={{ fontWeight: 700, color: '#5C3B87', margin: '0 0 .3rem' }}>{previewOption?.nome}</p>
            <p style={{ fontSize: '.8rem', color: '#5D5870', margin: 0 }}>{previewOption?.beneficio || 'Opção de adaptação da refeição.'}</p>
            <p style={{ fontSize: '.75rem', color: '#81788F', margin: '.5rem 0 0' }}>Receita detalhada ainda não cadastrada.</p>
          </div>}

          <div style={{ display: 'flex', gap: 8, marginBottom: '1rem' }}>
            <button type="button" onClick={() => setPreviewIndex(current => Math.max(0, current - 1))} disabled={previewIndex === 0} style={{ flex: 1, padding: '.65rem', border: '1px solid #DED4ED', borderRadius: 9, background: '#fff', cursor: previewIndex === 0 ? 'not-allowed' : 'pointer' }}>← Anterior</button>
            <button type="button" onClick={() => setPreviewIndex(current => Math.min(options.length - 1, current + 1))} disabled={previewIndex === options.length - 1} style={{ flex: 1, padding: '.65rem', border: '1px solid #DED4ED', borderRadius: 9, background: '#fff', cursor: previewIndex === options.length - 1 ? 'not-allowed' : 'pointer' }}>Próxima →</button>
          </div>
          {restricted&&<p style={{color:"#7d4222",fontSize:".9rem"}}>{restrictionMessage(receitaPrincipal,foodProfile)}</p>}
          {onSelectOption && <button type="button" disabled={!canChoose} onClick={() => {if(canChoose)onSelectOption(previewOption.id);}} style={{ width: '100%', padding: '.8rem', marginBottom: '1rem', border: 0, borderRadius: 10, background: config.cor, color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
            {selectedOption?.id === previewOption?.id ? 'Receita escolhida' : `Escolher ${previewOption?.nome}`}
          </button>}

          {/* Título Substituições */}
          {(refeicao.substituicoes || []).length > 0 && <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '1rem'
          }}>
            <Sparkles size={16} color={config.cor} />
            <p style={{
              fontSize: '0.8rem',
              color: '#5D5870',
              fontWeight: 600,
              margin: 0,
              letterSpacing: '0.5px'
            }}>
              {(refeicao.substituicoes || []).length} {(refeicao.substituicoes || []).length === 1 ? 'OPÇÃO' : 'OPÇÕES'} DE SUBSTITUIÇÃO
            </p>
          </div>
          }

          {/* Lista de Substituições */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {(refeicao.substituicoes || []).map((sub, idx) => (
              <SubstitutionItem
                key={idx}
                index={idx}
                substitution={sub}
                color={config.cor}
                receitasFavoritas={receitasFavoritas}
                toggleFavorito={toggleFavorito}
              />
            ))}
          </div>

          {/* Navegação opcional para a biblioteca local da fase */}
          {setActiveView && <button
            onClick={(e) => {
              e.stopPropagation();
              // Navegar para aba "Receitas da Fase" local
              if (setActiveView) {
                setActiveView('receitas');
              }
            }}
            style={{
              width: '100%',
              marginTop: '1rem',
              padding: '0.85rem',
              background: `linear-gradient(135deg, ${config.cor} 0%, ${config.cor}dd 100%)`,
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              fontSize: '0.9rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s ease',
              boxShadow: `0 2px 8px ${config.cor}30`
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = `0 4px 12px ${config.cor}40`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = `0 2px 8px ${config.cor}30`;
            }}
          >
            Ver receitas →
          </button>}
        </div>
      </AnimatedAccordion>
    </div>
  );
};

/**
 * Item de Substituição Individual
 */
const SubstitutionItem = ({ index, substitution, color, receitasFavoritas = [], toggleFavorito }) => {
  const receitaId = substitution.receitaId ? String(substitution.receitaId) : substitution.nome;
  const isFavorita = receitasFavoritas.map(String).includes(String(receitaId));

  return (
    <div
      style={{
        background: 'white',
        borderRadius: '10px',
        padding: '0.85rem 1rem',
        border: '1px solid #DED4ED',
        transition: 'all 0.2s ease'
      }}
    >
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.85rem'
      }}>
        {/* Número */}
        <div style={{
          width: '26px',
          height: '26px',
          background: `${color}15`,
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '0.75rem',
          fontWeight: 700,
          color: color,
          flexShrink: 0
        }}>
          {index + 1}
        </div>

        {/* Nome e Benefício */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{
            fontWeight: 500,
            color: '#5C3B87',
            fontSize: '0.9rem',
            marginBottom: '0.2rem',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}>
            {substitution.nome}
          </p>
          <p style={{
            fontSize: '0.75rem',
            color: '#5D5870',
            margin: 0
          }}>
            {substitution.beneficio}
          </p>
        </div>

        {/* Botão Favoritar */}
        {toggleFavorito && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorito(receitaId);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '32px',
              height: '32px',
              background: isFavorita ? '#F0E9F8' : '#FBFAFD',
              border: isFavorita ? '1px solid #6F3AA0' : '1px solid #E9E2F2',
              borderRadius: '8px',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            <Star
              size={16}
              fill={isFavorita ? '#6F3AA0' : 'none'}
              color={isFavorita ? '#6F3AA0' : '#81788F'}
            />
          </button>
        )}
      </div>
    </div>
  );
};

export default MealCard;
