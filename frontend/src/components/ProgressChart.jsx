import React,{useState} from 'react';
import {label,metrics,number,shift} from '../utils/progress';

export default function ProgressChart({rows,metric,today,period,goal}) {
  const points=rows.filter(row=>Number.isFinite(row[metric]));
  const [selected,pick]=useState(null);
  const [name,unit]=metrics[metric];
  if (!points.length) return <div className="pg-empty">Sem registros de {name.toLowerCase()} neste período.</div>;
  const last=points.at(-1),first=points[0];
  const item=points.find(p=>p.date===selected)||last;
  const values=points.map(p=>p[metric]);
  if(goal>0)values.push(+goal);
  const lo=Math.min(...values),hi=Math.max(...values);
  const rating=['mood','energy','bloating','digestion','stress','emotionalUrge','lunchEnergy','sweetUrge','hunger','satisfaction','restartDifficulty','restartFit'].includes(metric);
  const pad=Math.max((hi-lo)*.16,rating?0:1);
  const min=rating?1:Math.max(0,lo-pad),max=rating?5:hi+pad;
  const start=shift(today,1-period);
  const x=d=> 3+94*(Date.parse(d)-Date.parse(start))/86400000/(period-1);
  const y=v=> 93-86*(v-min)/(max-min);
  const delta=item[metric]-first[metric];
  const body=['weight','waist','hips'].includes(metric);
  return <div className="pg-chart">
    <div className="pg-readout"><div><strong>{number(item[metric])} <small>{unit}</small></strong> · {label(item.date)}{item.partial&&['protein','calories'].includes(metric)?' · parcial':''}{metric==='weight'&&item.baseline?' · cadastro':''}</div>
      <small>{body && item!==first ? (delta>0?'+':'')+number(delta)+' '+unit+' desde '+label(first.date):points.length+(points.length===1?' dia com registro':' dias com registro')}</small></div>
    <div className="pg-plot">
      {[max,(min+max)/2,min].map(v=><div key={v} style={{top:y(v)+'%'}}><span>{number(v)}</span></div>)}
      {goal>0&&<div className="pg-target" style={{top:y(goal)+'%'}}/>}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {points.map((p,i)=>{
          const prev=points[i-1];
          if(!prev)return null;
          const gap=shift(prev.date,1)!==p.date;
          return <line key={p.date} x1={x(prev.date)} y1={y(prev[metric])} x2={x(p.date)} y2={y(p[metric])} stroke="currentColor" strokeWidth="2.5" strokeDasharray={gap?'4 5':undefined} vectorEffect="non-scaling-stroke"/>;
        })}
      </svg>
      {points.map(p=><button key={p.date} type="button" style={{top:y(p[metric])+'%',left:x(p.date)+'%'}} onClick={()=>pick(p.date)} aria-pressed={item===p} aria-label={label(p.date)+' · '+number(p[metric])+' '+unit}/>)}
    </div>
    <div className="pg-axis"><span>{label(start)}</span><span>{label(shift(start,Math.floor(period/2)))}</span><span>Hoje</span></div>
    {points.length>1?<><select aria-label="Consultar um ponto" value={item.date} onChange={e=>pick(e.target.value)}>{points.map(p=><option key={p.date} value={p.date}>{label(p.date)} · {number(p[metric])} {unit}</option>)}</select>
      <small>Tracejado indica intervalo sem registros.{goal>0?' Linha verde indica a meta atual.':''}</small></>:<small>Com mais um dia registrado, você verá a variação.</small>}
  </div>;
}
