import { accountStorage } from '@/utils/accountStorage';
import React, { useState, useEffect, useMemo } from 'react';
import { Search, Plus, X, ShoppingCart, Check, Download, Calendar, ChevronDown, AlertTriangle, CheckCircle, Target, Flame, Zap } from 'lucide-react';
import { DIAS_SEMANA, REFEICOES, CATEGORIAS } from '@/data/ReceitaConstants';
import { toast } from '@/components/ui/sonner';
import {
  calcularTotaisDia,
  verificarStatusMetas,
  filtrarReceitasPorObjetivo,
  priorizarFavoritas,
  sugerirReceitasParaRefeicao
} from '@/utils/motorPersonalizacao';

const PlanejadorSemanal = ({ receitas, nutritionProfile, favoritos = [] }) => {
  // State do planejador
  const [planoSemanal, setPlanoSemanal] = useState(() => {
    const saved = accountStorage.getItem('plano_semanal');
    if (saved) return JSON.parse(saved);
    // Inicializar vazio
    const plano = {};
    DIAS_SEMANA.forEach(dia => {
      plano[dia.id] = {};
      REFEICOES.forEach(ref => {
        plano[dia.id][ref.id] = null;
      });
    });
    return plano;
  });

  const [listaCompras, setListaCompras] = useState(() => {
    const saved = accountStorage.getItem('lista_compras');
    return saved ? JSON.parse(saved) : [];
  });

  const [diaSelecionado, setDiaSelecionado] = useState('seg');
  const [modalAberto, setModalAberto] = useState(null); // {dia, refeicao}
  const [buscaReceita, setBuscaReceita] = useState('');
  const [filtroPlanejador, setFiltroPlanejador] = useState('all');
  const [mostrarLista, setMostrarLista] = useState(false);

  // Salvar no localStorage
  useEffect(() => {
    accountStorage.setItem('plano_semanal', JSON.stringify(planoSemanal));
  }, [planoSemanal]);

  useEffect(() => {
    accountStorage.setItem('lista_compras', JSON.stringify(listaCompras));
  }, [listaCompras]);

  // Calcular totais do dia selecionado
  const totaisDia = useMemo(() => {
    if (!planoSemanal[diaSelecionado]) return { calorias: 0, proteina: 0 };
    return calcularTotaisDia(planoSemanal[diaSelecionado], receitas);
  }, [planoSemanal, diaSelecionado, receitas]);

  // Metas do perfil
  const metas = useMemo(() => ({
    calorias: nutritionProfile?.targetCalories || 1500,
    proteina: nutritionProfile?.macros?.protein || 100
  }), [nutritionProfile]);

  // Status das metas
  const statusMetas = useMemo(() => {
    return verificarStatusMetas(totaisDia, metas);
  }, [totaisDia, metas]);

  // Filtrar receitas por objetivo do perfil
  const receitasFiltradas = useMemo(() => {
    let filtradas = receitas;

    // Filtrar por objetivo se houver perfil
    if (nutritionProfile?.goal) {
      filtradas = filtrarReceitasPorObjetivo(filtradas, nutritionProfile.goal);
    }

    // Priorizar favoritas
    filtradas = priorizarFavoritas(filtradas, favoritos);

    return filtradas;
  }, [receitas, nutritionProfile, favoritos]);

  // Adicionar receita ao plano
  const adicionarReceita = (receitaId) => {
    if (!modalAberto) return;
    const { dia, refeicao } = modalAberto;
    setPlanoSemanal(prev => ({
      ...prev,
      [dia]: {
        ...prev[dia],
        [refeicao]: receitaId
      }
    }));
    setModalAberto(null);
    setBuscaReceita('');
  };

  // Remover receita do plano
  const removerReceita = (dia, refeicao) => {
    setPlanoSemanal(prev => ({
      ...prev,
      [dia]: {
        ...prev[dia],
        [refeicao]: null
      }
    }));
  };

  // Gerar lista de compras
  const gerarListaCompras = () => {
    const ingredientesMap = {};

    DIAS_SEMANA.forEach(dia => {
      REFEICOES.forEach(ref => {
        const receitaId = planoSemanal[dia.id]?.[ref.id];
        if (receitaId) {
          const receita = receitas.find(r => r.id === receitaId);
          if (receita?.ingredients) {
            receita.ingredients.forEach(ing => {
              const ingNormalizado = ing.toLowerCase().trim();
              if (ingredientesMap[ingNormalizado]) {
                ingredientesMap[ingNormalizado].count++;
              } else {
                ingredientesMap[ingNormalizado] = {
                  nome: ing,
                  count: 1,
                  comprado: false
                };
              }
            });
          }
        }
      });
    });

    const lista = Object.values(ingredientesMap).sort((a, b) =>
      a.nome.localeCompare(b.nome)
    );
    setListaCompras(lista);
    setMostrarLista(true);
  };

  // Toggle item comprado
  const toggleComprado = (index) => {
    setListaCompras(prev => {
      const nova = [...prev];
      nova[index] = { ...nova[index], comprado: !nova[index].comprado };
      return nova;
    });
  };

  // Contar receitas planejadas
  const totalPlanejadas = DIAS_SEMANA.reduce((acc, dia) => {
    return acc + REFEICOES.filter(ref => planoSemanal[dia.id]?.[ref.id]).length;
  }, 0);

  // Filtrar receitas para o modal (usando receitas já filtradas por objetivo)
  const receitasParaModal = receitasFiltradas.filter(r => {
    const matchBusca = buscaReceita === '' ||
      r.name.toLowerCase().includes(buscaReceita.toLowerCase()) ||
      (r.ingredients && r.ingredients.some(ing => ing.toLowerCase().includes(buscaReceita.toLowerCase())));
    const matchCategoria = filtroPlanejador === 'all' || r.categories.includes(filtroPlanejador);
    return matchBusca && matchCategoria;
  }).slice(0, 30);

  return (
    <div style={{ animation: 'fadeIn 0.3s ease' }}>
      {/* Header com Metas do Dia */}
      <div style={{
        background: 'linear-gradient(135deg, #E7F5F1 0%, #DCFCE7 100%)',
        borderRadius: '16px',
        padding: '1.25rem',
        marginBottom: '1rem',
        border: '1px solid #BBF7D0'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#2F5E54' }}>
              Planejador Semanal
            </h3>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: 'var(--rp-sage)' }}>
              {totalPlanejadas} refeições planejadas
            </p>
          </div>
          <button
            onClick={gerarListaCompras}
            data-testid="btn-gerar-lista"
            style={{
              background: 'var(--rp-surface)',
              color: 'var(--rp-sage)',
              border: 'none',
              borderRadius: '10px',
              padding: '0.6rem 1rem',
              fontWeight: 600,
              fontSize: '0.8rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}
          >
            <Download size={16} />
            Lista de Compras
          </button>
        </div>

        {/* Indicador de Metas do Dia */}
        {nutritionProfile && (
          <div style={{
            marginTop: '1rem',
            padding: '0.75rem',
            background: 'var(--rp-surface)',
            borderRadius: '10px',
            display: 'flex',
            gap: '1rem',
            justifyContent: 'center'
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', justifyContent: 'center' }}>
                <Flame size={14} color={statusMetas.calorias === 'acima' ? '#6A3A9F' : '#3D806E'} />
                <span style={{
                  fontSize: '1rem',
                  fontWeight: 700,
                  color: statusMetas.calorias === 'acima' ? '#6A3A9F' : '#2F5E54'
                }}>
                  {totaisDia.calorias}
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--rp-muted)' }}>/ {metas.calorias} kcal</span>
              </div>
              {statusMetas.calorias === 'acima' && (
                <span style={{ fontSize: '0.65rem', color: 'var(--rp-plum)', display: 'flex', alignItems: 'center', gap: '0.2rem', justifyContent: 'center' }}>
                  <AlertTriangle size={10} /> Calorias acima
                </span>
              )}
            </div>

            <div style={{ width: '1px', background: '#E9E2F2' }} />

            <div style={{ textAlign: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', justifyContent: 'center' }}>
                <Zap size={14} color={statusMetas.proteina === 'atingida' ? '#5A9E8C' : statusMetas.proteina === 'abaixo' ? '#6F3AA0' : '#7C3FB0'} />
                <span style={{
                  fontSize: '1rem',
                  fontWeight: 700,
                  color: statusMetas.proteina === 'atingida' ? '#5A9E8C' : '#7C3FB0'
                }}>
                  {totaisDia.proteina}g
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--rp-muted)' }}>/ {metas.proteina}g prot</span>
              </div>
              {statusMetas.proteina === 'atingida' && (
                <span style={{ fontSize: '0.65rem', color: 'var(--rp-sage)', display: 'flex', alignItems: 'center', gap: '0.2rem', justifyContent: 'center' }}>
                  <CheckCircle size={10} /> Meta atingida
                </span>
              )}
              {statusMetas.proteina === 'abaixo' && (
                <span style={{ fontSize: '0.65rem', color: 'var(--rp-plum)', display: 'flex', alignItems: 'center', gap: '0.2rem', justifyContent: 'center' }}>
                  <AlertTriangle size={10} /> Abaixo do ideal
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Aviso se não tiver perfil */}
      {!nutritionProfile && (
        <div style={{
          background: 'var(--rp-t1)',
          borderRadius: '10px',
          padding: '0.75rem 1rem',
          marginBottom: '1rem',
          border: '1px solid #6F3AA0',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <Target size={16} color="#5C3B87" />
          <span style={{ fontSize: '0.8rem', color: 'var(--rp-plum)' }}>
            Defina seu perfil para ver receitas personalizadas e metas diárias.
          </span>
        </div>
      )}

      {/* Seletor de Dias */}
      <div style={{
        display: 'flex',
        gap: '0.4rem',
        marginBottom: '1rem',
        overflowX: 'auto',
        paddingBottom: '0.5rem'
      }}>
        {DIAS_SEMANA.map(dia => {
          const diaTotais = calcularTotaisDia(planoSemanal[dia.id] || {}, receitas);
          const temReceitas = REFEICOES.some(ref => planoSemanal[dia.id]?.[ref.id]);
          return (
            <button
              key={dia.id}
              onClick={() => setDiaSelecionado(dia.id)}
              data-testid={`dia-${dia.id}`}
              style={{
                flex: '1',
                minWidth: '70px',
                padding: '0.6rem 0.4rem',
                borderRadius: '10px',
                border: diaSelecionado === dia.id ? '2px solid #5A9E8C' : '1px solid #DED4ED',
                background: diaSelecionado === dia.id ? '#E7F5F1' : 'white',
                cursor: 'pointer',
                transition: 'all 0.2s',
                position: 'relative'
              }}
            >
              <p style={{
                margin: 0,
                fontSize: '0.75rem',
                fontWeight: 600,
                color: diaSelecionado === dia.id ? '#3D806E' : '#5C3B87'
              }}>
                {dia.abrev}
              </p>
              {temReceitas && (
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.65rem', color: 'var(--rp-muted)' }}>
                  {diaTotais.calorias} kcal
                </p>
              )}
              {temReceitas && (
                <span style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  width: '10px',
                  height: '10px',
                  background: 'var(--rp-sage)',
                  borderRadius: '50%'
                }} />
              )}
            </button>
          );
        })}
      </div>

      {/* Resumo Nutricional do Dia - Usando totaisDia calculado no useMemo */}
      {totaisDia.calorias > 0 && (
        <div style={{
          background: '#FBFAFD',
          borderRadius: '12px',
          padding: '1rem',
          marginBottom: '1rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: '0.5rem',
          textAlign: 'center'
        }}>
          <div>
            <p style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--rp-plum)' }}>
              {totaisDia.calorias}
            </p>
            <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--rp-muted)' }}>kcal</p>
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--rp-plum)' }}>
              {totaisDia.proteina}g
            </p>
            <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--rp-muted)' }}>proteína</p>
          </div>
        </div>
      )}

      {/* Cards de Refeições */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {REFEICOES.map(refeicao => {
          const receitaId = planoSemanal[diaSelecionado]?.[refeicao.id];
          const receita = receitaId ? receitas.find(r => r.id === receitaId) : null;

          return (
            <div
              key={refeicao.id}
              style={{
                background: 'var(--rp-surface)',
                borderRadius: '14px',
                border: '1px solid #DED4ED',
                overflow: 'hidden'
              }}
            >
              <div style={{
                display: 'flex',
                alignItems: 'center',
                padding: '0.75rem 1rem',
                background: '#FBFAFD',
                borderBottom: receita ? '1px solid #DED4ED' : 'none'
              }}>
                <span style={{ fontSize: '1.2rem', marginRight: '0.5rem' }}>{refeicao.icone}</span>
                <span style={{ fontWeight: 600, color: 'var(--rp-plum)', fontSize: '0.9rem' }}>
                  {refeicao.nome}
                </span>
              </div>

              {receita ? (
                <div style={{ display: 'flex', padding: '0.75rem' }}>
                  <img
                    src={receita.image}
                    alt={receita.name}
                    style={{
                      width: '70px',
                      height: '70px',
                      objectFit: 'cover',
                      borderRadius: '10px'
                    }}
                  />
                  <div style={{ flex: 1, marginLeft: '0.75rem' }}>
                    <p style={{ margin: 0, fontWeight: 600, fontSize: '0.9rem', color: 'var(--rp-plum)' }}>
                      {receita.name}
                    </p>
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.3rem' }}>
                      <span style={{ fontSize: '0.7rem', color: 'var(--rp-sage)' }}>
                        {receita.nutrition?.calories} kcal
                      </span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--rp-muted)' }}>
                        {receita.prepTime} min
                      </span>
                    </div>
                    <button
                      onClick={() => removerReceita(diaSelecionado, refeicao.id)}
                      style={{
                        marginTop: '0.5rem',
                        padding: '0.3rem 0.6rem',
                        background: 'var(--rp-t1)',
                        color: 'var(--rp-plum)',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '0.7rem',
                        cursor: 'pointer'
                      }}
                    >
                      Remover
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setModalAberto({ dia: diaSelecionado, refeicao: refeicao.id })}
                  data-testid={`add-${refeicao.id}`}
                  style={{
                    width: '100%',
                    padding: '1.25rem',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    color: 'var(--rp-sage)',
                    fontWeight: 500,
                    fontSize: '0.85rem'
                  }}
                >
                  <span style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    background: '#E7F5F1',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1rem'
                  }}>+</span>
                  Adicionar receita
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal de Seleção de Receita */}
      {modalAberto && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'flex-end',
          zIndex: 1000
        }}>
          <div style={{
            background: 'var(--rp-surface)',
            borderRadius: '20px 20px 0 0',
            width: '100%',
            maxHeight: '80vh',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{
              padding: '1rem',
              borderBottom: '1px solid #DED4ED',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--rp-plum)' }}>
                Escolher Receita
              </h3>
              <button
                onClick={() => {
                  setModalAberto(null);
                  setBuscaReceita('');
                  setFiltroPlanejador('all');
                }}
                style={{
                  background: 'var(--rp-t1)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <X size={18} color="#5D5870" />
              </button>
            </div>

            <div style={{ padding: '0.75rem 1rem' }}>
              <div style={{ position: 'relative', marginBottom: '0.75rem' }}>
                <Search size={16} color="#5D5870" style={{
                  position: 'absolute',
                  left: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)'
                }} />
                <input
                  type="text"
                  placeholder="Buscar receita..."
                  value={buscaReceita}
                  onChange={(e) => setBuscaReceita(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem 0.75rem 0.7rem 2.25rem',
                    borderRadius: '10px',
                    border: '1px solid #DED4ED',
                    fontSize: '0.9rem',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              {/* Filtros Rápidos */}
              <div style={{
                display: 'flex',
                gap: '0.5rem',
                flexWrap: 'wrap',
                marginBottom: '0.5rem'
              }}>
                {[
                  { id: 'all', name: 'Todas' },
                  { id: 'sopa', name: 'Sopas' },
                  { id: 'lanche', name: 'Lanches' },
                  { id: 'doce', name: 'Doces' },
                  { id: 'chá', name: 'Chás' },
                  { id: 'low-carb', name: 'Low Carb' }
                ].map(filtro => (
                  <button
                    key={filtro.id}
                    onClick={() => setFiltroPlanejador(filtro.id)}
                    style={{
                      padding: '0.4rem 0.75rem',
                      borderRadius: '20px',
                      border: 'none',
                      background: filtroPlanejador === filtro.id
                        ? 'linear-gradient(135deg, #5A9E8C 0%, #3D806E 100%)'
                        : '#F5F2FA',
                      color: filtroPlanejador === filtro.id ? 'white' : '#5D5870',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                  >
                    {filtro.name}
                  </button>
                ))}
              </div>
            </div>

            <div style={{
              flex: 1,
              overflowY: 'auto',
              padding: '0 1rem 1rem'
            }}>
              {receitasParaModal.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--rp-muted)' }}>
                  <Target size={32} style={{ marginBottom: '0.5rem', opacity: 0.5 }} />
                  <p style={{ fontSize: '0.85rem', margin: 0 }}>
                    Nenhuma receita encontrada para seu objetivo.
                  </p>
                </div>
              ) : (
                receitasParaModal.map(receita => (
                <div
                  key={receita.id}
                  onClick={() => adicionarReceita(receita.id)}
                  style={{
                    display: 'flex',
                    gap: '0.75rem',
                    padding: '0.75rem',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    marginBottom: '0.5rem',
                    background: favoritos.includes(receita.id) ? '#F0E9F8' : '#FBFAFD',
                    border: favoritos.includes(receita.id) ? '1px solid #6F3AA0' : '1px solid transparent',
                    transition: 'background 0.2s'
                  }}
                >
                  <img
                    src={receita.image}
                    alt={receita.name}
                    style={{
                      width: '55px',
                      height: '55px',
                      objectFit: 'cover',
                      borderRadius: '8px'
                    }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <p style={{ margin: 0, fontWeight: 600, fontSize: '0.85rem', color: 'var(--rp-plum)' }}>
                        {receita.name}
                      </p>
                      {favoritos.includes(receita.id) && (
                        <span style={{ fontSize: '0.6rem', color: 'var(--rp-plum)' }}>★</span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
                      <span style={{ fontSize: '0.7rem', color: 'var(--rp-sage)' }}>
                        {receita.calories || receita.nutrition?.calories || '~200'} kcal
                      </span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--rp-muted)' }}>
                        {receita.prepTime} min
                      </span>
                    </div>
                  </div>
                </div>
              ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Lista de Compras */}
      {mostrarLista && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'flex-end',
          zIndex: 1000
        }}>
          <div style={{
            background: 'var(--rp-surface)',
            borderRadius: '20px 20px 0 0',
            width: '100%',
            maxHeight: '85vh',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{
              padding: '1rem',
              borderBottom: '1px solid #DED4ED',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'linear-gradient(135deg, #5A9E8C 0%, #3D806E 100%)'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--rp-on)' }}>
                  Lista de Compras
                </h3>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'rgba(255,255,255,0.8)' }}>
                  {listaCompras.filter(i => i.comprado).length}/{listaCompras.length} itens
                </p>
              </div>
              <button
                onClick={() => setMostrarLista(false)}
                data-testid="fechar-lista"
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <X size={18} color="white" />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
              {listaCompras.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem' }}>
                  <p style={{ color: 'var(--rp-muted)', fontSize: '0.9rem' }}>
                    Adicione receitas ao plano para gerar a lista de compras
                  </p>
                </div>
              ) : (
                listaCompras.map((item, index) => (
                  <div
                    key={index}
                    onClick={() => toggleComprado(index)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.85rem',
                      borderRadius: '10px',
                      marginBottom: '0.5rem',
                      background: item.comprado ? '#E7F5F1' : '#FBFAFD',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                  >
                    <div style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '6px',
                      border: item.comprado ? 'none' : '2px solid #E9E2F2',
                      background: item.comprado ? '#5A9E8C' : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      {item.comprado && <Check size={14} color="white" />}
                    </div>
                    <span style={{
                      flex: 1,
                      fontSize: '0.9rem',
                      color: item.comprado ? '#5D5870' : '#5C3B87',
                      textDecoration: item.comprado ? 'line-through' : 'none'
                    }}>
                      {item.nome}
                    </span>
                    {item.count > 1 && (
                      <span style={{
                        background: 'var(--rp-line)',
                        padding: '0.2rem 0.5rem',
                        borderRadius: '10px',
                        fontSize: '0.7rem',
                        color: 'var(--rp-muted)'
                      }}>
                        x{item.count}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>

            {listaCompras.length > 0 && (
              <div style={{
                padding: '1rem',
                borderTop: '1px solid #DED4ED',
                display: 'flex',
                gap: '0.75rem'
              }}>
                <button
                  onClick={() => setListaCompras(prev => prev.map(i => ({ ...i, comprado: false })))}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    background: 'var(--rp-t1)',
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: 600,
                    color: 'var(--rp-muted)',
                    cursor: 'pointer'
                  }}
                >
                  Limpar Marcações
                </button>
                <button
                  onClick={() => {
                    const texto = listaCompras.map(i =>
                      `${i.comprado ? '✓' : '○'} ${i.nome}${i.count > 1 ? ` (x${i.count})` : ''}`
                    ).join('\n');
                    navigator.clipboard.writeText(texto);
                    toast.success('Lista copiada!');
                  }}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    background: 'linear-gradient(135deg, #5A9E8C 0%, #3D806E 100%)',
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: 600,
                    color: 'var(--rp-on)',
                    cursor: 'pointer'
                  }}
                >
                  Copiar Lista
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PlanejadorSemanal;
