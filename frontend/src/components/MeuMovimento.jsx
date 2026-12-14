import React,{useEffect,useRef,useState} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {Footprints} from 'lucide-react';
import {accountStorage} from '@/utils/accountStorage';
import {activeOwner,mentorAuthorized} from '@/utils/coraLocalSnapshot';
import {ACTIVITIES,EFFORTS,movementToday,readMovement,writeMovement,deleteMovement,movementSummary,MOVEMENT_CHANGED} from '@/utils/movement';
import './MeuMovimento.css';
const empty=date=>({date,activity:'',minutes:'',effort:''});
export default function MeuMovimento({owner,period=7}){
 const location=useLocation(),ref=useRef(null),today=movementToday();
 const [formOpen,setFormOpen]=useState(()=>new URLSearchParams(location.search).get('movimento')==='1');
 const [rows,setRows]=useState([]),[ready,setReady]=useState(false),[draft,setDraft]=useState(()=>empty(today)),[notice,setNotice]=useState(''),[error,setError]=useState(''),[deleting,setDeleting]=useState(null);
 const load=()=>{try{if(!mentorAuthorized(owner))throw Error('Entre novamente.');const data=readMovement(owner,accountStorage,activeOwner);setRows(data);setReady(true);return data;}catch{setReady(false);setRows([]);setError('Não foi possível abrir os registros deste aparelho.');return [];}};
 useEffect(()=>{const data=load();const row=data.find(r=>r.date===today);setDraft(row?{...row,effort:row.effort||''}:empty(today));const refresh=()=>load();window.addEventListener('storage',refresh);return()=>window.removeEventListener('storage',refresh);},[owner,today]);
 useEffect(()=>{if(new URLSearchParams(location.search).get('movimento')==='1'){setFormOpen(true);ref.current?.scrollIntoView({block:'start'});ref.current?.focus({preventScroll:true});}},[location.search]);
 const summary=movementSummary(rows,today,period),existing=rows.find(r=>r.date===draft.date);
 const change=(key,value)=>{setDraft(d=>({...d,[key]:value}));setNotice('');setError('');};
 const save=e=>{e.preventDefault();setError('');setNotice('');try{if(!mentorAuthorized(owner))throw Error('Entre novamente.');const row={...draft,minutes:Number(draft.minutes),effort:draft.effort||null};const data=writeMovement(owner,accountStorage,activeOwner,row);setRows(data);setNotice('Registro salvo neste aparelho.');window.dispatchEvent(new Event(MOVEMENT_CHANGED));}catch(err){setError(err.message||'Não foi possível salvar.');}};
 const remove=date=>{try{if(!mentorAuthorized(owner))throw Error('Entre novamente.');const data=deleteMovement(owner,accountStorage,activeOwner,date);setRows(data);setDeleting(null);if(draft.date===date)setDraft(empty(date));setNotice('Registro excluído.');window.dispatchEvent(new Event(MOVEMENT_CHANGED));}catch{setError('Não foi possível excluir. Tente novamente.');}};
 const changeDate=date=>{const row=rows.find(r=>r.date===date);setDraft(row?{...row,effort:row.effort||''}:empty(date));setNotice('');setError('');};
 return <section className="pg-card rp-movement" id="meu-movimento" ref={ref} tabIndex={-1} aria-labelledby="movement-title">
  <div className="pg-line"><div><span className="pg-overline">Hábitos · Método 4R</span><h2 id="movement-title">Meu Movimento</h2></div><Footprints size={26} aria-hidden="true"/></div>
  <p>Movimente-se no seu ritmo. Registre o que realmente fez, sem metas obrigatórias ou comparação.</p>
  <div className="movement-summary"><div><strong>{summary.days}</strong><small>dias com registro · {period} dias</small></div><div><strong>{summary.minutes} min</strong><small>tempo informado no período</small></div></div>
  <button type="button" className="pg-primary movement-toggle" aria-expanded={formOpen} aria-controls="movement-form" onClick={()=>setFormOpen(v=>!v)}>{formOpen?'Fechar registro':'Registrar ou atualizar meu movimento'}</button>
  <form id="movement-form" hidden={!formOpen} onSubmit={save} className="movement-form">
   <label>Data<input type="date" required min={new Date(Date.parse(today+'T12:00:00Z')-364*86400000).toISOString().slice(0,10)} max={today} value={draft.date} onChange={e=>changeDate(e.target.value)}/></label>
   <label>Atividade principal<select required value={draft.activity} onChange={e=>change('activity',e.target.value)}><option value="">Escolha uma atividade</option>{ACTIVITIES.map(a=><option key={a}>{a}</option>)}</select></label>
   <label>Tempo total realizado no dia (minutos)<input required type="number" inputMode="numeric" min="1" max="1440" step="1" value={draft.minutes} onChange={e=>change('minutes',e.target.value)}/></label>
   <div className="movement-presets" aria-label="Preencher duração">{[5,10,15,30].map(n=><button key={n} type="button" aria-pressed={Number(draft.minutes)===n} onClick={()=>change('minutes',String(n))}>{n} min</button>)}</div>
   <label>Esforço percebido (opcional)<select value={draft.effort} onChange={e=>change('effort',e.target.value)}><option value="">Prefiro não informar</option>{EFFORTS.map(a=><option key={a}>{a}</option>)}</select></label>
   <small>Um registro por dia; atualizar substitui o anterior. Não é uma prescrição de treino. Respeite suas condições de saúde e orientações profissionais.</small>
   <button className="pg-primary" disabled={!ready}>{existing?'Atualizar movimento':'Registrar movimento'}</button>
  </form>
  {notice&&<p role="status">{notice}</p>}{error&&<p role="alert">{error}</p>}
  <details className="movement-history"><summary>Histórico neste aparelho ({rows.length})</summary>{rows.length===0?<p>Nenhum movimento registrado.</p>:<ul>{rows.map(row=><li key={row.date}><div><strong>{row.activity} · {row.minutes} min</strong><small>{row.date.split('-').reverse().join('/')}{row.effort?' · '+row.effort:''}</small></div><div className="movement-history-actions"><button type="button" onClick={()=>{changeDate(row.date);setFormOpen(true);ref.current?.scrollIntoView({block:'start'});}}>Editar</button>{deleting===row.date?<><button type="button" onClick={()=>remove(row.date)}>Confirmar exclusão</button><button type="button" onClick={()=>setDeleting(null)}>Cancelar</button></>:<button type="button" onClick={()=>setDeleting(row.date)}>Excluir</button>}</div></li>)}</ul>}</details>
  <small>Registros locais dos últimos 365 dias, separados por conta. Não são sincronizados entre aparelhos nem alteram suas microações da Semana 7.</small>
  {new URLSearchParams(location.search).get('origem')==='semana7'&&<Link to="/semana-7?conteudos=1&visao=semana">Voltar à Semana 7</Link>}
 </section>;
}
