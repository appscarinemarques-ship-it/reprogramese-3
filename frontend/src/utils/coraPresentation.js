// Local presentation only. Never store dialogue text, scores or timestamps of health records.
export const HOME_CONSENT='cora_mentor_home_v1';
export const MENTOR_PAUSE='cora_mentor_pause_v1';
export const MENTOR_CHANGED='reprograme:cora-preferences';
const DAY=86400000;
const copy={
  focus:['Podemos adaptar um pequeno cuidado ao que você quer priorizar.','Que tal escolher um passo que faça sentido para sua rotina?'], 
  movement_consistency:['Vale reconhecer o movimento que coube na sua rotina.','Que tal observar o que tornou seu movimento possível?'],
  meal_observation:['Quer explorar combinações que caibam na sua rotina?','Há ideias no catálogo para variar suas refeições, sem cobrança.'],
  stress:['Que tal reservar um momento de pausa?','Um pequeno intervalo de cuidado também faz parte da jornada.'],
  emotionalUrge:['Que tal revisitar uma prática de observação?','Há espaço para observar seus hábitos sem culpa ou compensação.'],
  restartDifficulty:['Escolha um cuidado que caiba no seu dia.','Um passo menor também é um passo possível.'],
  energy_progress:['Que tal reconhecer o que tem ajudado sua rotina?','Vale observar quais escolhas estão fazendo sentido para você.'],
  consistency:['Que tal reconhecer o caminho que você está construindo?','Cada cuidado possível merece ser valorizado.'],
  maintenance:['Qual hábito você gostaria de sustentar nesta semana?','Sua rotina continua sendo construída no seu ritmo.'],
  task:['Precisa adaptar a atividade de hoje ao tempo que tem?','Podemos encontrar um jeito de encaixar um pequeno cuidado na sua rotina.'],
  phase:['Que tal reconhecer o que você aprendeu nesta fase?','Leve consigo o que fez sentido para sua rotina.'],
  review:['Que tal observar o que funcionou e o que deseja ajustar?','Podemos conversar sobre os hábitos que você quer sustentar.'],
  complete_history:['Seus aprendizados continuam disponíveis.','Podemos escolher um próximo cuidado, no seu ritmo.'],
  waiting:['Que tal levar um aprendizado para a sua rotina?','Você pode aproveitar o que já aprendeu, sem pressa.'],
};
const validOwner=(owner,active)=>!!owner&&owner!=='guest'&&owner===active();
export function homeMentorEnabled(owner,storage,active){try{return validOwner(owner,active)&&storage.getItem(HOME_CONSENT)==='yes';}catch{return false;}}
export function setHomeMentorEnabled(owner,enabled,storage,active){try{if(!validOwner(owner,active))return false;if(enabled)storage.setItem(HOME_CONSENT,'yes');else storage.removeItem(HOME_CONSENT);return true;}catch{return false;}}
export function mentorPaused(owner,storage,active,now=Date.now()) {try{if(!validOwner(owner,active))return true;const until=Number(storage.getItem(MENTOR_PAUSE));return Number.isFinite(until)&&until>now&&until<=now+7*DAY;}catch{return true;}}
export function pauseMentor(owner,storage,active,now=Date.now()){try{if(!validOwner(owner,active))return false;storage.setItem(MENTOR_PAUSE,String(now+7*DAY));return true;}catch{return false;}}
export function clearMentorPause(owner,storage,active){try{if(!validOwner(owner,active))return false;storage.removeItem(MENTOR_PAUSE);return true;}catch{return false;}}
export function homeMentorCard({enabled=false,paused=false,mentor=null,now=new Date()}={}){
  // Home copy never reveals a symptom, score or count. The full explanation is in the private chat.
  // Avoid duplicating the task, phase, return or review CTA already present in the dashboard.
  const options=enabled&&!paused&&copy[mentor?.kind];
  if(!options)return {personalized:false,text:'Um espaço para adaptar os aprendizados à sua rotina, no seu ritmo.'};
  return {personalized:true,text:options[now.getDate()%options.length]};
}
