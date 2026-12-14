/**
 * Semana4RBase - Componente base para todas as páginas de semana do Método 4R
 * Elimina duplicação de código entre SemanaDesinflamar, SemanaAcelerar, etc.
 *
 * IMPORTANTE: Não alterar textos ou estrutura visual
 */
import React, { useState } from 'react';
import {
  ChevronLeft, ChevronDown, Clock, Users, Check, Star,
  BookOpen, Trophy, Calendar, ShoppingCart, TrendingUp
} from 'lucide-react';
import { useMetodo4RProgress } from '../hooks/useMetodo4RProgress';
import { useReceitas4R } from '../hooks/useReceitas4R';
import { SENTIMENTOS_OPTIONS, DIAS_SEMANA, getFaseConfig } from '../constants/Metodo4RConstants';
import CardapioDinamico4R from './CardapioDinamico4R';
import ReceitaMetodo4R from './ReceitaMetodo4R';

/**
 * Header da página de semana
 */
const SemanaHeader = ({ config, onBack, progressoPercent, ciclosCompletados }) => (
  <div style={{ marginBottom: '1.5rem' }}>
    <button
      onClick={onBack}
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
      Voltar ao Fluxo 4D
    </button>

    <div style={{
      background: config.gradiente,
      borderRadius: '16px',
      padding: '1.5rem',
      color: 'white'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
        <div style={{
          width: '50px',
          height: '50px',
          background: 'rgba(255,255,255,0.2)',
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Trophy size={24} />
        </div>
        <div>
          <p style={{ fontSize: '0.85rem', opacity: 0.9 }}>Semana {config.numero}</p>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>{config.titulo}</h1>
        </div>
      </div>

      <p style={{
        fontSize: '0.95rem',
        lineHeight: 1.6,
        opacity: 0.95,
        fontStyle: 'italic',
        marginBottom: '1rem'
      }}>
        "{config.descricao}"
      </p>

      <div style={{
        background: 'rgba(255,255,255,0.15)',
        borderRadius: '10px',
        padding: '0.75rem',
        display: 'flex',
        alignItems: 'center',
        gap: '1rem'
      }}>
        <TrendingUp size={18} />
        <span style={{ fontSize: '0.85rem' }}>
          {Math.round(progressoPercent)}% completo • {ciclosCompletados} ciclo(s)
        </span>
      </div>
    </div>
  </div>
);

/**
 * Tabs de navegação
 */
const SemanaTabs = ({ activeTab, setActiveTab, cor }) => (
  <div style={{
    display: 'flex',
    gap: '0.5rem',
    marginBottom: '1.5rem',
    overflowX: 'auto',
    paddingBottom: '0.5rem'
  }}>
    {[
      { id: 'plano', label: 'Plano Semanal', icon: Calendar },
      { id: 'compras', label: 'Lista de Compras', icon: ShoppingCart },
      { id: 'progresso', label: 'Meu Progresso', icon: Trophy }
    ].map(tab => (
      <button
        key={tab.id}
        onClick={() => setActiveTab(tab.id)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.75rem 1rem',
          background: activeTab === tab.id ? cor : '#F5F2FA',
          color: activeTab === tab.id ? 'white' : '#5D5870',
          border: 'none',
          borderRadius: '10px',
          fontSize: '0.85rem',
          fontWeight: 500,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
          transition: 'all 0.2s ease'
        }}
      >
        <tab.icon size={16} />
        {tab.label}
      </button>
    ))}
  </div>
);

/**
 * Seletor de dias
 */
const DiaSelector = ({ diaAtivo, setDiaAtivo, diasCompletos, cor }) => (
  <div style={{
    display: 'flex',
    gap: '0.5rem',
    marginBottom: '1.5rem',
    overflowX: 'auto',
    paddingBottom: '0.5rem'
  }}>
    {DIAS_SEMANA.map(dia => (
      <button
        key={dia.numero}
        onClick={() => setDiaAtivo(dia.numero)}
        style={{
          minWidth: '50px',
          padding: '0.75rem',
          background: diaAtivo === dia.numero ? cor : diasCompletos.includes(dia.numero) ? '#E8F5E9' : '#F5F2FA',
          color: diaAtivo === dia.numero ? 'white' : diasCompletos.includes(dia.numero) ? '#5A9E8C' : '#5D5870',
          border: diasCompletos.includes(dia.numero) ? '2px solid #5A9E8C' : 'none',
          borderRadius: '10px',
          fontSize: '0.85rem',
          fontWeight: 600,
          cursor: 'pointer',
          position: 'relative'
        }}
      >
        {dia.numero}
        {diasCompletos.includes(dia.numero) && (
          <Check
            size={12}
            style={{
              position: 'absolute',
              top: '-4px',
              right: '-4px',
              background: '#5A9E8C',
              borderRadius: '50%',
              padding: '2px',
              color: 'white'
            }}
          />
        )}
      </button>
    ))}
  </div>
);

/**
 * Registro de sentimento
 */
const SentimentoRegistro = ({ diaAtivo, sentimentos, registrarSentimento }) => (
  <div style={{
    background: '#F5F2FA',
    borderRadius: '12px',
    padding: '1rem',
    marginBottom: '1rem'
  }}>
    <p style={{ fontSize: '0.85rem', color: '#5D5870', marginBottom: '0.75rem' }}>
      Como você se sentiu hoje?
    </p>
    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
      {SENTIMENTOS_OPTIONS.map(s => (
        <button
          key={s.label}
          onClick={() => registrarSentimento(diaAtivo, s.label)}
          style={{
            padding: '0.5rem 0.75rem',
            background: sentimentos[diaAtivo] === s.label ? s.cor : 'white',
            color: sentimentos[diaAtivo] === s.label ? 'white' : '#5D5870',
            border: 'none',
            borderRadius: '20px',
            fontSize: '0.8rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.25rem'
          }}
        >
          <span>{s.emoji}</span>
          {s.label}
        </button>
      ))}
    </div>
  </div>
);

/**
 * Botão de marcar dia completo
 */
const BotaoDiaCompleto = ({ diaAtivo, isDiaCompleto, toggleDiaCompleto, cor }) => (
  <button
    onClick={() => toggleDiaCompleto(diaAtivo)}
    data-testid="btn-marcar-dia-completo"
    style={{
      width: '100%',
      padding: '1rem',
      background: isDiaCompleto ? '#5A9E8C' : cor,
      color: 'white',
      border: 'none',
      borderRadius: '12px',
      fontSize: '1rem',
      fontWeight: 600,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.5rem',
      marginTop: '1rem'
    }}
  >
    {isDiaCompleto ? (
      <><Check size={20} /> Dia Completo!</>
    ) : (
      <><Star size={20} /> Marcar Dia como Completo</>
    )}
  </button>
);

/**
 * Componente principal - Base para todas as semanas
 */
const Semana4RBase = ({
  faseId,
  onBack,
  onIrParaBiblioteca,
  renderConteudoExtra,  // Função para renderizar conteúdo específico da fase
  planoSemanalData      // Dados do plano semanal (se houver)
}) => {
  const config = getFaseConfig(faseId);

  if (!config) {
    console.error(`Fase não encontrada: ${faseId}`);
    return null;
  }

  // Estados
  const [activeTab, setActiveTab] = useState('plano');
  const [diaAtivo, setDiaAtivo] = useState(1);
  const [receitaExpandida, setReceitaExpandida] = useState(null);

  // Hooks
  const {
    diasCompletos,
    sentimentos,
    ciclosCompletados,
    progressoPercent,
    toggleDiaCompleto,
    registrarSentimento,
    isDiaCompleto
  } = useMetodo4RProgress(faseId, config.storageKey);

  const {
    cardapio,
    loading: loadingReceitas,
    error: errorReceitas
  } = useReceitas4R(config.fase_api);

  // Handler para ver receita
  const handleVerReceita = (receita) => {
    setReceitaExpandida(receita);
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '1rem' }}>
      {/* Header */}
      <SemanaHeader
        config={config}
        onBack={onBack}
        progressoPercent={progressoPercent}
        ciclosCompletados={ciclosCompletados}
      />

      {/* Tabs */}
      <SemanaTabs
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        cor={config.cor}
      />

      {/* Tab: Plano Semanal */}
      {activeTab === 'plano' && (
        <div>
          {/* Seletor de Dias */}
          <DiaSelector
            diaAtivo={diaAtivo}
            setDiaAtivo={setDiaAtivo}
            diasCompletos={diasCompletos}
            cor={config.cor}
          />

          {/* Registro de Sentimento */}
          <SentimentoRegistro
            diaAtivo={diaAtivo}
            sentimentos={sentimentos}
            registrarSentimento={registrarSentimento}
          />

          {/* Conteúdo Extra da Fase (estratégias, etc) */}
          {renderConteudoExtra && renderConteudoExtra({
            diaAtivo,
            config,
            planoSemanalData
          })}

          {/* Botão Marcar Dia */}
          <BotaoDiaCompleto
            diaAtivo={diaAtivo}
            isDiaCompleto={isDiaCompleto(diaAtivo)}
            toggleDiaCompleto={toggleDiaCompleto}
            cor={config.cor}
          />

          {/* Cardápio Dinâmico */}
          <div style={{ marginTop: '2rem' }}>
            <h3 style={{
              fontSize: '1.1rem',
              fontWeight: 600,
              color: '#5C3B87',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
            </h3>

            <CardapioDinamico4R
              fase={config.fase_api}
              onVerReceita={handleVerReceita}
              onIrParaBiblioteca={onIrParaBiblioteca}
              diaAtivo={diaAtivo}
            />
          </div>
        </div>
      )}

      {/* Tab: Lista de Compras */}
      {activeTab === 'compras' && (
        <div style={{
          background: '#F5F2FA',
          borderRadius: '16px',
          padding: '2rem',
          textAlign: 'center'
        }}>
          <ShoppingCart size={48} color={config.cor} style={{ marginBottom: '1rem' }} />
          <h3 style={{ color: '#5C3B87', marginBottom: '0.5rem' }}>Lista de Compras</h3>
          <p style={{ color: '#5D5870', fontSize: '0.9rem' }}>
            A lista é gerada automaticamente com base nas receitas selecionadas.
          </p>
        </div>
      )}

      {/* Tab: Progresso */}
      {activeTab === 'progresso' && (
        <div>
          {/* Status do Ciclo */}
          <div style={{
            background: config.gradiente,
            borderRadius: '16px',
            padding: '1.5rem',
            color: 'white',
            marginBottom: '1.5rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <Trophy size={24} />
              <div>
                <p style={{ fontSize: '0.85rem', opacity: 0.9 }}>Seu Progresso</p>
                <p style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                  {diasCompletos.length} de 7 dias completos
                </p>
              </div>
            </div>

            <div style={{
              background: 'rgba(255,255,255,0.2)',
              borderRadius: '10px',
              height: '10px',
              marginBottom: '0.5rem'
            }}>
              <div style={{
                background: 'white',
                borderRadius: '10px',
                height: '100%',
                width: `${progressoPercent}%`,
                transition: 'width 0.3s ease'
              }} />
            </div>

            <p style={{ fontSize: '0.9rem' }}>
              {Math.round(progressoPercent)}% da semana • {ciclosCompletados} ciclo(s) completado(s)
            </p>
          </div>

          {/* Grid de Dias */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: '0.5rem'
          }}>
            {DIAS_SEMANA.map(dia => (
              <div
                key={dia.numero}
                onClick={() => toggleDiaCompleto(dia.numero)}
                style={{
                  aspectRatio: '1',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: diasCompletos.includes(dia.numero) ? '#E8F5E9' : '#F5F2FA',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  border: diasCompletos.includes(dia.numero) ? '2px solid #5A9E8C' : 'none'
                }}
              >
                <span style={{
                  fontSize: '1.2rem',
                  fontWeight: 700,
                  color: diasCompletos.includes(dia.numero) ? '#5A9E8C' : '#5D5870'
                }}>
                  {dia.numero}
                </span>
                {diasCompletos.includes(dia.numero) && (
                  <Check size={16} color="#5A9E8C" />
                )}
                {sentimentos[dia.numero] && (
                  <span style={{ fontSize: '0.8rem' }}>
                    {SENTIMENTOS_OPTIONS.find(s => s.label === sentimentos[dia.numero])?.emoji}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal de Receita Expandida */}
      {receitaExpandida && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}
        onClick={() => setReceitaExpandida(null)}
        >
          <div
            style={{
              background: 'white',
              borderRadius: '16px',
              maxWidth: '500px',
              width: '100%',
              maxHeight: '80vh',
              overflow: 'auto',
              padding: '1.5rem'
            }}
            onClick={e => e.stopPropagation()}
          >
            <img
              src={receitaExpandida.image}
              alt={receitaExpandida.name}
              style={{
                width: '100%',
                height: '200px',
                objectFit: 'cover',
                borderRadius: '12px',
                marginBottom: '1rem'
              }}
            />
            <h2 style={{ color: '#5C3B87', marginBottom: '0.5rem' }}>
              {receitaExpandida.name}
            </h2>
            <p style={{ color: '#5D5870', marginBottom: '1rem' }}>
              {receitaExpandida.description}
            </p>

            <ReceitaMetodo4R receita={receitaExpandida} />

            <h4 style={{ color: '#5C3B87', marginBottom: '0.5rem' }}>Ingredientes</h4>
            <ul style={{ color: '#5D5870', marginBottom: '1rem', paddingLeft: '1.25rem' }}>
              {receitaExpandida.ingredients?.map((ing, i) => (
                <li key={i}>{ing}</li>
              ))}
            </ul>

            <h4 style={{ color: '#5C3B87', marginBottom: '0.5rem' }}>Modo de Preparo</h4>
            <ol style={{ color: '#5D5870', paddingLeft: '1.25rem' }}>
              {receitaExpandida.instructions?.map((step, i) => (
                <li key={i} style={{ marginBottom: '0.5rem' }}>{step}</li>
              ))}
            </ol>

            <button
              onClick={() => setReceitaExpandida(null)}
              style={{
                width: '100%',
                padding: '1rem',
                background: config.cor,
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                marginTop: '1rem',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Semana4RBase;
