// Optional local movement journal. No network, calories, targets or clinical inference.
export const MOVEMENT_ENABLED=process.env.REACT_APP_MOVEMENT_ENABLED!=='false';
export const MOVEMENT_KEY='movement_daily_v1';
export const MOVEMENT_CONSENT='cora_movement_local_v1';
export const MOVEMENT_CHANGED='reprograme:movement-changed';
export const MOVEMENT_ROUTE='/meu-ritmo?movimento=1';
export const ACTIVITIES=['Caminhada','Dança','Ciclismo','Natação','Fortalecimento','Mobilidade','Outra atividade'];
export const EFFORTS=['Leve','Moderado','Intenso'];
export const movementToday=(now=new Date())=>now.toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'});
const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
const offset=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
export function validMovement(row,today=movementToday()){
 return !!row&&validDate(row.date)&&row.date<=today&&row.date>=offset(today,-364)&&ACTIVITIES.includes(row.activity)&&Number.isInteger(row.minutes)&&row.minutes>=1&&row.minutes<=1440&&(row.effort==null||EFFORTS.includes(row.effort));
}
export function normalizeMovement(rows,today=movementToday()){
 const unique=new Map();if(Array.isArray(rows))for(const row of rows)if(validMovement(row,today))unique.set(row.date,{date:row.date,activity:row.activity,minutes:row.minutes,effort:row.effort??null});
 return [...unique.values()].sort((a,b)=>b.date.localeCompare(a.date));
}
const authorized=(owner,active)=>MOVEMENT_ENABLED&&!!owner&&owner!=='guest'&&owner===active();
export function readMovement(owner,storage,active,today=movementToday()){
 if(!authorized(owner,active))throw Error('Entre novamente.');
 return normalizeMovement(JSON.parse(storage.getItem(MOVEMENT_KEY)||'[]'),today);
}
export function writeMovement(owner,storage,active,row,today=movementToday()){
 if(!validMovement(row,today))throw Error('Confira a data, atividade e duração.');
 const rows=normalizeMovement([...readMovement(owner,storage,active,today),row],today);
 storage.setItem(MOVEMENT_KEY,JSON.stringify(rows));return rows;
}
export function deleteMovement(owner,storage,active,date,today=movementToday()){
 const rows=readMovement(owner,storage,active,today).filter(r=>r.date!==date);storage.setItem(MOVEMENT_KEY,JSON.stringify(rows));return rows;
}
export function movementSummary(rows,today=movementToday(),period=7){
 const recent=normalizeMovement(rows,today).filter(r=>r.date>=offset(today,1-period));return {days:recent.length,minutes:recent.reduce((s,r)=>s+r.minutes,0),dates:recent.map(r=>r.date)};
}
export function movementMentorEnabled(owner,storage,active){try{return authorized(owner,active)&&storage.getItem('cora_mentor_local_v1')==='yes'&&storage.getItem(MOVEMENT_CONSENT)==='yes';}catch{return false;}}
export function setMovementMentorEnabled(owner,enabled,storage,active){try{if(!authorized(owner,active)||(enabled&&storage.getItem('cora_mentor_local_v1')!=='yes'))return false;if(enabled)storage.setItem(MOVEMENT_CONSENT,'yes');else storage.removeItem(MOVEMENT_CONSENT);return true;}catch{return false;}}
