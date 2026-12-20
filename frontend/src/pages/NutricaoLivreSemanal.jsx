import {useEssential} from '@/components/FreemiumOffer';
import freeIds from '@/data/FreemiumReceitas.json';
import {recipeAllowed,dayAllowed} from '@/utils/freemium.mjs';
import {useIntegratedProfile} from '@/utils/integratedProfile';
import {suggestible,hasRestrictions} from '@/utils/foodRestrictions.mjs';
import {BehaviorLinks} from '@/components/BehaviorTools';
import React, { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  Home,
  ScanLine,
  Search,
  UtensilsCrossed,
} from 'lucide-react';
import CatalogoAlimentacaoFuncional from '@/pages/CatalogoAlimentacaoFuncional';
import NutriScan from '@/pages/NutriScan';
import { readShoppingList, saveShoppingList } from '@/components/ShoppingList';
import MeuPlanejamento, { readPlanningPortions, resetPlanningPortions, todayIndex } from '@/components/MeuPlanejamento';
import {usePrivateCatalog,CatalogStatus} from '@/utils/privateCatalog';
import { migrateFavorites } from '@/data/RecipeAliases';
import { SEMANA_FILTROS } from '@/data/ReceitaSemanas';
import { getRecipeWeeks } from '@/data/ReceitaSemanas';
import { getNutritionUserScope, isAutonomyWeek } from '@/utils/nutricaoMode';
import { registerRecipeMeal } from '@/utils/nutriscanStorage';
import { nutritionValue } from '@/utils/recipeCatalog';
import { mergePlanningRecipes, mergeSourceRecipes } from '@/utils/shoppingList';
import { readNutritionScopedJson, writeNutritionScopedJson } from '@/utils/nutritionScopedStorage';



const CATEGORY_CARDS = [
  { id: 'café-da-manhã', label: 'Café da manhã', emoji: '☕' },
  { id: 'refeições', label: 'Almoço e jantar', emoji: '🍽' },
  { id: 'lanches', label: 'Lanches', emoji: '🍎' },
  { id: 'sobremesas', label: 'Sobremesas', emoji: '◌' },
  { id: 'sopas', label: 'Sopas e caldos', emoji: '♨' },
  { id: 'bebidas', label: 'Bebidas', emoji: '🥤' },
];

const HERO_IMAGE = '/receitas-fase4/banana-berry-protein-smoothie-featured.webp';
const WEEK_SUMMARIES = {
  1: 'Seu ponto de partida é o sono. Observe seus hábitos, organize sua alimentação e registre suas escolhas. Pequenas mudanças na rotina começam a construir uma nova jornada.',
  2: 'Amplie a variedade com curiosidade. Observe como fibras, cores e combinações participam da sua rotina, sem transformar alimentação em regra rígida.',
  3: 'Perceba como o estresse aparece nas suas escolhas. Crie pausas e alternativas possíveis para cuidar da alimentação mesmo nos dias mais intensos.',
  4: 'Observe sua energia ao longo do dia. Combine alimentos que sustentem você e registre o que ajuda a evitar grandes oscilações na rotina.',
  5: 'Aproxime-se da fome e da saciedade sem julgamento. Reconheça sinais do corpo, prazer e emoções para montar refeições que façam sentido.',
  6: 'Repare no que você bebe e no espaço dos doces. Faça escolhas conscientes, com flexibilidade e sem transformar um alimento em proibido.',
  7: 'Fortaleça seu corpo com alimentação, descanso e movimento possíveis. Pequenos apoios consistentes valem mais do que exigências difíceis de manter.',
  8: 'Observe gatilhos, hábitos e pensamentos que chegam à mesa. Retomar o cuidado depois de um dia difícil também faz parte do processo.',
  9: 'Cuide da alimentação sem colocar o corpo em julgamento. Repare na influência das redes, do espelho e das pessoas que oferecem apoio.',
  10: 'Leve suas escolhas para restaurantes, festas e imprevistos. Planeje o que puder e pratique alternativas quando a rotina sair do roteiro.',
  11: 'Aprenda a recalcular a rota. Um desvio não apaga o caminho: observe o que aconteceu e escolha o próximo passo possível.',
  12: 'Reúna o que funcionou e construa autonomia. Sua jornada continua com escolhas que cabem na vida real e fazem sentido para você.',
};

const responsiveCss = `
  @media (max-width: 700px) {
    main[data-nutrition-free] { padding: 0 14px 26px !important; }
    main[data-nutrition-free] .nf-topbar { min-height: 70px !important; }
    main[data-nutrition-free] .nf-hero { grid-template-columns: 1fr !important; min-height: 0 !important; border-radius: 22px !important; }
    main[data-nutrition-free] .nf-hero-copy { padding: 28px 22px 24px !important; }
    main[data-nutrition-free] .nf-hero-image { order: -1; min-height: 220px !important; height: 220px !important; }
    main[data-nutrition-free] .nf-primary-grid { grid-template-columns: 1fr !important; gap: 10px !important; }
    main[data-nutrition-free] .nf-action-card { min-height: 145px !important; padding: 18px 20px !important; }
    main[data-nutrition-free] .nf-action-card .nf-action-text { max-width: calc(100% - 42px) !important; padding-right: 8px; }
    main[data-nutrition-free] .nf-strategy-options { grid-template-columns: 1fr !important; }
    main[data-nutrition-free] .nf-quick-nav { grid-template-columns: repeat(3, 1fr) !important; border-radius: 20px !important; }
    main[data-nutrition-free] .nf-quick-nav button { min-height: 48px !important; padding: 0 5px !important; gap: 4px !important; font-size: 11px !important; }
    main[data-nutrition-free] .nf-category-grid { grid-template-columns: repeat(2, 1fr) !important; gap: 9px !important; }
    main[data-nutrition-free] .nf-category-card { min-height: 98px !important; border-radius: 18px !important; font-size: 13px !important; }
    main[data-nutrition-free] .nf-category-card span:last-child { text-align: center; }
    main[data-nutrition-free] .nf-discovery { grid-template-columns: 1fr !important; padding: 23px 20px !important; }
    main[data-nutrition-free] .nf-discovery-images { height: 142px !important; margin-top: 3px; }
    main[data-nutrition-free] .nf-discovery-images img { height: 125px !important; }
    main[data-nutrition-free] .nf-bottom-nav { gap: 3px !important; padding: 6px 5px !important; }
    main[data-nutrition-free] .nf-bottom-nav button { min-width: 0 !important; min-height: 52px !important; padding: 6px 2px !important; font-size: 9px !important; line-height: 1.1 !important; text-align: center !important; white-space: normal !important; }
    main[data-nutrition-free] .nf-bottom-nav button svg { width: 18px !important; height: 18px !important; }
  }
`;

export default function NutricaoLivreSemanal(props={}) {
  const catalog=usePrivateCatalog();
  if(catalog.loading||catalog.error)return <CatalogStatus catalog={catalog}/>;
  return <NutricaoLivreContent {...props} CATALOGO_RECEITAS={catalog.data.recipes}/>;
}
function NutricaoLivreContent({ weekNumberOverride, onBack, backLabel, initialView = 'home', CATALOGO_RECEITAS }) {
  const recipeById=useMemo(()=>new Map(CATALOGO_RECEITAS.map(recipe=>[String(recipe.id),recipe])),[CATALOGO_RECEITAS]);
  const { week } = useParams();
  const essential=useEssential();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const weekNumber = Number(weekNumberOverride ?? week);
  const routeView = searchParams.get('view');
  const fromMethod = searchParams.get('origem') === 'metodo';
  const [view, setViewState] = useState(initialView !== 'home' ? initialView : (routeView || 'home'));
  // Mantém a tela na URL para que voltar e atualizar a página levem ao mesmo lugar.
  const setView = next => {
    setViewState(next);
    if (weekNumberOverride) return;
    const params = new URLSearchParams(searchParams);
    params.set('view', next);
    setSearchParams(params);
  };
  React.useEffect(() => {
    if (weekNumberOverride || !routeView) return;
    setViewState(current => (current === routeView ? current : routeView));
  }, [routeView, weekNumberOverride]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [replacementSlot, setReplacementSlot] = useState(null);
  const [planningDay, setPlanningDay] = useState(() => essential ? 0 : todayIndex());
  const [pendingFavorite, setPendingFavorite] = useState(null);
  const slotKey = slot => planningDay === 0 ? slot : `${planningDay}:${slot}`;
  const userScope = getNutritionUserScope();
  const [plannedByWeek, setPlannedByWeek] = useState(() => ({
    [weekNumber]: readNutritionScopedJson(`reprograme:planejamento-livre:${weekNumber}`, {}, userScope),
  }));
  const [favoriteIds, setFavoriteIds] = useState(() => readFavoriteIds());
  const plannedMeals = Object.prototype.hasOwnProperty.call(plannedByWeek, weekNumber)
    ? plannedByWeek[weekNumber]
    : readNutritionScopedJson(`reprograme:planejamento-livre:${weekNumber}`, {}, userScope);

  const {profile:foodProfile,error:foodError,loading:foodLoading}=useIntegratedProfile();
  const canPlan=recipe=>!foodLoading&&!foodError&&recipeAllowed(essential,recipe.id,freeIds)&&suggestible(recipe,foodProfile);
  const weekInfo = SEMANA_FILTROS.find(item => item.week === weekNumber);
  const phaseName = weekInfo?.phase || (isAutonomyWeek(weekNumber) ? 'Sustentar' : 'Desinflamar');
  const favoriteRecipes = useMemo(() => CATALOGO_RECEITAS.filter(recipe => favoriteIds.includes(recipe.id)), [favoriteIds,CATALOGO_RECEITAS]);
  const weekRecipes = useMemo(() => {
    const weekId = weekInfo?.id;
    return weekId ? CATALOGO_RECEITAS.filter(recipe => (essential?recipeAllowed(true,recipe.id,freeIds):getRecipeWeeks(recipe).includes(weekId))&&suggestible(recipe,foodProfile)) : [];
  }, [weekInfo,foodProfile,essential,CATALOGO_RECEITAS]);

  React.useEffect(() => {
    const refreshFavorites = () => setFavoriteIds(readFavoriteIds());
    window.addEventListener('reprograme:favorites-changed', refreshFavorites);
    return () => window.removeEventListener('reprograme:favorites-changed', refreshFavorites);
  }, []);

  const setPlanning = (slot, value) => {
    if(!dayAllowed(essential,planningDay)) return;
    const recipe=recipeById.get(String(value));
    if(recipe&&!canPlan(recipe))return;
    const next = { ...plannedMeals, [slotKey(slot)]: value };
    setPlannedByWeek(current => ({ ...current, [weekNumber]: next }));
    writeNutritionScopedJson(`reprograme:planejamento-livre:${weekNumber}`, next, userScope);
  };

  const fillWeekOne = () => {
    if (!dayAllowed(essential,planningDay) || weekNumber !== 1 || weekRecipes.length === 0 || foodLoading || foodError || hasRestrictions(foodProfile)) return;
    const slots = ['breakfast', 'lunch', 'snack', 'dinner'];
    const next = slots.reduce((result, slot, index) => ({ ...result, [slotKey(slot)]: weekRecipes[index % weekRecipes.length].id }), { ...plannedMeals });
    setPlannedByWeek(current => ({ ...current, [weekNumber]: next }));
    writeNutritionScopedJson(`reprograme:planejamento-livre:${weekNumber}`, next, userScope);
  };

  const addPlanningToShoppingList = () => {
    const portionsBySlot = readPlanningPortions(weekNumber);
    // Cada porção extra repete a receita para somar as quantidades na lista.
    const plannedRecipes = Object.entries(plannedMeals).flatMap(([key, value]) => {
      const recipe = recipeById.get(String(value));
      const qty = Math.max(1, Math.min(6, Number(portionsBySlot[key]) || 1));
      return recipe && suggestible(recipe,foodProfile) ? Array.from({ length: qty }, () => recipe) : [];
    });
    const existing = readShoppingList(weekNumber);
    const next = mergePlanningRecipes(hasRestrictions(foodProfile)?mergeSourceRecipes(existing,[],'guiada'):existing, plannedRecipes, 1);
    saveShoppingList(next, weekNumber);
    return plannedRecipes.length;
  };

  const [portionsVersion, setPortionsVersion] = useState(0);
  const plannedSignature = JSON.stringify(plannedMeals);
  React.useEffect(() => {
    if (!Number.isInteger(weekNumber) || weekNumber < 1 || weekNumber > 12 || foodLoading || foodError) return;
    try { addPlanningToShoppingList(); } catch { /* armazenamento indisponível */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plannedSignature, portionsVersion, weekNumber, foodProfile, foodLoading, foodError]);

  const returnTo4D = () => {
    if (onBack) { onBack(); return; }
    navigate('/fluxo-4d?section=home');
  };
  const openEducationalWeek = () => navigate(`/semana-${weekNumber}?conteudos=1`);

  if (!Number.isInteger(weekNumber) || weekNumber < 1 || weekNumber > 12) {
    return <main style={styles.error}><h1>Semana não encontrada</h1><button onClick={returnTo4D}>Voltar à jornada</button></main>;
  }

  if (view === 'scan' || view === 'planning-scan') {
    const fromPlanning = view === 'planning-scan';
    return <PageShell weekInfo={weekInfo} phaseName={phaseName} onBack={() => setView(fromPlanning ? 'planning' : 'home')} backLabel={fromPlanning ? 'Voltar ao planejamento' : undefined}><NutriScan /></PageShell>;
  }

  if (view === 'favorites') {
    return <PageShell weekInfo={weekInfo} phaseName={phaseName} onBack={() => setView('strategy')} title="Minhas receitas favoritas"><CatalogoAlimentacaoFuncional key="favorites" weekNumber={weekNumber} weekPhase={phaseName} weekTitle={weekInfo?.name} initialFavoritesOnly onSelectRecipe={recipe => { if(canPlan(recipe)){setPendingFavorite(recipe); setView('planning');} }} /></PageShell>;
  }

  if (view === 'alimentacao' || view === 'planning-catalog') {
    const fromPlanning = view === 'planning-catalog';
    const chooseReplacement = replacementSlot ? recipe => {
      if(!canPlan(recipe))return;
      setPlanning(replacementSlot, String(recipe.id));
      resetPlanningPortions(weekNumber, [slotKey(replacementSlot)]);
      setReplacementSlot(null);
      setView('planning');
    } : undefined;
    return (
      <PageShell
        weekInfo={weekInfo}
        phaseName={phaseName}
        onBack={fromPlanning ? () => { setReplacementSlot(null); setView('planning'); } : fromMethod ? returnTo4D : () => setView('strategy')}
        backLabel={fromPlanning ? 'Voltar ao planejamento' : fromMethod ? 'Voltar ao Método 4R' : undefined}
        title={replacementSlot ? 'Trocar refeição' : 'Alimentação'}
        onWeekChange={!fromPlanning && fromMethod ? nextWeek => navigate('/nutricao-livre/' + nextWeek + '?view=alimentacao&origem=metodo') : undefined}
        hideWeekSwitcher={Boolean(replacementSlot)}
      >
        
        <RecipeFilters selectedCategory={selectedCategory} onSelect={setSelectedCategory} />
        <CatalogoAlimentacaoFuncional
          key={selectedCategory || 'all'}
          weekNumber={weekNumber}
          weekPhase={phaseName}
          weekTitle={weekInfo?.name}
          initialCategory={selectedCategory || 'all'}
          onSelectRecipe={chooseReplacement}
        />
      </PageShell>
    );
  }

  if (view === 'strategy') {
    return <PageShell weekInfo={weekInfo} phaseName={phaseName} onBack={() => navigate('/fluxo-4d?section=home')} backLabel="Voltar ao Método 4R" title="Nutrição Estratégica">
      <p style={styles.strategyIntro}>{isAutonomyWeek(weekNumber) ? 'Organize sua alimentação com autonomia e escolhas que funcionem na sua vida.' : 'Escolha como deseja organizar sua alimentação nesta semana: receba sugestões alinhadas à sua jornada ou monte seu próprio planejamento com autonomia.'}</p>
      <section className="nf-strategy-options" style={styles.strategyOptions} aria-label="Opções de alimentação">
        {!isAutonomyWeek(weekNumber) && <StrategyOption
          title="Alimentação Guiada"
          badge={`Sugestões da Semana ${weekNumber}`}
          description="Sua alimentação acompanha sua jornada semanal no Método 4R. Acesse sugestões de refeições e receitas selecionadas de acordo com o tema e os objetivos de cada semana."
          cta="Explorar sugestões"
          onClick={() => navigate(`/nutricao-guiada/${weekNumber}`)}
          icon={<Calendar size={28} strokeWidth={1.7} />}
        />}
        <StrategyOption
          title="Alimentação Livre"
          badge="Meu Planejamento"
          description="Suas escolhas, sua semana. Combine suas receitas favoritas e monte um planejamento alimentar do seu jeito."
          cta="Montar meu planejamento"
          onClick={() => setView('planning')}
          icon={<UtensilsCrossed size={28} strokeWidth={1.7} />}
        />
      </section>
      <FavoriteCurationCard onClick={() => setView('favorites')} />
      <BehaviorLinks place="nutrition"/>
    </PageShell>;
  }

  if (view === 'planning') {
    return <MeuPlanejamento essential={essential} freeRecipeIds={freeIds} weekNumber={weekNumber} plannedMeals={plannedMeals} planningDay={planningDay} onDayChange={setPlanningDay} onChange={setPlanning} recipeById={recipeById} favoriteIds={favoriteIds} weekRecipes={weekRecipes} foodProfile={foodProfile} foodUnavailable={foodLoading||foodError}
      onWeekChange={nextWeek => navigate(`/nutricao-livre/${nextWeek}?view=planning${fromMethod ? '&origem=metodo' : ''}`)}
      onBack={backLabel ? onBack : fromMethod ? returnTo4D : () => setView('strategy')} backLabel={backLabel || (fromMethod ? 'Voltar ao Método 4R' : undefined)}
      onRegisterMeal={(recipe, mealSlot) => registerRecipeMeal({ recipe, mealSlot, weekNumber, weekId: weekInfo?.id })} onOpenHistory={() => setView('planning-scan')}
      onFillWeek={dayAllowed(essential,planningDay) && weekNumber === 1 && !hasRestrictions(foodProfile) && !foodLoading && !foodError ? fillWeekOne : null} onPortionsChanged={() => setPortionsVersion(v => v + 1)} pendingRecipe={pendingFavorite} onClearPending={() => setPendingFavorite(null)} />;
  }

  return (
    <main className="rp-food" style={styles.page} data-nutrition-free>
      <style>{responsiveCss}</style>
      <header className="nf-topbar" style={styles.topbar}>
        <button type="button" onClick={returnTo4D} style={styles.backButton} aria-label="Voltar ao Método 4R"><ChevronLeft size={25} /></button>
        <div style={styles.wordmark}><span>Reprogr<span style={{ fontStyle: 'italic' }}>A</span>me-se</span><small style={styles.wordmarkSmall}>Método 4R</small></div>
        <button type="button" style={styles.iconButton} aria-label="Notificações"><Bell size={29} strokeWidth={1.6} /></button>
      </header>

      <section className="nf-hero" style={styles.hero}>
        <div className="nf-hero-copy" style={styles.heroCopy}>
          <p style={styles.eyebrow}>Semana {weekNumber} · {phaseName}</p>
          <h1 style={styles.title}><span style={styles.moon}>◔</span> {weekInfo?.name || 'Sono e ritmo'}</h1>
          <p style={styles.lead}>{WEEK_SUMMARIES[weekNumber] || 'Observe sua rotina, registre suas escolhas e avance com pequenas mudanças possíveis.'}</p>
          <button type="button" style={styles.educationalButton} onClick={openEducationalWeek}>Minha semana <ChevronRight size={18} /></button>
        </div>
        <img className="nf-hero-image" src={HERO_IMAGE} alt="Receita colorida para inspirar escolhas possíveis" style={styles.heroImage} />
      </section>

      {isAutonomyWeek(weekNumber) && <div style={styles.autonomyNote}>Agora, suas escolhas ganham autonomia. Monte uma alimentação que funcione na sua vida.</div>}

      <section className="nf-primary-grid" style={styles.primaryGrid} aria-label="Escolher e registrar">
        <ActionCard icon={<Camera size={43} strokeWidth={1.5} />} title="NutriScan" text="Fotografe sua refeição, receba uma análise nutricional e registre o que você está consumindo." tone="green" onClick={() => setView('scan')} />
        <ActionCard icon={<UtensilsCrossed size={43} strokeWidth={1.5} />} title="Nutrição Estratégica" text="Organize sua alimentação de acordo com os objetivos da semana. Encontre sugestões de refeições, descubra receitas e construa escolhas alinhadas à etapa da sua jornada." tone="peach" onClick={() => setView(isAutonomyWeek(weekNumber) ? 'planning' : 'strategy')} />
        <ActionCard icon={<Calendar size={43} strokeWidth={1.5} />} title="Método 4R" text="Conheça as quatro fases e as 12 semanas do ReprogrAme-se. Entenda o propósito de cada etapa e acompanhe sua evolução." tone="pink" onClick={returnTo4D} />
      </section>

      <div className="rp-food-actions"><button type="button" onClick={() => setView('favorites')}>Meus favoritos</button><button type="button" onClick={() => setView('planning')}>Meu planejamento</button></div>
      <section className="nf-discovery" style={styles.discovery}>
        <div><p style={styles.eyebrow}>Descubra e escolha</p><h2 style={styles.discoveryH2}>Monte sua alimentação ideal</h2><p style={styles.discoveryP}>Encontre receitas, favorite as que combinam com você e registre o que realmente fez sentido.</p><button type="button" onClick={() => { setSelectedCategory(null); setView('alimentacao'); }} style={styles.discoveryButton}>Explorar receitas <ArrowRight size={18} /></button></div>
        <div className="nf-discovery-images" style={styles.discoveryImages}><img style={{ ...styles.discoveryImagesImg, transform: 'rotate(-7deg) translateY(8px)' }} src="/receitas-fase4/veggie-soup-1.webp" alt="Sopa de legumes" /><img style={{ ...styles.discoveryImagesImg, transform: 'rotate(3deg) scale(1.08)' }} src="/receitas-low-carb/18-salada-de-primavera.webp" alt="Salada colorida" /><img style={{ ...styles.discoveryImagesImg, transform: 'rotate(8deg) translateY(8px)' }} src="/receitas-proteicas/omeletes.webp" alt="Receita proteica" /></div>
      </section>


    </main>
  );
}

function PageShell({ weekInfo, phaseName, onBack, title, children, onWeekChange, hideWeekSwitcher, backLabel = 'Voltar à Nutrição Estratégica' }) {
  return <main className="rp-food nf-inner-page" style={styles.innerPage}><style>{`@media(max-width:700px){.nf-inner-page .nf-strategy-options,.nf-inner-page .nf-favorite-card{grid-template-columns:1fr!important}.nf-inner-page .nf-favorite-card button{justify-self:stretch!important;white-space:normal!important}}`}</style><button type="button" onClick={onBack} style={styles.innerBack}><ChevronLeft size={18} /> {backLabel}</button>{!hideWeekSwitcher && <WeekSwitcher currentWeek={weekInfo?.week} onChange={onWeekChange || (nextWeek => window.location.assign(`/nutricao-livre/${nextWeek}`))} />}{title && <h1 style={styles.innerTitle}>{title}</h1>}{children}</main>;
}

function WeekSwitcher({ currentWeek, onChange }) {
  return <div style={styles.weekSwitcher} aria-label="Alternar semana"><button type="button" aria-label="Semana anterior" disabled={currentWeek <= 1} onClick={() => onChange(currentWeek - 1)} style={styles.weekArrow}>‹</button><select aria-label="Selecionar semana" value={currentWeek || ''} onChange={event => onChange(Number(event.target.value))} style={styles.weekSelect}>{Array.from({ length: 12 }, (_, index) => index + 1).map(week => <option key={week} value={week}>Semana {week}</option>)}</select><button type="button" aria-label="Próxima semana" disabled={currentWeek >= 12} onClick={() => onChange(currentWeek + 1)} style={styles.weekArrow}>›</button></div>;
}

function RecipeFilters({ selectedCategory, onSelect }) {
  return (
    <section className="nf-internal-filters" style={styles.internalFilters} aria-labelledby="recipe-filters-title">
      <div style={styles.internalFiltersHeader}>
        <div>
          <p style={styles.eyebrow}>Filtros de receitas</p>
          <h2 id="recipe-filters-title" style={styles.internalFiltersTitle}>Monte sua alimentação</h2>
          <p style={styles.internalFiltersText}>Filtre por categoria, encontre receitas, favorite as que combinam com você e registre o que realmente fez sentido.</p>
        </div>
        {selectedCategory && <button type="button" onClick={() => onSelect(null)} style={styles.clearFilter}>Limpar filtro</button>}
      </div>
      <div className="nf-category-grid" style={styles.categoryGrid} aria-label="Filtros por categoria">
        {CATEGORY_CARDS.map(card => <button className="nf-category-card" type="button" key={card.id} style={{ ...styles.categoryCard, ...(selectedCategory === card.id ? styles.categoryCardActive : {}) }} onClick={() => onSelect(selectedCategory === card.id ? null : card.id)} aria-pressed={selectedCategory === card.id}><span style={styles.categoryIcon}>{card.emoji}</span><span>{card.label}</span></button>)}
      </div>
    </section>
  );
}

function StrategyOption({ title, badge, description, cta, onClick, icon }) {
  return <article style={styles.strategyCard}>
    <div style={styles.strategyCardIcon}>{icon || <UtensilsCrossed size={26} strokeWidth={1.6} />}</div>
    <div style={styles.strategyCardCopy}>
      <h2 style={styles.strategyCardTitle}>{title}</h2>
      {badge && <span style={styles.strategyCardBadge}>{badge}</span>}
      <p style={styles.strategyCardDescription}>{description}</p>
    </div>
    <button type="button" onClick={onClick} style={styles.strategyCardButton}>{cta || 'Continuar'} <ChevronRight size={18} /></button>
  </article>;
}

function FavoriteCurationCard({ onClick }) {
  return <section className="nf-favorite-card" style={styles.favoriteCard} aria-labelledby="favorite-strategy-title">
    <div>
      <p style={styles.favoriteEyebrow}>Curadoria pessoal</p>
      <h2 id="favorite-strategy-title" style={styles.favoriteTitle}>Receitas estratégicas</h2>
      <p style={styles.favoriteText}>Salve suas escolhas favoritas e facilite o planejamento das próximas refeições, sem precisar começar do zero.</p>
    </div>
    <button type="button" className="rp-week-plan-btn" data-testid="strategy-favoritos" onClick={onClick} style={styles.favoriteButton}>Ver e escolher favoritas <ChevronRight size={18} /></button>
  </section>;
}

function ActionCard({ icon, title, text, tone, onClick }) {
  return <button className="nf-action-card" type="button" onClick={onClick} style={{ ...styles.actionCard, ...styles[`tone${tone}`] }}><span style={styles.actionIcon}>{icon}</span><strong>{title}</strong><span className="nf-action-text" style={styles.actionText}>{text}</span><span style={styles.actionArrow}><ChevronRight size={20} /></span></button>;
}

function readFavoriteIds() {
  try {
    const parsed = readNutritionScopedJson('receitas_favoritas', [], getNutritionUserScope());
    return Array.isArray(parsed) ? migrateFavorites(parsed) : [];
  } catch {
    return [];
  }
}

const styles = {
  page: { minHeight: '100vh', padding: '0 28px 38px', color: 'var(--rp-ink)', background: 'linear-gradient(180deg, #F5F2FA 0%, #FBFAFD 58%, #F1ECF8 100%)', fontFamily: 'Inter, system-ui, sans-serif' },
  topbar: { maxWidth: 1180, margin: '0 auto', minHeight: 92, display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center' },
  backButton: { border: 0, background: 'transparent', color: 'var(--rp-plum)', display: 'inline-flex', padding: 6, cursor: 'pointer', justifySelf: 'start' },
  iconButton: { border: 0, background: 'transparent', color: 'var(--rp-plum)', fontSize: 31, cursor: 'pointer', justifySelf: 'end' },
  wordmark: { textAlign: 'center', color: 'var(--rp-plum)', fontFamily: 'var(--rp-font-heading)', fontSize: 29, lineHeight: 1 },
  wordmarkSmall: { display: 'block', marginTop: 8, fontFamily: 'Inter, system-ui, sans-serif', fontSize: 13, letterSpacing: '.28em', textTransform: 'uppercase' },
  hero: { maxWidth: 1180, minHeight: 320, margin: '0 auto 22px', display: 'grid', gridTemplateColumns: '1fr minmax(330px, .85fr)', alignItems: 'stretch', overflow: 'hidden', borderRadius: 28, background: 'rgba(251,250,253,.92)', boxShadow: 'none' },
  heroCopy: { padding: '38px clamp(24px, 5vw, 76px)', display: 'flex', flexDirection: 'column', justifyContent: 'center' },
  heroImage: { width: '100%', height: '100%', minHeight: 320, objectFit: 'cover' },
  eyebrow: { margin: 0, textTransform: 'uppercase', letterSpacing: '.14em', fontSize: 12, fontWeight: 800, color: 'var(--rp-plum)' },
  title: { margin: '7px 0 0', fontFamily: 'var(--rp-font-heading)', fontSize: 'clamp(2.7rem, 6vw, 5rem)', lineHeight: .98, fontWeight: 500, color: 'var(--rp-ink)' },
  weekTitle: { margin: '14px 0 18px', fontFamily: 'var(--rp-font-heading)', fontSize: 'clamp(1.55rem, 3vw, 2.25rem)', color: 'var(--rp-plum)' },
  pill: { alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 10, padding: '9px 18px', borderRadius: 999, background: 'rgba(201,181,229,.65)', color: 'var(--rp-plum)', fontFamily: 'var(--rp-font-heading)', fontSize: 18 },
  moon: { fontSize: 28, lineHeight: 1 },
  lead: { maxWidth: 460, margin: '20px 0 0', fontSize: 17, lineHeight: 1.5, color: '#403752' },
  educationalButton: { display: 'inline-flex', alignItems: 'center', gap: 7, marginTop: 18, padding: '10px 16px', border: 0, borderRadius: 999, background: 'var(--rp-plum)', color: 'var(--rp-on)', fontWeight: 700, cursor: 'pointer' },
  autonomyNote: { maxWidth: 1180, margin: '0 auto 20px', padding: '12px 18px', borderRadius: 14, color: 'var(--rp-plum)', background: 'var(--rp-t1)', border: '1px solid #DCC9F0' },
  primaryGrid: { maxWidth: 1180, margin: '0 auto 20px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 15 },
  actionCard: { minHeight: 190, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 9, padding: '23px 24px', textAlign: 'left', border: '1px solid rgba(255,255,255,.9)', borderRadius: 24, color: 'var(--rp-ink)', boxShadow: 'none', cursor: 'pointer', transition: 'transform .2s ease' },
  tonegreen: { background: 'linear-gradient(145deg, #E7F5F1, #F7FBFA)' },
  tonepink: { background: 'linear-gradient(145deg, #EFE8F7, #F9F7FD)' },
  tonepeach: { background: 'linear-gradient(145deg, #EFE7F8, #FBF8FF)' },
  actionIcon: { color: 'var(--rp-plum)', height: 47 },
  actionCardStrong: { fontFamily: 'var(--rp-font-heading)' },
  actionText: { maxWidth: 190, fontSize: 16, lineHeight: 1.35, color: '#403752' },
  strategyIntro: { maxWidth: 980, margin: '0 auto 26px', color: 'var(--rp-muted)', lineHeight: 1.5, fontSize: 17 },
  strategyOptions: { maxWidth: 980, margin: '0 auto 22px', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 18 },
  strategyCard: { minHeight: 270, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 14, padding: 20, border: '1px solid #E6DDEB', borderRadius: 22, background: '#FCFBFD', color: 'var(--rp-ink)' },
  strategyCardIcon: { width: 52, height: 52, display: 'grid', placeItems: 'center', borderRadius: 16, color: 'var(--rp-plum)' },
  strategyCardCopy: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10 },
  strategyCardTitle: { margin: 0, fontFamily: 'var(--rp-font-heading)', fontSize: 25, fontWeight: 500, color: 'var(--rp-ink)' },
  strategyCardBadge: { display: 'inline-flex', alignItems: 'center', padding: '5px 10px', borderRadius: 10, background: '#F1EBF4', color: '#6D5A67', fontSize: 14, fontWeight: 700 },
  strategyCardDescription: { margin: 0, color: '#4A3F56', lineHeight: 1.55, fontSize: 16 },
  strategyCardButton: { marginTop: 'auto', display: 'inline-flex', alignItems: 'center', gap: 8, padding: '11px 16px', border: '1px solid #D9CEDF', borderRadius: 12, background: '#FFFFFF', color: 'var(--rp-ink)', fontWeight: 700, cursor: 'pointer' },
  favoriteCard: { maxWidth: 980, margin: '0 auto', padding: '22px 24px', borderRadius: 22, background: '#FCFBFD', border: '1px solid #E6DDEB', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: 18, alignItems: 'center' },
  favoriteEyebrow: { margin: 0, textTransform: 'uppercase', letterSpacing: '.08em', fontSize: 13, fontWeight: 800, color: '#6D5A67' },
  favoriteTitle: { margin: '8px 0 6px', fontFamily: 'var(--rp-font-heading)', fontSize: 24, fontWeight: 500, color: 'var(--rp-ink)' },
  favoriteText: { margin: 0, maxWidth: 560, color: '#4A3F56', lineHeight: 1.55, fontSize: 16 },
  favoriteButton: { justifySelf: 'end', display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 18px', border: 0, borderRadius: 12, background: 'var(--rp-plum)', color: 'var(--rp-on)', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' },
  actionArrow: { position: 'absolute', right: 18, bottom: 17, width: 38, height: 38, display: 'grid', placeItems: 'center', borderRadius: '50%', background: '#FBFAFD', color: 'var(--rp-plum)' },
  quickNav: { maxWidth: 1180, margin: '0 auto 28px', display: 'grid', gridTemplateColumns: '1.1fr 1fr 1fr', overflow: 'hidden', borderRadius: 999, background: 'rgba(251,250,253,.9)', border: '1px solid #DED4ED', boxShadow: 'none' },
  quickButton: { minHeight: 57, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 9, border: 0, borderLeft: '1px solid #DED4ED', background: 'transparent', color: '#4B356D', fontSize: 16, cursor: 'pointer' },
  quickActive: { minHeight: 57, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 9, border: 0, borderRadius: 999, background: 'linear-gradient(135deg, #6F3AA0, #7C3FB0)', color: 'var(--rp-on)', fontSize: 16, cursor: 'pointer' },
  categorySection: { maxWidth: 1180, margin: '0 auto 28px' },
  sectionHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 20, marginBottom: 14 },
  sectionHeaderH2: { fontFamily: 'var(--rp-font-heading)' },
  catalogLink: { display: 'inline-flex', alignItems: 'center', gap: 5, border: 0, background: 'transparent', color: 'var(--rp-plum)', fontWeight: 800, cursor: 'pointer' },
  categoryGrid: { display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 11 },
  categoryCard: { minHeight: 128, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, border: '1px solid rgba(255,255,255,.85)', borderRadius: 22, background: 'rgba(255,250,244,.83)', color: 'var(--rp-plum)', fontSize: 14, cursor: 'pointer', boxShadow: 'none' },
  categoryIcon: { fontSize: 34, lineHeight: 1 },
  discovery: { maxWidth: 1180, minHeight: 230, margin: '0 auto 30px', padding: '30px 34px', display: 'grid', gridTemplateColumns: 'minmax(260px, .9fr) 1.1fr', gap: 20, alignItems: 'center', overflow: 'hidden', borderRadius: 26, background: 'linear-gradient(135deg, #F3EDF9, #FBFAFD)', border: '1px solid #DFD6EC' },
  discoveryH2: { margin: '7px 0', fontFamily: 'var(--rp-font-heading)', fontSize: 31, fontWeight: 500 },
  discoveryP: { maxWidth: 390, color: 'var(--rp-muted)', lineHeight: 1.5 },
  filterLink: { display: 'inline-flex', alignItems: 'center', gap: 7, padding: '8px 0', border: 0, background: 'transparent', color: 'var(--rp-plum)', fontWeight: 800, cursor: 'pointer' },
  discoveryButton: { display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 14px', border: 0, borderRadius: 99, background: 'var(--rp-plum)', color: 'var(--rp-on)', fontWeight: 700, cursor: 'pointer' },
  discoveryImages: { height: 185, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: -20 },
  discoveryImagesImg: { width: '31%', height: 160, objectFit: 'cover', border: '5px solid #FFFFFFaf6', borderRadius: 20, boxShadow: 'none', transform: 'rotate(-5deg)' },
  internalFilters: { maxWidth: 1100, margin: '0 auto 24px', padding: '24px 26px', borderRadius: 24, background: 'linear-gradient(135deg, #F3EDF9, #FBFAFD)', border: '1px solid #DFD6EC' },
  internalFiltersHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 20, marginBottom: 18 },
  internalFiltersTitle: { margin: '6px 0 4px', fontFamily: 'var(--rp-font-heading)', fontWeight: 500, fontSize: 28 },
  internalFiltersText: { maxWidth: 650, margin: 0, color: 'var(--rp-muted)', lineHeight: 1.5 },
  clearFilter: { border: 0, background: 'transparent', color: 'var(--rp-plum)', fontWeight: 800, cursor: 'pointer', whiteSpace: 'nowrap' },
  categoryCardActive: { background: 'var(--rp-plum)', color: 'var(--rp-on)', borderColor: 'var(--rp-plum)', transform: 'translateY(-2px)' },
  bottomNav: { maxWidth: 760, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, padding: '8px 10px', borderRadius: 999, background: 'rgba(255,249,244,.92)', border: '1px solid #DDD3EC' },
  bottomNavButton: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '8px 5px', border: 0, borderRadius: 999, background: 'transparent', color: '#5b3542', cursor: 'pointer' },
  bottomSelected: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '8px 5px', border: 0, borderRadius: 999, background: 'var(--rp-plum)', color: 'var(--rp-on)', cursor: 'pointer' },
  bottom4r: { fontFamily: 'var(--rp-font-heading)', fontSize: 18 },
  innerPage: { minHeight: '100vh', padding: '28px 22px 60px', background: '#FCFBFE', color: 'var(--rp-ink)' },
  innerBack: { display: 'inline-flex', alignItems: 'center', gap: 6, border: 0, background: 'transparent', color: '#6B3A9E', cursor: 'pointer', fontWeight: 700 },
  innerEyebrow: { maxWidth: 1100, margin: '28px auto 5px', color: 'var(--rp-plum)', textTransform: 'uppercase', letterSpacing: '.08em', fontWeight: 800, fontSize: 12 },
  weekSwitcher: { maxWidth: 900, margin: '0 auto 18px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 },
  weekArrow: { width: 36, height: 36, border: '1px solid #D9CDEA', borderRadius: '50%', background: 'var(--rp-surface)', color: '#6B3A9E', fontSize: 24, lineHeight: 1, cursor: 'pointer' },
  weekSelect: { minWidth: 150, padding: '9px 12px', border: '1px solid #D9CDEA', borderRadius: 999, background: 'var(--rp-surface)', color: '#513B73', fontWeight: 700 },
  innerTitle: { maxWidth: 1100, margin: '0 auto 20px', fontFamily: 'var(--rp-font-heading)', fontWeight: 500, fontSize: 'clamp(2rem, 5vw, 3.4rem)' },
  planningPanel: { maxWidth: 900, margin: '0 auto', padding: 24, borderRadius: 24, background: 'var(--rp-surface)', border: '1px solid #E1D8ED', boxShadow: 'none' },
  bodyIntro: { color: 'var(--rp-muted)', lineHeight: 1.5 },
  planningRow: { display: 'grid', gridTemplateColumns: 'minmax(90px, 180px) minmax(0, 1fr)', gap: 15, alignItems: 'center', padding: '15px 0', borderBottom: '1px solid #f0e3df' },
  planningRowSpan: { display: 'flex', flexDirection: 'column' },
  planningRowSmall: { color: 'var(--rp-muted)', fontSize: 12 },
  planningRowInput: { width: '100%', padding: '12px 14px', border: '1px solid #ead7d6', borderRadius: 12, font: 'inherit' },
  shoppingButton: { margin: '8px 0 4px', padding: '11px 16px', border: '1px solid #7C3FB0', borderRadius: 99, background: '#F2EAF9', color: 'var(--rp-plum)', fontWeight: 800, cursor: 'pointer' },
  shoppingStatus: { margin: '8px 0 0', color: '#5d6b35', fontSize: 14, fontWeight: 700 },
  error: { minHeight: '100vh', padding: 32 },
};

// Keep responsive inline styles readable in the component while matching the reference on mobile.
styles.wordmark.small = styles.wordmarkSmall;
styles.sectionHeader.h2 = styles.sectionHeaderH2;
styles.discovery.h2 = styles.discoveryH2;
styles.discovery.p = styles.discoveryP;
styles.discoveryImages.img = styles.discoveryImagesImg;
styles.bottomNav.button = styles.bottomNavButton;
styles.planningRow.span = styles.planningRowSpan;
styles.planningRow.small = styles.planningRowSmall;
styles.planningRow.input = styles.planningRowInput;
