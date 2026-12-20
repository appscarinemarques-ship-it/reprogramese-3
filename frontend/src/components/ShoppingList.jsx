import React, { useEffect, useState } from 'react';
import { addRecipe, formatQty, itemText, shareText } from '@/utils/shoppingList';
import './ShoppingList.css';
import { downloadShoppingPDF } from '@/utils/shoppingExport';

export const shoppingListStorageKey = (week = null) => {
  let id = 'guest';
  try {
    id = JSON.parse(localStorage.getItem('menopausa_user') || 'null')?.user_id
      || localStorage.getItem('menopausa_user_id')
      || 'guest';
  } catch {}
  return `shopping_list_v7:${id}${week ? `:week:${week}` : ""}`;
};

export const readShoppingList = (week = null) => {
  try {
    const value = JSON.parse(localStorage.getItem(shoppingListStorageKey(week)) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

export const saveShoppingList = (items, week = null) => {
  localStorage.setItem(shoppingListStorageKey(week), JSON.stringify(items));
  window.dispatchEvent(new Event('shopping-list-v7'));
};

function downloadTextFile(items) {
  const blob = new Blob([shareText(items)], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'lista-de-compras.txt';
  link.click();
  URL.revokeObjectURL(url);
}

// Shared export actions: identical in the guided, free and full shopping lists.
export function ShoppingExportActions({ items, weekNumber = null }) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  if (!items.length) return null;
  const text = shareText(items, weekNumber);
  const pdf = async () => {
    setBusy(true); setStatus('');
    try { await downloadShoppingPDF(items, weekNumber); setStatus('PDF gerado. Confira seus arquivos baixados.'); }
    catch { setStatus('Não foi possível gerar o PDF. Tente novamente.'); }
    finally { setBusy(false); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setStatus('Lista copiada.'); }
    catch { window.prompt('Copie sua lista de compras:', text); }
  };
  return <div className="rp-shopping-export">
    <button type="button" disabled={busy} onClick={pdf} data-testid="shopping-download-pdf">{busy ? 'Gerando PDF…' : 'Baixar PDF'}</button>
    <a href={'https://wa.me/?text=' + encodeURIComponent(text)} data-testid="shopping-send-whatsapp">Enviar pelo WhatsApp</a>
    <button type="button" onClick={copy}>Copiar lista</button>
    {status && <p role="status">{status}</p>}
  </div>;
}

export function AddToShoppingList({ recipe, weekNumber = null }) {
  const [status, setStatus] = useState('');
  return <div className="shopping-list-add">
    <button className="shopping-list-add-button" type="button" onClick={() => {
      try {
        saveShoppingList(addRecipe(readShoppingList(weekNumber), recipe), weekNumber);
        setStatus('Ingredientes adicionados.');
      } catch {
        setStatus('Não foi possível salvar a lista.');
      }
    }}>Adicionar à lista de compras</button>
    <span className="shopping-list-add-status" role="status">{status}</span>
  </div>;
}

const SOURCE_LABEL = { planejamento: 'Planejamento', guiada: 'Nutrição Guiada' };

// Lista da semana gerada automaticamente a partir das receitas escolhidas.
export function WeekShoppingList({ weekNumber, description }) {
  const [items, setItems] = useState(() => readShoppingList(weekNumber));
  useEffect(() => {
    const refresh = () => setItems(readShoppingList(weekNumber));
    refresh();
    window.addEventListener('shopping-list-v7', refresh);
    window.addEventListener('storage', refresh);
    return () => { window.removeEventListener('shopping-list-v7', refresh); window.removeEventListener('storage', refresh); };
  }, [weekNumber]);
  const toggle = item => saveShoppingList(items.map(c => c.key === item.key && (c.source || 'manual') === (item.source || 'manual') ? { ...c, checked: !c.checked } : c), weekNumber);
  const checked = items.filter(i => i.checked).length;
  const categories = [...new Set(items.map(i => i.category))].sort();
  return <section className="week-shopping" aria-labelledby={`week-shopping-${weekNumber}`} data-testid="week-shopping-list">
    <header className="week-shopping-head">
      <div><h2 id={`week-shopping-${weekNumber}`}>Lista de compras · Semana {weekNumber}</h2><p>{description || 'Atualizada automaticamente com as receitas escolhidas.'}</p></div>
      {items.length > 0 && <strong className="week-shopping-count" data-testid="week-shopping-count">{checked}/{items.length}</strong>}
    </header>
    {items.length === 0 ? <p className="week-shopping-empty" data-testid="week-shopping-empty">Escolha receitas para a semana e os ingredientes aparecem aqui.</p> : <>
      <div className="week-shopping-groups">{categories.map(category => <div key={category} className="week-shopping-group">
        <h3>{category}</h3>
        <ul>{items.filter(i => i.category === category).sort((a, b) => Number(a.checked) - Number(b.checked)).map(item => <li key={`${item.source || 'manual'}:${item.key}`} className={item.checked ? 'is-checked' : ''}>
          <label><input type="checkbox" checked={item.checked} onChange={() => toggle(item)} /><span>{item.name}{SOURCE_LABEL[item.source] ? <small> · {SOURCE_LABEL[item.source]}</small> : null}</span></label>
          <span className="shopping-quantity">{item.qty === null ? '' : `${formatQty(item.qty)} ${item.unit === 'unidade' ? 'un.' : item.unit}`}</span>
        </li>)}</ul>
      </div>)}</div>
      <div className="week-shopping-actions">
        <ShoppingExportActions items={items} weekNumber={weekNumber} />
        <button type="button" data-testid="week-shopping-edit" onClick={() => window.dispatchEvent(new CustomEvent('reprograme:open-shopping-list', { detail: { weekNumber } }))}>Editar ou adicionar itens</button>
      </div>
    </>}
  </section>;
}

export default function ShoppingList() {
  const [open, setOpen] = useState(false);
  const [week, setWeek] = useState(null);
  const [items, setItems] = useState(() => readShoppingList());
  const [draft, setDraft] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('unidade');
  const [undo, setUndo] = useState(null);
  const [people, setPeople] = useState(1);
  const checked = items.filter(i => i.checked).length;
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const isFluxo4D = window.location.pathname === '/fluxo-4d';

  useEffect(() => {
    const refresh = () => setItems(readShoppingList(week));
    const openList = event => { const selected = event.detail?.weekNumber ?? week; setWeek(selected); setItems(readShoppingList(selected)); setUndo(null); setOpen(true); };
    window.addEventListener('shopping-list-v7', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('reprograme:open-shopping-list', openList);
    return () => {
      window.removeEventListener('shopping-list-v7', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('reprograme:open-shopping-list', openList);
    };
  }, [week]);

  const update = next => {
    try {
      saveShoppingList(next, week);
      setItems(next);
      setError('');
    } catch {
      setError('Não foi possível salvar.');
    }
  };

  const copyList = async () => {
    try {
      await navigator.clipboard.writeText(shareText(items));
      setStatus('Lista copiada para compartilhar.');
    } catch {
      setStatus('Não foi possível copiar. Use o WhatsApp ou exporte o TXT.');
    }
  };

  const shareList = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Lista de compras', text: shareText(items) });
        setStatus('Lista compartilhada.');
        return;
      } catch (shareError) {
        if (shareError?.name === 'AbortError') return;
      }
    }
    await copyList();
  };

  return <aside className={`shopping-list-aside${isFluxo4D ? ' shopping-list-aside--fluxo4d' : ''}`}>
    {open && <section aria-label="Lista de compras" className="shopping-list-panel">
      <button type="button" className="shopping-list-close" onClick={() => setOpen(false)}>Fechar</button>
      <h2 className="shopping-list-title">Lista de compras</h2><label>Período <select value={week || ""} onChange={e=>{const w=Number(e.target.value)||null;setWeek(w);setItems(readShoppingList(w));setUndo(null);setPeople(1);}}><option value="">Lista geral</option>{Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>Semana {i+1}</option>)}</select></label>
      <div className="shopping-progress"><strong>{checked} de {items.length} itens comprados</strong><progress max={items.length || 1} value={checked}/></div>
      <ShoppingExportActions items={items} weekNumber={week} />
      <details><summary>Mais ações</summary><div className="shopping-list-toolbar">
        <button type="button" className="shopping-list-action" onClick={() => downloadTextFile(items)}>Exportar TXT</button>
        <button type="button" className="shopping-list-action" onClick={copyList}>Copiar lista</button>
        <button type="button" className="shopping-list-action" onClick={shareList}>Compartilhar lista</button>
        <button type="button" className="shopping-list-action" onClick={() => { setUndo(items); update(items.map(i=>({...i,checked:false}))); }}>Desmarcar todos</button>
      </div></details>
      {undo && <button type="button" onClick={() => { update(undo); setUndo(null); }}>Desfazer última alteração</button>}
      <label>Multiplicar quantidades por <input type="number" min="1" max="20" value={people} onChange={e=>setPeople(Math.max(1,Math.min(20,Number(e.target.value)||1)))} /></label>
      <button type="button" className="shopping-list-action" disabled={people===1} onClick={() => { setUndo(items); update(items.map(i=>i.qty===null?i:{...i,qty:i.qty*people,checked:false})); setPeople(1); }}>Aplicar multiplicador</button>
      {status && <p role="status" className="shopping-list-status">{status}</p>}
      <form className="shopping-list-form" onSubmit={event => { event.preventDefault(); if (draft.trim()) { update(addRecipe(items, { ingredients: [quantity ? `${quantity} ${unit} de ${draft}` : draft] })); setDraft(''); setQuantity(''); } }}>
        <input aria-label="Novo ingrediente" className="shopping-list-input" value={draft} onChange={event => setDraft(event.target.value)} />
        <input aria-label="Quantidade" type="number" min="0.001" step="any" value={quantity} onChange={e=>setQuantity(e.target.value)} placeholder="Qtd." /><select aria-label="Unidade" value={unit} onChange={e=>setUnit(e.target.value)}>{['unidade','g','kg','ml','l','maço','lata','pacote'].map(u=><option key={u}>{u}</option>)}</select><button type="submit" className="shopping-list-add-submit">Adicionar</button>
      </form>
      {error && <p role="alert" className="shopping-list-error">{error}</p>}
      {[...new Set(items.map(item => item.category))].sort().map(category => <details key={category} open>
        <summary className="shopping-list-category">{category} · {items.filter(i=>i.category===category && i.checked).length} de {items.filter(i=>i.category===category).length}</summary>
        {items.filter(item => item.category === category).sort((a,b)=>Number(a.checked)-Number(b.checked)).map(item => <div key={`${item.source||"manual"}:${item.key}`} className={`shopping-list-item-row${item.checked ? ' is-checked' : ''}`}>
          <label className="shopping-list-item-label"><input type="checkbox" checked={item.checked} onChange={event => update(items.map(current => current.key === item.key && (current.source||"manual") === (item.source||"manual") ? { ...current, checked: event.target.checked } : current))} /><span>{item.name}{SOURCE_LABEL[item.source] ? ` · ${SOURCE_LABEL[item.source]}` : ""}</span></label><span className="shopping-quantity">{item.qty === null ? '—' : `${formatQty(item.qty)} ${item.unit}`}</span>
          <button type="button" className="shopping-list-item-action" onClick={() => { const value = window.prompt('Editar ingrediente e quantidade', itemText(item)); if (value?.trim()) update(addRecipe(items.filter(current => !(current.key === item.key && (current.source||"manual") === (item.source||"manual"))), { ingredients: [value] }, item.source || "manual")); }}>Editar</button>
          <button type="button" className="shopping-list-item-action" onClick={() => { setUndo(items); update(items.filter(current => !(current.key === item.key && (current.source||"manual") === (item.source||"manual")))); }}>Excluir</button>
        </div>)}
      </details>)}
    </section>}
  </aside>;
}
