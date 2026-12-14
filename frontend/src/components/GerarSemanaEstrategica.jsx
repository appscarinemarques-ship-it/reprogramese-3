import React, { useState, useEffect } from 'react';
import { Calendar, Utensils, Flame, Zap, RefreshCw, ChevronRight, X, Clock, Check, AlertCircle, ChevronDown, ChevronUp, Shuffle } from 'lucide-react';
import { toast } from '@/components/ui/sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

const DIAS_SEMANA = [
  { key: 'seg', nome: 'Segunda', abrev: 'Seg' },
  { key: 'ter', nome: 'Terça', abrev: 'Ter' },
  { key: 'qua', nome: 'Quarta', abrev: 'Qua' },
  { key: 'qui', nome: 'Quinta', abrev: 'Qui' },
  { key: 'sex', nome: 'Sexta', abrev: 'Sex' },
  { key: 'sab', nome: 'Sábado', abrev: 'Sáb' },
  { key: 'dom', nome: 'Domingo', abrev: 'Dom' }
];

const REFEICOES = [
  { key: 'cafe', nome: 'Café da Manhã', icone: '☀️', cor: '#6F3AA0' },
  { key: 'almoco', nome: 'Almoço', icone: '🍽️', cor: '#5A9E8C' },
  { key: 'lanche', nome: 'Lanche', icone: '🥤', cor: '#7C3FB0' },
  { key: 'jantar', nome: 'Jantar', icone: '🌙', cor: '#7C3FB0' }
];

const GerarSemanaEstrategica = ({ nutritionProfile, userId, onReceitaClick }) => {
  const [loading, setLoading] = useState(false);
  const [semanaGerada, setSemanaGerada] = useState(null);
  const [diaSelecionado, setDiaSelecionado] = useState('seg');
  const [receitaExpandida, setReceitaExpandida] = useState(null);
  const [substituicoes, setSubstituicoes] = useState({});
  const [loadingSubstituicao, setLoadingSubstituicao] = useState(null);
  const [receitaDetalhes, setReceitaDetalhes] = useState(null);
  const [showModal, setShowModal] = useState(false);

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

  // Gerar semana completa
  const gerarSemana = async () => {
    if (!userId) {
      toast.error('Faça login para gerar sua semana');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/planejamento/gerar-semana/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          calorias_meta: caloriasMeta,
          proteina_meta: proteinaMeta,
          objetivo: objetivo
        })
      });

      if (!response.ok) throw new Error('Erro ao gerar semana');

      const data = await response.json();
      setSemanaGerada(data);
      setSubstituicoes({});
      toast.success('Semana gerada!', { description: '7 dias de cardápio personalizado' });
    } catch (err) {
      toast.error('Erro ao gerar semana. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  // Buscar substituições para uma receita
  const buscarSubstituicoes = async (dia, tipoRefeicao, receitaAtual) => {
    const key = `${dia}-${tipoRefeicao}`;

    if (substituicoes[key]) {
      setReceitaExpandida(receitaExpandida === key ? null : key);
      return;
    }

    setLoadingSubstituicao(key);
    try {
      const response = await fetch(`${API_URL}/api/planejamento/substituicoes/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo_refeicao: tipoRefeicao,
          receita_atual_id: receitaAtual.receita_id,
          calorias_alvo: Math.round(caloriasMeta * getDistribuicao(tipoRefeicao)),
          objetivo: objetivo
        })
      });

      if (!response.ok) throw new Error('Erro ao buscar substituições');

      const data = await response.json();
      setSubstituicoes(prev => ({ ...prev, [key]: data.substituicoes }));
      setReceitaExpandida(key);
    } catch (err) {
      toast.error('Erro ao buscar substituições');
    } finally {
      setLoadingSubstituicao(null);
    }
  };

  // Aplicar substituição
  const aplicarSubstituicao = (dia, tipoRefeicao, novaReceita) => {
    setSemanaGerada(prev => {
      const novo = { ...prev };
      const diaIndex = novo.dias.findIndex(d => d.dia === dia);
      if (diaIndex >= 0) {
        const refeicaoIndex = novo.dias[diaIndex].refeicoes.findIndex(r => r.tipo === tipoRefeicao);
        if (refeicaoIndex >= 0) {
          novo.dias[diaIndex].refeicoes[refeicaoIndex] = {
            ...novaReceita,
            tipo: tipoRefeicao
          };
          // Recalcular totais do dia
          const totaisDia = novo.dias[diaIndex].refeicoes.reduce((acc, r) => ({
            calorias: acc.calorias + (r.calorias || 0),
            proteina: acc.proteina + (r.proteina || 0)
          }), { calorias: 0, proteina: 0 });
          novo.dias[diaIndex].totais = totaisDia;
        }
      }
      return novo;
    });
    setReceitaExpandida(null);
    toast.success('Receita substituída!');
  };

  // Abrir detalhes da receita
  const abrirReceita = async (receita) => {
    if (onReceitaClick) {
      onReceitaClick(receita);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/receitas/${receita.receita_id}`);
      if (response.ok) {
        const data = await response.json();
        setReceitaDetalhes(data);
        setShowModal(true);
      }
    } catch (err) {
      toast.error('Erro ao carregar receita');
    }
  };

  const getDistribuicao = (tipo) => {
    const dist = { cafe: 0.25, almoco: 0.35, lanche: 0.15, jantar: 0.25 };
    return dist[tipo] || 0.25;
  };

  // Se não tem perfil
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
        <p style={{ fontSize: '0.9rem', color: '#5C3B87', margin: 0 }}>
          Defina suas metas para gerar sua semana estratégica personalizada.
        </p>
      </div>
    );
  }

  const diaAtual = semanaGerada?.dias?.find(d => d.dia === diaSelecionado);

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
            <Calendar size={22} color="white" />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#5C3B87' }}>
              Semana Estratégica
            </h3>
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#5D5870' }}>
              7 dias de cardápio personalizado
            </p>
          </div>
        </div>
      </div>

      {/* Metas */}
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
          <span style={{ fontSize: '0.7rem', color: '#5D5870' }}>kcal/dia</span>
        </div>
        <div style={{ width: '1px', background: '#DED4ED' }} />
        <div style={{ flex: 1, textAlign: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}>
            <Zap size={14} color="#7C3FB0" />
            <span style={{ fontSize: '1rem', fontWeight: 700, color: '#5C3B87' }}>{proteinaMeta}g</span>
          </div>
          <span style={{ fontSize: '0.7rem', color: '#5D5870' }}>proteína/dia</span>
        </div>
      </div>

      {/* Botão Gerar */}
      {!semanaGerada && (
        <button
          onClick={gerarSemana}
          disabled={loading}
          data-testid="btn-gerar-semana"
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
              Gerando sua semana...
            </>
          ) : (
            <>
              <Calendar size={18} />
              Gerar Semana Estratégica
            </>
          )}
        </button>
      )}

      {/* Semana Gerada */}
      {semanaGerada && (
        <>
          {/* Tabs dos dias */}
          <div style={{
            display: 'flex',
            gap: '0.25rem',
            marginBottom: '1rem',
            overflowX: 'auto',
            paddingBottom: '0.5rem'
          }}>
            {DIAS_SEMANA.map(dia => {
              const diaData = semanaGerada.dias?.find(d => d.dia === dia.key);
              const isSelected = diaSelecionado === dia.key;
              return (
                <button
                  key={dia.key}
                  onClick={() => setDiaSelecionado(dia.key)}
                  style={{
                    padding: '0.5rem 0.75rem',
                    borderRadius: '8px',
                    border: isSelected ? '2px solid #5A9E8C' : '1px solid #DED4ED',
                    background: isSelected ? '#E7F5F1' : 'white',
                    color: isSelected ? '#3D806E' : '#5D5870',
                    fontWeight: 600,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    minWidth: '50px',
                    textAlign: 'center'
                  }}
                >
                  {dia.abrev}
                </button>
              );
            })}
          </div>

          {/* Refeições do dia */}
          {diaAtual && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {/* Totais do dia */}
              <div style={{
                display: 'flex',
                gap: '1rem',
                padding: '0.75rem',
                background: '#E7F5F1',
                borderRadius: '10px',
                border: '1px solid #BBF7D0'
              }}>
                <div style={{ flex: 1, textAlign: 'center' }}>
                  <span style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3D806E' }}>
                    {diaAtual.totais?.calorias || 0}
                  </span>
                  <span style={{ fontSize: '0.7rem', color: '#3D806E', display: 'block' }}>kcal</span>
                </div>
                <div style={{ flex: 1, textAlign: 'center' }}>
                  <span style={{ fontSize: '1.1rem', fontWeight: 700, color: '#7C3FB0' }}>
                    {diaAtual.totais?.proteina || 0}g
                  </span>
                  <span style={{ fontSize: '0.7rem', color: '#6D28D9', display: 'block' }}>proteína</span>
                </div>
              </div>

              {/* Lista de refeições */}
              {REFEICOES.map(refeicao => {
                const receitaDia = diaAtual.refeicoes?.find(r => r.tipo === refeicao.key);
                const key = `${diaSelecionado}-${refeicao.key}`;
                const isExpanded = receitaExpandida === key;
                const subs = substituicoes[key] || [];

                if (!receitaDia) return null;

                return (
                  <div key={refeicao.key} style={{
                    background: '#FBFAFD',
                    borderRadius: '12px',
                    border: '1px solid #DED4ED',
                    overflow: 'hidden'
                  }}>
                    {/* Receita principal */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.875rem'
                    }}>
                      <span style={{ fontSize: '1.5rem' }}>{refeicao.icone}</span>
                      {receitaDia.imagem && (
                        <img
                          src={receitaDia.imagem}
                          alt={receitaDia.nome}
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
                          {receitaDia.nome || 'Receita sugerida'}
                        </p>
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
                          <span style={{ fontSize: '0.7rem', color: '#6F3AA0', fontWeight: 600 }}>
                            {receitaDia.calorias} kcal
                          </span>
                          <span style={{ fontSize: '0.7rem', color: '#7C3FB0', fontWeight: 600 }}>
                            {receitaDia.proteina}g prot
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Botões de ação */}
                    <div style={{
                      display: 'flex',
                      borderTop: '1px solid #DED4ED'
                    }}>
                      <button
                        onClick={() => abrirReceita(receitaDia)}
                        data-testid={`btn-abrir-${refeicao.key}`}
                        style={{
                          flex: 1,
                          padding: '0.6rem',
                          background: 'white',
                          border: 'none',
                          borderRight: '1px solid #DED4ED',
                          color: '#5C3B87',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.3rem'
                        }}
                      >
                        <ChevronRight size={14} />
                        Abrir Receita
                      </button>
                      <button
                        onClick={() => buscarSubstituicoes(diaSelecionado, refeicao.key, receitaDia)}
                        disabled={loadingSubstituicao === key}
                        data-testid={`btn-substituir-${refeicao.key}`}
                        style={{
                          flex: 1,
                          padding: '0.6rem',
                          background: isExpanded ? '#E7F5F1' : 'white',
                          border: 'none',
                          color: isExpanded ? '#3D806E' : '#5D5870',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.3rem'
                        }}
                      >
                        {loadingSubstituicao === key ? (
                          <RefreshCw size={14} className="animate-spin" />
                        ) : (
                          <Shuffle size={14} />
                        )}
                        Substituir
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    </div>

                    {/* Substituições */}
                    {isExpanded && subs.length > 0 && (
                      <div style={{
                        background: '#E7F5F1',
                        padding: '0.75rem',
                        borderTop: '1px solid #BBF7D0'
                      }}>
                        <p style={{ fontSize: '0.75rem', color: '#3D806E', marginBottom: '0.5rem', fontWeight: 600 }}>
                          Outras opções:
                        </p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          {subs.slice(0, 2).map((sub, idx) => (
                            <button
                              key={idx}
                              onClick={() => aplicarSubstituicao(diaSelecionado, refeicao.key, sub)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                padding: '0.5rem',
                                background: 'white',
                                border: '1px solid #BBF7D0',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                textAlign: 'left',
                                width: '100%'
                              }}
                            >
                              {sub.imagem && (
                                <img
                                  src={sub.imagem}
                                  alt={sub.nome}
                                  style={{
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '6px',
                                    objectFit: 'cover'
                                  }}
                                />
                              )}
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <p style={{
                                  margin: 0,
                                  fontSize: '0.8rem',
                                  fontWeight: 600,
                                  color: '#5C3B87',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis'
                                }}>
                                  {sub.nome}
                                </p>
                                <span style={{ fontSize: '0.7rem', color: '#5D5870' }}>
                                  {sub.calorias} kcal · {sub.proteina}g prot
                                </span>
                              </div>
                              <Check size={16} color="#5A9E8C" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Botão Regenerar */}
          <button
            onClick={gerarSemana}
            disabled={loading}
            style={{
              width: '100%',
              marginTop: '1rem',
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
            Gerar Nova Semana
          </button>
        </>
      )}

      {/* Modal de Receita */}
      {showModal && receitaDetalhes && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}>
          <div style={{
            background: 'white',
            borderRadius: '16px',
            maxWidth: '500px',
            width: '100%',
            maxHeight: '80vh',
            overflow: 'auto'
          }}>
            {/* Header da receita */}
            {receitaDetalhes.image && (
              <div style={{ position: 'relative' }}>
                <img
                  src={receitaDetalhes.image}
                  alt={receitaDetalhes.name}
                  style={{ width: '100%', height: '200px', objectFit: 'cover', borderRadius: '16px 16px 0 0' }}
                />
                <button
                  onClick={() => setShowModal(false)}
                  style={{
                    position: 'absolute',
                    top: '1rem',
                    right: '1rem',
                    background: 'white',
                    border: 'none',
                    borderRadius: '50%',
                    width: '36px',
                    height: '36px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                  }}
                >
                  <X size={20} />
                </button>
              </div>
            )}

            <div style={{ padding: '1.5rem' }}>
              <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.25rem', color: '#5C3B87' }}>
                {receitaDetalhes.name}
              </h2>
              <p style={{ color: '#5D5870', fontSize: '0.9rem', marginBottom: '1rem' }}>
                {receitaDetalhes.description}
              </p>

              {/* Nutrição */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '0.5rem',
                marginBottom: '1rem',
                padding: '0.75rem',
                background: '#FBFAFD',
                borderRadius: '10px'
              }}>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ margin: 0, fontWeight: 700, color: '#6F3AA0' }}>{receitaDetalhes.nutrition?.calories}</p>
                  <p style={{ margin: 0, fontSize: '0.7rem', color: '#5D5870' }}>kcal</p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ margin: 0, fontWeight: 700, color: '#6A3A9F' }}>{receitaDetalhes.nutrition?.protein}g</p>
                  <p style={{ margin: 0, fontSize: '0.7rem', color: '#5D5870' }}>prot</p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ margin: 0, fontWeight: 700, color: '#7C3FB0' }}>{receitaDetalhes.nutrition?.carbs}g</p>
                  <p style={{ margin: 0, fontSize: '0.7rem', color: '#5D5870' }}>carbs</p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ margin: 0, fontWeight: 700, color: '#5A9E8C' }}>{receitaDetalhes.nutrition?.fat}g</p>
                  <p style={{ margin: 0, fontSize: '0.7rem', color: '#5D5870' }}>gord</p>
                </div>
              </div>

              {/* Ingredientes */}
              {receitaDetalhes.ingredients && (
                <div style={{ marginBottom: '1rem' }}>
                  <h4 style={{ fontSize: '0.9rem', color: '#5C3B87', marginBottom: '0.5rem' }}>Ingredientes</h4>
                  <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.85rem', color: '#5C5470' }}>
                    {receitaDetalhes.ingredients.map((ing, i) => (
                      <li key={i}>{ing}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Preparo */}
              {receitaDetalhes.instructions && (
                <div>
                  <h4 style={{ fontSize: '0.9rem', color: '#5C3B87', marginBottom: '0.5rem' }}>Modo de Preparo</h4>
                  <ol style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.85rem', color: '#5C5470' }}>
                    {receitaDetalhes.instructions.map((step, i) => (
                      <li key={i} style={{ marginBottom: '0.5rem' }}>{step}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GerarSemanaEstrategica;
