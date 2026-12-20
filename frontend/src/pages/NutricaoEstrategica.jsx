import { mealThumbnail } from '@/utils/mealThumbnail';
import { accountStorage } from '@/utils/accountStorage';
import { migrateFavorites, resolveRecipeId } from '@/data/RecipeAliases';
import {usePrivateCatalog,CatalogStatus} from '@/utils/privateCatalog';
import {useAuth} from '@/context/AuthContext';
import {useEssential} from '@/components/FreemiumOffer';
import { AddToShoppingList } from '@/components/ShoppingList';
import { useNavigate } from 'react-router-dom';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, Upload, Loader2, Apple, Flame, Droplet, Zap, AlertCircle, Check, X, History, BarChart3, ScanLine, TrendingUp, Target, Lightbulb, ChevronRight, Download, CameraOff, RefreshCw, Settings, Scale, Calendar, Award, Clock, Utensils, UtensilsCrossed, Moon, Heart, Search, Leaf, ChevronDown, ChevronUp, Calculator, ChevronLeft, Brain } from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import NutritionChart from '@/components/NutritionChart';
import NutritionProfile from '@/components/NutritionProfile';
import Calculadoras from '@/components/Calculadoras';
import PlanejadorSemanal from '@/components/PlanejadorSemanal';
import CircularProgress from '@/components/CircularProgress';
import DefinirMetaModal from '@/components/DefinirMetaModal';
import FocoDinamico from '@/components/FocoDinamico';
import Fluxo4DPlanner from '@/components/Fluxo4DPlanner';
import ReceitaMetodo4R from '@/components/ReceitaMetodo4R';




import { useGamification } from '@/hooks/useGamification';

// Importar dados e constantes de arquivos separados
import { CATEGORIAS, OBJETIVOS, OBJETIVOS_METABOLICOS, TIPOS_PREPARO, PROTOCOLOS, SINTOMAS } from '@/data/ReceitaConstants';
import { SEMANA_FILTROS, getRecipeWeeks } from '@/data/ReceitaSemanas';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';
const BIBLIOTECA_FILTERS_KEY = 'metodo4r_biblioteca_filtros';

const readBibliotecaFilters = () => {
  const defaults = {
    filtroSemana: 'all',
    filtroCategoria: 'all',
    filtroObjetivo: 'all',
    filtroFavoritos: false,
    busca: ''
  };
  try {
    const saved = JSON.parse(accountStorage.getItem(BIBLIOTECA_FILTERS_KEY) || '{}');
    const semanaValida = SEMANA_FILTROS.some(({ id }) => id === saved.filtroSemana);
    return {
      ...defaults,
      ...saved,
      filtroSemana: semanaValida ? saved.filtroSemana : 'all',
      filtroFavoritos: Boolean(saved.filtroFavoritos)
    };
  } catch {
    return defaults;
  }
};

const NutricaoFuncionalTab = () => {
  const privateCatalog=usePrivateCatalog();const catalog=privateCatalog.data;
  const CATALOGO_RECEITAS=catalog.recipes;const token=useAuth()?.user?.token;const essential=useEssential();
  const [filtrosIniciais] = useState(readBibliotecaFilters);
  const [filtroSemana, setFiltroSemana] = useState(filtrosIniciais.filtroSemana);
  const [filtroCategoria, setFiltroCategoria] = useState(filtrosIniciais.filtroCategoria);
  const [filtroObjetivo, setFiltroObjetivo] = useState(filtrosIniciais.filtroObjetivo);
  const [filtroFavoritos, setFiltroFavoritos] = useState(filtrosIniciais.filtroFavoritos);
  const [busca, setBusca] = useState(filtrosIniciais.busca);
  const [receitaSelecionada, setReceitaSelecionada] = useState(null);
  const [favoritos, setFavoritos] = useState(() => {
    const saved = accountStorage.getItem('receitas_favoritas');
    try { const ids = JSON.parse(saved || "[]"); return Array.isArray(ids) ? migrateFavorites(ids) : []; } catch { return []; }
  });
  const [receitasAPI, setReceitasAPI] = useState([]);
  const [loadingReceitas, setLoadingReceitas] = useState(true);

  // Buscar receitas da API
  useEffect(() => {
    let alive=true;
    setReceitasAPI([]);
    const fetchReceitas = async () => {
      if(!token||essential){setLoadingReceitas(false);return;}
      try {
        setLoadingReceitas(true);
        const response = await fetch(`${API_URL}/api/receitas/?limit=200`,{headers:{Authorization:`Bearer ${token}`},cache:"no-store"});
        if (response.ok) {
          const data = await response.json();
          if(alive)setReceitasAPI(data);
        }
      } catch (error) {
        console.error('Erro ao buscar receitas:', error);
      } finally {
        setLoadingReceitas(false);
      }
    };
    fetchReceitas();return()=>{alive=false;};
  }, [token,essential]);

  // Combinar receitas hardcoded com receitas da API (TODAS AS RECEITAS)
  const todasReceitas = [...CATALOGO_RECEITAS, ...(essential?[]:receitasAPI).filter(r => !CATALOGO_RECEITAS.some(x => String(x.id) === resolveRecipeId(r.id)))];

  // Escutar evento de navegação com filtro
  useEffect(() => {
    const handleFiltro = (event) => {
      const { categoria } = event.detail;
      if (categoria && categoria !== 'all') {
        setFiltroCategoria(categoria);
      }
    };

    window.addEventListener('aplicarFiltroBibliotecaInterno', handleFiltro);
    return () => window.removeEventListener('aplicarFiltroBibliotecaInterno', handleFiltro);
  }, []);

  // Salvar favoritos
  useEffect(() => {
    accountStorage.setItem('receitas_favoritas', JSON.stringify(favoritos));
  }, [favoritos]);

  // Preserva a semana/fase selecionada ao sair e retornar à biblioteca ou recarregar o app.
  useEffect(() => {
    accountStorage.setItem(BIBLIOTECA_FILTERS_KEY, JSON.stringify({
      filtroSemana,
      filtroCategoria,
      filtroObjetivo,
      filtroFavoritos,
      busca
    }));
  }, [filtroSemana, filtroCategoria, filtroObjetivo, filtroFavoritos, busca]);

  const toggleFavorito = (id) => {
    setFavoritos(prev =>
      prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]
    );
  };

  // Mapeamento dos tipos de preparo para categorias existentes
  const mapTipoToCategories = (tipo) => {
    switch(tipo) {
      case 'refeicoes': return ['refeições', 'saladas', 'sopas', 'sopa'];
      case 'lanches': return ['lanches', 'lanche'];
      case 'bebidas': return ['bebidas', 'chá'];
      case 'doces': return ['sobremesas', 'doce'];
      default: return null;
    }
  };

  // Filtrar receitas
  const receitasFiltradas = todasReceitas.filter(r => {
    // O filtro principal é a semana do ReprogrAme-se 4 Fases. Uma receita pode pertencer
    // a várias semanas, mas só quando foi curada para cada foco.
    const matchSemana = filtroSemana === 'all' || getRecipeWeeks(r).includes(filtroSemana);
    // Filtro por categoria/tipo de preparo
    let matchCategoria = filtroCategoria === 'all';
    if (!matchCategoria) {
      const tipoCategories = mapTipoToCategories(filtroCategoria);
      if (tipoCategories) {
        matchCategoria = r.categories.some(cat => tipoCategories.includes(cat));
      } else {
        matchCategoria = r.categories.includes(filtroCategoria);
      }
    }

    const matchObjetivo = filtroObjetivo === 'all' || r.goals.includes(filtroObjetivo);
    const matchFavoritos = !filtroFavoritos || favoritos.includes(r.id);
    const matchBusca = busca === '' ||
      r.name.toLowerCase().includes(busca.toLowerCase()) ||
      r.description.toLowerCase().includes(busca.toLowerCase()) ||
      (r.ingredients && r.ingredients.some(ing => ing.toLowerCase().includes(busca.toLowerCase())));
    return matchSemana && matchCategoria && matchObjetivo && matchBusca && matchFavoritos;
  });

  if(privateCatalog.loading||privateCatalog.error)return <CatalogStatus catalog={privateCatalog}/>;
  // Modal de receita
  if (receitaSelecionada) {
    const receita = todasReceitas.find(r => r.id === receitaSelecionada);
    if (!receita) return null;

    return (
      <div style={{ animation: 'fadeIn 0.3s ease' }}>
        {/* Header com botão voltar */}
        <button
          onClick={() => setReceitaSelecionada(null)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: 'none',
            border: 'none',
            color: 'var(--rp-muted)',
            fontSize: '0.9rem',
            cursor: 'pointer',
            marginBottom: '1rem',
            padding: 0
          }}
        >
          <ChevronDown size={20} style={{ transform: 'rotate(90deg)' }} />
          Voltar às receitas
        </button>

        {/* Imagem */}
        <div style={{
          borderRadius: '16px',
          overflow: 'hidden',
          marginBottom: '1rem',
          position: 'relative'
        }}>
          <img
            src={receita.image}
            alt={receita.name}
            style={{ width: '100%', height: '200px', objectFit: 'cover' }}
          />
          <button
            onClick={() => toggleFavorito(receita.id)}
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              background: 'var(--rp-surface)',
              border: 'none',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: 'none'
            }}
          >
            <Heart
              size={20}
              color={favoritos.includes(receita.id) ? '#6A3A9F' : '#5D5870'}
              fill={favoritos.includes(receita.id) ? '#6A3A9F' : 'none'}
            />
          </button>
        </div>

        {/* Info */}
        <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--rp-plum)', marginBottom: '0.5rem' }}>
          {receita.name}
        </h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--rp-muted)', marginBottom: '1rem', lineHeight: 1.5 }}>
          {receita.description}
        </p>

        {/* Tags */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <span style={{
            background: 'linear-gradient(135deg, #E7F5F1 0%, #E7F5F1 100%)',
            color: 'var(--rp-sage)',
            padding: '0.35rem 0.75rem',
            borderRadius: '20px',
            fontSize: '0.75rem',
            fontWeight: 500
          }}>
            <Clock size={12} style={{ display: 'inline', marginRight: '4px' }} />
            {receita.prepTime} min
          </span>
          <span style={{
            background: '#E7F5F1',
            color: 'var(--rp-sage)',
            padding: '0.35rem 0.75rem',
            borderRadius: '20px',
            fontSize: '0.75rem',
            fontWeight: 500
          }}>
            {receita.difficulty}
          </span>
          {receita.categories.slice(0, 2).map(cat => (
            <span key={cat} style={{
              background: '#F5F4F2',
              color: 'var(--rp-muted)',
              padding: '0.35rem 0.75rem',
              borderRadius: '20px',
              fontSize: '0.75rem'
            }}>
              {cat}
            </span>
          ))}
        </div>

        {/* Nutrição */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '0.5rem',
          marginBottom: '1rem'
        }}>
          {[
            { label: 'Calorias', value: receita.nutrition.calories, unit: 'kcal', color: '#8E6BBF' },
            { label: 'Proteína', value: receita.nutrition.protein, unit: 'g', color: 'var(--rp-plum)' },
            { label: 'Carbs', value: receita.nutrition.carbs, unit: 'g', color: 'var(--rp-plum)' },
            { label: 'Gordura', value: receita.nutrition.fat, unit: 'g', color: 'var(--rp-sage)' }
          ].map((item, i) => (
            <div key={i} style={{
              background: '#F5F4F2',
              borderRadius: '10px',
              padding: '0.6rem',
              textAlign: 'center'
            }}>
              <p style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: item.color }}>
                {item.value ?? '—'}
              </p>
              <p style={{ margin: 0, fontSize: '0.6rem', color: 'var(--rp-muted)' }}>{item.unit}</p>
            </div>
          ))}
        </div>

        <ReceitaMetodo4R receita={receita} semanaId={filtroSemana !== 'all' ? filtroSemana : undefined} />

        {/* Ingredientes */}
        <div style={{
          background: 'var(--rp-surface)',
          borderRadius: '12px',
          padding: '1rem',
          marginBottom: '1rem',
          border: '1px solid #DED4ED'
        }}>
          <h4 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--rp-plum)', marginBottom: '0.75rem' }}>
            Ingredientes
          </h4>
          <AddToShoppingList recipe={receita} />
          <ul style={{ margin: 0, paddingLeft: '1.25rem', color: 'var(--rp-plum)', fontSize: '0.85rem', lineHeight: 1.8 }}>
            {receita.ingredients.map((ing, i) => (
              <li key={i}>{ing}</li>
            ))}
          </ul>
        </div>

        {/* Modo de Preparo */}
        <div style={{
          background: 'var(--rp-surface)',
          borderRadius: '12px',
          padding: '1rem',
          border: '1px solid #DED4ED',
          marginBottom: '1rem'
        }}>
          <h4 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--rp-plum)', marginBottom: '0.75rem' }}>
            Modo de Preparo
          </h4>
          <ol style={{ margin: 0, paddingLeft: '1.25rem', color: 'var(--rp-plum)', fontSize: '0.85rem', lineHeight: 1.8 }}>
            {receita.instructions.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>

      </div>
    );
  }

  // Lista de receitas
  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: '1rem', textAlign: 'left' }}>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--rp-plum)', marginBottom: '0.35rem' }}>
          Receitas Funcionais 40+
        </h2>
        <p style={{ fontSize: '0.85rem', color: 'var(--rp-muted)', lineHeight: 1.4, margin: 0 }}>
          Alimentação estratégica para emagrecimento. Receitas práticas e deliciosas.
        </p>
      </div>

      {/* Busca */}
      <div style={{
        position: 'relative',
        marginBottom: '1.25rem'
      }}>
        <Search size={18} color="#5D5870" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
        <input
          type="text"
          placeholder="Buscar receitas..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          data-testid="search-recipes"
          style={{
            width: '100%',
            padding: '0.85rem 1rem 0.85rem 2.75rem',
            borderRadius: '12px',
            border: '2px solid #DED4ED',
            fontSize: '0.95rem',
            outline: 'none',
            transition: 'border-color 0.2s',
            boxSizing: 'border-box'
          }}
          onFocus={(e) => e.target.style.borderColor = '#5C3B87'}
          onBlur={(e) => e.target.style.borderColor = '#DED4ED'}
        />
        {busca && (
          <button
            onClick={() => setBusca('')}
            style={{
              position: 'absolute',
              right: '1rem',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'var(--rp-line)',
              border: 'none',
              borderRadius: '50%',
              width: '20px',
              height: '20px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '12px',
              color: 'var(--rp-muted)'
            }}
          >
            ✕
          </button>
        )}
      </div>

      {/* FILTRO PRINCIPAL - Semanas do ReprogrAme-se 4 Fases */}
      <div style={{ marginBottom: '1rem' }}>
        <p style={{ fontSize: '0.7rem', color: 'var(--rp-muted)', marginBottom: '0.5rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Semana do ReprogrAme-se 4 Fases
        </p>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {SEMANA_FILTROS.map(semana => {
            const selected = filtroSemana === semana.id;
            return (
              <button
                key={semana.id}
                onClick={() => setFiltroSemana(semana.id)}
                data-testid={`filter-week-${semana.id}`}
                title={semana.id === 'all' ? 'Todas as semanas' : `Semana ${semana.week} • ${semana.phase} • ${semana.focus}`}
                style={{
                  padding: '0.45rem 0.7rem',
                  borderRadius: '20px',
                  border: selected ? 'none' : '1px solid #DED4ED',
                  background: selected ? 'linear-gradient(135deg, #4F8CC9 0%, #357ABD 100%)' : '#FFFFFF',
                  color: selected ? 'white' : '#5C5470',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                {semana.shortName}
              </button>
            );
          })}
        </div>
        {filtroSemana !== 'all' && (
          <p style={{ fontSize: '0.75rem', color: '#5C5470', margin: '0.5rem 0 0' }}>
            Semana {SEMANA_FILTROS.find(s => s.id === filtroSemana)?.week}: {SEMANA_FILTROS.find(s => s.id === filtroSemana)?.focus}
          </p>
        )}
      </div>

      {/* FILTRO AUXILIAR - Objetivo Metabólico */}
      <div style={{ marginBottom: '1rem' }}>
        <p style={{ fontSize: '0.7rem', color: 'var(--rp-muted)', marginBottom: '0.5rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Objetivo Metabólico
        </p>
        <div style={{
          display: 'flex',
          gap: '0.4rem',
          flexWrap: 'wrap'
        }}>
          {OBJETIVOS_METABOLICOS.map(obj => (
            <button
              key={obj.id}
              onClick={() => setFiltroObjetivo(obj.id)}
              data-testid={`filter-goal-${obj.id}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.45rem 0.75rem',
                borderRadius: '20px',
                border: 'none',
                background: filtroObjetivo === obj.id
                  ? 'linear-gradient(135deg, #5C3B87 0%, #6F3AA0 100%)'
                  : '#F5F2FA',
                color: filtroObjetivo === obj.id ? 'white' : '#5C5470',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              <obj.icon size={13} />
              {obj.name}
            </button>
          ))}
        </div>
      </div>

      {/* FILTRO 2 - Tipo de Preparação (inclui Protocolos) */}
      <div style={{ marginBottom: '1rem' }}>
        <p style={{ fontSize: '0.7rem', color: 'var(--rp-muted)', marginBottom: '0.5rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Tipo de Preparação
        </p>
        <div style={{
          display: 'flex',
          gap: '0.4rem',
          flexWrap: 'wrap'
        }}>
          {TIPOS_PREPARO.map(tipo => (
            <button
              key={tipo.id}
              onClick={() => setFiltroCategoria(tipo.id === 'all' ? 'all' : tipo.id)}
              data-testid={`filter-type-${tipo.id}`}
              style={{
                padding: '0.45rem 0.75rem',
                borderRadius: '20px',
                border: 'none',
                background: (tipo.id === 'all' && filtroCategoria === 'all') ||
                           filtroCategoria === tipo.id ||
                           (tipo.id === 'refeicoes' && ['refeições', 'saladas', 'sopas', 'sopa'].includes(filtroCategoria)) ||
                           (tipo.id === 'lanches' && ['lanches', 'lanche'].includes(filtroCategoria)) ||
                           (tipo.id === 'bebidas' && ['bebidas', 'chá'].includes(filtroCategoria)) ||
                           (tipo.id === 'doces' && ['sobremesas', 'doce'].includes(filtroCategoria))
                  ? 'linear-gradient(135deg, #5A9E8C 0%, #3D806E 100%)'
                  : '#F5F2FA',
                color: (tipo.id === 'all' && filtroCategoria === 'all') ||
                       filtroCategoria === tipo.id ||
                       (tipo.id === 'refeicoes' && ['refeições', 'saladas', 'sopas', 'sopa'].includes(filtroCategoria)) ||
                       (tipo.id === 'lanches' && ['lanches', 'lanche'].includes(filtroCategoria)) ||
                       (tipo.id === 'bebidas' && ['bebidas', 'chá'].includes(filtroCategoria)) ||
                       (tipo.id === 'doces' && ['sobremesas', 'doce'].includes(filtroCategoria))
                  ? 'white' : '#5C5470',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              {tipo.name}
            </button>
          ))}
        </div>
      </div>

      {/* Botão de Favoritos e Limpar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1rem'
      }}>
        <button
          onClick={() => setFiltroFavoritos(!filtroFavoritos)}
          data-testid="filter-favorites"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.5rem 0.9rem',
            borderRadius: '25px',
            border: 'none',
            background: filtroFavoritos
              ? 'linear-gradient(135deg, #6F3AA0 0%, #7C3FB0 100%)'
              : '#F5F2FA',
            color: filtroFavoritos ? 'white' : '#5C5470',
            fontSize: '0.8rem',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
        >
          <Heart size={15} fill={filtroFavoritos ? 'white' : 'none'} />
          Favoritos {favoritos.length > 0 && `(${favoritos.length})`}
        </button>

        {(filtroSemana !== 'all' || filtroCategoria !== 'all' || filtroObjetivo !== 'all' || filtroFavoritos) && (
          <button
            onClick={() => {
              setFiltroSemana('all');
              setFiltroCategoria('all');
              setFiltroObjetivo('all');
              setFiltroFavoritos(false);
            }}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--rp-plum)',
              fontSize: '0.75rem',
              fontWeight: 500,
              cursor: 'pointer'
            }}
          >
            ✕ Limpar filtros
          </button>
        )}
      </div>

      {/* Descrição do Objetivo Selecionado */}
      {filtroObjetivo !== 'all' && (
        <div style={{
          background: 'linear-gradient(135deg, #E7F5F1 0%, #DCFCE7 100%)',
          borderRadius: '12px',
          padding: '1rem',
          marginBottom: '1.25rem',
          border: '1px solid #BBF7D0'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            {OBJETIVOS_METABOLICOS.find(o => o.id === filtroObjetivo)?.icon &&
              React.createElement(OBJETIVOS_METABOLICOS.find(o => o.id === filtroObjetivo).icon, { size: 18, color: 'var(--rp-sage)' })
            }
            <span style={{ fontWeight: 600, color: '#2F5E54', fontSize: '0.9rem' }}>
              {OBJETIVOS_METABOLICOS.find(o => o.id === filtroObjetivo)?.name}
            </span>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--rp-sage)', margin: 0, lineHeight: 1.5 }}>
            {OBJETIVOS_METABOLICOS.find(o => o.id === filtroObjetivo)?.description}
          </p>
        </div>
      )}

      {/* Filtros por Categoria - Grid compacto */}
      <div style={{
        background: '#FBFAFD',
        borderRadius: '12px',
        padding: '1rem',
        marginBottom: '1.25rem',
        display: 'none'
      }}>
        <p style={{ fontSize: '0.75rem', color: 'var(--rp-muted)', marginBottom: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Tipo de Receita
        </p>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
          gap: '0.5rem'
        }}>
          {CATEGORIAS.map(cat => (
            <button
              key={cat.id}
              onClick={() => setFiltroCategoria(cat.id)}
              data-testid={`filter-category-${cat.id}`}
              style={{
                padding: '0.55rem 0.5rem',
                borderRadius: '8px',
                border: filtroCategoria === cat.id ? '2px solid #5C3B87' : '1px solid #DED4ED',
                background: filtroCategoria === cat.id ? '#5C3B87' : 'white',
                color: filtroCategoria === cat.id ? 'white' : '#5C5470',
                fontSize: '0.75rem',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                textAlign: 'center'
              }}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Contador e Limpar Filtros */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1rem',
        padding: '0.5rem 0'
      }}>
        <p style={{ fontSize: '0.85rem', color: 'var(--rp-plum)', margin: 0, fontWeight: 600 }}>
          {receitasFiltradas.length} receitas encontradas
        </p>
        {(filtroSemana !== 'all' || filtroCategoria !== 'all' || filtroObjetivo !== 'all' || busca) && (
          <button
            onClick={() => {
              setFiltroSemana('all');
              setFiltroCategoria('all');
              setFiltroObjetivo('all');
              setBusca('');
            }}
            data-testid="clear-filters"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--rp-plum)',
              fontSize: '0.8rem',
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem'
            }}
          >
            ✕ Limpar filtros
          </button>
        )}
      </div>

      {/* Grid de Receitas - Layout Expandido como Receitas de Fase */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
        gap: '1.25rem'
      }}>
        {receitasFiltradas.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '2.5rem 1rem',
            background: '#FBFAFD',
            borderRadius: '12px',
            gridColumn: '1 / -1'
          }}>
            <Search size={36} color="#C9C3B8" style={{ marginBottom: '0.75rem' }} />
            <p style={{ color: 'var(--rp-muted)', fontSize: '0.9rem', margin: 0 }}>
              Nenhuma receita encontrada.
            </p>
            <p style={{ color: 'var(--rp-muted)', fontSize: '0.8rem', marginTop: '0.35rem' }}>
              Tente ajustar os filtros ou buscar outro termo.
            </p>
          </div>
        ) : (
        receitasFiltradas.map(receita => (
          <div
            key={receita.id}
            data-testid={`recipe-card-${receita.id}`}
            style={{
              background: 'var(--rp-surface)',
              borderRadius: '16px',
              overflow: 'hidden',
              boxShadow: 'none',
              border: '1px solid #DED4ED'
            }}
          >
            {/* Imagem com tags e favorito */}
            <div style={{ position: 'relative' }}>
              <img
                src={receita.image}
                alt={receita.name}
                style={{ width: '100%', height: '160px', objectFit: 'cover' }}
              />
              {/* Badge 40+ */}
              <div style={{
                position: 'absolute',
                top: '0.75rem',
                left: '0.75rem',
                background: 'linear-gradient(135deg, #7C3FB0 0%, #7C3FB0 100%)',
                color: 'var(--rp-on)',
                padding: '0.3rem 0.6rem',
                borderRadius: '6px',
                fontSize: '0.7rem',
                fontWeight: 700
              }}>
                40+
              </div>
              {/* Botão Favorito */}
              <button
                onClick={(e) => { e.stopPropagation(); toggleFavorito(receita.id); }}
                style={{
                  position: 'absolute',
                  top: '0.75rem',
                  right: '0.75rem',
                  background: 'var(--rp-surface)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '36px',
                  height: '36px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: 'none'
                }}
              >
                <Heart
                  size={18}
                  color={favoritos.includes(receita.id) ? '#6A3A9F' : '#5D5870'}
                  fill={favoritos.includes(receita.id) ? '#6A3A9F' : 'none'}
                />
              </button>
              {/* Tags de categoria */}
              <div style={{
                position: 'absolute',
                bottom: '0.75rem',
                left: '0.75rem',
                display: 'flex',
                gap: '0.4rem'
              }}>
                {receita.categories && receita.categories.slice(0, 2).map((cat, i) => (
                  <span key={i} style={{
                    background: 'rgba(255,255,255,0.95)',
                    color: 'var(--rp-plum)',
                    padding: '0.25rem 0.5rem',
                    borderRadius: '6px',
                    fontSize: '0.65rem',
                    fontWeight: 600,
                    border: '1px solid rgba(139, 92, 246, 0.3)'
                  }}>
                    {cat}
                  </span>
                ))}
              </div>
            </div>

            {/* Conteúdo */}
            <div style={{ padding: '1rem' }}>
              {/* Título e descrição */}
              <h3 style={{
                fontSize: '1.05rem',
                fontWeight: 700,
                color: 'var(--rp-plum)',
                margin: '0 0 0.4rem 0',
                lineHeight: 1.3
              }}>
                {receita.name}
              </h3>
              <p style={{
                fontSize: '0.82rem',
                color: 'var(--rp-muted)',
                margin: '0 0 0.75rem 0',
                lineHeight: 1.5,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden'
              }}>
                {receita.description}
              </p>

              {/* Info rápida: tempo, calorias, proteína */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                marginBottom: '0.75rem',
                paddingBottom: '0.75rem',
                borderBottom: '1px solid #F0EDE8'
              }}>
                <span style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  fontSize: '0.75rem',
                  color: 'var(--rp-sage)'
                }}>
                  <Clock size={14} />
                  {receita.prepTime} min
                </span>
                <span style={{ fontSize: '0.75rem', color: '#8E6BBF', fontWeight: 600 }}>
                  {receita.nutrition.calories ?? '—'} kcal
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--rp-plum)', fontWeight: 600 }}>
                  {receita.nutrition.protein ?? '—'}g prot
                </span>
              </div>

              <ReceitaMetodo4R receita={receita} compact semanaId={filtroSemana !== 'all' ? filtroSemana : undefined} />

              {/* Botão Ver Receita Completa */}
              <button
                onClick={() => setReceitaSelecionada(receita.id)}
                data-testid={`view-recipe-${receita.id}`}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  background: 'linear-gradient(135deg, #F0E9F8 0%, #DCC9F0 100%)',
                  border: 'none',
                  borderRadius: '10px',
                  color: 'var(--rp-plum)',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  transition: 'all 0.2s'
                }}
              >
                <UtensilsCrossed size={16} />
                Ver receita completa
                <ChevronDown size={16} />
              </button>
            </div>
          </div>
        ))
        )}
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};
export default function NutricaoEstrategica({ userPlan = 'free' }) {
  // Tab principal (5 seções)
  const [mainTab, setMainTab] = useState('metodo4r');

  // Estado para controlar qual semana do ReprogrAme-se está aberta
  const navigate = useNavigate();

  // Escutar evento de navegação com filtro da biblioteca
  useEffect(() => {
    const handleFiltro = (event) => {
      const { categoria } = event.detail;
      // Ativar a aba de biblioteca
      setMainTab('funcional');
      // Repassar o evento para o componente filho
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('aplicarFiltroBibliotecaInterno', {
          detail: { categoria }
        }));
      }, 50);
    };

    window.addEventListener('aplicarFiltroBiblioteca', handleFiltro);
    return () => window.removeEventListener('aplicarFiltroBiblioteca', handleFiltro);
  }, []);

  // States do NutriScan (Tab NutriScan)
  const [activeTab, setActiveTab] = useState('scan');
  const [captureMode, setCaptureMode] = useState('upload');
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // Hook de gamificação
  const gamification = useGamification();

  // Camera states
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [facingMode, setFacingMode] = useState('environment');
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  // ID do usuário
  const userId = localStorage.getItem('menopausa_user_id');

  // Modal Definir Meta
  const [showDefinirMetaModal, setShowDefinirMetaModal] = useState(false);

  // Perfil Nutricional
  const [nutritionProfile, setNutritionProfile] = useState(() => {
    const saved = accountStorage.getItem('nutrition_profile');
    return saved ? JSON.parse(saved) : null;
  });
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Favoritos (estado elevado para compartilhar entre componentes)
  const [favoritosGlobal, setFavoritosGlobal] = useState(() => {
    const saved = accountStorage.getItem('receitas_favoritas');
    try { const ids = JSON.parse(saved || "[]"); return Array.isArray(ids) ? migrateFavorites(ids) : []; } catch { return []; }
  });

  // Objetivo Prático - Meta de 9 quilos
  const [objetivoData, setObjetivoData] = useState(() => {
    const saved = accountStorage.getItem('objetivo_pratico');
    return saved ? JSON.parse(saved) : {
      pesoInicial: null,
      pesoAtual: null,
      pesoMeta: null,
      dataInicio: null,
      historicoSemanal: []
    };
  });

  // Dados do dia
  const [todayData, setTodayData] = useState(() => {
    const saved = accountStorage.getItem('nutriscan_today');
    const today = new Date().toDateString();
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.date === today) return parsed;
    }
    return {
      date: today,
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      meals: 0,
      scans: 0
    };
  });

  // Metas diárias
  const goals = nutritionProfile ? {
    calories: nutritionProfile.targetCalories,
    protein: nutritionProfile.macros.protein,
    carbs: nutritionProfile.macros.carbs,
    fat: nutritionProfile.macros.fat
  } : {
    calories: 2000,
    protein: 75,
    carbs: 200,
    fat: 65
  };

  // Histórico
  const [scanHistory, setScanHistory] = useState(() => {
    const saved = accountStorage.getItem('nutriscan_history');
    try { const ids = JSON.parse(saved || "[]"); return Array.isArray(ids) ? migrateFavorites(ids) : []; } catch { return []; }
  });

  const fileInputRef = useRef(null);

  // Salvar perfil nutricional
  const handleSaveProfile = (profile) => {
    setNutritionProfile(profile);
    accountStorage.setItem('nutrition_profile', JSON.stringify(profile));
    setShowProfileModal(false);
    toast.success('Perfil nutricional salvo!', {
      description: `Meta: ${profile.targetCalories} kcal/dia`
    });
  };

  // Salvar objetivo prático
  const handleSaveObjetivo = (data) => {
    setObjetivoData(data);
    accountStorage.setItem('objetivo_pratico', JSON.stringify(data));
  };

  // Salvar dados do dia
  useEffect(() => {
    accountStorage.setItem('nutriscan_today', JSON.stringify(todayData));
  }, [todayData]);

  // Start camera
  const startCamera = useCallback(async () => {
    setCameraError(null);
    try {
      const constraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraActive(true);
      }
    } catch (err) {
      console.error('Camera error:', err);
      setCameraError(
        err.name === 'NotAllowedError'
          ? 'Permissão de câmera negada. Por favor, permita o acesso à câmera nas configurações do navegador.'
          : err.name === 'NotFoundError'
          ? 'Nenhuma câmera encontrada no dispositivo.'
          : 'Erro ao acessar a câmera. Tente novamente.'
      );
      setCameraActive(false);
    }
  }, [facingMode]);

  // Stop camera
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  // Cleanup camera on unmount.
  useEffect(() => () => stopCamera(), [stopCamera]);

  // Toggle camera facing mode
  const toggleCameraFacing = useCallback(() => {
    stopCamera();
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  }, [stopCamera]);

  // Capture photo from camera
  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);

    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], 'camera_capture.jpg', { type: 'image/jpeg' });
        setSelectedImage(file);
        setImagePreview(canvas.toDataURL('image/jpeg'));
        stopCamera();
      }
    }, 'image/jpeg', 0.9);
  }, [stopCamera]);

  // Handle file selection
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
      setError(null);
      setResult(null);
    }
  };

  // Analyze image
  const analyzeImage = async () => {
    if (!selectedImage) return;

    setAnalyzing(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('image', selectedImage);

      const response = await fetch(`${API_URL}/api/nutriscan/analyze`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Falha na análise');
      }

      const raw = await response.json();
      const data = {...raw,nutrition:raw.nutrition||raw};
      setResult(data);

      // Atualizar dados do dia
      if (data.nutrition) {
        setTodayData(prev => ({
          ...prev,
          calories: prev.calories + (data.nutrition.calories || 0),
          protein: prev.protein + (data.nutrition.protein || 0),
          carbs: prev.carbs + (data.nutrition.carbs || 0),
          fat: prev.fat + (data.nutrition.fat || 0),
          meals: prev.meals + 1,
          scans: prev.scans + 1
        }));

        // Salvar no histórico
        const historyEntry = {
          id: Date.now(),
          date: new Date().toISOString(),
          image: await mealThumbnail(selectedImage),
          ...data
        };

        const newHistory = [historyEntry, ...scanHistory];
        setScanHistory(newHistory);
        accountStorage.setItem('nutriscan_history', JSON.stringify(newHistory));

        // Registrar uso do NutriScan para gamificação
        if (gamification && gamification.trackNutriScan) {
          gamification.trackNutriScan();
        }

        toast.success('Análise concluída!', {
          description: `${data.nutrition.calories} kcal identificadas`
        });
      }
    } catch (err) {
      console.error('Analysis error:', err);
      setError('Não foi possível analisar a imagem. Tente novamente.');
    } finally {
      setAnalyzing(false);
    }
  };

  // Reset
  const resetAnalysis = () => {
    setSelectedImage(null);
    setImagePreview(null);
    setResult(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Calcular progresso do objetivo
  const calcularProgressoObjetivo = () => {
    if (!objetivoData.pesoInicial || !objetivoData.pesoMeta || !objetivoData.pesoAtual) {
      return { perdido: 0, restante: 9, percentual: 0 };
    }
    const metaTotal = objetivoData.pesoInicial - objetivoData.pesoMeta;
    const perdido = objetivoData.pesoInicial - objetivoData.pesoAtual;
    const restante = objetivoData.pesoAtual - objetivoData.pesoMeta;
    const percentual = metaTotal > 0 ? Math.min((perdido / metaTotal) * 100, 100) : 0;
    return { perdido: Math.max(0, perdido), restante: Math.max(0, restante), percentual };
  };

  // Calcular tempo estimado
  const calcularTempoEstimado = () => {
    if (!objetivoData.historicoSemanal || objetivoData.historicoSemanal.length < 2) {
      return { semanas: 18, texto: '~18 semanas (0.5kg/semana)' };
    }
    const perdaPorSemana = objetivoData.historicoSemanal.reduce((acc, curr, idx, arr) => {
      if (idx === 0) return acc;
      return acc + (arr[idx - 1].peso - curr.peso);
    }, 0) / (objetivoData.historicoSemanal.length - 1);

    const { restante } = calcularProgressoObjetivo();
    const semanas = perdaPorSemana > 0 ? Math.ceil(restante / perdaPorSemana) : 18;
    return { semanas, texto: `~${semanas} semanas (${perdaPorSemana.toFixed(1)}kg/semana)` };
  };

  const progressoObjetivo = calcularProgressoObjetivo();
  const tempoEstimado = calcularTempoEstimado();

  return (
    <div style={{ padding: '0 0.75rem', maxWidth: '100%', margin: '0 auto', background: 'var(--rp-bg)' }}>
      {/* Navegação Principal - 3 Abas Subtítulos */}
      <div style={{
        display: 'flex',
        gap: '0.5rem',
        marginBottom: '1.5rem',
        marginTop: '-1.5rem',
        background: 'var(--rp-surface)',
        borderRadius: '14px',
        padding: '0.5rem',
        boxShadow: 'none',
        display: 'none'
      }}>
        <button
          onClick={() => setMainTab('metodo4r')}
          data-testid="tab-metodo-4r"
          style={{
            flex: 1,
            padding: '0.875rem 0.5rem',
            borderRadius: '10px',
            border: 'none',
            background: mainTab === 'metodo4r' ? 'linear-gradient(135deg, #6F3AA0 0%, #5C3B87 100%)' : 'transparent',
            color: mainTab === 'metodo4r' ? '#FFFFFF' : '#5C3B87',
            fontWeight: 600,
            cursor: 'pointer',
            fontSize: '0.8rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.3rem',
            transition: 'all 0.2s ease'
          }}
        >
        </button>
      </div>

      {/* ===================== TAB 1: REPROGRAME-SE 4 FASES ===================== */}
      {mainTab === 'metodo4r' && (
        <div>
          {/* Se nenhuma fase está aberta, mostra o Fluxo4DPlanner */}
          {(
            <Fluxo4DPlanner
              onOpenWeek={(weekNum) => navigate(`/semana-${weekNum}`)}
            />
          )}








        </div>
      )}

      {/* CSS for spinner animation */}
      {/* Modal de Perfil Nutricional */}
      {showProfileModal && (
        <NutritionProfile
          profile={nutritionProfile}
          onSave={handleSaveProfile}
          onClose={() => setShowProfileModal(false)}
        />
      )}


      {/* Modal de Perfil Nutricional */}
      {showProfileModal && (
        <NutritionProfile
          profile={nutritionProfile}
          onSave={handleSaveProfile}
          onClose={() => setShowProfileModal(false)}
        />
      )}

      {/* CSS for spinner animation */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>

      {/* Modal Definir Meta */}
      <DefinirMetaModal
        isOpen={showDefinirMetaModal}
        onClose={() => setShowDefinirMetaModal(false)}
        onSave={(profile) => {
          setNutritionProfile(profile);
          setShowDefinirMetaModal(false);
          // Também atualizar objetivo prático se houver dados de peso
          if (profile.peso_atual && profile.peso_desejado) {
            handleSaveObjetivo({
              pesoInicial: profile.peso_atual,
              pesoAtual: profile.peso_atual,
              pesoMeta: profile.peso_desejado,
              dataInicio: new Date().toISOString(),
              historicoSemanal: [{ semana: 1, peso: profile.peso_atual, data: new Date().toISOString() }]
            });
          }
          toast.success('Perfil e metas configurados!', {
            description: `Meta: ${profile.calorias_diarias_meta || profile.targetCalories} kcal/dia`
          });
        }}
        currentProfile={nutritionProfile}
        userId={userId}
      />

    </div>
  );
}
