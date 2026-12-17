// Deterministic mentor. Pure decisions from existing records, never an LLM request.
export const MENTOR_CONSENT = 'cora_mentor_local_v1';
export const MEAL_CONSENT = 'cora_meals_local_v1';
export function mealMentorEnabled(owner,storage,active){try{return mentorPreference(owner,storage,active)&&storage.getItem(MEAL_CONSENT)==='yes';}catch{return false;}}
export function setMealMentorEnabled(owner,enabled,storage,active){try{if(!owner||owner==='guest'||owner!==active()||(enabled&&!mentorPreference(owner,storage,active)))return false;if(enabled)storage.setItem(MEAL_CONSENT,'yes');else storage.removeItem(MEAL_CONSENT);return true;}catch{return false;}}
// Explicit starting-point preferences, used only after mentor authorization.
const focusCopy = {
  sono: 'Que tal reservar um momento para desacelerar antes de dormir?',
  refeicoes: 'Que tal planejar só a próxima refeição, com o que você já tem?',
  fome: 'Se quiser, faça uma pausa e observe como está sua fome, sem julgamento.',
  movimento: 'Que movimento caberia na sua rotina hoje, no seu ritmo?',
  constancia: 'Escolha um hábito que já funcionou e veja como repeti-lo hoje.',
};
const DAY = 86400000;
const validStamp = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d+'T00:00:00Z')) && new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
const dayNumber = d => validStamp(d) ? Date.parse(d+'T00:00:00Z')/DAY : NaN;
export const stamp = now => `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
const route = (week, view='diaria') => `/semana-${week}?conteudos=1&visao=${view}`;
const action = (id,label,destination) => ({id,label,...(destination?{destination}:{})});
const progress = action('progress','Ver meu progresso','/progresso');
const library = action('library','Explorar a biblioteca','/biblioteca');
const help = action('help','Quero adaptar minha rotina');
const later = action('later','Por agora, está bom');
const generic = () => ({kind:'generic',text:'Estou aqui para ajudar você a escolher um próximo passo. Podemos conversar sobre sua rotina, sem pressa.',actions:[help,library,later]});
export function chooseMentor({enabled=false,model=null,returning=false,dates=[],checkins={},continuity=null,mealDays=[],movementDays=[],startingPoint=null,now=new Date()}={}) {
  if(!enabled || !model || !Number.isInteger(model.week) || model.week<1 || model.week>12) return generic();
  const today=dayNumber(stamp(now));
  const recent=d=>Number.isFinite(dayNumber(d)) && today-dayNumber(d)>=0 && today-dayNumber(d)<=6;
  const validDates=[...new Set(dates.flat().filter(recent))].sort();
  const continueAction=action('continue','Retomar minha jornada',route(model.week,model.dayAvailable?'diaria':'semana'));
  const reviewAction=action('review','Rever meu plano','/semana-12?conteudos=1&plano=1');
  if(model.complete){
    if(continuity?.stage==='review' && continuity.planAvailable) return {kind:'review',text:'Você concluiu a jornada e chegou ao momento sugerido de rever seu plano. O que funcionou? O que gostaria de ajustar? Não existe prazo perdido.',actions:[reviewAction,progress,later]};
    if(continuity?.stage==='history' || !continuity?.planAvailable) return {kind:'complete_history',text:'As 12 semanas estão concluídas. Os detalhes do plano não estão disponíveis neste aparelho. Você pode continuar usando seus recursos e consultar seu histórico.',actions:[progress,library,later]};
    return {kind:'maintenance',text:continuity.stage==='maintenance'?'Sua revisão está registrada. Escolha um hábito que deseja sustentar nesta semana.':'Você concluiu as 12 semanas. Que tal escolher um cuidado do seu plano para praticar no seu ritmo?',actions:[reviewAction,progress,help]};
  }
  if(returning) return {kind:'return',text:'Que bom ter você de volta! Não precisa recuperar tudo de uma vez. Podemos retomar exatamente de onde você parou.',actions:[continueAction,help,later]};
  // The original week 3 and 11 scales are explicitly 1–5, with 4–5 indicating greater difficulty.
  // A pattern needs three distinct dated observations within seven days. No diagnosis or prediction.
  const rows=Object.entries(checkins||{}).filter(([d])=>recent(d));
  const countHigh=key=>rows.filter(([,v])=>Number.isInteger(v?.[key]) && v[key]>=4 && v[key]<=5).length;
  for(const [key,week,text] of [
    ['restartDifficulty',11,'Em {n} dias dos últimos sete, você marcou dificuldade de começar em 4 ou 5. Que tal escolher uma versão menor de um cuidado que já faz parte da sua rotina?'],
    ['stress',3,'Em {n} dias dos últimos sete, você marcou estresse em 4 ou 5. Se fizer sentido, reveja uma prática de pausa da semana sobre estresse. Se isso persistir ou afetar sua rotina, converse com um profissional.'],
    ['emotionalUrge',3,'Em {n} dias dos últimos sete, você marcou vontade de comer por emoção em 4 ou 5. Podemos rever as práticas de observação, sem restrição ou compensação alimentar.']
  ]) {
    const n=countHigh(key);
    // Never recommend a future locked week from a stale or imported record.
    if(n>=3 && (week===model.week || model.completedWeekNumbers?.includes(week))) return {kind:key,text:text.replace('{n}',String(n)),actions:[action('reflect','Rever o aprendizado',route(week,'semana')),help,progress]};
  }
  const energy=rows.filter(([,v])=>Number.isInteger(v?.energy)&&v.energy>=1&&v.energy<=5).sort(([a],[b])=>a.localeCompare(b));
  if(energy.length>=3 && energy.at(-1)[1].energy-energy[0][1].energy>=2) return {kind:'energy_progress',text:`Nos últimos sete dias, sua primeira nota registrada de energia da manhã foi ${energy[0][1].energy} e a última foi ${energy.at(-1)[1].energy}, em uma escala de 1 a 5. É uma percepção que vale reconhecer, sem concluir que a melhora seja permanente. O que pode ter contribuído?`,actions:[progress,help,later]};
  const recentPhase=[3,6,9].filter(end=>Array.from({length:3},(_,i)=>end-i).every(w=>model.completedWeekNumbers?.includes(w))).at(-1);
  if(recentPhase && dates[recentPhase-1]?.includes(stamp(now))) return {kind:'phase',text:'Você concluiu mais uma fase do Método 4R. Vale reconhecer o caminho que construiu, sem comparar seu ritmo com o de outras pessoas.',actions:[progress,continueAction,later]};
  const observedMeals=[...new Set(mealDays.filter(recent))];
  if(observedMeals.length>=3) return {kind:'meal_observation',text:`Você confirmou refeições por foto em ${observedMeals.length} dias dos últimos sete. Esses registros ajudam a observar sua rotina, sem precisar fotografar tudo. Quer explorar combinações no catálogo da sua fase?`,actions:[action('meal_recipes','Explorar receitas da minha fase','/fluxo-4d?section=alimentacao-funcional'),help,later]};
  const observedMovement=[...new Set(movementDays.filter(recent))];
  if(observedMovement.length>=3) return {kind:'movement_consistency',text:`Você registrou movimento em ${observedMovement.length} dias dos últimos sete. Vale reconhecer o cuidado que coube na sua rotina, sem aumentar o esforço por obrigação.`,actions:[action('movement','Ver Meu Movimento','/progresso?movimento=1'),help,later]};
  if(validDates.length>=3) return {kind:'consistency',text:`Há registros de conclusão em ${validDates.length} dias dos últimos sete. Que bom reconhecer esse cuidado com você! O que ajudou a tornar essas ações possíveis?`,actions:[progress,help,later]};
  if(model.waiting) return {kind:'waiting',text:model.tomorrowTitle ? `A próxima atividade será “${model.tomorrowTitle}”. Por enquanto, você pode rever o que aprendeu, sem pressa.` : 'O próximo aprendizado ainda não está disponível. Se quiser, reveja o que aprendeu ou simplesmente respeite seu tempo.',actions:[action('reflect','Rever a semana',route(model.week,'semana')),progress,later]};
  const focus=startingPoint?.prioridade || startingPoint?.dificuldade;
  if(model.dayAvailable && Object.prototype.hasOwnProperty.call(focusCopy,focus)) {
    return {kind:'focus',text:(startingPoint.momento==='manutencao'?'Vamos cuidar do que você já conquistou. ':'')+focusCopy[focus],actions:[continueAction,help,later]};
  }
  if(model.dayAvailable) return {kind:'task',text:`Sua atividade do dia ${model.day} da semana ${model.week} está disponível. Que tal reservar alguns minutos, se for possível hoje?`,actions:[continueAction,help,later]};
  return generic();
}
export function mentorReply(id,now=new Date()) {
  const alternate=now.getDate()%2===0;
  if(id==='help') return {text:alternate?'O que seria possível fazer hoje, sem cobrança? Você pode ajustar o tempo da atividade ou rever algo que já aprendeu.':'Escolha uma ação pequena que caiba no seu dia. Você não precisa compensar o que ficou para trás. Prefere adaptar o tempo disponível ou rever um aprendizado?',actions:[action('small','Adaptar o tempo'),progress,library,later]};
  if(id==='small') return {text:alternate?'Escolha um momento que já exista na sua rotina e associe a ele um pequeno cuidado. Se não funcionar, experimente outro horário.':'Experimente reservar alguns minutos e preparar o que for necessário com antecedência. Se não couber hoje, você pode retomar sem culpa.',actions:[progress,later]};
  if(id==='later') return {text:'Combinado. Você pode voltar quando quiser. Estarei aqui para ajudar com o próximo passo.',actions:[]};
  return null;
}
export function mentorPreference(owner,storage,activeOwner) {
  try {return !!owner && owner!=='guest' && owner===activeOwner() && storage.getItem(MENTOR_CONSENT)==='yes';} catch{return false;}
}
export function setMentorPreference(owner,enabled,storage,activeOwner) {
  try {if(!owner||owner==='guest'||owner!==activeOwner())return false; if(enabled)storage.setItem(MENTOR_CONSENT,'yes');else {storage.removeItem(MEAL_CONSENT);storage.removeItem('cora_movement_local_v1');storage.removeItem(MENTOR_CONSENT);}return true;}catch{return false;}
}
