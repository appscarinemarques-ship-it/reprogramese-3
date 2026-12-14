// Test the actual projection using real account and editorial modules; stub only NutriScan history.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const src=n=>readFileSync(new URL('../src/utils/'+n+'.js',import.meta.url),'utf8');
const account=url(src('accountStorage'));
const editorial=url(src('editorialProgress').replace('@/utils/accountStorage',account));
const journey=url(src('journeyProgress').replace('./editorialProgress',editorial));
const history=url('export const readNutriScanHistory=()=>[];');
const progress=url(src('progress').replace('./accountStorage',account).replace('./editorialProgress',editorial).replace('./journeyProgress',journey).replace('./nutriscanStorage',history));
const data=new Map();globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v))};
const {bindAccount,accountStorage}=await import(account);const {localSources,combine}=await import(progress);
const date='2026-12-13';localStorage.setItem('menopausa_user_id','A');bindAccount('A');
accountStorage.setItem('reprograme.sustentar.s11.v1',JSON.stringify({done:[true,true,false,false,false,false,false],completedOn:['2026-12-12',date,'','','','',''],effort:[4,2,0,0,0,0,0],fit:[2,5,0,0,0,0,0],checkDates:['2026-12-12',date,'','','','',''],journal:['RELATO_PRIVADO'],ritual:'RITUAL_PRIVADO',weeklyNote:'NOTA_PRIVADO'}));
const local=localSources('A');assert.equal(local.total,2);assert.equal(local.actions[date],1);assert.equal(local.actions['2026-12-12'],1);assert.deepEqual(local.weeklyCheckins[date],{restartDifficulty:2,restartFit:5});assert.deepEqual(local.weeklyCheckins['2026-12-12'],{restartDifficulty:4,restartFit:2});
const rows=combine({today:date,entries:[]},local);assert.equal(rows.length,2);assert.equal(rows.find(r=>r.date===date).actions,1);assert(!JSON.stringify({local,rows}).includes('PRIVADO'));
localStorage.setItem('menopausa_user_id','B');bindAccount('B');assert.equal(localSources('B').total,0);assert.deepEqual(localSources('B').actions,{});assert.throws(()=>localSources('A'));
console.log('PASS: Week 11 completion counts and history, private text excluded, account isolation.');
