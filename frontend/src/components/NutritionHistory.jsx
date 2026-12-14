import React, {useState} from 'react';
const day = d => { const x = new Date(d); return Number.isNaN(x.getTime()) ? '' : `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`; };
const metrics = [['protein','Proteínas','g'],['calories','Energia','kcal'],['carbs','Carboidratos','g'],['fat','Gorduras','g']];
export default function NutritionHistory({history=[],goals={}}) {
 const [date,setDate]=useState(()=>day(new Date()));
 const [source,setSource]=useState('all');
 const rows=history.filter(m=>day(m.timestamp||m.date)===date);
 const visible=rows.filter(m=>source==='all'||(source==='recipe'?m.type==='recipe':source==='manual'?m.manual&&m.type!=='recipe':!m.manual&&m.type!=='recipe'));
 return <section className="rp-history" aria-label="Histórico alimentar">
 <h2 style={{fontFamily:'Fraunces, serif'}}>Histórico alimentar</h2>
 <label>Data <input type="date" value={date} max={day(new Date())} onChange={e=>setDate(e.target.value)} /></label>
 <p>Resumo dos registros do dia. Valores nutricionais estimados; metas de referência quando não houver perfil personalizado.</p>
 <div className="rp-history-metrics">{metrics.map(([key,label,unit])=>{const known=rows.filter(m=>m[key]!=null&&m[key]!==''&&Number.isFinite(Number(m[key])));const total=known.reduce((a,m)=>a+Number(m[key]),0);const goal=Number(goals[key]);const diff=goal-total;return <div className="rp-history-metric" key={key}><strong>{label}</strong><div>{known.length?`${Math.round(total)} ${unit}`:'Sem dados'}</div>{known.length>0&&goal>0&&<><progress style={{width:'100%',accentColor:'var(--rp-sage)'}} max={goal} value={Math.min(goal,Math.max(0,total))}/><small>{diff>=0?'Restam':'Acima da meta'} {Math.round(Math.abs(diff))} {unit}</small></>}{known.length<rows.length&&<small> Dados incompletos</small>}</div>})}</div>
 <label>Origem <select value={source} onChange={e=>setSource(e.target.value)}><option value="all">Todos</option><option value="photo">Foto</option><option value="recipe">Receitas</option><option value="manual">Manual</option></select></label>
 {visible.length===0?<p>Nenhum registro para esta seleção.</p>:<ul>{visible.map((m,i)=><li key={`${m.id}-${i}`}>{m.foodName||m.recipeName||'Refeição'} — {m.type==='recipe'?'Receita':m.manual?'Manual':'Foto'}</li>)}</ul>}
 </section>;
}
