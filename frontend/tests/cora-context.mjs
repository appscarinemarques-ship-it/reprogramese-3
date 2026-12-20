import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=n=>readFileSync(new URL('../src/utils/'+n+'.js',import.meta.url),'utf8');
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const data=new Map(); globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v))};
const account=url(src('accountStorage'));
const editorial=url(src('editorialProgress').replace('@/utils/accountStorage',account));
const journey=url(src('journeyProgress').replace('./editorialProgress',editorial));
const catalog=JSON.parse(readFileSync(new URL('../src/data/DailyPreview.generated.json',import.meta.url),'utf8'));
const home=url(src('dailyHome').replace("import catalog from '../data/DailyPreview.generated.json';",'const catalog='+JSON.stringify(catalog)+';').replace('./editorialProgress',editorial).replace('./journeyProgress',journey));
const cora=url(src('coraContext').replace('./dailyHome',home).replace('./journeyProgress',journey).replace('./editorialProgress',editorial));
const {coraContext}=await import(cora); const {bindAccount,accountStorage}=await import(account);
const {homeJourney}=await import(home); const {journeyProgressKey}=await import(journey);
const args={userId:'A',consent:true,page:'inicio',timeOfDay:'morning'};
const basic={page_context:'inicio',time_of_day:'morning',share_journey:false};
localStorage.setItem('menopausa_user_id','A');bindAccount('A');
assert.deepEqual(coraContext({...args,consent:false},()=>{throw Error('read not authorized');}),basic);
assert.deepEqual(coraContext({...args,userId:'B'},()=>{throw Error('wrong owner');}),basic);
for(let week=1;week<=12;week++)for(let day=1;day<=7;day++){
 const done=Array.from({length:week-1},(_,i)=>i+1);
 const read=w=>({completedDays:w===week?Array.from({length:day-1},(_,i)=>i+1):[],nextDay:w===week?day:1,waiting:false,taskIndex:w===week?day-1:0,secret:'private'});
 const p=()=>({currentWeek:week,completedWeeks:done});
 const result=coraContext(args,p,read); assert.deepEqual(result.journey,{week,day,state:'active',activity_index:day-1});
 assert.deepEqual(homeJourney(week,done,read).preview,catalog[week-1][result.journey.activity_index]);assert(!JSON.stringify(result).includes('private'));
}
for(const [week,index] of [[1,4],[3,2]]){
 data.clear();localStorage.setItem('menopausa_user_id','A');bindAccount('A');
 localStorage.setItem(journeyProgressKey('A'),JSON.stringify({completedWeeks:Array.from({length:week-1},(_,i)=>i+1)}));
 const order=[index,...[0,1,2,3,4,5].filter(i=>i!==index),6];
 const key=week===1?'rpa_s1':'rpa_s3_stress';
 accountStorage.setItem(key,JSON.stringify({dn:Array(7).fill(false),dailyOrder:order,start:'2020-01-01',completedOn:[],privateText:'do not send'}));
 const result=coraContext(args); assert.equal(result.journey.activity_index,index); assert.equal(result.journey.day,1); assert(!JSON.stringify(result).includes('do not send'));
}
let read=w=>({completedDays:w===1?[1]:[],nextDay:w===1?2:1,waiting:w===1,taskIndex:0});
assert.deepEqual(coraContext(args,()=>({currentWeek:1,completedWeeks:[]}),read).journey,{week:1,day:1,state:'waiting'});
assert.deepEqual(coraContext(args,()=>({currentWeek:12,completedWeeks:Array.from({length:12},(_,i)=>i+1)}),read).journey,{week:12,day:7,state:'complete'});
assert.deepEqual(coraContext({...args,consent:false}),basic);
const chat=readFileSync(new URL('../src/components/CoraChat.jsx',import.meta.url),'utf8');
assert(chat.includes('Authorization:`Bearer ${token}`'));assert(chat.includes('useState(false)'));assert(chat.includes('active.current?.abort()'));assert(chat.includes('if(!allowAI)'));assert(chat.includes('if(!e.target.checked){resetConversation();setShareJourney(false);setShareMemory(false);}'));assert(!chat.includes('/api/cora/user-context/'));assert(!chat.includes('recent_symptom:'));
console.log('PASS: 84 day contexts, canonical matching, personalization 1/3, waiting, complete, denied consent, owner isolation, minimized payload and authenticated request wiring (static).');
