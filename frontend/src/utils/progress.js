import {accountStorage} from './accountStorage';
import {readEditorialProgress} from './editorialProgress';
import {readNutriScanHistory} from './nutriscanStorage';
import {readJourneyProgress} from './journeyProgress';

export const metrics = {
  weight:['Peso','kg'], waist:['Cintura','cm'], hips:['Quadril','cm'],
  protein:['Proteínas','g'], calories:['Calorias','kcal'], water:['Água','ml'],
  sleep:['Sono','h'], mood:['Humor','/5'], actions:['Microações',''], energy:['Energia da manhã','/5'], bloating:['Inchaço','/5'], digestion:['Conforto digestivo','/5'], stress:['Estresse do dia','/5'], emotionalUrge:['Vontade de comer por emoção','/5'], lunchEnergy:['Energia após o almoço','/5'], sweetUrge:['Vontade de doce após o almoço','/5'], hunger:['Fome antes da refeição','/5'], satisfaction:['Satisfação após a refeição','/5'], restartDifficulty:['Dificuldade de começar','/5'], restartFit:['Quanto coube no dia','/5']
};
export const number = n => n.toLocaleString('pt-BR',{maximumFractionDigits:1});
export const label = date => date.slice(8,10)+'/'+date.slice(5,7);
export function day(value) {
  if (!value) return '';
  if (typeof value==='string' && /^\d{4}-\d\d-\d\d$/.test(value)) return value;
  const date=new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'}) : '';
}
export const shift = (stamp,n) => new Date(Date.parse(stamp+'T12:00:00Z')+86400000*n).toISOString().slice(0,10);
const valid = x => x != null && String(x).trim()!=='' && Number.isFinite(+x) && +x>=0;
function stored(read) {
  try { return JSON.parse(read()) || {}; } catch { return {}; }
}
export function localSources(id,byWeek={}) {
  if (!id || id!==localStorage.getItem('menopausa_user_id')) throw Error('Entre novamente.');
  const profile=stored(()=>accountStorage.getItem('nutrition_profile'));
  const actions={};
  const completed=new Set(readJourneyProgress(id).completedWeeks);
  let total=0;
  for(let i=1;i<=12;i++) {
    const week=readEditorialProgress(i);
    total+=completed.has(i)?7:Math.max(week.completedDays.length,Math.min(7,byWeek[i]||0));
    (week.dates || []).forEach(d=>{if(d) actions[d]=(actions[d]||0)+1;});
  }
  const weeklyCheckins=readWeeklyCheckins();
  return {meals:readNutriScanHistory(),actions,total,weeklyCheckins,
    goals:{protein:profile.macros?.protein,calories:profile.targetCalories},
    symptoms:stored(()=>localStorage.getItem('reprograme_sintomas_diarios_v1:'+id))};
}

// Shared local check-ins, without reading free text, medications, or nutrition logs.
export function readWeeklyCheckins() {
  const weeklyCheckins={};
  const weekOne=stored(()=>accountStorage.getItem('rpa_s1'));
  for(let i=0;i<7;i++){
    const date=day(weekOne.checkDates?.[i]||weekOne.completedOn?.[i]);
    if(!date)continue;
    for(const [key,field] of [['energy','e'],['bloating','i']]){
      const v=weekOne[field]?.[i];
      if(Number.isInteger(v)&&v>=1&&v<=5)(weeklyCheckins[date] ||= {})[key]=v;
    }
  }
  const weekTwo=stored(()=>accountStorage.getItem('rpa_s2'));
  for(let i=0;i<7;i++){
    const date=day(weekTwo.checkDates?.[i]||weekTwo.completedOn?.[i]);
    const v=weekTwo.g?.[i];
    if(date&&Number.isInteger(v)&&v>=1&&v<=5)(weeklyCheckins[date] ||= {}).digestion=v;
  }
  const stress=stored(()=>accountStorage.getItem('rpa_s3_stress'));
  const legacy=stored(()=>accountStorage.getItem('rpa_s6'));
  const weekThree=Array.isArray(stress.st)&&Array.isArray(stress.em)?stress:Array.isArray(legacy.st)&&Array.isArray(legacy.em)?legacy:{};
  for(let i=0;i<7;i++){
    const date=day(weekThree.checkDates?.[i]||weekThree.completedOn?.[i]);
    if(!date)continue;
    for(const [key,field] of [['stress','st'],['emotionalUrge','em']]){
      const v=weekThree[field]?.[i];
      if(Number.isInteger(v)&&v>=1&&v<=5)(weeklyCheckins[date] ||= {})[key]=v;
    }
  }
  const glycemia=stored(()=>accountStorage.getItem('reprograme-se-semana4-glicemia-v1'));
  const oldGlycemia=stored(()=>accountStorage.getItem('reprograme-se-semana3-v2'));
  const weekFour=Array.isArray(glycemia.done)?glycemia:Array.isArray(oldGlycemia.done)?oldGlycemia:{};
  for(let i=0;i<7;i++){
    const date=day(weekFour.checkDates?.[i]||weekFour.completedOn?.[i]);
    if(!date)continue;
    for(const [key,field] of [['lunchEnergy','energy'],['sweetUrge','sweet']]){
      const v=weekFour[field]?.[i];
      if(Number.isInteger(v)&&v>=1&&v<=5)(weeklyCheckins[date] ||= {})[key]=v;
    }
  }
  const satiety=stored(()=>accountStorage.getItem('reprograme-se-semana5-saciedade-v1'));
  const oldSatiety=stored(()=>accountStorage.getItem('reprograme-se-semana4-v1'));
  const weekFive=Array.isArray(satiety.done)?satiety:Array.isArray(oldSatiety.done)?oldSatiety:{};
  for(let i=0;i<7;i++){
    const date=day(weekFive.checkDates?.[i]||weekFive.completedOn?.[i]);
    if(!date)continue;
    for(const field of ['hunger','satisfaction']){
      const v=weekFive[field]?.[i];
      if(Number.isInteger(v)&&v>=1&&v<=5)(weeklyCheckins[date] ||= {})[field]=v;
    }
  }
  const weekSix=stored(()=>accountStorage.getItem('rpa_s6'));
  const drinkChoices=['Escolhi o que queria','Fui no automático','Era a opção disponível'];
  const sweetChoices=['Comi e aproveitei','Comi e senti culpa','Preferi deixar para outra hora','Senti dificuldade de parar','Hoje não tive vontade'];
  for(let i=0;i<7;i++){
    const date=day(weekSix.checkDates?.[i]||weekSix.done?.[i]);
    if(!date)continue;
    if(drinkChoices.includes(weekSix.choice?.[i]))(weeklyCheckins[date] ||= {}).drinkChoice=weekSix.choice[i];
    if(sweetChoices.includes(weekSix.sweet?.[i]))(weeklyCheckins[date] ||= {}).sweetContext=weekSix.sweet[i];
  }
  // The original Week 7 record is cumulative, not seven daily measurements.
  const weekSeven=stored(()=>accountStorage.getItem('reprograme.fortalecer.s7.movimento.v1'));
  for(const [field,key,slot,allowed] of [
    ['activity','movementChoice',2,['Caminhar','Dançar','Pedalar','Nadar','Treino de força','Mobilidade','Esporte','Brincar ou me movimentar com outras pessoas','Outro movimento']],
    ['effort','movementEffort',4,['Confortável','Desafiador, mas possível','Excessivo para hoje']]
  ]){
    const date=day(weekSeven.fieldDates?.[field]||weekSeven.completedOn?.[slot]);
    if(date&&allowed.includes(weekSeven.entry?.[field]))(weeklyCheckins[date] ||= {})[key]=weekSeven.entry[field];
  }
  const weekEleven=stored(()=>accountStorage.getItem('reprograme.sustentar.s11.v1'));
  for(let i=0;i<7;i++){
    const date=day(weekEleven.checkDates?.[i]||weekEleven.completedOn?.[i]);
    if(!date)continue;
    for(const [key,field] of [['restartDifficulty','effort'],['restartFit','fit']]){
      const v=weekEleven[field]?.[i];
      if(Number.isInteger(v)&&v>=1&&v<=5)(weeklyCheckins[date] ||= {})[key]=v;
    }
  }
  return weeklyCheckins;
}

export function combine(remote,local) {
  const rows={};
  const start=shift(remote.today,-89);
  const at=d=> d>=start && d<=remote.today ? (rows[d] ||= {date:d}) : null;
  const initial=remote.initial;
  if(initial?.weight>0) {
    const row=at(day(initial.date));
    if(row) Object.assign(row,{weight:initial.weight,baseline:true});
  }
  for(const d of remote.daily || []) {
    const r=at(d.date);
    if(!r) continue;
    if(d.weight>0) { r.weight=d.weight; r.baseline=false; }
    if(d.water_glasses>0) r.glasses=d.water_glasses;
    if(d.wellbeing) r.feeling=d.wellbeing;
  }
  for (const item of remote.entries) {
    const r=at(item.date);
    if(r) Object.assign(r,item,{entry:item,baseline:!item.weight && r.baseline});
  }
  const seen=new Set();
  for(const m of [...local.meals,...(remote.meals || [])]) {
    if(!m) continue;
    const d=day(m.timestamp||m.date||m.created_at);
    const r=at(d);
    if(!r || (m.id!=null && seen.has(String(m.id)))) continue;
    if(m.id!=null) seen.add(String(m.id));
    r.meals=(r.meals||0)+1;
    for(const k of ['protein','calories']) {
      const value=m[k]??m.nutrition?.[k];
      if(valid(value)) r[k]=(r[k]??0)+Number(value);
      else r.partial=true;
    }
  }
  for(const [d,checkin] of Object.entries(local.weeklyCheckins||{})) if(at(d)) Object.assign(rows[d],checkin);
  for(const [d,qty] of Object.entries(local.actions)) if(at(d)) rows[d].actions=qty;
  for(const [d,text] of Object.entries(local.symptoms)) if(typeof text==='string' && at(d)) rows[d].symptom=text;
  return Object.values(rows).filter(r=>r.entry||r.meals||r.actions||r.weight||r.symptom||r.glasses||r.feeling||r.energy||r.bloating||r.digestion||r.stress||r.emotionalUrge||r.lunchEnergy||r.sweetUrge||r.hunger||r.satisfaction||r.drinkChoice||r.sweetContext||r.movementChoice||r.movementEffort||r.restartDifficulty||r.restartFit).sort((a,b)=>a.date.localeCompare(b.date));
}
