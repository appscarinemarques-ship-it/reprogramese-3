// Read-only, in-memory native bridge. No health payload leaves the device.
export const HEALTH_TYPES=['steps','distance','sleep','heartRate','restingHeartRate','workouts'];
export const dayKey=(date=new Date())=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
export function nativeHealth(cap=globalThis.Capacitor){return cap?.isNativePlatform?.() && ['android','ios'].includes(cap.getPlatform?.()) ? cap.Plugins?.Health || null : null;}
export const validNumber=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
export function unionMinutes(intervals,start,end){const lo=+new Date(start),hi=+new Date(end);if(!Number.isFinite(lo)||!Number.isFinite(hi)||hi<=lo)return null;const a=intervals.map(x=>[Math.max(lo,+new Date(x.startDate)),Math.min(hi,+new Date(x.endDate))]).filter(([s,e])=>Number.isFinite(s)&&Number.isFinite(e)&&e>s).sort((a,b)=>a[0]-b[0]);if(!a.length)return null;let total=0,[s,e]=a[0];for(const [x,y] of a.slice(1)){if(x<=e)e=Math.max(e,y);else{total+=e-s;[s,e]=[x,y];}}return Math.round((total+e-s)/60000);}
const asleep=new Set(['asleep','light','deep','rem','core','asleepUnspecified']);
export function sleepMinutes(samples,start,end){const items=(samples||[]).flatMap(s=>s.stages?.length?s.stages.filter(x=>asleep.has(x.stage)):asleep.has(s.sleepState)?[s]:[]);return unionMinutes(items,start,end);}
export function trend(rows,key){const values=rows.map(r=>validNumber(r[key])).filter(x=>x!==null);return values.length?{count:values.length,average:Math.round(values.reduce((a,b)=>a+b,0)/values.length)}:null;}
const call=async(fn)=>{try{return await fn();}catch{return null;}};
export async function readRhythm(plugin,{now=new Date(),days=7,types=HEALTH_TYPES}={}){
 const current=new Date(now); const start=new Date(current);start.setHours(0,0,0,0);start.setDate(start.getDate()-Math.min(30,Math.max(1,days))+1);
 const rows=[];for(let d=new Date(start);d<=current;d.setDate(d.getDate()+1)){const next=new Date(d);next.setDate(next.getDate()+1); const end=new Date(Math.min(+next,+current));rows.push({date:dayKey(d),startDate:d.toISOString(),endDate:end.toISOString(),steps:null,distance:null,heartRate:null,restingHeartRate:null,sleep:null,exercise:null});}
 // Daily totals use platform aggregation instead of summing overlapping sources.
 const aggregateTypes=['steps','distance','heartRate','restingHeartRate'].filter(k=>types.includes(k));
 await Promise.all(aggregateTypes.map(async k=>{const response=await call(()=>plugin.queryAggregated({dataType:k,startDate:start.toISOString(),endDate:current.toISOString(),bucket:'day',aggregation:k==='steps'||k==='distance'?'sum':'average'}));for(const sample of response?.samples||[]){const row=rows.find(r=>r.date===dayKey(new Date(sample.startDate)));if(row)row[k]=validNumber(sample.value);}}));
 // Sleep assigned to local wake-day, within noon-to-noon windows. No assumption that in-bed equals asleep.
 if(types.includes('sleep')){const from=new Date(start);from.setDate(from.getDate()-1);from.setHours(12,0,0,0);const result=await call(()=>plugin.readSamples({dataType:'sleep',startDate:from.toISOString(),endDate:current.toISOString(),limit:10000}));if(result?.samples?.length<10000)for(const row of rows){const end=new Date(row.startDate);end.setHours(12,0,0,0);const begin=new Date(end);begin.setDate(begin.getDate()-1);row.sleep=sleepMinutes(result.samples,begin,new Date(Math.min(+end,+current)));}}
 if(types.includes('workouts')){const result=await call(()=>plugin.queryWorkouts({startDate:start.toISOString(),endDate:current.toISOString(),limit:1000}));if(result?.workouts && !result.anchor && result.workouts.length<1000)for(const row of rows)row.exercise=unionMinutes(result.workouts,row.startDate,row.endDate);}
 return rows;
}
