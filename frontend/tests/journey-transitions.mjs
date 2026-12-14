import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const src=n=>readFileSync(new URL('../src/utils/'+n+'.js',import.meta.url),'utf8');
const data=new Map(); globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
const account=url(src('accountStorage')); const editorial=url(src('editorialProgress').replace('@/utils/accountStorage',account));
const journey=url(src('journeyProgress').replace('./editorialProgress',editorial));
const {mergeJourneyProgress,firstPendingWeek,weekAccess,weekRoute,nextWeekRoute,weekFrameQuery,includeEditorialProgress,readJourneyProgress,journeyProgressKey}=await import(journey);
const {bindAccount,accountStorage}=await import(account); const {getMomentEntry}=await import(url(src('meuMomento')));
localStorage.setItem('menopausa_user_id','A'); bindAccount('A');
// Exhaustive combinations of completed weeks: stale pointers never skip a gap or erase history.
for(let mask=0;mask<4096;mask++){
 const done=Array.from({length:12},(_,i)=>i+1).filter(w=>mask&(1<<(w-1)));
 const expected=Array.from({length:12},(_,i)=>i+1).find(w=>!done.includes(w))||12;
 const p=mergeJourneyProgress({completedWeeks:done.slice(0,6),currentWeek:12},{completed_weeks:done.slice(6),current_week:12});
 assert.equal(p.currentWeek,expected); assert.deepEqual(p.completedWeeks,done); assert.equal(firstPendingWeek(done),expected);
 for(let w=1;w<=12;w++){
  assert.equal(weekAccess(w,p,done.includes(w)?7:0),done.includes(w)?'review':w===expected?'active':'consultation');
  if(done.includes(w))assert.equal(weekAccess(w,p,2),'history');
  if(w<12) assert.equal(nextWeekRoute(w,p),weekRoute(w+1,done.includes(w)&&w+1===expected&&!done.includes(w+1)?'diaria':'semana'));
 }
}
for(let w=1;w<=12;w++){
 assert.equal(weekRoute(w),`/semana-${w}?conteudos=1&visao=diaria`);
 for(let d=1;d<=7;d++){
  const focus='dia-'+d;
  assert.equal(weekFrameQuery({focus}), '#'+focus);
  assert.equal(weekFrameQuery({focus,view:'diaria'}), '?visao=diaria');
  assert.equal(weekFrameQuery({focus,view:'semana'}), '#'+focus);
  assert.equal(weekFrameQuery({focus,view:'diaria',readOnly:true}), '?consulta=1#'+focus);
  assert.equal(getMomentEntry(`?semana=${w}&foco=${focus}&visao=semana`).back,`/semana-${w}?conteudos=1&foco=${focus}&visao=semana`);
 }
}
assert.equal(weekFrameQuery({continuity:true}),'#continuity');assert.equal(weekFrameQuery({readOnly:true,continuity:true}),'?consulta=1#continuity');assert.equal(weekFrameQuery({focus:'mudancas',activityFocus:true}),'?visao=diaria');
assert.equal(nextWeekRoute(12,{completedWeeks:[]}),'/fluxo-4d?section=inicio');
// A real locally completed week opens the next week even before a network response.
accountStorage.setItem('rpa_s1',JSON.stringify({dn:Array(7).fill(true)}));
let p=includeEditorialProgress(readJourneyProgress('A'));assert.deepEqual(p.completedWeeks,[1]);assert.equal(p.currentWeek,2);assert.equal(nextWeekRoute(1,p),weekRoute(2));
localStorage.setItem(journeyProgressKey('A'),JSON.stringify({completedWeeks:[1,3,12],currentWeek:12}));p=includeEditorialProgress(readJourneyProgress('A'));assert.deepEqual(p.completedWeeks,[1,3,12]);assert.equal(p.currentWeek,2);assert.equal(weekAccess(12,p,0),'history');
localStorage.setItem('menopausa_user_id','B');bindAccount('B');assert.equal(includeEditorialProgress(readJourneyProgress('B')).currentWeek,1);
// The shared iframe storage itself rejects writes and removals in consultation.
const bridge=readFileSync(new URL('../public/weekly-storage.js',import.meta.url),'utf8');
function frame(search){const window={location:{search},parent:{}};vm.runInNewContext(bridge,{window,localStorage,URLSearchParams,encodeURIComponent});return window.weeklyStorage;}
localStorage.setItem('menopausa_token','fixture');const regular=frame('?visao=diaria');regular.setItem('test','saved');const consult=frame('?consulta=1');assert.equal(consult.getItem('test'),'saved');assert.throws(()=>consult.setItem('test','overwritten'),/Consulta/);assert.throws(()=>consult.removeItem('test'),/Consulta/);assert.equal(regular.getItem('test'),'saved');localStorage.setItem('menopausa_user_id','A');assert.throws(()=>regular.setItem('test','cross-account'));
console.log('PASS: 4096 completion combinations, 49152 week-access decisions, 84 legacy day links and support returns, all 11 transitions including phase boundaries, local/remote gaps, consultation write guard and account isolation.');
