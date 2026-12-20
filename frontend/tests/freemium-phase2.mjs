import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isEssential,weekAllowed,recipeAllowed,dayAllowed,essentialJourney,FREE_BOOK,FREE_TOOLS} from '../src/utils/freemium.mjs';
const free={subscription:{freemium_staging:true,tier:'essencial',active:false}};
const premium={subscription:{freemium_staging:true,tier:'premium',active:true,expires_at:'2999-01-01T00:00:00Z'}};
const expired={subscription:{freemium_staging:true,tier:'premium',active:true,expires_at:'2000-01-01T00:00:00Z'}};
assert(isEssential(free));assert(!isEssential(premium));assert(isEssential(expired));assert(!isEssential({subscription:{freemium_staging:false,tier:'essencial'}}));
for(let n=1;n<=12;n++){assert.equal(weekAllowed(true,n),n===1);assert(weekAllowed(false,n));}
for(let d=0;d<7;d++){assert.equal(dayAllowed(true,d),d===0);assert(dayAllowed(false,d));}
const ids=JSON.parse(readFileSync(new URL('../src/data/FreemiumReceitas.json',import.meta.url),'utf8'));
assert.equal(new Set(ids).size,50);assert(ids.every(x=>recipeAllowed(true,x,ids)));assert(!recipeAllowed(true,'NOT-FREE',ids));assert(recipeAllowed(false,'NOT-FREE',ids));
for(const id of ['13','16','15','5','17','18','38'])assert(ids.includes(id));
const model={week:2,day:1,globalDay:8,total:7,completedWeekNumbers:[1],dayAvailable:true,waiting:false,preview:{title:'Paid'},tomorrowTitle:'Paid tomorrow',complete:false};
const limited=essentialJourney(true,model);assert.equal(limited.week,1);assert.equal(limited.preview,null);assert.equal(limited.total,7);assert.deepEqual(limited.completedWeekNumbers,[1]);assert.equal(model.preview.title,'Paid');assert.equal(essentialJourney(false,model),model);
assert.equal(FREE_BOOK,'peso-invisivel');assert.deepEqual(FREE_TOOLS,['map','environment']);
console.log('PASS: staging-only UI, tier expiry, 12 week gates, seven planning-day gates, 50 unique recipes including guided-day alternatives, first-week completion without losing history, 2 free tools. Pure policy tests, not browser tests.');
