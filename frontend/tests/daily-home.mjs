import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const src=n=>readFileSync(new URL('../src/utils/'+n+'.js',import.meta.url),'utf8');
const data=new Map();globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v))};
const account=url(src('accountStorage'));
const editorial=url(src('editorialProgress').replace('@/utils/accountStorage',account));
const catalog=JSON.parse(readFileSync(new URL('../src/data/DailyPreview.generated.json',import.meta.url),'utf8'));
const journey=url(src('journeyProgress').replace('./editorialProgress',editorial));
const home=url(src('dailyHome').replace("import catalog from '../data/DailyPreview.generated.json';",'const catalog='+JSON.stringify(catalog)+';').replace('./editorialProgress',editorial).replace('./journeyProgress',journey));
const {bindAccount,accountStorage}=await import(account);
const {readEditorialProgress}=await import(editorial);
const {dailyRoute,homeJourney}=await import(home);
const engine=require('../public/semana-1-motor.js');
localStorage.setItem('menopausa_user_id','A');bindAccount('A');
const put=(key,state)=>accountStorage.setItem(key,JSON.stringify(state));
const stamp=new Date().toLocaleDateString('sv-SE');
const keys=['rpa_s1','rpa_s2','rpa_s3_stress','reprograme-se-semana4-glicemia-v1','reprograme-se-semana5-saciedade-v1','rpa_s6','reprograme.fortalecer.s7.movimento.v1','reprograme.fortalecer.s8.gatilhos.v1','reprograme.fortalecer.s9.imagem.v1','reprograme.sustentar.s10.encontros.v1','reprograme.sustentar.s11.v1','reprograme.sustentar.s12.v1'];
for(let w=1;w<=12;w++){
  assert.equal(dailyRoute(w),`/semana-${w}?conteudos=1&visao=diaria`);
  for(let i=0;i<7;i++){
    data.clear();localStorage.setItem('menopausa_user_id','A');
    const done=Array.from({length:7},(_,j)=>j<i),dates=done.map(v=>v?'2020-01-02':'');
    put(keys[w-1],{start:'2020-01-01',dn:done,done:w===6?dates:done,completedOn:dates});
    const model=homeJourney(w,Array.from({length:w-1},(_,j)=>j+1));
    assert.deepEqual(model.preview,catalog[w-1][i]);assert.equal(model.globalDay,(w-1)*7+i+1);assert.equal(model.total,(w-1)*7+i);
  }
}
for(const w of [1,3]){
 data.clear();localStorage.setItem('menopausa_user_id','A');
 const state={start:stamp,dn:Array(7).fill(false),completedOn:Array(7).fill('')};
 state.dailyOrder=engine.recommend(state,w===1?4:1);put(keys[w-1],state);
 assert.deepEqual(homeJourney(w,Array.from({length:w-1},(_,i)=>i+1)).preview,catalog[w-1][w===1?4:1]);
 state.dn[0]=true;state.completedOn[0]=stamp;put(keys[w-1],state);
 assert.equal(homeJourney(w,Array.from({length:w-1},(_,i)=>i+1)).waiting,true);assert.equal(homeJourney(w,Array.from({length:w-1},(_,i)=>i+1)).preview,null);
 assert.equal(homeJourney(w,Array.from({length:w-1},(_,i)=>i+1)).tomorrowTitle,catalog[w-1][state.dailyOrder[1]].title);
 state.start='2020-01-01';state.completedOn[0]='2020-01-02';put(keys[w-1],state);
 assert.deepEqual(homeJourney(w,Array.from({length:w-1},(_,i)=>i+1)).preview,catalog[w-1][state.dailyOrder[1]]);
 state.dailyOrder=[0,0,2,3,4,5,6];put(keys[w-1],state);
 assert.equal(readEditorialProgress(w).taskIndex,1);
}
data.clear();localStorage.setItem('menopausa_user_id','A');
assert.equal(homeJourney(12,Array.from({length:12},(_,i)=>i+1)).total,84);
assert.equal(homeJourney(12,Array.from({length:12},(_,i)=>i+1)).complete,true);
assert.equal(homeJourney(12,[12]).week,1);
put(keys[0],{dn:[true,false,false,false,false,false,false],completedOn:[stamp],start:stamp});
assert.equal(homeJourney(1).total,1);
localStorage.setItem('menopausa_user_id','B');bindAccount('B');assert.equal(homeJourney(1).total,0);
assert.equal(dailyRoute(13),'/fluxo-4d?section=inicio');
const dashboard=readFileSync(new URL('../src/components/DashboardResumoHoje.jsx',import.meta.url),'utf8');assert(!dashboard.includes('MICROACOES'));
const routing=readFileSync(new URL('../src/pages/Home.jsx',import.meta.url),'utf8');assert(routing.includes('navigate(dailyRoute(week))'));
console.log('PASS: all 84 original previews, 12 daily routes, personalized weeks 1/3, wait and resume, invalid order, 84 completion, incomplete history, account isolation.');
