export const WEEK_TOOLS = Object.freeze({1:'adjust',2:'adjust',3:'adjust',4:'plate',5:'hunger',6:'adjust',7:'adjust',8:'thought',9:'letter',10:'adjust',11:'adjust',12:'letter'});
export const WEEK_LABELS = Object.freeze({1:'Ajustes para dormir',2:'Conforto digestivo',3:'Pausa e regulação',4:'Ordem do prato',5:'Entender minha vontade de comer',6:'Ajustes de hidratação',7:'Força e recuperação',8:'Detector de Sabotadores',9:'Carta de Reconexão',10:'Ajustes para imprevistos',11:'Retomar minha rotina',12:'Carta de Reconexão'});
const validWeek = n => Number.isInteger(n) && n >= 1 && n <= 12;
export function getPriorities(questions, answers) {
  const seen = new Set();
  return questions.map((q,i)=>({q,v:answers[i]})).filter(x=>x.v===2||x.v===3).sort((a,b)=>b.v-a.v).filter(x=>{if(seen.has(x.q[2]))return false;seen.add(x.q[2]);return true;});
}
export function weekLink(week, section) {
  if (!validWeek(week)) return '/fluxo-4d?section=home';
  return `/semana-${week}?conteudos=1${section ? '&foco='+section : ''}`;
}
export function getMomentEntry(search) {
  const params=new URLSearchParams(search);
  const week=Number(params.get('semana'));
  const valid=validWeek(week);
  const requested=params.get('ferramenta');
  const tool=['quiz','hunger','thought','letter','adjust','plate','map','wave','attention','cards','environment','continuity','reflection'].includes(requested)?requested:'home';
  const focus=params.get('foco');
  const view=params.get('visao');
  const validFocus=valid&&(weekAnchor(week,focus)||/^dia-[1-7]$/.test(focus||''));
  const back=valid?weekLink(week,validFocus?focus:undefined)+(['diaria','semana'].includes(view)?'&visao='+view:'')+(params.get('origem')==='fechamento'&&week<12?'&fechamento=1':''):'/fluxo-4d?section=inicio';
  return {week:valid?week:null,tool,back};
}
export function hungerMessage(values) {
  let text=values.includes('physical')?'Cuide da alimentação agora, sem precisar esperar. ':'Se estiver com fome ou precisar de uma refeição, coma. ';
  if(values.includes('emotion'))text+='Se desejar, reconheça a emoção e procure também outra forma de apoio, como conversar ou respirar confortavelmente. ';
  if(values.includes('specific'))text+='Querer um alimento específico não exclui fome. ';
  return text+'Você pode escolher comer e cuidar da emoção ao mesmo tempo.';
}

// Os IDs abaixo são âncoras já existentes nos HTMLs semanais, sem modificar conteúdo ou desbloquear dias.
export function weekAnchor(week, focus) {
  if (!validWeek(week)) return '';
  if (focus === 'atividade') return week <= 3 ? 'mudancas' : week === 6 ? 'days' : 'challenges';
  if (focus === 'sono' && week === 1) return 'dia';
  if (focus === 'intestino' && week === 2) return 'registro';
  if (focus === 'respiracao' && week === 3) return 'pratica';
  if (focus === 'fome' && week === 5) return 'measure';
  return '';
}
