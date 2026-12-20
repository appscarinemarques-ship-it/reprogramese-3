import {PremiumNotice} from '@/components/FreemiumOffer';
import {dayAllowed,recipeAllowed} from '@/utils/freemium.mjs';
import {hasRestrictions,suggestible,restrictionMessage} from '@/utils/foodRestrictions.mjs';
import {BehaviorLinks} from '@/components/BehaviorTools';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, Coffee, Sun, Apple, Moon, Heart, X } from 'lucide-react';
import RecipeImage from '@/components/RecipeImage';
import recipeImages from '@/data/RecipeImages.json';
import { readShoppingList, saveShoppingList, ShoppingExportActions } from '@/components/ShoppingList';
import ReceitaMetodo4R from '@/components/ReceitaMetodo4R';
import { SEMANA_FILTROS, getRecipeWeeks } from '@/data/ReceitaSemanas';
import { getNutritionUserScope } from '@/utils/nutricaoMode';
import { readNutritionScopedJson, writeNutritionScopedJson } from '@/utils/nutritionScopedStorage';
import { nutritionValue } from '@/utils/recipeCatalog';
import './MeuPlanejamento.css';

export const DAYS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const MEALS = [['Café da manhã', 'breakfast', Coffee], ['Almoço', 'lunch', Sun], ['Lanche', 'snack', Apple], ['Jantar', 'dinner', Moon]];
const TOPICS = ['Sono e ritmo', 'Intestino e variedade alimentar', 'Estresse e regulação do corpo', 'Glicemia e energia', 'Saciedade e fome emocional', 'Água, bebidas e doces', 'Músculo e movimento', 'Gatilhos, hábitos e autoperdão', 'Imagem corporal, redes e apoio', 'Comer fora e imprevistos', 'Persistência e retomada', 'Autonomia e identidade'];
const METRICS = [['Energia', 'calories', 'kcal'], ['Proteínas', 'protein', 'g'], ['Carboidratos', 'carbs', 'g'], ['Gorduras', 'fat', 'g']];
export const todayIndex = () => (new Date().getDay() + 6) % 7;
const fullKey = (day, slot) => (day === 0 ? slot : `${day}:${slot}`);
const metaKey = (kind, week) => `reprograme:planejamento-${kind}:${week}`;

export function readPlanningPortions(week) {
  const value = readNutritionScopedJson(metaKey('porcoes', week), {}, getNutritionUserScope());
  return value && typeof value === 'object' ? value : {};
}

export function resetPlanningPortions(week, keys) {
  const next = { ...readPlanningPortions(week) };
  keys.forEach(key => { delete next[key]; });
  writeNutritionScopedJson(metaKey('porcoes', week), next, getNutritionUserScope());
}

function useWeekMeta(kind, week) {
  const [value, setValue] = useState(() => readNutritionScopedJson(metaKey(kind, week), {}, getNutritionUserScope()) || {});
  useEffect(() => { setValue(readNutritionScopedJson(metaKey(kind, week), {}, getNutritionUserScope()) || {}); }, [kind, week]);
  const update = (key, v) => setValue(current => {
    const next = { ...current, [key]: v };
    writeNutritionScopedJson(metaKey(kind, week), next, getNutritionUserScope());
    return next;
  });
  return [value, update];
}

function useShoppingItems(week) {
  const [items, setItems] = useState(() => readShoppingList(week));
  useEffect(() => {
    const refresh = () => setItems(readShoppingList(week));
    refresh();
    window.addEventListener('shopping-list-v7', refresh);
    return () => window.removeEventListener('shopping-list-v7', refresh);
  }, [week]);
  return items;
}

export default function MeuPlanejamento({ weekNumber, plannedMeals, planningDay, onDayChange, onChange, recipeById, favoriteIds, weekRecipes, onWeekChange, onBack, backLabel, onRegisterMeal, onOpenHistory, onFillWeek, onPortionsChanged, pendingRecipe, onClearPending, foodProfile, foodUnavailable=false, essential=false, freeRecipeIds=[] }) {
  const [times, setTime] = useWeekMeta('horarios', weekNumber);
  const [portions, setPortion] = useWeekMeta('porcoes', weekNumber);
  const [picker, setPicker] = useState(null);
  const [status, setStatus] = useState('');
  const [logged, setLogged] = useState(false);
  const today = todayIndex();
  const readOnly=!dayAllowed(essential,planningDay);
  const dayLabel = essential&&planningDay===0 ? 'Meu dia' : DAYS[planningDay] + (planningDay < 5 ? '-feira' : '');
  const slotValue = slot => plannedMeals[fullKey(planningDay, slot)] || '';
  const filledCount = MEALS.filter(([, slot]) => String(slotValue(slot)).trim()).length;

  const dayRecipes = MEALS.map(([, slot]) => ({ recipe: recipeById.get(String(slotValue(slot))), qty: portions[fullKey(planningDay, slot)] || 1 })).filter(x => x.recipe);

  const choose = (slot, value, qty = 1) => {
    if(readOnly) return false;
    const recipe=recipeById.get(String(value));
    if(recipe&&!recipeAllowed(essential,recipe.id,freeRecipeIds)){setStatus("Receita Premium. Escolha uma das receitas gratuitas.");return false;}
    if(recipe&&(foodUnavailable||!suggestible(recipe,foodProfile))){setStatus("Revise a receita antes de planejar.");return false;}
    onChange(slot, value);
    setPortion(fullKey(planningDay, slot), qty);
    onPortionsChanged?.();
    return true;
  };

  return <main className="mp-page" data-testid="meu-planejamento">
    <button type="button" className="mp-back" onClick={onBack}><ChevronLeft size={18} /> {backLabel || 'Voltar à Nutrição Estratégica'}</button>
    <div className="mp-heading">
      <div>
        <p className="mp-k">Nutrição Estratégica</p>
        <h1>Meu planejamento</h1>
        <p className="mp-mut" data-testid="mp-topic">Semana {weekNumber} · {TOPICS[weekNumber - 1]}</p>
      </div>
      <select className="mp-week" aria-label="Selecionar semana" value={weekNumber} onChange={e => onWeekChange(Number(e.target.value))} data-testid="mp-week-select">
        {TOPICS.map((_, i) => <option key={i} value={i + 1}>Semana {i + 1}</option>)}
      </select>
    </div>

    <nav className="mp-days" aria-label="Dia do planejamento">
      {DAYS.map((day, i) => <button type="button" key={day} aria-label={day} aria-pressed={planningDay === i} className={planningDay === i ? 'is-on' : ''} onClick={() => { onDayChange(i); setStatus(''); }} data-testid={`mp-day-${i}`}>
        {essential&&i===0?'Meu dia':day.slice(0, 3)}{!essential&&i === today && <small>Hoje</small>}
      </button>)}
    </nav>

    {essential&&<p className="mp-side-note">Seu planejamento gratuito inclui um dia reutilizável (Meu dia). Outros dias permanecem disponíveis para consulta de registros anteriores, sem novas edições.</p>}
    {readOnly&&<PremiumNotice title="Planejamento semanal">Suas escolhas anteriores permanecem guardadas. O plano Premium permite editar todos os dias.</PremiumNotice>}
    {pendingRecipe && !readOnly && <div className="mp-card mp-pending" role="region" aria-label="Adicionar favorita" data-testid="mp-pending">
      <p><strong>{pendingRecipe.name}</strong> · em qual refeição de {dayLabel.toLowerCase()}?</p>
      <div className="mp-controls">{MEALS.map(([label, slot]) => <button type="button" key={slot} className="mp-pick" data-testid={`mp-pending-${slot}`} onClick={() => { if(choose(slot, String(pendingRecipe.id))){onClearPending?.();setStatus(`${pendingRecipe.name} adicionada ao ${label.toLowerCase()}.`);} }}>{label}</button>)}<button type="button" className="mp-mini" onClick={onClearPending}>Cancelar</button></div>
    </div>}

    {hasRestrictions(foodProfile)&&<p className="mp-side-note">Perfil alimentar ativo. Escolhas anteriores foram preservadas, mas ingredientes sinalizados deixam de entrar automaticamente na lista. Confira também itens manuais e rótulos.</p>}
    {foodUnavailable&&<p role="status">Perfil alimentar ainda não confirmado. Consulte ingredientes antes de escolher novas receitas.</p>}
    <div className="mp-grid">
      <section className="mp-card">
        <div className="mp-between">
          <div><p className="mp-k">Refeições do dia</p><h2 data-testid="mp-day-title">{dayLabel}</h2></div>
          <small data-testid="mp-counter">{filledCount} de 4 planejadas</small>
        </div>
        <div className="mp-slots">{MEALS.map(([label, slot, Icon]) => {
          const value = String(slotValue(slot));
          const recipe = recipeById.get(value);
          const qty = portions[fullKey(planningDay, slot)] || 1;
          const filled = Boolean(value.trim());
          return <div className="mp-slot" key={slot} data-testid={`mp-slot-${slot}`}>
            <span className="mp-glyph" aria-hidden="true"><Icon size={18} /></span>
            <div className="mp-body">
              <h3>{label}</h3>
              {filled && <p>{recipe ? `${recipe.name} · ${qty} ${qty === 1 ? 'porção' : 'porções'}` : value}</p>}
              {filled&&hasRestrictions(foodProfile)&&<p className="mp-side-note">{recipe?restrictionMessage(recipe,foodProfile):"Escolha escrita: confira os ingredientes e suas restrições manualmente."}</p>}
              {recipe && recipeAllowed(essential,recipe.id,freeRecipeIds) && <PlannedRecipeDetails key={`${weekNumber}:${planningDay}:${slot}:${recipe.id}`} recipe={recipe} weekNumber={weekNumber} qty={qty} />}
              <div className="mp-controls">
                <button type="button" className="mp-pick" data-testid={`mp-pick-${slot}`} disabled={readOnly} onClick={() => setPicker({ slot, label, tab: favoriteIds.length ? 0 : 1, qty, note: recipe ? '' : value })}>{filled ? 'Trocar' : '+ Escolher receita'}</button>
                {filled && <button type="button" className="mp-mini" data-testid={`mp-remove-${slot}`} disabled={readOnly} onClick={() => { choose(slot, ''); setStatus('Refeição removida. Lista atualizada.'); }}>Remover</button>}
                {filled && <button type="button" className="mp-mini" data-testid={`mp-log-${slot}`} onClick={() => { try { onRegisterMeal(recipe || { name: value }, slot); setLogged(true); setStatus(`${label} registrado no NutriScan.`); } catch { setStatus('Não foi possível registrar a refeição. Tente novamente.'); } }}>Registrar como comi</button>}
              </div>
            </div>
            <label className="mp-time">Horário<input type="time" aria-label={`Horário de ${label}`} value={times[fullKey(planningDay, slot)] || ''} disabled={readOnly} onChange={e => { setTime(fullKey(planningDay, slot), e.target.value); setStatus('Horário salvo.'); }} /></label>
          </div>;
        })}</div>
      </section>

      <aside className="mp-aside">
        <BehaviorLinks place="nutrition"/>
        <ShoppingCard weekNumber={weekNumber} />
        {dayRecipes.length > 0 && <details className="mp-card" data-testid="mp-nutrition">
          <summary><span><strong>Resumo nutricional do dia</strong><small>Estimativa das receitas planejadas</small></span></summary>
          <div className="mp-inner">
            {METRICS.map(([name, key, unit]) => <div className="mp-metric" key={key}><span>{name}</span><b>{Math.round(dayRecipes.reduce((sum, { recipe, qty }) => sum + (nutritionValue(recipe.nutrition?.[key]) || 0) * qty, 0)).toLocaleString('pt-BR')} {unit}</b></div>)}
            <small>Somente as receitas deste dia com estimativa. Escolhas escritas ficam fora da soma.</small>
          </div>
        </details>}
        <p className="mp-side-note">Os ingredientes entram na lista assim que você escolhe uma receita.</p>
        {onFillWeek && <button type="button" className="mp-secondary" onClick={() => { onFillWeek(); MEALS.forEach(([, slot]) => setPortion(fullKey(planningDay, slot), 1)); onPortionsChanged?.(); setStatus('Escolha da semana aplicada. Lista atualizada.'); }} data-testid="mp-fill-week">Usar a escolha da semana</button>}
        <p className="mp-live" role="status" aria-live="polite" data-testid="mp-status">{status}</p>
        {logged && <button type="button" className="mp-mini" onClick={onOpenHistory}>Ver no NutriScan</button>}
      </aside>
    </div>

    {picker && !readOnly && <RecipePicker essential={essential} freeRecipeIds={freeRecipeIds} picker={picker} setPicker={setPicker} dayLabel={`${DAYS[planningDay]} · Semana ${weekNumber}`} favoriteIds={favoriteIds} weekRecipes={weekRecipes} recipeById={recipeById} foodProfile={foodProfile} foodUnavailable={foodUnavailable}
      onPick={(recipe, qty) => { if(choose(picker.slot, String(recipe.id), qty)){setPicker(null);setStatus('Receita planejada. Lista de compras atualizada.');} }}
      onNote={note => { choose(picker.slot, note); setPicker(null); setStatus('Escolha salva.'); }} />}
  </main>;
}

function PlannedRecipeDetails({ recipe, weekNumber, qty }) {
  const week = SEMANA_FILTROS.find(w => w.week === weekNumber);
  const context = week && getRecipeWeeks(recipe).includes(week.id) ? week.id : undefined;
  const servings = Number(recipe.servings);
  return <details className="mp-recipe-details" data-testid="mp-recipe-details">
    <summary><strong>Ver receita completa</strong></summary>
    <div className="mp-recipe-detail-content">
      <RecipeImage src={recipeImages[String(recipe.id)] || recipe.image} alt={recipe.name} style={{ width: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 10 }} />
      {recipe.description && <p>{recipe.description}</p>}
      <p className="mp-recipe-meta">{[recipe.prepTime > 0 ? `${recipe.prepTime} min` : null, recipe.difficulty, servings > 0 ? `Rendimento da ficha: ${servings} ${servings === 1 ? 'porção' : 'porções'}` : null].filter(Boolean).join(' · ')}</p>
      <p>Semana {weekNumber} · {week?.name}</p>
      {Array.isArray(recipe.ingredients) && recipe.ingredients.length > 0 && <section><h4>Ingredientes</h4><small>Quantidades da receita original. Planejado: {qty} {qty === 1 ? 'porção' : 'porções'}.</small><ul>{recipe.ingredients.map((ingredient, i) => <li key={i}>{ingredient}</li>)}</ul></section>}
      {Array.isArray(recipe.instructions) && recipe.instructions.length > 0 && <section><h4>Modo de preparo</h4><ol>{recipe.instructions.map((step, i) => <li key={i}>{step}</li>)}</ol></section>}
      {!recipe.ingredients?.length && !recipe.instructions?.length && <p>Ingredientes e preparo ainda não disponíveis nesta ficha.</p>}
      {METRICS.some(([, key]) => nutritionValue(recipe.nutrition?.[key]) !== null) && <section><h4>Informações nutricionais</h4><small>Estimativas da ficha por porção.</small><div className="mp-recipe-nutrients">{METRICS.filter(([,key]) => nutritionValue(recipe.nutrition?.[key]) !== null).map(([name,key,unit]) => <div key={key}><b>{nutritionValue(recipe.nutrition[key])} {unit}</b><small>{name}</small></div>)}</div></section>}
      <ReceitaMetodo4R receita={recipe} semanaId={context} />
    </div>
  </details>;
}

function ShoppingCard({ weekNumber }) {
  const items = useShoppingItems(weekNumber);
  const [manual, setManual] = useState('');
  const checked = items.filter(i => i.checked).length;
  const toggle = item => saveShoppingList(items.map(c => c.key === item.key && (c.source || 'manual') === (item.source || 'manual') ? { ...c, checked: !c.checked } : c), weekNumber);
  const addManual = e => {
    e.preventDefault();
    const name = manual.trim();
    if (!name) return;
    saveShoppingList([...items, { key: `manual-${Date.now()}`, name, qty: null, unit: '', category: 'Outros', source: 'manual', checked: false }], weekNumber);
    setManual('');
  };
  return <details className="mp-card mp-green" data-testid="mp-shopping">
    <summary><span><strong>Lista de compras · Semana {weekNumber}</strong><small data-testid="mp-shopping-count">{items.length ? `${items.length - checked} pendentes · ${checked} de ${items.length} marcados` : 'Nenhum item por enquanto'}</small></span></summary>
    <div className="mp-inner">
      {items.length ? [...items].sort((a,b) => Number(a.checked) - Number(b.checked) || String(a.category).localeCompare(String(b.category), 'pt-BR')).map(item => <label className="mp-item" key={`${item.source || 'manual'}:${item.key}`}>
        <input type="checkbox" checked={item.checked} onChange={() => toggle(item)} />
        <span>{item.name}{item.qty === null ? (item.source === 'manual' ? ' · manual' : '') : ` · ${Number(item.qty.toFixed(3)).toLocaleString('pt-BR')} ${item.unit === 'unidade' ? 'un.' : item.unit}`}</span>
      </label>) : <p className="mp-desc">Escolha uma receita para começar sua lista.</p>}
      <form className="mp-entry" onSubmit={addManual}><input aria-label="Item de compra manual" placeholder="Acrescentar um item" maxLength={80} value={manual} onChange={e => setManual(e.target.value)} required data-testid="mp-manual-input" /><button type="submit" aria-label="Adicionar item" data-testid="mp-manual-add">+</button></form>
      <ShoppingExportActions items={items} weekNumber={weekNumber} />
      <button type="button" className="mp-mini" onClick={() => window.dispatchEvent(new CustomEvent('reprograme:open-shopping-list', { detail: { weekNumber } }))}>Editar lista completa</button>
    </div>
  </details>;
}

function RecipePicker({ picker, setPicker, dayLabel, favoriteIds, weekRecipes, recipeById, onPick, onNote, foodProfile, foodUnavailable, essential=false, freeRecipeIds=[] }) {
  const dialogRef = useRef(null);
  const [favs, setFavs] = useState(favoriteIds);
  useEffect(() => { const d = dialogRef.current; if (d && !d.open) d.showModal?.(); }, []);
  const close = () => { dialogRef.current?.close?.(); setPicker(null); };
  const setTab = tab => setPicker(p => ({ ...p, tab }));
  const favRecipes = useMemo(() => favs.map(id => recipeById.get(String(id))).filter(Boolean), [favs, recipeById]);
  const list = (foodUnavailable?[]:(picker.tab === 0 ? favRecipes : weekRecipes)).filter(recipe=>recipeAllowed(essential,recipe.id,freeRecipeIds)&&suggestible(recipe,foodProfile));
  const toggleFav = id => {
    const next = favs.includes(id) ? favs.filter(f => f !== id) : [...favs, id];
    setFavs(next);
    writeNutritionScopedJson('receitas_favoritas', next, getNutritionUserScope());
    window.dispatchEvent(new CustomEvent('reprograme:favorites-changed'));
  };
  return <dialog ref={dialogRef} className="mp-dialog" aria-labelledby="mp-dialog-title" onCancel={e => { e.preventDefault(); close(); }} data-testid="mp-picker">
    <div className="mp-between"><div><p className="mp-k">{dayLabel}</p><h2 id="mp-dialog-title">{picker.label}</h2></div><button type="button" className="mp-close" aria-label="Fechar" onClick={close} data-testid="mp-picker-close"><X size={22} /></button></div>
    {hasRestrictions(foodProfile)&&<p>Receitas com possíveis conflitos ou revisão necessária foram omitidas. Isso não certifica ausência de alérgenos.</p>}
    {foodUnavailable&&<p>Perfil alimentar indisponível; tente novamente após confirmar sua conexão.</p>}
    <div className="mp-tabs" role="tablist">{['Meus favoritos', 'Receitas da semana', 'Escrever'].map((name, i) => <button type="button" key={name} role="tab" aria-selected={picker.tab === i} className={picker.tab === i ? 'is-sel' : ''} onClick={() => setTab(i)} data-testid={`mp-tab-${i}`}>{i === 0 && <Heart size={14} aria-hidden="true" />} {name}</button>)}</div>
    {picker.tab === 2 ? <form onSubmit={e => { e.preventDefault(); const note = e.currentTarget.elements.note.value.trim(); if (note) onNote(note); }}>
      <label className="mp-field-label">Minha escolha<input name="note" className="mp-field" maxLength={100} required defaultValue={picker.note} placeholder="Ex.: almoço na casa da minha mãe" data-testid="mp-note-input" /></label>
      <p className="mp-desc">Escolhas escritas não geram ingredientes.</p>
      <button type="submit" className="mp-primary" data-testid="mp-note-save">Salvar refeição</button>
    </form> : <>
      <label className="mp-qty">Porções <select value={picker.qty} onChange={e => setPicker(p => ({ ...p, qty: Number(e.target.value) }))} data-testid="mp-qty">{[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n}</option>)}</select></label>
      <div className="mp-recipes">{list.length ? list.map(recipe => <div className="mp-recipe" key={recipe.id}>
        <button type="button" onClick={() => onPick(recipe, picker.qty)} data-testid={`mp-recipe-${recipe.id}`}><RecipeImage src={recipeImages[String(recipe.id)] || recipe.image} alt="" style={{ width: 54, height: 54, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }} /><span><b>{recipe.name}</b><small>Escolher para {picker.label.toLowerCase()}</small></span></button>
        <button type="button" className="mp-heart" aria-label={`${favs.includes(recipe.id) ? 'Remover dos favoritos' : 'Favoritar'} ${recipe.name}`} onClick={() => toggleFav(recipe.id)}><Heart size={22} fill={favs.includes(recipe.id) ? 'currentColor' : 'none'} /></button>
      </div>) : picker.tab === 0 ? <div className="mp-empty"><p>Você ainda não tem favoritos.</p><button type="button" className="mp-secondary" onClick={() => setTab(1)}>Explorar receitas da semana</button></div> : <p className="mp-empty">Não há receitas cadastradas para esta semana.</p>}</div>
    </>}
  </dialog>;
}
