export const MAINTENANCE_KEY='reprograme.maintenance.v1';
export const localDate=(now=new Date())=>`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
export function reviewDate(date){const t=Date.parse(date+'T12:00:00Z');return Number.isFinite(t)?new Date(t+7*86400000).toISOString().slice(0,10):null;}
export function readReviews(storage){try{const v=JSON.parse(storage.getItem(MAINTENANCE_KEY)||'[]');return Array.isArray(v)?v.filter(x=>typeof x?.date==='string'&&typeof x?.worked==='string'&&typeof x?.adjust==='string'):[];}catch{return [];}}
export function saveReview(history,draft,date=localDate()){const worked=String(draft.worked||'').trim().slice(0,600),adjust=String(draft.adjust||'').trim().slice(0,600);if(!worked&&!adjust)return null;return [...history.filter(x=>x.date!==date),{date,worked,adjust}].sort((a,b)=>b.date.localeCompare(a.date));}
