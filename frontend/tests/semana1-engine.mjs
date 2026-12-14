import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const E=require('../public/semana-1-motor.js');
const state=()=>({dn:Array(7).fill(0),completedOn:Array(7).fill(''),start:'2026-12-01'});
let cases=0;
for(const recommended of [0,1,2,4]){
 const s=state();assert.equal(E.apply(s,recommended,'initial'),true);assert.equal(s.dailyOrder[0],recommended);assert.equal(E.available(s,0,s.start),true);assert.equal(E.available(s,1,s.start),false);assert.equal(s.dailyOrder[6],6);assert.equal(new Set(s.dailyOrder).size,7);cases++;
 const finished=[];
 for(let i=0;i<7;i++){
  const stamp='2026-12-0'+(i+1);assert.equal(E.next(s),i);assert.equal(E.available(s,i,stamp),true);finished.push(s.dailyOrder[i]);s.dn[i]=1;s.completedOn[i]=stamp;
  if(i<6)assert.equal(E.available(s,i+1,stamp),false);
  assert.equal(E.apply(s,recommended,'initial'),false);
 }
 assert.equal(new Set(finished).size,7);assert.equal(finished.at(-1),6);cases++;
}
const legacy=state();legacy.dn[0]=1;legacy.completedOn[0]='2026-12-01';assert.deepEqual(E.order(legacy),[0,1,2,3,4,5,6]);E.apply(legacy,4,'new');assert.equal(legacy.dailyOrder[0],0);assert.equal(legacy.dailyOrder[1],4);assert.equal(E.available(legacy,1,'2026-12-13'),true);assert.equal(E.available(legacy,2,'2026-12-13'),false);cases++;
legacy.dailyOrder=[4,4,2,3,0,5,6];assert.deepEqual(E.order(legacy),[0,1,2,3,4,5,6]);cases++;
assert.equal(E.available(state(),-1,'2026-12-13'),false);assert.equal(E.available(state(),7,'2026-12-13'),false);cases++;
console.log(`${cases} cenários de regressão aprovados (ordem, personalização, legado, ausência, fechamento e limites).`);
