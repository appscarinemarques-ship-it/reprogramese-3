import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src=n=>readFileSync(new URL('../src/'+n,import.meta.url),'utf8');
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const {phaseRecognition}=await import(url(src('utils/phaseRecognition.js')));
for(let mask=0;mask<4096;mask++){
  const weeks=Array.from({length:12},(_,i)=>i+1).filter(w=>mask&(1<<(w-1)));
  const snapshot=JSON.stringify(weeks);
  const result=phaseRecognition(weeks);
  let count=0;
  for(let i=0;i<4;i++){
    const first=i*3+1;
    const expected=[first,first+1,first+2].filter(w=>weeks.includes(w)).length;
    assert.equal(result.phases[i].firstWeek,first);
    assert.equal(result.phases[i].lastWeek,first+2);
    assert.equal(result.phases[i].completed,expected);
    assert.equal(result.phases[i].complete,expected===3);
    if(expected===3)count++;
  }
  assert.equal(result.completedCount,count);assert.equal(result.journeyComplete,mask===4095);
  assert.equal(JSON.stringify(weeks),snapshot);
}
assert.equal(phaseRecognition([1,1,1,2,2,13,0,'3',null,NaN]).completedCount,0);
assert.equal(phaseRecognition(null).completedCount,0);
assert.equal(phaseRecognition([10,11,12]).journeyComplete,false);
assert.equal(phaseRecognition([10,11,12]).phases[3].complete,true);
assert.equal(phaseRecognition([1,2,3,6,7,8,9]).completedCount,2);
const data=new Map();globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v))};
const account=url(src('utils/accountStorage.js'));
const editorial=url(src('utils/editorialProgress.js').replace('@/utils/accountStorage',account));
const journey=url(src('utils/journeyProgress.js').replace('./editorialProgress',editorial));
const catalog=src('data/DailyPreview.generated.json');
const home=url(src('utils/dailyHome.js').replace("import catalog from '../data/DailyPreview.generated.json';",'const catalog='+catalog+';').replace('./editorialProgress',editorial).replace('./journeyProgress',journey));
const {bindAccount,accountStorage}=await import(account);
const {homeJourney}=await import(home);
localStorage.setItem('menopausa_user_id','A');bindAccount('A');
const mark=(n)=>accountStorage.setItem('rpa_s'+n,JSON.stringify({dn:Array(7).fill(true)}));
mark(1);mark(2);
accountStorage.setItem('rpa_s3_stress',JSON.stringify({dn:[true,true,true,true,true,true,false]}));
assert.equal(phaseRecognition(homeJourney(3).completedWeekNumbers).completedCount,0);
accountStorage.setItem('rpa_s3_stress',JSON.stringify({dn:Array(7).fill(true)}));
assert.equal(phaseRecognition(homeJourney(3).completedWeekNumbers).completedCount,1);
localStorage.setItem('menopausa_user_id','B');bindAccount('B');
assert.equal(phaseRecognition(homeJourney(1).completedWeekNumbers).completedCount,0);
assert.equal(phaseRecognition(homeJourney(1,[4,5,6]).completedWeekNumbers).phases[1].complete,true);
assert(src('components/DashboardResumoHoje.jsx').includes('phaseRecognition(model.completedWeekNumbers)'));
assert(src('components/Jornada12Semanas.jsx').includes('phaseRecognition(completedWeeks)'));
assert(src('pages/Home.jsx').includes('key={userId}'));
console.log('PASS: 4096 completion combinations, 16384 phase decisions, duplicates/invalid weeks, gaps, local progress, isolated accounts, remote/history completion, read-only input, component wiring.');
