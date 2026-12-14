import React, { useState } from 'react';
import { Utensils, Flame, Zap, RefreshCw, Check, AlertCircle, ChevronRight, Clock, Plus } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

/**
 * Componente para gerar dia estratégico baseado nas metas do perfil
 * Substitui o texto estático "Como Montar Seu Prato" por funcionalidade real
 */
const GerarDiaEstrategico = ({ nutritionProfile, userId, onAplicarAoPlano }) => {
  const [loading, setLoading] = useState(false);
  const [diaGerado, setDiaGerado] = useState(null);
  const [error, setError] = useState('');
  const [aplicando, setAplicando] = useState(false);

  // Verificar se tem perfil configurado
  const temPerfil = nutritionProfile && (
    nutritionProfile.calorias_diarias_meta ||
    nutritionProfile.targetCalories ||
    nutritionProfile.calorias_meta
  );

  const caloriasMeta = nutritionProfile?.calorias_diarias_meta ||
                        nutritionProfile?.targetCalories ||
                        nutritionProfile?.calorias_meta || 1500;

  const proteinaMeta = nutritionProfile?.proteina_diaria_meta ||
                        nutritionProfile?.macros?.protein ||
                        nutritionProfile?.proteina_meta || 100;

  const objetivo = nutritionProfile?.objetivo_metabolico ||
                   nutritionProfile?.goal || 'lose';

  // Gerar dia estratégico
  const gerarDia = async () => {
    if (!userId) {
      setError('Faça login para gerar seu dia');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/planejamento/gerar-dia/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          calorias_meta: caloriasMeta,
          proteina_meta: proteinaMeta,
          objetivo: objetivo
        })
      });

      if (!response.ok) {
        throw new Error('Erro ao gerar dia');
      }

      const data = await response.json();
      setDiaGerado(data);
    } catch (err) {
      setError(err.message || 'Erro ao gerar. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  // Aplicar ao plano semanal
  const aplicarAoPlano = async (diaSemana = 'seg') => {
    if (!userId || !diaGerado) return;

    setAplicando(true);
    try {
      const response = await fetch(`${API_URL}/api/planejamento/aplicar-ao-plano/${userId}?dia_semana=${diaSemana}`, {
        method: 'POST'
      });

      if (response.ok) {
        if (onAplicarAoPlano) {
          onAplicarAoPlano(diaSemana);
        }
        setError('');
      }
    } catch (err) {
      console.error('Erro ao aplicar:', err);
    } finally {
      setAplicando(false);
    }
  };

  // Labels de refeição
  const refeicaoLabels = {
    cafe: { nome: 'Café da Manhã', icone: '☀️' },
    almoco: { nome: 'Almoço', icone: '🍽️' },
    lanche: { nome: 'Lanche', icone: '🥤' },
    jantar: { nome: 'Jantar', icone: '🌙' }
  };

  // Se não tem perfil, mostrar aviso
  if (!temPerfil) {
    return (
      <div style={{
        background: '#F0E9F8',
        borderRadius: '16px',
        padding: '1.5rem',
        border: '2px solid #6F3AA0'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <AlertCircle size={24} color="#5C3B87" />
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#5C3B87' }}>
            Perfil não configurado
          </h3>
        </div>
        <p style={{ fontSize: '0.9rem', color: '#5C3B87', marginBottom: '1rem', lineHeight: 1.6 }}>
          Para gerar um dia estratégico personalizado, você precisa primeiro <strong>definir suas metas</strong> no perfil.
        </p>
        <p style={{ fontSize: '0.8rem', color: '#B45309', margin: 0 }}>
          Clique em "Definir Minha Meta" acima para começar.
        </p>
      </div>
    );
  }

  return (
    <div style={{
      background: 'white',
      borderRadius: '16px',
      padding: '1.5rem',
      border: '1px solid #DED4ED'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '1rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #5A9E8C 0%, #3D806E 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Utensils size={22} color="white" />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#5C3B87' }}>
              Gerador de Dia Estratégico
            </h3>
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#5D5870' }}>
              4 refeições otimizadas para sua meta
            </p>
          </div>
        </div>
      </div>

      {/* Metas atuais */}
      <div style={{
        display: 'flex',
        gap: '1rem',
        marginBottom: '1rem',
        padding: '0.75rem',
        background: '#FBFAFD',
        borderRadius: '10px'
      }}>
        <div style={{ flex: 1, textAlign: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}>
            <Flame size={14} color="#6F3AA0" />
            <span style={{ fontSize: '1rem', fontWeight: 700, color: '#5C3B87' }}>{caloriasMeta}</span>
          </div>
          <span style={{ fontSize: '0.7rem', color: '#5D5870' }}>kcal meta</span>
        </div>
        <div style={{ width: '1px', background: '#DED4ED' }} />
        <div style={{ flex: 1, textAlign: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}>
            <Zap size={14} color="#7C3FB0" />
            <span style={{ fontSize: '1rem', fontWeight: 700, color: '#5C3B87' }}>{proteinaMeta}g</span>
          </div>
          <span style={{ fontSize: '0.7rem', color: '#5D5870' }}>proteína meta</span>
        </div>
      </div>

      {/* Botão Gerar */}
      {!diaGerado && (
        <button
          onClick={gerarDia}
          disabled={loading}
          data-testid="btn-gerar-dia-estrategico"
          style={{
            width: '100%',
            padding: '1rem',
            borderRadius: '12px',
            border: 'none',
            background: loading ? '#81788F' : 'linear-gradient(135deg, #5A9E8C 0%, #3D806E 100%)',
            color: 'white',
            fontWeight: 700,
            fontSize: '0.95rem',
            cursor: loading ? 'wait' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
          }}
        >
          {loading ? (
            <>
              <RefreshCw size={18} className="animate-spin" />
              Gerando seu dia...
            </>
          ) : (
            <>
              <Utensils size={18} />
              Gerar Dia Estratégico
            </>
          )}
        </button>
      )}

      {/* Resultado */}
      {diaGerado && (
        <div style={{ marginTop: '1rem' }}>
          {/* Totais */}
          <div style={{
            display: 'flex',
            gap: '1rem',
            marginBottom: '1rem',
            padding: '1rem',
            background: diaGerado.status === 'ideal' ? '#E7F5F1' :
                        diaGerado.status === 'acima' ? '#F0E9F8' : '#EFF6FF',
            borderRadius: '12px',
            border: `1px solid ${diaGerado.status === 'ideal' ? '#5A9E8C' :
                                diaGerado.status === 'acima' ? '#6F3AA0' : '#7C3FB0'}`
          }}>
            <div style={{ flex: 1, textAlign: 'center' }}>
              <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#5C3B87' }}>
                {diaGerado.totais?.calorias || 0}
              </p>
              <p style={{ margin: 0, fontSize: '0.75rem', color: '#5D5870' }}>
                kcal ({diaGerado.percentuais?.calorias || 0}% da meta)
              </p>
            </div>
            <div style={{ width: '1px', background: '#DED4ED' }} />
            <div style={{ flex: 1, textAlign: 'center' }}>
              <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#7C3FB0' }}>
                {diaGerado.totais?.proteina || 0}g
              </p>
              <p style={{ margin: 0, fontSize: '0.75rem', color: '#5D5870' }}>
                prot ({diaGerado.percentuais?.proteina || 0}% da meta)
              </p>
            </div>
          </div>

          {/* Refeições */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {diaGerado.refeicoes?.map((refeicao, idx) => {
              const label = refeicaoLabels[refeicao.tipo] || { nome: refeicao.tipo, icone: '🍴' };
              return (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.875rem',
                    background: '#FBFAFD',
                    borderRadius: '12px',
                    border: '1px solid #DED4ED'
                  }}
                >
                  <span style={{ fontSize: '1.5rem' }}>{label.icone}</span>
                  {refeicao.imagem && (
                    <img
                      src={refeicao.imagem}
                      alt={refeicao.nome}
                      style={{
                        width: '50px',
                        height: '50px',
                        borderRadius: '8px',
                        objectFit: 'cover'
                      }}
                    />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{
                      margin: 0,
                      fontWeight: 600,
                      color: '#5C3B87',
                      fontSize: '0.9rem',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      {refeicao.nome || 'Receita sugerida'}
                    </p>
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
                      <span style={{ fontSize: '0.7rem', color: '#6F3AA0', fontWeight: 600 }}>
                        {refeicao.calorias} kcal
                      </span>
                      <span style={{ fontSize: '0.7rem', color: '#7C3FB0', fontWeight: 600 }}>
                        {refeicao.proteina}g prot
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Ações */}
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
            <button
              onClick={gerarDia}
              disabled={loading}
              style={{
                flex: 1,
                padding: '0.75rem',
                borderRadius: '10px',
                border: '2px solid #DED4ED',
                background: 'white',
                color: '#5D5870',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem'
              }}
            >
              <RefreshCw size={16} />
              Gerar outro
            </button>
            <button
              onClick={() => aplicarAoPlano('seg')}
              disabled={aplicando}
              data-testid="btn-aplicar-plano"
              style={{
                flex: 1,
                padding: '0.75rem',
                borderRadius: '10px',
                border: 'none',
                background: 'linear-gradient(135deg, #7C3FB0 0%, #7C3FB0 100%)',
                color: 'white',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem'
              }}
            >
              <Plus size={16} />
              Aplicar ao Plano
            </button>
          </div>
        </div>
      )}

      {/* Erro */}
      {error && (
        <div style={{
          marginTop: '1rem',
          padding: '0.75rem',
          background: '#F0E9F8',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <AlertCircle size={16} color="#5C3B87" />
          <span style={{ fontSize: '0.85rem', color: '#5C3B87' }}>{error}</span>
        </div>
      )}
    </div>
  );
};

export default GerarDiaEstrategico;
