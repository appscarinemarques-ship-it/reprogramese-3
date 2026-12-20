import freeIds from '@/data/FreemiumReceitas.json';
import {recipeAllowed} from '@/utils/freemium.mjs';
import {useEssential,PremiumNotice} from '@/components/FreemiumOffer';
import {useIntegratedProfile} from '@/utils/integratedProfile';
import {hasRestrictions,suggestible,restrictionMessage} from '@/utils/foodRestrictions.mjs';
import {usePrivateCatalog,CatalogStatus} from '@/utils/privateCatalog';
import { resolveRecipeId } from '@/data/RecipeAliases';
import { readShoppingList, saveShoppingList, ShoppingExportActions, AddToShoppingList } from '@/components/ShoppingList';
import { mergeSourceRecipes } from '@/utils/shoppingList';
import recipeImages from '@/data/RecipeImages.json';
import RecipeImage from '@/components/RecipeImage';
import React, { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Calendar, Check, ChevronLeft, Lightbulb, ShoppingCart, X } from 'lucide-react';
import { getRecipeWeeks, SEMANA_FILTROS } from '@/data/ReceitaSemanas';
import MealCard from '@/components/MealCard';
import { buildShoppingList, getDefaultSelections, mergeCheckedShoppingItems, migrateGuidedWeekState } from '@/utils/guidedRecipeSelection';

const DAYS = Array.from({ length: 7 }, (_, index) => index + 1);
const PHASE_COLORS = ['#6F3AA0', '#5A9E8C', '#5C3B87', '#8D6BB5'];
const MEAL_KEYS = ['manha', 'cafe', 'almoco', 'lanche', 'jantar'];
const PHASE_INFO = {
  1: { name: 'Desinflamar', quote: '“Variedade, ritmo e gentileza criam espaço para escolhas possíveis.”', pillar: 'Sono, intestino e regulação da rotina.' },
  2: { name: 'Reequilibrar', quote: '“Equilíbrio não é controlar tudo: é perceber, escolher e ajustar.”', pillar: 'Energia, saciedade e flexibilidade.' },
  3: { name: 'Fortalecer', quote: '“Força também é construir uma rotina que respeita a vida real.”', pillar: 'Movimento, hábitos e relação com o corpo.' },
  4: { name: 'Sustentar', quote: '“Autonomia é saber adaptar sem abandonar o cuidado.”', pillar: 'Flexibilidade, retomada e autonomia.' },
};
const GUIDED_WEEK_CONTENT = {
  1: {
    title: 'Sono e ritmo', pillar: 'Sono',
    question: 'Como o sono e o ritmo podem apoiar o emagrecimento?',
    rationale: 'Cuidar do sono e criar um ritmo possível pode ajudar a organizar energia, fome e escolhas ao longo do dia. Isso apoia a consistência do processo, mas não garante emagrecimento por si só.',
  },
  2: {
    title: 'Intestino e variedade', pillar: 'Intestino e variedade alimentar',
    question: 'Por que este método pode apoiar o emagrecimento?',
    rationale: 'O intestino participa na digestão e na fermentação de fibras. Uma alimentação variada, com fontes de fibras ajustadas à tolerância individual, pode apoiar o funcionamento intestinal. A microbiota não determina o peso e estas escolhas não garantem emagrecimento.',
  },
  3: {
    title: 'Estresse e regulação', pillar: 'Estresse e regulação da rotina',
    question: 'Por que este método pode apoiar o emagrecimento?',
    rationale: 'O estresse, o sono, a rotina e o contexto emocional podem influenciar a forma como comemos e cuidamos de nós. Refeições previsíveis, pausas e flexibilidade podem apoiar a consistência, mas não controlam o metabolismo nem garantem emagrecimento.',
  },
  4: {
    title: 'Glicemia e energia', pillar: 'Energia e combinações que sustentam',
    question: 'Como observar energia sem transformar a alimentação numa regra?',
    rationale: 'Combinar alimentos e observar a resposta individual pode ajudar a reconhecer refeições que fazem sentido na sua rotina. As sugestões não prometem controlar a glicemia nem garantem emagrecimento.',
  },
  5: {
    title: 'Saciedade e fome emocional', pillar: 'Fome, prazer e saciedade',
    question: 'Como cuidar da fome sem separar corpo e emoções?',
    rationale: 'Fome, saciedade, hábito, prazer e emoções podem aparecer juntos. O objetivo é observar esses sinais com curiosidade e sem culpa, respeitando necessidades e acompanhamento profissional quando necessário.',
  },
  6: {
    title: 'Água, bebidas e doces', pillar: 'Hidratação, escolhas e flexibilidade',
    question: 'Como fazer escolhas para bebidas e doces sem proibição?',
    rationale: 'Bebidas e doces fazem parte de contextos diferentes. A proposta é ampliar consciência e alternativas possíveis, sem demonizar alimentos nem transformar uma escolha numa medida de valor pessoal.',
  },
  7: {
    title: 'Músculo e movimento', pillar: 'Proteína, força e movimento',
    question: 'Como fortalecer o corpo respeitando seu ritmo?',
    rationale: 'Movimento, alimentação, descanso e força se relacionam de formas individuais. O plano convida a organizar apoio para a rotina, sem prescrever exercício ou prometer mudanças corporais.',
  },
  8: {
    title: 'Gatilhos, hábitos e autoperdão', pillar: 'Hábitos, gatilhos e flexibilidade',
    question: 'Como retomar o cuidado depois de um dia difícil?',
    rationale: 'Hábitos são influenciados por contexto, tempo, emoções e ambiente. Observar gatilhos e experimentar alternativas pode ampliar autonomia, sem transformar deslizes em fracasso.',
  },
  9: {
    title: 'Imagem corporal, redes e apoio', pillar: 'Autoimagem, apoio e escolhas possíveis',
    question: 'Como cuidar da alimentação sem colocar o corpo em julgamento?',
    rationale: 'A relação com o corpo é atravessada por cultura, redes, história e apoio. As refeições desta semana valorizam prazer, presença e respeito, sem metas estéticas ou promessas de mudança corporal.',
  },
};

function readSaved(key, weekPlan = {}) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '{}');
    return migrateGuidedWeekState({
      ...value,
      completedDays: Array.isArray(value.completedDays) ? value.completedDays.filter(day => DAYS.includes(day)) : [],
    }, weekPlan);
  } catch {
    return { completedDays: [], checkedItems: {}, selections: getDefaultSelections(weekPlan), selectionVersion: 1 };
  }
}

export default function NutricaoGuiadaSemanal({ weekNumberOverride, onBack, backLabel } = {}) {
  const { week: weekParam } = useParams();
  const weekNumber = Number(weekNumberOverride ?? weekParam);
  const catalog=usePrivateCatalog(weekNumber>=1&&weekNumber<=9);
  if (weekNumber >= 10 && weekNumber <= 12) {
    return <Navigate to={`/nutricao-livre/${weekNumber}?view=planning`} replace />;
  }
  if(catalog.loading||catalog.error)return <CatalogStatus catalog={catalog}/>;
  return <GuidedWeek catalog={catalog.data} key={weekNumber} weekNumber={weekNumber} onBack={onBack} backLabel={backLabel} />;
}

function GuidedWeek({ weekNumber, onBack, backLabel, catalog }) {
  const ALL_RECIPES=catalog.recipes;
  const essential=useEssential();
  const navigate = useNavigate();
  const {profile:foodProfile,error:foodError,loading:foodLoading}=useIntegratedProfile();
  const restricted=hasRestrictions(foodProfile);
  const foodUnavailable=foodError||foodLoading;
  const weekInfo = SEMANA_FILTROS.find(item => item.week === weekNumber);
  const guidedWeek = useMemo(()=>catalog.plans[weekNumber]?{...GUIDED_WEEK_CONTENT[weekNumber],...catalog.plans[weekNumber]}:null,[catalog,weekNumber]);
  const userId = localStorage.getItem('menopausa_user_id') || 'guest';
  const storageKey = `reprograme:nutricao-guiada:v1:${userId}:semana-${weekNumber}`;
  const [activeTab, setActiveTab] = useState('plano');
  const [activeDay, setActiveDay] = useState(1);
  useEffect(()=>{if(essential){setActiveDay(1);setExpandedMeal(null);setRecipeModal(null);}},[essential]);
  const [saved, setSaved] = useState(() => readSaved(storageKey, guidedWeek?.plan));
  const [expandedMeal, setExpandedMeal] = useState(null);
  const [recipeModal, setRecipeModal] = useState(null);

  useEffect(() => setSaved(readSaved(storageKey, guidedWeek?.plan)), [storageKey, guidedWeek]);
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch (error) { console.warn('Não foi possível guardar o progresso nutricional.', error); }
  }, [saved, storageKey]);

  const weekRecipes = useMemo(() => ALL_RECIPES.filter(recipe => getRecipeWeeks(recipe).includes(weekInfo?.id)), [weekInfo,ALL_RECIPES]);
  const isGeneralPlan = weekRecipes.length === 0;
  const planRecipes = isGeneralPlan ? ALL_RECIPES.filter(r => catalog.basic_ids.includes(String(r.id))) : weekRecipes;
  const dailyRecipes = DAYS.map((_, index) => planRecipes[index % planRecipes.length]);
  const shoppingGroups = essential ? [] : guidedWeek?.shopping || null;
  const shoppingItems = useMemo(() => {
    if (shoppingGroups) return shoppingGroups.flatMap(group => group.itens.map(label => ({ key: `${group.id}:${label}`, label, category: group.titulo })));
    const unique = new Map();
    dailyRecipes.forEach(recipe => (recipe?.ingredients || []).forEach(item => {
      const label = String(item).trim();
      const key = label.toLocaleLowerCase('pt-BR');
      if (label && !unique.has(key)) unique.set(key, label);
    }));
    return [...unique.entries()].map(([key, label]) => ({ key, label }));
  }, [dailyRecipes, shoppingGroups]);
  const color = PHASE_COLORS[Math.floor((weekNumber - 1) / 3)] || PHASE_COLORS[0];
  const completeCount = essential?Number(saved.completedDays.includes(1)):saved.completedDays.length;
  const currentPlanDay = guidedWeek?.plan?.[activeDay];
  const recipesById = useMemo(() => new Map(ALL_RECIPES.filter(recipe=>recipeAllowed(essential,recipe.id,freeIds)).map(recipe => [String(recipe.id), {
    ...recipe,
    nome: recipe.nome || recipe.name || 'Receita',
    imagem: recipe.imagem || recipe.image || '',
    tempo: recipe.tempo || (recipe.prepTime ? `${recipe.prepTime} min` : 'Tempo variável'),
    porcoes: recipe.porcoes || recipe.servings || recipe.portions || '1–2',
  }])), [essential,ALL_RECIPES]);
  const calculatedShopping = useMemo(() => buildShoppingList({
    weekPlan: essential ? {1:guidedWeek?.plan?.[1]} : guidedWeek?.plan || {},
    selections: saved.selections,
    recipesById,
    baseItems: [],
  }), [guidedWeek, saved.selections, recipesById,essential]);
  const exportShoppingItems = [
    ...(guidedWeek ? calculatedShopping.escolhidos.map(item => ({
      name: `${item.nome}${item.quantidade ? ` · ${item.quantidade}` : ''}`,
      qty: null, unit: '', category: 'Ingredientes das receitas escolhidas', checked: !!saved.checkedItems[item.key]
    })) : []),
    ...shoppingItems.map(item => ({
      name: item.label, qty: null, unit: '', category: item.category || 'Ingredientes', checked: !!saved.checkedItems[item.key]
    }))
  ];
  const guidedIngredients = guidedWeek ? calculatedShopping.escolhidos.map(item => item.nome) : shoppingItems.map(item => item.label);
  const guidedSignature = JSON.stringify(guidedIngredients);
  React.useEffect(() => {
    if (essential || !Number.isInteger(weekNumber) || weekNumber < 1 || weekNumber > 12 || foodUnavailable) return;
    try { saveShoppingList(mergeSourceRecipes(readShoppingList(weekNumber), restricted?[]:[{ ingredients: guidedIngredients }], 'guiada'), weekNumber); } catch { /* armazenamento indisponível */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guidedSignature, weekNumber, foodUnavailable, restricted,essential]);
  const selectedMealRecipe = (mealKey, refeicao) => {
    const selectedId = saved.selections[`${activeDay}:${mealKey}`] || refeicao?.receitaId;
    return String(selectedId || '');
  };

  if (!weekInfo || !Number.isInteger(weekNumber) || weekNumber < 1 || weekNumber > 12) {
    return <main style={styles.shell}><h1>Semana não encontrada</h1><button style={styles.secondary} onClick={() => navigate('/fluxo-4d?section=home')}>Voltar à jornada</button></main>;
  }

  const returnTo4D = () => {
    if (onBack) { onBack(); return; }
    navigate(`/nutricao-livre/${weekNumber}?view=strategy`);
  };
  const selectDay = day => {
    if(essential&&day!==1)return;
    setActiveDay(day);
    setExpandedMeal(null);
    setRecipeModal(null);
  };
  const getMealRecipe = id => {
    const recipe = ALL_RECIPES.find(item => String(item.id) === resolveRecipeId(id));
    if (!recipe || !recipeAllowed(essential,recipe.id,freeIds)) return null;
    return {
      ...recipe,
      nome: recipe.nome || recipe.name || 'Receita',
      imagem: recipe.imagem || recipe.image || '',
      tempo: recipe.tempo || (recipe.prepTime ? `${recipe.prepTime} min` : 'Tempo variável'),
      porcoes: recipe.porcoes || recipe.servings || recipe.portions || '1–2',
    };
  };
  const toggleDay = day => setSaved(current => ({
    ...current,
    completedDays: current.completedDays.includes(day)
      ? current.completedDays.filter(value => value !== day)
      : [...current.completedDays, day].sort((a, b) => a - b),
  }));
  const toggleShoppingItem = key => setSaved(current => ({ ...current, checkedItems: { ...current.checkedItems, [key]: !current.checkedItems[key] } }));
  const selectRecipe = (mealKey, optionId) => setSaved(current => ({
    ...current,
    selections: { ...current.selections, [`${activeDay}:${mealKey}`]: String(optionId) },
  }));
  const selectedRecipe = dailyRecipes[activeDay - 1];

  return (
    <main style={{ ...styles.shell, '--week-color': color }}>
      {essential&&<PremiumNotice title="Experimente um dia completo">Explore as refeições e a lista de ingredientes deste dia. O planejamento semanal completo está no Premium.</PremiumNotice>}
      {restricted&&<aside style={styles.notice}><strong>Seu perfil alimentar está ativo.</strong><p>O plano original não é uma prescrição adaptada a alergias. Receitas e opções recebem alertas de revisão; a lista guiada não é acrescentada automaticamente ao seu planejamento.</p><button type="button" style={styles.secondary} onClick={()=>navigate(`/nutricao-livre/${weekNumber}?view=planning`)}>Abrir planejamento personalizado</button></aside>}
      {foodUnavailable&&<p style={styles.notice}>Não foi possível confirmar ainda seu perfil alimentar. Confira os ingredientes antes de usar as sugestões.</p>}
      <button type="button" style={styles.back} onClick={returnTo4D}><ChevronLeft size={18} /> {backLabel || 'Voltar à escolha da alimentação'}</button>
      <header style={styles.header}>
        <p style={{ ...styles.kicker, color }}>Fase {Math.floor((weekNumber - 1) / 3) + 1} · {PHASE_INFO[Math.floor((weekNumber - 1) / 3) + 1]?.name || weekInfo.phase}</p>
        <h1 style={styles.title}>Nutrição Guiada</h1>
        <p style={styles.subtitle}>Semana {weekNumber} · {guidedWeek?.title || weekInfo.name}</p>
        {guidedWeek ? <div style={styles.educationCard}>
          <p style={styles.phaseQuote}>{PHASE_INFO[Math.floor((weekNumber - 1) / 3) + 1]?.quote}</p>
          <p style={styles.whyTitle}><Lightbulb size={17} /> {guidedWeek.question}</p>
          <p style={styles.body}>{guidedWeek.rationale}</p>
          <p style={styles.pillar}><strong>Pilar desta semana: {guidedWeek.pillar}.</strong> {PHASE_INFO[Math.floor((weekNumber - 1) / 3) + 1]?.pillar}</p>
          <p style={styles.progressIntro}>{essential?`${completeCount}/1 dia de experiência`:`${completeCount}/7 dias · ${completeCount === 7 ? 1 : 0} ciclo(s) completado(s)`}</p>
        </div> : <div style={styles.summary}>Um plano semanal de receitas para explorar ao seu ritmo. As sugestões não substituem orientação individual nem definem porções.</div>}
      </header>

      <nav style={styles.tabs} aria-label="Secções do plano nutricional">
        {[
          { id: 'plano', label: essential?'Plano de 1 dia':'Plano Semanal', icon: Calendar },
          { id: 'compras', label: 'Lista de Compras', icon: ShoppingCart },
        ].map(tab => {
          const Icon = tab.icon;
          return <button key={tab.id} type="button" aria-current={activeTab === tab.id ? 'page' : undefined} style={{ ...styles.tab, ...(activeTab === tab.id ? styles.tabActive : {}) }} onClick={() => setActiveTab(tab.id)}><Icon size={17} />{tab.label}</button>;
        })}
      </nav>

      {activeTab === 'plano' && guidedWeek && <section style={styles.panel}>
        <h2 style={styles.sectionTitle}>Plano Semanal</h2>
        <p style={styles.body}>Escolha um dia. As sugestões podem ser adaptadas à sua rotina, preferências e tolerância.</p>
        <div style={styles.days} aria-label="Dias do plano semanal">
          {DAYS.filter(day=>!essential||day===1).map(day => <button key={day} type="button" aria-pressed={activeDay === day} style={{ ...styles.day, ...(activeDay === day ? styles.dayActive : {}), ...(saved.completedDays.includes(day) ? styles.dayDone : {}) }} onClick={() => selectDay(day)}>
            {saved.completedDays.includes(day) && <Check size={12} />}<span>DIA</span><strong>{day}</strong>
          </button>)}
        </div>
        <article style={styles.recipeCard}>
          <p style={{ ...styles.kicker, color }}>DIA {activeDay} · SUGESTÃO DO DIA</p>
          <h3 style={styles.recipeTitle}>{currentPlanDay?.titulo}</h3>
          <p style={styles.body}>{currentPlanDay?.foco}</p>
        </article>
        {MEAL_KEYS.map(mealKey => {
          const refeicao = currentPlanDay?.refeicoes?.[mealKey];
          return refeicao ? <MealCard
            key={`${activeDay}-${mealKey}`}
            mealKey={mealKey}
            refeicao={refeicao}
            isExpanded={expandedMeal === mealKey}
            onToggle={() => setExpandedMeal(current => current === mealKey ? null : mealKey)}
            onSelectRecipe={setRecipeModal}
            getReceita={getMealRecipe}
            selectedOptionId={selectedMealRecipe(mealKey, refeicao)}
            onSelectOption={optionId => selectRecipe(mealKey, optionId)}
            foodProfile={foodProfile} foodUnavailable={foodUnavailable}
          /> : null;
        })}
        <button type="button" style={{ ...styles.primary, background: color }} onClick={() => toggleDay(activeDay)}>
          {saved.completedDays.includes(activeDay) ? <><Check size={18} /> Dia {activeDay} concluído · anular</> : <>Marcar Dia {activeDay} como concluído</>}
        </button>
      </section>}

      {activeTab === 'plano' && !guidedWeek && <section style={styles.panel}>
        <h2 style={styles.sectionTitle}>Escolha o dia</h2>
        <div style={styles.days} aria-label="Dias do plano semanal">
          {DAYS.filter(day=>!essential||day===1).map(day => <button key={day} type="button" aria-pressed={activeDay === day} style={{ ...styles.day, ...(activeDay === day ? styles.dayActive : {}), ...(saved.completedDays.includes(day) ? styles.dayDone : {}) }} onClick={() => setActiveDay(day)}>
            {saved.completedDays.includes(day) && <Check size={12} />}<span>DIA</span><strong>{day}</strong>
          </button>)}
        </div>
        <article style={styles.recipeCard}>
          <p style={{ ...styles.kicker, color }}>DIA {activeDay} · SUGESTÃO DO DIA</p>
          {selectedRecipe && <RecipeImage src={selectedRecipe.image} alt="" style={styles.image} />}
          <h3 style={styles.recipeTitle}>{selectedRecipe?.name || 'Escolha uma receita que se adeque à sua rotina'}</h3>
          {isGeneralPlan && <p style={styles.notice}>Esta semana não tem receitas associadas a um tema alimentar específico. Apresentamos sugestões funcionais gerais para apoiar a sua escolha.</p>}
          {selectedRecipe?.description && <p style={styles.body}>{selectedRecipe.description}</p>}
          {restricted&&<p style={styles.notice}>{restrictionMessage(selectedRecipe,foodProfile)}</p>}{selectedRecipe&&!foodUnavailable&&suggestible(selectedRecipe,foodProfile)&&<AddToShoppingList weekNumber={weekNumber} recipe={selectedRecipe} />}
          {!!selectedRecipe?.ingredients?.length && <details style={styles.details}><summary>Ingredientes</summary><ul>{selectedRecipe.ingredients.map((ingredient, index) => <li key={`${index}-${ingredient}`}>{ingredient}</li>)}</ul></details>}
          {!!selectedRecipe?.instructions?.length && <details style={styles.details}><summary>Modo de preparação</summary><ol>{selectedRecipe.instructions.map((step, index) => <li key={`${index}-${step}`}>{step}</li>)}</ol></details>}
        </article>
        <button type="button" style={{ ...styles.primary, background: color }} onClick={() => toggleDay(activeDay)}>
          {saved.completedDays.includes(activeDay) ? <><Check size={18} /> Dia {activeDay} concluído · anular</> : <>Marcar Dia {activeDay} como concluído</>}
        </button>
      </section>}

      {activeTab === 'compras' && <section style={styles.panel}>
        <h2 style={styles.sectionTitle}>Lista de Compras</h2>
        <p style={styles.body}>{guidedWeek ? essential?'Lista dos ingredientes cadastrados das receitas escolhidas no primeiro dia. Confira as alternativas sem ingredientes cadastrados.':`Lista calculada a partir das receitas escolhidas na Semana ${weekNumber}. Assinale o que já tem e adapte as quantidades à sua rotina.` : `Lista reunida a partir das receitas sugeridas para os sete dias da Semana ${weekNumber}. Assinale os ingredientes que já tem.`}</p>
        {restricted||foodUnavailable?<p style={styles.notice}>A lista original é apenas para consulta e precisa de revisão. Use o planejamento livre para montar sua lista considerando o perfil alimentar.</p>:<ShoppingExportActions items={exportShoppingItems} weekNumber={weekNumber} />}
        {guidedWeek && calculatedShopping.escolhidos.length > 0 && <section style={styles.shoppingGroup}>
          <h3 style={styles.shoppingHeading}>Ingredientes das receitas escolhidas</h3>
          <ul style={styles.shoppingList}>{calculatedShopping.escolhidos.map(item => <li key={item.key} style={styles.shoppingItem}>
            <label style={{ ...styles.checkLabel, textDecoration: saved.checkedItems[item.key] ? 'line-through' : 'none', opacity: saved.checkedItems[item.key] ? 0.65 : 1 }}><input type="checkbox" checked={!!saved.checkedItems[item.key]} onChange={() => toggleShoppingItem(item.key)} />{item.nome}{item.quantidade ? ` · ${item.quantidade}` : ''}</label>
          </li>)}</ul>
        </section>}
        {guidedWeek && calculatedShopping.pendentes.length > 0 && <p style={styles.notice}>Algumas opções escolhidas ainda não têm ingredientes cadastrados: {calculatedShopping.pendentes.map(item => item.nome).join(', ')}.</p>}
        {isGeneralPlan && !guidedWeek && <p style={styles.notice}>Esta semana usa sugestões funcionais gerais, porque não há receitas ligadas directamente ao tema da semana.</p>}
        {guidedWeek ? <div style={styles.shoppingGroups}><p style={styles.body}>{essential?'Ingredientes do dia selecionado':'Itens de apoio da semana'}</p>{shoppingGroups.map(group => <section key={group.id} style={styles.shoppingGroup}>
          <h3 style={styles.shoppingHeading}><span aria-hidden="true">{group.emoji}</span> {group.titulo}</h3>
          <ul style={styles.shoppingList}>{group.itens.map(label => {
            const key = `${group.id}:${label}`;
            return <li key={key} style={styles.shoppingItem}>
              <label style={{ ...styles.checkLabel, textDecoration: saved.checkedItems[key] ? 'line-through' : 'none', opacity: saved.checkedItems[key] ? 0.65 : 1 }}><input type="checkbox" checked={!!saved.checkedItems[key]} onChange={() => toggleShoppingItem(key)} />{label}</label>
            </li>;
          })}</ul>
        </section>)}</div> : shoppingItems.length ? <ul style={styles.shoppingList}>{shoppingItems.map(item => <li key={item.key} style={styles.shoppingItem}>
          <label style={{ ...styles.checkLabel, textDecoration: saved.checkedItems[item.key] ? 'line-through' : 'none', opacity: saved.checkedItems[item.key] ? 0.65 : 1 }}><input type="checkbox" checked={!!saved.checkedItems[item.key]} onChange={() => toggleShoppingItem(item.key)} />{item.label}</label>
        </li>)}</ul> : <p>Não há ingredientes para apresentar nesta semana.</p>}
      </section>}

      {recipeModal && <div role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setRecipeModal(null); }} style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(27,18,31,.58)', display: 'grid', placeItems: 'center', padding: 16 }}>
        <section role="dialog" aria-modal="true" aria-labelledby="guided-recipe-title" style={{ width: 'min(100%, 620px)', maxHeight: '90vh', overflowY: 'auto', borderRadius: 18, background: 'var(--rp-surface)', padding: 20, boxShadow: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <h2 id="guided-recipe-title" style={{ ...styles.sectionTitle, margin: 0 }}>{recipeModal.nome}</h2>
            <button type="button" aria-label="Fechar receita" onClick={() => setRecipeModal(null)} style={{ ...styles.secondary, padding: 8, minHeight: 40 }}><X size={18} /></button>
          </div>
          {<RecipeImage src={recipeModal.image} alt="" style={styles.image} />}
            {(recipeModal.additionalImages || []).map(src => <RecipeImage key={src} src={src} alt={recipeModal.name} style={{width: "100%", maxHeight: "240px", objectFit: "contain"}} />)}
          {recipeModal.description && <p style={styles.body}>{recipeModal.description}</p>}
          {restricted&&<p style={styles.notice}>{restrictionMessage(recipeModal,foodProfile)}</p>}
          {!foodUnavailable&&suggestible(recipeModal,foodProfile)&&<AddToShoppingList weekNumber={weekNumber} recipe={recipeModal} />}
          {!!recipeModal.ingredients?.length && <div><h3 style={styles.shoppingHeading}>Ingredientes</h3><ul>{recipeModal.ingredients.map((ingredient, index) => <li key={`${index}-${ingredient}`}>{ingredient}</li>)}</ul></div>}
          {!!recipeModal.instructions?.length && <div><h3 style={styles.shoppingHeading}>Modo de preparação</h3><ol>{recipeModal.instructions.map((step, index) => <li key={`${index}-${step}`}>{step}</li>)}</ol></div>}
          {!recipeModal.ingredients?.length && !recipeModal.instructions?.length && <p style={styles.notice}>A receita completa não está disponível no catálogo actual; a sugestão e as alternativas continuam visíveis no plano.</p>}
        </section>
      </div>}
      <p style={styles.footer}>O progresso e os itens da lista ficam guardados neste dispositivo, por semana.</p>
    </main>
  );
}

const styles = {
  shell: { maxWidth: 900, margin: '0 auto', padding: '24px 18px 56px', color: 'var(--rp-ink)', fontFamily: 'Inter, system-ui, sans-serif' },
  back: { display: 'inline-flex', alignItems: 'center', gap: 5, border: 0, background: 'transparent', color: '#6B6280', padding: '8px 0', cursor: 'pointer', fontSize: 14 },
  header: { padding: '20px 0 18px' }, kicker: { textTransform: 'uppercase', letterSpacing: '.08em', fontSize: 12, fontWeight: 750, margin: '0 0 7px' },
  title: { font: '500 clamp(2.1rem, 7vw, 3.2rem)/1.05 var(--rp-font-heading)', color: 'var(--rp-plum)', margin: '0 0 7px' }, subtitle: { color: 'var(--rp-muted)', fontSize: 16, margin: '0 0 13px' },
  summary: { background: 'var(--rp-t1)', color: 'var(--rp-muted)', borderRadius: 12, padding: '12px 14px', lineHeight: 1.55, fontSize: 14 },
  educationCard: { background: 'var(--rp-t1)', borderLeft: '4px solid #6F3AA0', color: 'var(--rp-muted)', borderRadius: 12, padding: '14px 16px', lineHeight: 1.55 },
  phaseQuote: { color: 'var(--rp-plum)', fontFamily: 'var(--rp-font-heading)', fontSize: 16, margin: '0 0 12px' },
  whyTitle: { display: 'flex', alignItems: 'center', gap: 7, color: 'var(--rp-plum)', fontWeight: 750, margin: '0 0 6px' },
  pillar: { margin: '10px 0 0', color: 'var(--rp-muted)', fontSize: 14, lineHeight: 1.55 },
  progressIntro: { margin: '10px 0 0', color: 'var(--rp-plum)', fontWeight: 750, fontSize: 13 },
  tabs: { display: 'flex', gap: 8, overflowX: 'auto', padding: '4px 0 13px' }, tab: { display: 'inline-flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap', border: '1px solid #DED4ED', borderRadius: 999, background: 'var(--rp-surface)', color: '#4B356D', padding: '10px 14px', cursor: 'pointer', fontWeight: 650 }, tabActive: { background: 'var(--rp-plum)', border: '1px solid #5C3B87', color: 'var(--rp-on)' },
  panel: { background: 'var(--rp-surface)', border: '1px solid #E9E2F2', borderRadius: 18, padding: 'clamp(16px, 4vw, 26px)', boxShadow: 'none' }, sectionTitle: { font: '500 1.6rem/1.2 var(--rp-font-heading)', margin: '0 0 15px', color: 'var(--rp-plum)' },
  days: { display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 7, marginBottom: 18 }, day: { position: 'relative', minWidth: 0, minHeight: 66, border: '1px solid #DED4ED', borderRadius: 12, background: '#FBFAFD', color: '#514655', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 1, cursor: 'pointer' }, dayActive: { background: 'var(--rp-plum)', color: 'var(--rp-on)', border: '1px solid #5C3B87' }, dayDone: { boxShadow: 'none' },
  recipeCard: { border: '1px solid #E9E2F2', borderRadius: 14, padding: 16, marginBottom: 14, background: 'var(--rp-surface)' }, image: { display: 'block', width: '100%', maxHeight: 250, objectFit: 'cover', borderRadius: 11, margin: '12px 0' }, recipeTitle: { color: 'var(--rp-plum)', font: '600 1.25rem/1.25 Inter, system-ui, sans-serif', margin: '8px 0' }, body: { color: 'var(--rp-muted)', lineHeight: 1.6, fontSize: 14 }, details: { borderTop: '1px solid #E9E2F2', padding: '12px 0', color: '#4B356D' },
  notice: { background: '#F3EDF9', color: 'var(--rp-plum)', padding: 12, borderRadius: 10, fontSize: 13, lineHeight: 1.5 }, primary: { width: '100%', minHeight: 46, border: 0, borderRadius: 12, padding: 12, color: 'var(--rp-on)', fontWeight: 700, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, cursor: 'pointer' },
  shoppingList: { listStyle: 'none', padding: 0, margin: '8px 0 0' }, shoppingItem: { borderBottom: '1px solid #E9E2F2', padding: '10px 2px' }, checkLabel: { display: 'flex', alignItems: 'center', gap: 10, color: 'var(--rp-ink)', cursor: 'pointer', lineHeight: 1.4 },
  shoppingGroups: { display: 'grid', gap: 12, marginTop: 14 }, shoppingGroup: { background: '#FBFAFD', border: '1px solid #E9E2F2', borderRadius: 12, padding: '12px 14px' }, shoppingHeading: { color: 'var(--rp-plum)', font: '650 1rem/1.3 Inter, system-ui, sans-serif', margin: '0 0 8px' },
  progressCard: { background: '#f7f4f7', borderRadius: 14, padding: 18, marginBottom: 18 }, progressNumber: { display: 'block', fontSize: 28, color: 'var(--rp-plum)', margin: '8px 0' }, progressTrack: { height: 10, borderRadius: 20, overflow: 'hidden', background: '#e4dce6' }, progressDays: { display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 8 }, progressDay: { border: '1px solid #DED4ED', borderRadius: 12, background: 'var(--rp-surface)', color: '#514655', minHeight: 72, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 2, cursor: 'pointer' }, footer: { textAlign: 'center', color: '#817785', fontSize: 12, marginTop: 16 }, secondary: { border: '1px solid #D9CDEA', borderRadius: 10, padding: '10px 14px', background: 'var(--rp-surface)', cursor: 'pointer' },
};
