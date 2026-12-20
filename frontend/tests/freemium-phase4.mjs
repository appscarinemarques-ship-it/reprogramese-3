import assert from 'node:assert/strict';
import fs from 'node:fs';
import {localDate,reviewDate,readReviews,saveReview,MAINTENANCE_KEY} from '../src/utils/maintenance.mjs';
assert.equal(localDate(new Date(2026,11,19,8)), '2026-12-19');assert.equal(reviewDate('2026-12-29'),'2027-01-05');
assert.equal(saveReview([], {worked:' ',adjust:''}),null);
let h=saveReview([],{worked:'rotina',adjust:' '},'2026-12-19');h=saveReview(h,{worked:'ajuste',adjust:'menos pressão'},'2026-12-19');assert.equal(h.length,1);h=saveReview(h,{worked:'novo',adjust:''},'2026-12-26');assert.equal(h.length,2);assert.equal(h[0].date,'2026-12-26');assert.equal(readReviews({getItem:k=>k===MAINTENANCE_KEY?JSON.stringify(h):null}).length,2);assert.deepEqual(readReviews({getItem:()=>'{bad'}),[]);
const catalog=JSON.parse(fs.readFileSync('../backend/data/private_recipe_catalog.json'));assert.equal(catalog.recipes.length,593);assert.equal(Object.keys(catalog.plans).length,9);
const free=JSON.parse(fs.readFileSync('src/data/FreemiumReceitas.json'));assert.equal(free.length,50);assert(free.every(id=>catalog.recipes.some(r=>String(r.id)===id)));
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(dir+'/'+e.name):[dir+'/'+e.name]);}
for(const f of walk('src').filter(x=>/\.(?:js|jsx|mjs)$/.test(x)&&!x.includes('/data/')&&!/\.test\./.test(x))){const t=fs.readFileSync(f,'utf8');assert(!/from\s*['"][^'"]*(?:CatalogoReceitas|NutricaoGuiadaPlanos|NutricaoGuiadaSemana[23]|NutricaoGuiadaFase[23])['"]/.test(t),f);}
const land=fs.readFileSync('src/pages/LandingPage.jsx','utf8');assert(land.includes('data?.freemium_staging === true'));assert(land.includes('R$ 147,00'));assert(land.includes('Sem cartão'));assert(land.includes('href="/registo"'));
const samples=JSON.parse(fs.readFileSync('../backend/data/audio_samples/catalog.json'));assert.equal(samples.length,2);for(const x of samples)assert(fs.statSync('../backend/data/audio_samples/'+x.file).size<1500000);
console.log('PASS: review date, edit/history, 593 private recipes and 9 plans, 50 curated, runtime import scan, staging landing and two real audio excerpts. Not a compiled-bundle/browser test.');
