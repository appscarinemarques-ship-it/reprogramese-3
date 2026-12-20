import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {usePrivateCatalog} from '@/utils/privateCatalog';
import { readEditorialProgress } from '@/utils/editorialProgress';
import { readNutritionScopedJson } from '@/utils/nutritionScopedStorage';
import { readWeeklyReflection, saveWeeklyReflection } from '@/utils/weeklyReflection';

const slots = [
  ['breakfast', 'Café da manhã'],
  ['lunch', 'Almoço'],
  ['snack', 'Lanche'],
  ['dinner', 'Jantar'],
];

const cardClass = 'rounded-2xl border border-[#e9e1ef] bg-white p-4 sm:p-5';
const primaryClass = 'inline-flex min-h-11 items-center rounded-lg bg-[#5C3B87] px-4 py-2 font-semibold text-white';
const fieldClass = 'min-h-20 w-full rounded-lg border border-[#d8cce2] p-3';

export default function FechamentoSemanal({ week, weekName, userScope, weekComplete, nextRoute, onBack }) {
  const [saved, setSaved] = useState(() => readWeeklyReflection(week, userScope));
  const [draft, setDraft] = useState(() => saved || { discovery: '', action: '' });
  const [message, setMessage] = useState(null);
  const { completedDays } = readEditorialProgress(week);
  const completedCount = weekComplete ? 7 : completedDays.length;
  const planning = readNutritionScopedJson('reprograme:planejamento-livre:' + week, {}, userScope);
  const {data:catalog}=usePrivateCatalog(Object.keys(planning).length>0);
  const recipeNames=new Map(catalog.recipes.map(recipe=>[String(recipe.id),recipe.name]));
  const meals = slots.flatMap(([key, label]) => {
    const value = planning?.[key];
    return typeof value === 'string' || typeof value === 'number'
      ? [[label, recipeNames.get(String(value)) || 'Receita registrada']]
      : [];
  }).filter(([, name]) => name.trim());

  function update(field, value) {
    setDraft(current => ({ ...current, [field]: value }));
    setMessage(null);
  }

  function save(event) {
    event.preventDefault();
    if (!draft.action.trim()) {
      setMessage({ error: true, text: 'Escreva a ação que você quer levar para a próxima semana.' });
      return;
    }
    if (!saveWeeklyReflection(week, draft, userScope)) {
      setMessage({ error: true, text: 'O navegador não conseguiu salvar. Sua resposta continua nesta tela para você tentar novamente.' });
      return;
    }
    const reflection = { discovery: draft.discovery.trim(), action: draft.action.trim() };
    setSaved(reflection);
    setDraft(reflection);
    setMessage({ error: false, text: 'Sua ação foi salva e aparecerá na Semana ' + (week + 1) + '.' });
  }

  const nextLabel = (weekComplete && (!nextRoute || nextRoute.endsWith('visao=diaria')) ? 'Ir para a Semana ' : 'Consultar a Semana ') + (week + 1);
  const pendingDays = 7 - completedCount;
  const hasUnsavedChanges = draft.action !== (saved?.action || '') || draft.discovery !== (saved?.discovery || '');

  return (
    <main className="min-h-screen bg-[#f8f5fb] px-4 py-6 text-[#2F2345]">
      <div className="mx-auto grid max-w-2xl gap-4">
        <button type="button" onClick={onBack} className="min-h-11 justify-self-start font-semibold text-[#5C3B87]">
          ‹ Voltar ao conteúdo e às anotações
        </button>
        <header>
          <p className="text-sm text-[#5C3B87]">Semana {week} · {weekName}</p>
          <h1 className="mt-1 text-3xl font-semibold">Fechamento da semana</h1>
        </header>

        <section className={cardClass} aria-labelledby="weekly-summary-title">
          <h2 id="weekly-summary-title" className="text-lg font-semibold">O que você já fez</h2>
          <p className="mt-2">{completedCount} de 7 dias concluídos</p>
          {completedDays.length > 0 && (
            <p className="text-sm text-[#5C3B87]">Dias concluídos: {completedDays.join(', ')}</p>
          )}
          <h3 className="mb-1 mt-3 font-semibold">Meu planejamento livre</h3>
          {meals.length ? (
            <dl className="grid gap-1">
              {meals.map(([label, name]) => <div key={label}><dt className="inline font-medium">{label}: </dt><dd className="inline break-words">{name}</dd></div>)}
            </dl>
          ) : <p className="text-sm">Você pode revisar as escolhas da semana no conteúdo ou no seu planejamento.</p>}
        </section>

        <form onSubmit={save} className={cardClass + ' grid gap-4'}>
          <label className="grid gap-2 font-medium">
            O que funcionou para mim? <span className="text-sm font-normal">(opcional)</span>
            <textarea className={fieldClass} value={draft.discovery} maxLength={600} onChange={event => update('discovery', event.target.value)} />
          </label>
          <label className="grid gap-2 font-medium">
            O que quero repetir na próxima semana?
            <textarea className={fieldClass} value={draft.action} required maxLength={400} onChange={event => update('action', event.target.value)} />
          </label>
          {week === 9 && <p className="text-sm">Na Semana 10, você começa a planejar com autonomia. Leve uma escolha que já funcionou em um dia real da sua rotina.</p>}
          <button type="submit" className={primaryClass + ' justify-self-start'}>Salvar minha escolha</button>
          {message && <p role={message.error ? 'alert' : 'status'}>{message.text}</p>}
        </form>

        {!weekComplete && (
          <section className={cardClass + ' grid gap-2'}>
            <p>{pendingDays === 1 ? 'Ainda falta 1 dia nesta semana.' : 'Ainda faltam ' + pendingDays + ' dias nesta semana.'} Você pode consultar a próxima sem mudar sua semana atual.</p>
            <button type="button" onClick={onBack} className={primaryClass + ' justify-self-start'}>Continuar esta semana</button>
            {saved && !hasUnsavedChanges && <Link to={nextRoute || `/semana-${week + 1}?conteudos=1&visao=semana`} className="inline-flex min-h-11 items-center font-semibold text-[#5C3B87] underline">{nextLabel}</Link>}
          </section>
        )}
        {weekComplete && saved && !hasUnsavedChanges && (
          <Link to={nextRoute || `/semana-${week + 1}?conteudos=1&visao=semana`} className={primaryClass + ' justify-self-start'}>{nextLabel}</Link>
        )}
      </div>
    </main>
  );
}
