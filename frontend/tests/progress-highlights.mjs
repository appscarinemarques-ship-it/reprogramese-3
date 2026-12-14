import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const src=n=>readFileSync(new URL('../src/utils/'+n+'.js',import.meta.url),'utf8');
const {progressHighlights}=await import(url(src('progressHighlights')));
assert.deepEqual(progressHighlights([]),[]);
assert.deepEqual(progressHighlights([{date:'2026-12-13',weight:75,actions:7,win:'PRIVADO',symptom:'PRIVADO',letter:'PRIVADO'}]),[]);
const rows=[{date:'2026-12-13',sleep:0,mood:5,energy:2,lunchEnergy:5,digestion:4,bloating:1,hunger:5,satisfaction:2,sweetUrge:3,stress:4,emotionalUrge:2,movementChoice:'Caminhar',movementEffort:'Confortável',restartDifficulty:4,restartFit:2,private:'PRIVADO'},
 {date:'2026-12-10',sleep:7,energy:4,lunchEnergy:1,restartDifficulty:2,restartFit:5},
 {date:'2026-12-13',energy:3},
 {date:'2026-12-12',sleep:25,mood:0,stress:NaN,energy:'5',movementChoice:'PRIVADO',movementEffort:'PRIVADO',restartFit:6},
 {date:'invalid',energy:5}];
const before=structuredClone(rows);const highlights=progressHighlights(rows);assert.deepEqual(rows,before);
assert.equal(highlights.length,7);assert(!JSON.stringify(highlights).includes('PRIVADO'));
const all=Object.fromEntries(highlights.flatMap(g=>g.observations.map(o=>[o.key,o])));
assert.equal(all.sleep.latest.value,0);assert.equal(all.sleep.count,2);assert.equal(all.mood.count,1);
assert.deepEqual(all.energy,{key:'energy',kind:'number',latest:{date:'2026-12-13',value:3},first:{date:'2026-12-10',value:4},count:2});
assert.equal(all.lunchEnergy.latest.value,5);assert.equal(all.restartFit.count,2);assert.equal(all.movementChoice.kind,'category');assert.equal(all.movementChoice.count,1);
assert.equal(progressHighlights([{date:'2026-12-13',energy:3}]).length,1);
// Real account storage -> existing progress rows -> read-only summary; no account leakage.
const storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
const account=url(src('accountStorage'));
const editorial=url(src('editorialProgress').replace('@/utils/accountStorage',account));
const journey=url(src('journeyProgress').replace('./editorialProgress',editorial));
const history=url('export const readNutriScanHistory=()=>[];');
const progress=url(src('progress').replace('./accountStorage',account).replace('./editorialProgress',editorial).replace('./journeyProgress',journey).replace('./nutriscanStorage',history));
const {bindAccount,accountStorage}=await import(account);const {localSources,combine,shift}=await import(progress);
const today='2026-12-13';localStorage.setItem('menopausa_user_id','A');bindAccount('A');
accountStorage.setItem('rpa_s1',JSON.stringify({dn:[1,1],checkDates:['2026-12-03',today],completedOn:['2026-12-03',today],e:[2,4],i:[3,2],private:'PRIVADO'}));
const combined=combine({today,entries:[]},localSources('A'));
assert.equal(progressHighlights(combined).find(g=>g.id==='energy').observations[0].count,2);
assert.equal(progressHighlights(combined.filter(r=>r.date>=shift(today,-6))).find(g=>g.id==='energy').observations[0].count,1);
localStorage.setItem('menopausa_user_id','B');bindAccount('B');assert.deepEqual(progressHighlights(combine({today,entries:[]},localSources('B'))),[]);
// Authentication of GET/PUT/DELETE, account/token mismatch, stale response and 401.
const sanitize=url(src('sanitize'));const {requestProgress}=await import(url(src('progressApi').replace('./sanitize',sanitize)));
const token=id=>'e30.'+Buffer.from(JSON.stringify({user_id:id,exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.test';
const a={user_id:'A',token:token('A')},b={user_id:'B',token:token('B')};
localStorage.setItem('menopausa_user_id','A');localStorage.setItem('menopausa_token',a.token);bindAccount('A');
let calls=[];globalThis.fetch=async(path,options)=>{calls.push({path,options});return {ok:true,json:async()=>({ok:true})};};
for(const [path,method,body] of [['','GET'],['/'+today,'PUT',{sleep:7}],['/'+today+'?revision=abc','DELETE']]){
 assert.deepEqual(await requestProgress(a,path,method,body),{ok:true});const req=calls.at(-1);assert.equal(req.options.headers.Authorization,'Bearer '+a.token);assert.equal(req.options.method,method);assert.equal(req.options.cache,'no-store');if(body)assert.deepEqual(JSON.parse(req.options.body),body);
}
await assert.rejects(requestProgress(b));assert.equal(calls.length,3);
localStorage.setItem('menopausa_token',b.token);await assert.rejects(requestProgress(a));assert.equal(calls.length,3);
await assert.rejects(requestProgress({user_id:'A',token:b.token}));assert.equal(calls.length,3);
localStorage.setItem('menopausa_token',a.token);globalThis.fetch=async()=>({ok:false,status:401});await assert.rejects(requestProgress(a),/Entre novamente/);
globalThis.fetch=async()=>({ok:true,json:async()=>{localStorage.setItem('menopausa_user_id','B');localStorage.setItem('menopausa_token',b.token);return {private:'A'};}});await assert.rejects(requestProgress(a),/Sessão alterada/);
console.log('PASS: seven read-only groups, missing and invalid data, dates, neutral scales, private text excluded, account isolation, authenticated GET/PUT/DELETE and stale response.');
