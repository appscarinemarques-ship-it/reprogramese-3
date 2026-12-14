// Preview/confirmation is deliberately separate from persistence and AI calls.
export const PHOTO_FIELDS=['calories','protein','carbs','fat'];
export function photoDraft(raw){
  if(!raw || !PHOTO_FIELDS.every(k=>typeof raw[k]==='number' && Number.isFinite(raw[k]) && raw[k]>=0)) throw new Error('Estimativa inválida');
  return {foodName:String(raw.meal_name||raw.foodName||'Refeição').slice(0,120),...Object.fromEntries(PHOTO_FIELDS.map(k=>[k,String(raw[k])]))};
}
export function confirmedPhoto(draft,id,image,now=new Date()){
  if(!draft||!id||!draft.foodName?.trim()||!PHOTO_FIELDS.every(k=>typeof draft[k]==='string'&&draft[k].trim()!==''&&Number.isFinite(Number(draft[k]))&&Number(draft[k])>=0)) throw new Error('Revise os valores da refeição.');
  return {id,timestamp:now.toISOString(),date:now.toISOString(),foodName:draft.foodName.trim().slice(0,120),...Object.fromEntries(PHOTO_FIELDS.map(k=>[k,Number(draft[k])])),image:image||null,source:'scan',estimated:true,confirmed:true};
}
export function confirmedMealDays(history,now=new Date()){
  const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  const first=new Date(today);first.setDate(first.getDate()-6);
  return [...new Set((Array.isArray(history)?history:[]).filter(r=>r?.confirmed===true&&r.source==='scan'&&typeof r.timestamp==='string').map(r=>new Date(r.timestamp)).filter(d=>Number.isFinite(d.getTime())&&d>=first&&d<=now).map(d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`))];
}
