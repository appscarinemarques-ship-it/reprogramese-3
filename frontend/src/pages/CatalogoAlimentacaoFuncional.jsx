import {useIntegratedProfile} from '@/utils/integratedProfile';
import {hasRestrictions,suggestible,restrictionMessage} from '@/utils/foodRestrictions.mjs';
import '@/styles/alimentacao.css';
import {useEssential,PremiumNotice} from '@/components/FreemiumOffer';
import freeIds from '@/data/FreemiumReceitas.json';
import {recipeAllowed} from '@/utils/freemium.mjs';
import {usePrivateCatalog,CatalogStatus} from '@/utils/privateCatalog';
import { migrateFavorites } from '@/data/RecipeAliases';
import { AddToShoppingList } from '@/components/ShoppingList';
import recipeImages from '@/data/RecipeImages.json';
import RecipeImage from '@/components/RecipeImage';
import { filterRecipes, nutritionLabel } from '@/utils/recipeCatalog';
import React, { useRef, useState, useEffect } from 'react';
import { UtensilsCrossed, Heart, ChevronLeft, Moon, Search, Star, Clock, Flame, Zap, ChevronRight, Target, Leaf } from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { useLocation } from 'react-router-dom';
import ReceitaMetodo4R from '@/components/ReceitaMetodo4R';
import { getRecipeWeeks, SEMANA_FILTROS } from '@/data/ReceitaSemanas';
import { registerRecipeMeal } from '@/utils/nutriscanStorage';
import { getNutritionUserScope } from '@/utils/nutricaoMode';
import { readNutritionScopedJson, writeNutritionScopedJson } from '@/utils/nutritionScopedStorage';



export default function CatalogoAlimentacaoFuncional({ weekNumber = null, onBack, onSelectRecipe, weekPhase, weekTitle, initialFavoritesOnly = false, initialCategory = 'all' } = {}) {
  const catalog=usePrivateCatalog();
  if(catalog.loading||catalog.error)return <CatalogStatus catalog={catalog}/>;
  return (
    <div className="rp-food" style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 1rem' }}>
      <ReceitasTab TODAS_RECEITAS={catalog.data.recipes} weekNumber={weekNumber} onBack={onBack} onSelectRecipe={onSelectRecipe} weekPhase={weekPhase} weekTitle={weekTitle} initialFavoritesOnly={initialFavoritesOnly} initialCategory={initialCategory} />
    </div>
  );
}

function ReceitasTab({ TODAS_RECEITAS, weekNumber, onBack, onSelectRecipe, weekPhase, weekTitle, initialFavoritesOnly, initialCategory }) {
  const {profile:foodProfile,error:foodError,loading:foodLoading}=useIntegratedProfile();
  const essential=useEssential();
  const accessible=recipe=>recipeAllowed(essential,recipe.id,freeIds);
  const [reviewExcluded,setReviewExcluded]=useState(false);
  const allowed=recipe=>suggestible(recipe,foodProfile);
  const userScope = getNutritionUserScope();
  const registeredRecipeIds = useRef(new Set());
  const [busca, setBusca] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState(initialCategory || 'all');
  const [filtroObjetivo, setFiltroObjetivo] = useState('all');
  const [filtroFavoritos, setFiltroFavoritos] = useState(Boolean(initialFavoritesOnly));
  const [mostrarTodasReceitas, setMostrarTodasReceitas] = useState(!weekNumber || (initialCategory && initialCategory !== 'all'));
  const location = useLocation();
  const requestedRecipe = new URLSearchParams(location.search).get('receita');
  const [receitaSelecionada, setReceitaSelecionada] = useState(() => requestedRecipe ? TODAS_RECEITAS.find(r=>String(r.id)===requestedRecipe)?.id ?? null : null);
  useEffect(()=>{if(requestedRecipe){const recipe=TODAS_RECEITAS.find(r=>String(r.id)===requestedRecipe);if(recipe)setReceitaSelecionada(recipe.id);}},[requestedRecipe,TODAS_RECEITAS]);
  const [receitaRegistrada, setReceitaRegistrada] = useState(null);
  const [favoritos, setFavoritos] = useState(() => {
    const saved = readNutritionScopedJson('receitas_favoritas', [], userScope);
    return Array.isArray(saved) ? migrateFavorites(saved) : [];
  });
  const [deck, setDeck] = useState(false);
  const [skipped, setSkipped] = useState([]);
  const touchStart = useRef(null);
  useEffect(() => {
    const refresh = () => { const saved = readNutritionScopedJson('receitas_favoritas', [], userScope); setFavoritos(Array.isArray(saved) ? migrateFavorites(saved) : []); };
    window.addEventListener('storage', refresh);
    window.addEventListener('reprograme:favorites-changed', refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('reprograme:favorites-changed', refresh); };
  }, [userScope]);
  const semana = Number(weekNumber);
  const semanaInfo = SEMANA_FILTROS.find(item => item.week === semana);
  const receitasBase = weekNumber && !mostrarTodasReceitas
    ? TODAS_RECEITAS.filter(recipe => getRecipeWeeks(recipe).includes(semanaInfo?.id))
    : TODAS_RECEITAS;
  const receitasVisiveis = essential ? TODAS_RECEITAS.filter(accessible) : receitasBase;

  const toggleFavorito = (id) => {
    const newFavoritos = favoritos.includes(id)
      ? favoritos.filter(f => f !== id)
      : [...favoritos, id];
    setFavoritos(newFavoritos);
    writeNutritionScopedJson('receitas_favoritas', newFavoritos, userScope);
    window.dispatchEvent(new CustomEvent('reprograme:favorites-changed'));
  };

  const registrarReceita = (receita) => {
    if (registeredRecipeIds.current.has(String(receita.id))) return;
    registeredRecipeIds.current.add(String(receita.id));
    try {
      registerRecipeMeal({ recipe: receita, weekNumber: semanaInfo?.week, weekId: semanaInfo?.id });
    } catch (error) {
      registeredRecipeIds.current.delete(String(receita.id));
      throw error;
    }
    setReceitaRegistrada(receita.id);
    toast.success('Receita registrada no NutriScan', {
      description: `${receita.name} foi adicionada ao histórico de hoje.`
    });
  };

  // Objetivos Metabólicos
  const OBJETIVOS_METABOLICOS = [
    { id: 'all', name: 'Todos', icon: Target },
    { id: 'energia', name: 'Mais Energia', icon: Zap },
    { id: 'sono', name: 'Sono Melhor', icon: Moon },
    { id: 'inflamação', name: 'Anti-inflamatório', icon: Leaf },
    { id: 'abdômen', name: 'Abdômen', icon: Flame },
    { id: 'anti-inchaço', name: 'Anti-inchaço', icon: Leaf },
    { id: 'equilibrio', name: 'Equilíbrio', icon: Target }
  ];

  // Tipos de Preparo
  const TIPOS_PREPARO = [
    { id: 'all', name: 'Todas' },
    { id: 'low-carb', name: 'Low Carb' },
    { id: 'sem-glúten', name: 'Sem Glúten' },
    { id: 'sem-trigo', name: 'Sem Trigo' },
    { id: 'sem-açúcar', name: 'Sem Açúcar' },
    { id: 'rapidas', name: 'Rápidas' },
    { id: 'detox', name: 'Detox' },
    { id: 'saladas', name: 'Saladas' },
    { id: 'sopas', name: 'Sopas' },
    { id: 'sobremesas', name: 'Sobremesas' },
    { id: 'bebidas', name: 'Bebidas' },
    { id: 'lanches', name: 'Lanches' },
    { id: 'refeições', name: 'Refeições' },
    { id: 'marmitas-inteligentes', name: 'Marmitas Inteligentes' },
    { id: 'acompanhamentos', name: 'Acompanhamentos' },
    { id: 'proteico', name: 'Proteicas' },
    { id: 'doces', name: 'Doces' },
    { id: 'chá', name: 'Chás' },
    { id: 'café-da-manhã', name: 'Cafés da manhã' },

  ];

  const matchingRecipes = filterRecipes((filtroFavoritos && busca.trim() ? TODAS_RECEITAS : receitasVisiveis).filter(accessible), {
    query: busca, category: filtroFavoritos && busca.trim() ? "all" : filtroCategoria, goal: filtroFavoritos && busca.trim() ? "all" : filtroObjetivo,
    favorites: favoritos, onlyFavorites: filtroFavoritos
  });
  const receitasFiltradas=matchingRecipes.filter(r=>allowed(r)||reviewExcluded||filtroFavoritos);
  const excludedCount=matchingRecipes.filter(r=>!allowed(r)).length;
  const currentCard = receitasFiltradas.filter(allowed).find(r => !skipped.includes(r.id) && !favoritos.includes(r.id));
  const decide = (recipe, save) => { if (save && !favoritos.includes(recipe.id)) toggleFavorito(recipe.id); setSkipped(old => [...old, recipe.id]); };
  const clearFilters = () => { setBusca(''); setFiltroCategoria('all'); setFiltroObjetivo('all'); setFiltroFavoritos(false); };
  const contextWeek = recipe => {
    return semanaInfo && getRecipeWeeks(recipe).includes(semanaInfo.id) ? semanaInfo : undefined;
  };
  // Modal de receita
  if (receitaSelecionada) {
    const receita = TODAS_RECEITAS.find(r => r.id === receitaSelecionada);
    if (!receita) return null;
    if (!accessible(receita)) return <><button type="button" onClick={()=>setReceitaSelecionada(null)}>Voltar às receitas</button><PremiumNotice title="Receita do acervo completo">Seus favoritos anteriores permanecem guardados. Explore as receitas gratuitas ou conheça o acervo Premium.</PremiumNotice></>;

    return (
      <div style={{ animation: 'fadeIn 0.3s ease' }}>
        <button onClick={() => setReceitaSelecionada(null)} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'transparent', border: 'none', color: 'var(--rp-muted)', cursor: 'pointer', marginBottom: '1rem', fontSize: '0.85rem' }}>
          <ChevronLeft size={18} /> Voltar
        </button>

        <div style={{ background: 'var(--rp-surface)', borderRadius: '16px', overflow: 'hidden', border: '1px solid #DED4ED' }}>
          <h2 style={{ padding: '1rem', margin: 0, color: 'var(--rp-plum)' }}>{receita.name}</h2>
          {<RecipeImage src={receita.image} alt={receita.name} style={{ width: '100%', height: '180px', objectFit: 'cover' }} />}
            {(receita.additionalImages || []).map(src => <RecipeImage key={src} src={src} alt={receita.name} style={{width: "100%", maxHeight: "240px", objectFit: "contain"}} />)}
          <div style={{ padding: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
              {contextWeek(receita) && <p>{contextWeek(receita).phase} · Semana {contextWeek(receita).week} · {contextWeek(receita).name}</p>}
              <button onClick={() => toggleFavorito(receita.id)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>
                <Star size={20} fill={favoritos.includes(receita.id) ? '#6F3AA0' : 'none'} color="#6F3AA0" />
              </button>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--rp-muted)', marginBottom: '1rem' }}>{receita.description}</p>

            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Clock size={14} color="#7C3FB0" /><span style={{ fontSize: '0.75rem' }}>{receita.prepTime || 'Tempo não informado'}</span></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Flame size={14} color="#6F3AA0" /><span style={{ fontSize: '0.75rem' }}>{nutritionLabel(receita.nutrition?.calories, 'kcal')}</span></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Zap size={14} color="#7C3FB0" /><span style={{ fontSize: '0.75rem' }}>{nutritionLabel(receita.nutrition?.protein, 'g de proteína')}</span></div>
            </div>
            {receita.caloriesEstimated && (
              <p style={{ fontSize: '0.72rem', color: 'var(--rp-muted)', margin: '-0.35rem 0 1rem', lineHeight: 1.45 }}>
                Valores nutricionais estimados por porção, informados na fonte; podem variar por marca, peso e preparo.
              </p>
            )}

            {hasRestrictions(foodProfile)&&<p className="rp-food-note" role="status">{restrictionMessage(receita,foodProfile)}</p>}
            {(foodError||foodLoading)&&<p className="rp-food-note">{foodError?"Não foi possível conferir suas restrições. Confira todos os ingredientes antes de usar.":"Consultando preferências alimentares…"}</p>}
            {allowed(receita)&&!foodLoading&&!foodError&&<AddToShoppingList recipe={receita} weekNumber={weekNumber} />}
            <ReceitaMetodo4R receita={receita} semanaId={contextWeek(receita)?.id} showTips={false} />
            {!receita.ingredients?.length && <p>Ingredientes e preparo aguardando conteúdo da fonte.</p>}
            {receita.ingredients && (
              <div style={{ marginBottom: '1rem' }}>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--rp-plum)', marginBottom: '0.5rem' }}>Ingredientes</h4>
                <ul style={{ margin: 0, padding: '0 0 0 1.2rem', fontSize: '0.8rem', color: '#555' }}>
                  {receita.ingredients.map((ing, i) => <li key={i}>{ing}</li>)}
                </ul>
              </div>
            )}

            {receita.instructions && (
              <div style={{ marginBottom: '1rem' }}>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--rp-plum)', marginBottom: '0.5rem' }}>Preparo</h4>
                <ol style={{ margin: 0, padding: '0 0 0 1.2rem', fontSize: '0.8rem', color: '#555', lineHeight: 1.6 }}>
                  {receita.instructions.map((step, i) => <li key={i}>{step}</li>)}
                </ol>
              </div>
            )}

            <section style={{marginBottom:'1rem'}}><h4>Informações por porção</h4><p>Rendimento: {receita.servings || 'Não informado'}</p><p>Carboidratos: {nutritionLabel(receita.nutrition?.carbs,'g')} · Gorduras: {nutritionLabel(receita.nutrition?.fat,'g')} · Fibras: {nutritionLabel(receita.nutrition?.fiber,'g')}</p>{receita.nutritionStatus && <p>{receita.nutritionStatus}</p>}</section>
            <ReceitaMetodo4R receita={receita} semanaId={contextWeek(receita)?.id} onlyTips />
            {receita.storage && <section><h4>Conservação</h4><p>{receita.storage}</p>{receita.reheating && <p>{receita.reheating}</p>}</section>}
            {onSelectRecipe ? (
              <button type="button" className="min-h-11 w-full rounded-lg bg-[#5C3B87] px-4 font-semibold text-white" disabled={!allowed(receita)||foodLoading||foodError} onClick={() => {if(allowed(receita)&&!foodLoading&&!foodError)onSelectRecipe(receita);}}>
                Usar esta receita
              </button>
            ) : (
            <button
              type="button"
              disabled={receitaRegistrada === receita.id || registeredRecipeIds.current.has(String(receita.id))}
              onClick={() => registrarReceita(receita)}
              data-testid={`register-recipe-${receita.id}`}
              style={{
                width: '100%',
                padding: '0.8rem 1rem',
                border: 'none',
                borderRadius: '10px',
                background: receitaRegistrada === receita.id || registeredRecipeIds.current.has(String(receita.id)) ? '#E7F5F1' : 'linear-gradient(135deg, #4F8CC9 0%, #357ABD 100%)',
                color: receitaRegistrada === receita.id || registeredRecipeIds.current.has(String(receita.id)) ? '#3D806E' : 'white',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {receitaRegistrada === receita.id || registeredRecipeIds.current.has(String(receita.id)) ? '✓ Receita registrada hoje' : 'Registrar receita escolhida'}
            </button>
            )}

          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
        {onBack && <button type="button" onClick={onBack} style={{ display: 'block', margin: '0 auto 0.75rem', border: 'none', background: 'transparent', color: 'var(--rp-muted)', cursor: 'pointer', fontSize: '0.85rem' }}>‹ Voltar à escolha da semana</button>}
        {weekNumber && <p style={{ fontSize: '0.75rem', color: 'var(--rp-muted)', margin: '0 0 0.35rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Escolher e registrar · Semana {semana} · {weekPhase || semanaInfo?.phase}</p>}
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--rp-plum)', marginBottom: '0.5rem' }}>
          Receitas Funcionais
        </h2>
        {weekNumber && <p style={{ fontSize: '0.82rem', color: 'var(--rp-muted)', margin: '0 0 0.4rem' }}>{weekTitle || semanaInfo?.name}</p>}
        <p style={{ fontSize: '0.9rem', color: 'var(--rp-muted)', lineHeight: 1.5, margin: 0 }}>
          Alimentação que apoia escolhas possíveis e equilibradas no dia a dia.
        </p>
        {essential&&<p style={{marginTop:12,color:"var(--rp-muted)"}}>50 receitas selecionadas no Essencial. Os filtros e suas restrições continuam disponíveis.</p>}
        {weekNumber && !essential && <button type="button" onClick={() => setMostrarTodasReceitas(value => !value)} style={{ marginTop: '0.8rem', border: '1px solid #D9CDEA', borderRadius: 999, padding: '0.45rem 0.85rem', color: 'var(--rp-plum)', background: 'var(--rp-surface)', cursor: 'pointer', fontWeight: 600, fontSize: '0.8rem' }}>
          {mostrarTodasReceitas ? `Ver apenas receitas da Semana ${semana}` : `Ver catálogo completo (${TODAS_RECEITAS.length})`}
        </button>}
      </div>

      {essential&&filtroFavoritos&&favoritos.some(id=>!recipeAllowed(true,id,freeIds))&&<p className="rp-food-note">Algumas favoritas fazem parte do acervo Premium. Continuam salvas na sua conta.</p>}
      {hasRestrictions(foodProfile)&&<aside className="rp-food-note"><strong>Seu perfil alimentar está ativo.</strong><p>As sugestões omitem possíveis conflitos e ingredientes que precisam de revisão. Isto não certifica ausência de alérgenos. Confira rótulos e contaminação cruzada.</p>{excludedCount>0&&<button type="button" onClick={()=>setReviewExcluded(v=>!v)}>{reviewExcluded?"Ocultar receitas em revisão":`Revisar ${excludedCount} receitas omitidas`}</button>}</aside>}
      {(foodError||foodLoading)&&<p className="rp-food-note" role="status">{foodError?"Não foi possível consultar suas restrições. Receitas são apenas para consulta até a confirmação do perfil.":"Consultando suas preferências alimentares…"}</p>}
      {/* Busca */}
      <div style={{ position: 'relative', marginBottom: '1.25rem' }}>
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

      <details style={{ marginBottom: 16 }}><summary style={{ cursor: 'pointer', padding: 12 }}>Filtrar por categoria e objetivo</summary>
      {/* FILTRO 1 - Tipo de Preparação */}
      <div style={{ marginBottom: '1rem' }}>
        <p style={{ fontSize: '0.7rem', color: 'var(--rp-muted)', marginBottom: '0.5rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Tipo de Preparação
        </p>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {TIPOS_PREPARO.map(tipo => (
            <button
              key={tipo.id}
              onClick={() => setFiltroCategoria(tipo.id)}
              data-testid={`filter-type-${tipo.id}`}
              style={{
                padding: '0.45rem 0.75rem',
                borderRadius: '20px',
                border: 'none',
                background: filtroCategoria === tipo.id
                  ? 'linear-gradient(135deg, #5A9E8C 0%, #5A9E8C 100%)'
                  : '#F5F2FA',
                color: filtroCategoria === tipo.id ? 'white' : '#5D5870',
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

      {/* FILTRO 2 - Objetivo Metabólico */}
      <div style={{ marginBottom: '1rem' }}>
        <p style={{ fontSize: '0.7rem', color: 'var(--rp-muted)', marginBottom: '0.5rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Objetivo Metabólico
        </p>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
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
                color: filtroObjetivo === obj.id ? 'white' : '#5D5870',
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

      </details>
      <button type="button" onClick={clearFilters}>Limpar filtros</button>
      {/* Botão de Favoritos e contador */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <button
          onClick={() => setFiltroFavoritos(!filtroFavoritos)}
          data-testid="filter-favorites"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.5rem 0.9rem',
            borderRadius: '25px',
            border: filtroFavoritos ? 'none' : '1px solid var(--rp-line)',
            background: filtroFavoritos ? 'linear-gradient(135deg, #6F3AA0 0%, #5C3B87 100%)' : 'var(--rp-surface)',
            color: filtroFavoritos ? 'white' : 'var(--rp-muted)',
            fontSize: '0.8rem',
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          <Heart size={14} fill={filtroFavoritos ? 'white' : 'none'} />
          Favoritos
        </button>
        <span style={{ fontSize: '0.8rem', color: 'var(--rp-muted)' }}>
          {receitasFiltradas.length} receitas encontradas
        </span>
      </div>

      {filtroFavoritos && <p className="rp-food-note">A semana altera apenas a visualização. A busca consulta todos os favoritos.</p>}
      {!filtroFavoritos && <div className="rp-food-actions"><button type="button" aria-pressed={deck} onClick={() => setDeck(!deck)}>{deck ? 'Ver catálogo' : 'Escolher receitas · deslizar'}</button>{deck && <button type="button" onClick={() => setSkipped([])}>Rever descartadas</button>}</div>}
      {deck && !filtroFavoritos && !currentCard && <p role="status">Não há mais receitas para escolher neste filtro.</p>}
      {/* Grid de Receitas - Layout Expandido como Receitas de Fase */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: '1.25rem' }}>
        {(deck && !filtroFavoritos ? (currentCard ? [currentCard] : []) : receitasFiltradas).map(receita => (
          <div
            key={receita.id}
            className="rp-recipe-card"
            onTouchStart={e => { if (deck && !filtroFavoritos) touchStart.current = [e.touches[0].clientX, e.touches[0].clientY]; }}
            onTouchEnd={e => { const start = touchStart.current; touchStart.current = null; if (!deck || filtroFavoritos || !start) return; const dx = e.changedTouches[0].clientX - start[0]; const dy = e.changedTouches[0].clientY - start[1]; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy)*1.5) decide(receita, dx > 0); }}
            style={{
              background: 'var(--rp-surface)',
              borderRadius: '16px',
              overflow: 'hidden',
              border: '1px solid #DED4ED',
              boxShadow: 'none'
            }}
          >
            {/* Imagem com badge e favorito */}
            <div style={{ position: 'relative' }}>
              {(
                <RecipeImage
                  src={receita.image}
                  alt={receita.name}
                  style={{ width: '100%', height: '150px', objectFit: 'cover' }}
                />
              )}

              <button
                aria-label={favoritos.includes(receita.id) ? 'Remover dos favoritos: ' + receita.name : 'Adicionar aos favoritos: ' + receita.name}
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
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: 'none'
                }}
              >
                <Star size={18} fill={favoritos.includes(receita.id) ? '#6F3AA0' : 'none'} color={favoritos.includes(receita.id) ? '#6F3AA0' : '#5D5870'} />
              </button>
              {/* Tags de categoria */}
              {receita.categories && receita.categories.length > 0 && (
                <div style={{
                  position: 'absolute',
                  bottom: '0.75rem',
                  left: '0.75rem',
                  display: 'flex',
                  gap: '0.4rem'
                }}>
                  {receita.categories.slice(0, 2).map((cat, i) => (
                    <span key={i} style={{
                      background: 'rgba(255,255,255,0.95)',
                      color: 'var(--rp-plum)',
                      padding: '0.25rem 0.5rem',
                      borderRadius: '6px',
                      fontSize: '0.65rem',
                      fontWeight: 600,
                      border: '1px solid rgba(124, 63, 176, 0.3)'
                    }}>
                      {cat}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Conteúdo do card */}
            <div style={{ padding: '1rem' }}>
              {/* Nome da receita */}
              <h4 style={{
                fontSize: '1rem',
                fontWeight: 700,
                color: 'var(--rp-plum)',
                margin: '0 0 0.4rem 0',
                lineHeight: 1.3
              }}>
                {receita.name}
              </h4>

              {/* Descrição */}
              <p style={{
                fontSize: '0.8rem',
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
                borderBottom: '1px solid #DED4ED'
              }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', color: 'var(--rp-sage)' }}>
                  <Clock size={14} />
                  {receita.prepTime || 'Tempo não informado'}
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--rp-plum)', fontWeight: 600 }}>
                  {nutritionLabel(receita.nutrition?.calories, 'kcal')}
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--rp-plum)', fontWeight: 600 }}>
                  {nutritionLabel(receita.nutrition?.protein, 'g de proteína')}
                </span>
              </div>

              {contextWeek(receita) && <p style={{ fontSize: '0.78rem', color: 'var(--rp-muted)' }}>{contextWeek(receita).phase} · Semana {contextWeek(receita).week}</p>}
              <ReceitaMetodo4R
                receita={receita}
                compact
                showTips={false}
                semanaId={contextWeek(receita)?.id}
              />

              {deck && !filtroFavoritos && <div className="rp-food-actions"><button type="button" onClick={() => decide(receita, false)}>Descartar</button><button type="button" onClick={() => decide(receita, true)}>Favoritar</button></div>}
              {hasRestrictions(foodProfile)&&<p className="rp-food-note">{restrictionMessage(receita,foodProfile)}</p>}
              {filtroFavoritos && allowed(receita)&&!foodLoading&&!foodError&&<><AddToShoppingList recipe={receita} weekNumber={weekNumber}/>{onSelectRecipe && <button type="button" onClick={()=>onSelectRecipe(receita)}>Planejar</button>}</>}
              {/* Botão Ver Receita Completa */}
              <button
                onClick={() => setReceitaSelecionada(receita.id)}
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
                  gap: '0.5rem'
                }}
              >
                <UtensilsCrossed size={16} />
                Ver receita completa
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
      {receitasFiltradas.length === 0 && <div style={{ padding: '1.5rem', marginTop: '1rem', borderRadius: 12, background: 'var(--rp-t1)', color: 'var(--rp-muted)', textAlign: 'center' }}>
        <p style={{ margin: '0 0 0.75rem' }}>{receitasBase.length ? 'Nenhuma receita corresponde à combinação de filtros. Limpe os filtros para tentar novamente.' : 'Esta semana ainda não tem receitas selecionadas. Você pode abrir o catálogo completo.'}</p>
        <button type="button" onClick={() => { clearFilters(); setMostrarTodasReceitas(true); }} style={{ border: 0, borderRadius: 9, padding: '0.7rem 1rem', background: 'var(--rp-plum)', color: 'var(--rp-on)', cursor: 'pointer', fontWeight: 650 }}>Ver catálogo completo</button>
      </div>}
    </div>
  );
}
