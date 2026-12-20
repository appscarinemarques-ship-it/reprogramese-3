// Educational tools. No model calls; sensitive reflections stay on this device.
export const BEHAVIOR_TOOLS = Object.freeze({map:['Meu mapa de gatilhos','Observe o contexto antes e depois de comer.'],wave:['A onda da vontade','Observe um impulso sem obrigação de resistir.'],attention:['Comer com atenção','Perceba fome, satisfação, sabor e conforto.'],cards:['Minhas estratégias de retomada','Guarde respostas que ajudam em momentos difíceis.'],environment:['Ambiente a meu favor','Facilite escolhas que cabem na sua rotina.'],continuity:['Meu plano de continuidade','Prepare-se para imprevistos e acompanhe seus aprendizados.'],reflection:['Um pensamento, outra perspectiva','Reflita sobre uma situação sem se julgar.']});
export const WEEK_BEHAVIOR = ['environment','map','wave','attention','map','attention','environment','reflection','cards','environment','cards','continuity'];
export const STRATEGIES = [
 ['Quando uma refeição sai do planejado','Uma escolha não decide as próximas. Posso retomar minha rotina sem compensar.'],
 ['Quando a balança não muda','Meu progresso inclui disposição, funcionalidade e hábitos, não apenas peso.'],
 ['Quando falta tempo','Posso escolher uma opção simples e suficiente, em vez de esperar o planejamento perfeito.'],
 ['Quando sinto pressão em um evento','Posso aproveitar a companhia e escolher o que quero comer, sem justificar minhas escolhas.'],
 ['Quando estou cansado','Posso cuidar da fome e do descanso; uma necessidade não anula a outra.'],
 ['Quando penso em desistir','Não preciso recuperar todos os dias de uma vez. Qual é o próximo passo possível?']];
export const ENVIRONMENT = ['Deixar ingredientes de refeições simples acessíveis','Organizar a próxima compra de acordo com minha rotina','Escolher um lugar confortável para comer quando possível','Planejar uma opção para dias corridos','Combinar apoio com alguém de confiança','Escolher uma alternativa de descanso ou lazer'];
export const keyFor = kind => 'behavior_tools_v1:'+kind;
export function summarize(rows) { const recent=rows.filter(r=>Date.now()-Date.parse(r.at)>=0&&Date.now()-Date.parse(r.at)<7*86400000);return {count:recent.length, days:new Set(recent.map(r=>r.at.slice(0,10))).size}; }
export const validScale = x => x === '' || (Number.isInteger(Number(x)) && Number(x)>=0 && Number(x)<=10);
export function makeRecord(kind, fields, now=new Date(), id=globalThis.crypto?.randomUUID?.()||String(Date.now())+'-'+Math.random().toString(36).slice(2)) { if(!Object.hasOwn(BEHAVIOR_TOOLS,kind)) throw Error('Ferramenta inválida'); const clean={}; for(const [k,v] of Object.entries(fields)) if(typeof v==='string')clean[k]=v.trim().slice(0,500); else if(Array.isArray(v))clean[k]=v.filter(x=>typeof x==='string').slice(0,12).map(x=>x.slice(0,150)); return {id,at:now.toISOString(),kind,fields:clean}; }
