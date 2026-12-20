export const CORA_PRINCIPLES=[['C','Consciência','Compreender antes de transformar.'],['O','Orientação','Encontrar caminhos possíveis.'],['R','Reconexão','Restabelecer o diálogo com o próprio corpo.'],['A','Autonomia','Cuidar de si sem depender de alguém.']];
export const CORA_EXPRESSIONS=['calma','acolhe','reflete','celebra','cuida'];
export const coraImage=expression=>`/branding/cora/${CORA_EXPRESSIONS.includes(expression)?expression:'calma'}.webp`;
export const expressionFor=kind=>['consistency','movement_consistency','energy_progress','phase','maintenance'].includes(kind)?'celebra':['stress','emotionalUrge','restartDifficulty'].includes(kind)?'cuida':['task','waiting','focus','meal_observation','review'].includes(kind)?'reflete':'acolhe';
export function coraInvitation({introduced,enabled,paused,mentor,page}){
 if(paused)return {text:'cora.',expression:'calma'};
 if(!introduced)return {text:'Quero me apresentar!',expression:'acolhe'};
 if(enabled&&mentor){const expr=expressionFor(mentor.kind);return {text:expr==='celebra'?'Vale reconhecer seu caminho.':expr==='cuida'?'Vamos encontrar um caminho possível?':expr==='reflete'?'Tenho uma ideia para sua jornada.':'Vamos conversar?',expression:expr};}
 if(page==='receitas'||page==='alimentacao-funcional')return {text:'Uma ideia para sua próxima refeição?',expression:'reflete'};
 if(page==='biblioteca')return {text:'Quer uma sugestão de leitura?',expression:'reflete'};
 if(page==='progresso')return {text:'Quer olhar para sua evolução comigo?',expression:'acolhe'};
 if(page==='meu-ritmo')return {text:'Quer conversar sobre movimento ou descanso?',expression:'acolhe'};
 if(page==='meu-momento')return {text:'Quer um momento para você?',expression:'cuida'};
 if(page==='jornada')return {text:'Podemos trazer o aprendizado para o seu dia.',expression:'reflete'};
 if(page==='jejum'||page==='glp1')return {text:'Posso ajudar você a entender o conteúdo.',expression:'reflete'};
 return {text:'Vamos conversar um pouco?',expression:'acolhe'};
}
export const safeCoraDestination=value=>typeof value==='string'&&/^\/(?:biblioteca(?:\?|$)|progresso(?:\?|$)|meu-ritmo(?:\?movimento=1$|$)|meu-momento(?:\?ferramenta=(?:map|wave|attention|cards|environment|continuity|reflection)$|$)|jejum-inteligente$|fluxo-4d(?:\?|$)|nutricao(?:\?|$)|nutricao-livre\/\d+(?:\?|$)|glp1-seguranca$|semana-\d+(?:\?|$))/.test(value)&&!value.includes('\\');
