import {useIntegratedProfile} from '@/utils/integratedProfile';
import {BehaviorLinks} from '@/components/BehaviorTools';
import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowUpRight,Check,ChevronDown,Plus,Sun,X} from 'lucide-react';
import {useAuth} from '../context/AuthContext';
import {combine,day,label,localSources,metrics,number,shift} from '../utils/progress';
import {progressHighlights} from '../utils/progressHighlights';
import {requestProgress} from '../utils/progressApi';
import ProgressChart from '../components/ProgressChart';
import ProgressPhotos from '../components/ProgressPhotos';
import './MeuProgresso.css';

const fields={weight:[0.1,500],waist:[0.1,400],hips:[0.1,400],water:[0,30000],sleep:[0,24]};
const moods=['Muito baixo','Baixo','Regular','Bom','Muito bom'];
const qualitativeNames={movementChoice:'Movimento escolhido',movementEffort:'Esforço percebido'};

function BeyondScale({rows,period,selectMetric,showHistory}) {
  const groups=progressHighlights(rows);
  return <section className="pg-card pg-beyond" aria-labelledby="pg-beyond-title">
    <span className="pg-overline">Autoconhecimento · Método 4R</span>
    <h2 id="pg-beyond-title">Minha transformação além da balança</h2>
    <p>Nem toda transformação pode ser medida em quilos. Reveja o que você percebeu nos últimos {period} dias, sem metas ou julgamento.</p>
    {!groups.length ? <p className="pg-beyond-empty">Ainda não há percepções registradas neste período. Seus check-ins e registros de sono e humor aparecerão aqui quando disponíveis.</p> : <div className="pg-beyond-grid">{groups.map(group=><article key={group.id} className="pg-beyond-item">
      <h3>{group.title}</h3>
      {group.observations.map(item=>{
        const numeric=item.kind==='number';
        const name=numeric?metrics[item.key][0]:qualitativeNames[item.key];
        const display=value=>numeric?number(value)+' '+metrics[item.key][1]:value;
        return <div className="pg-beyond-observation" key={item.key}>
          <span>{name}</span>
          <strong>{display(item.latest.value)}</strong>
          <small>Último registro · {label(item.latest.date)}</small>
          <small>{numeric&&item.count>1?`Primeiro no período: ${display(item.first.value)} · ${label(item.first.date)} · ${item.count} dias com registro`:item.count===1?'1 dia com registro':`${item.count} dias com registro`}</small>
          <button type="button" onClick={()=>numeric?selectMetric(item.key):showHistory()}>{numeric?'Ver gráfico':'Ver histórico'} <ArrowUpRight size={15}/></button>
        </div>;
      })}
    </article>)}</div>}
    <small>São observações pessoais, não avaliações clínicas. Dias sem registros não são interpretados como zero nem como falta de evolução.</small>
  </section>;
}

function Editor({user,today,entries,date,close,save,hideWeight=false}) {
  const ref=useRef();
  const [stamp,changeDate]=useState(date);
  const existing=entries.find(e=>e.date===stamp);
  const [draft,set]=useState(existing||{});
  const [busy,wait]=useState(false),[error,warn]=useState('');
  useEffect(()=>{const dialog=ref.current;dialog.showModal();return ()=>dialog.close();},[]);
  function edit(key,value){set({...draft,[key]:value});warn('');}
  async function submit(e){
    e.preventDefault();
    const payload={revision:existing?.revision};
    for(const k of Object.keys(fields)) if(draft[k]!=='' && draft[k]!=null)payload[k]=Number(draft[k]);
    if(draft.mood)payload.mood=draft.mood;
    if(draft.win?.trim())payload.win=draft.win.trim();
    if(Object.keys(payload).length===1)return warn('Preencha pelo menos um campo.');
    wait(true);
    try {save(await requestProgress(user,'/'+stamp,'PUT',payload));}
    catch(err){warn(err.name==='AbortError'?'A conexão demorou. Confira o histórico antes de tentar novamente.':err.message);wait(false);}
  }
  return <dialog className="pg-dialog" ref={ref} aria-labelledby="pg-form-heading" onCancel={e=>{e.preventDefault();if(!busy)close();}}>
    <form onSubmit={submit}>
      <div className="pg-line"><h2 id="pg-form-heading">{existing?'Editar registro':'Registrar meu dia'}</h2><button type="button" aria-label="Fechar" disabled={busy} onClick={close}><X/></button></div>
      <p>Preencha só o que quiser acompanhar. Informe o total do dia para água e sono.</p>
      <label>Data<input type="date" required value={stamp} max={today} min={shift(today,-89)} onChange={e=>{
        const value=e.target.value;
        if(JSON.stringify(draft)!==JSON.stringify(existing||{})&&!window.confirm('Trocar a data e descartar as alterações?'))return;
        set(entries.find(x=>x.date===value)||{});changeDate(value);warn('');
      }}/></label>
      <div className="pg-fields">{Object.entries(fields).filter(([k])=>!hideWeight||k!=="weight").map(([k,[min,max]])=><label key={k}>{metrics[k][0]} ({metrics[k][1]})<input name={k} type="number" min={min} max={max} step={k==='water'?1:0.1} inputMode="decimal" placeholder="—" value={draft[k]??''} onChange={e=>edit(k,e.target.value)}/></label>)}</div>
      <fieldset><legend>Como estava seu humor?</legend><div className="pg-moods">{moods.map((m,i)=><button key={m} type="button" aria-label={m} aria-pressed={draft.mood===i+1} onClick={()=>edit('mood',draft.mood===i+1?null:i+1)}>{i+1}</button>)}</div><small>{moods[draft.mood-1]||'1 · Muito baixo até 5 · Muito bom'}</small></fieldset>
      <label>Uma vitória que a balança não mostra<textarea name="win" rows="2" maxLength={240} placeholder="Ex. Voltei a usar um vestido que adoro." value={draft.win||''} onChange={e=>edit('win',e.target.value)}/></label>
    {error&&<p role="alert">{error}</p>}
      <button className="pg-primary" disabled={busy}>{busy?'Salvando…':'Salvar registro'}</button>
    </form>
  </dialog>;
}

function Nutrition({today,goals,select}) {
  return <section className="pg-card pg-food">
    <div className="pg-line"><h2>Nutrição de hoje</h2><Link to="/fluxo-4d?section=nutriscan">NutriScan <ArrowUpRight size={16}/></Link></div>
    <div className="pg-bars">{['protein','calories'].map(k=>{
      const v=today?.[k],goal=Number(goals[k]);
      return <button key={k} onClick={()=>select(k)}><span>{metrics[k][0]}</span>
        <b>{v==null?'—':number(v)} <small>{metrics[k][1]}</small></b>
        <span className="pg-bar">{goal>0&&v!=null&&<i style={{width:Math.min(100,100*v/goal)+'%'}}/>}</span>
        <small>{goal>0?'Meta de '+number(goal)+' '+metrics[k][1]:'Sem meta personalizada'}</small></button>;
    })}</div>
    <small>{today?.meals?(today.partial?'Total parcial. Algumas refeições têm dados incompletos.':'Estimativa das refeições registradas.'):'Nenhuma refeição registrada hoje.'}</small>
  </section>;
}

export default function MeuProgresso(){
  const {user}=useAuth();
  return user?.user_id ? <ProgressDashboard key={user.user_id} user={user}/> : null;
}

function ProgressDashboard({user}){
  const [remote,setRemote]=useState(null),[error,warn]=useState(''),[note,notify]=useState('');
  const [period,filter]=useState(7),[metric,select]=useState('weight'),[editing,edit]=useState(null);
  const {profile:preferences,loading:profileLoading,error:profileError}=useIntegratedProfile();
  const hideWeight=profileLoading||profileError||preferences?.hide_weight===true;
  useEffect(()=>{if(preferences?.hide_weight===true&&metric==='weight')select('sleep');},[preferences?.hide_weight,metric]);
  const shownMetric=hideWeight&&metric==='weight'?'sleep':metric;
  const [limit,more]=useState(7),[busy,wait]=useState(false);
  const sequence=useRef(0),chart=useRef(),history=useRef();
  const load=useCallback(async()=>{
    const seq=++sequence.current;
    try {
      const data=await requestProgress(user);
      if(seq===sequence.current){setRemote(data);warn('');}
    }catch{if(seq===sequence.current)warn('Não foi possível atualizar os registros do servidor.');}
  },[user]);
  useEffect(()=>{
    const cancel=()=>{sequence.current++;};
    if(!editing&&!busy)load();
    function refresh(){if(!document.hidden&&!editing&&!busy)load();}
    document.addEventListener('visibilitychange',refresh);
    window.addEventListener('storage',refresh);
    return ()=>{cancel();document.removeEventListener('visibilitychange',refresh);window.removeEventListener('storage',refresh);};
  },[load,editing,busy]);
  // Local nutrition and account-sync updates need a render, not another API request.
  const [,refreshLocal]=useState(0);
  useEffect(()=>{
    const update=()=>refreshLocal(n=>n+1);
    const events=['nutriscan:meal-registered','rp:account-sync-pulled'];
    events.forEach(event=>window.addEventListener(event,update));
    return ()=>events.forEach(event=>window.removeEventListener(event,update));
  },[]);
  const today=remote?.today||day(new Date());
  const local=localSources(user.user_id,remote?.byWeek);
  const rows=combine(remote||{today,entries:[]},local).filter(r=>r.date>=shift(today,1-period));
  const latestWeight=combine(remote||{today,entries:[]},local).filter(r=>Number(r.weight)>0&&!r.baseline).sort((x,y)=>String(y.date).localeCompare(String(x.date)))[0];
  const currentWeight=remote?.current?.weight>0?{kg:remote.current.weight,date:remote.current.date}:latestWeight?{kg:latestWeight.weight,date:latestWeight.date}:remote?.initial?.weight>0?{kg:remote.initial.weight,date:null}:null;
  const current=rows.find(r=>r.date===today);
  const actions=rows.reduce((s,r)=>s+(r.actions||0),0);
  const wins=rows.filter(r=>r.win);
  function save(item){
    setRemote(old=>({...old,current:null,entries:[item,...old.entries.filter(x=>x.date!==item.date)]}));
    if(item.date<shift(today,1-period)) filter(item.date>=shift(today,-29)?30:90);
    const key=Object.keys(metrics).find(k=>item[k]!=null);
    if(key)select(key);
    notify('Registro de '+label(item.date)+' salvo.');edit(null);
  }
  async function remove(row){
    if(!window.confirm('Excluir o registro manual de '+label(row.date)+'? Os dados do NutriScan, da jornada e do cadastro serão mantidos.'))return;
    wait(true);
    try {
      await requestProgress(user,'/'+row.date+'?revision='+encodeURIComponent(row.entry.revision),'DELETE');
      setRemote(old=>({...old,current:null,entries:old.entries.filter(x=>x.date!==row.date)}));notify('Registro excluído.');
    } catch(err) {notify(err.message);}
    finally {wait(false);}
  }
  return <main className="pg-wrap">
    <header><div><span className="pg-overline">Minha jornada · Método 4R</span><h1>Meu Progresso</h1></div>
      <button className="pg-primary" disabled={!remote||busy||!!error} onClick={()=>edit(today)}><Plus size={19}/>{current?.entry?'Atualizar meu dia':'Registrar meu dia'}</button>
    </header>
      {!hideWeight&&currentWeight&&<p className="pg-current-weight" data-testid="progresso-peso-atual" style={{margin:'0 0 12px',color:'var(--rp-muted)'}}>Peso atual · <strong style={{color:'var(--rp-plum)'}}>{number(currentWeight.kg)} kg</strong>{currentWeight.date?` · registrado em ${String(currentWeight.date).slice(0,10).split('-').reverse().join('/')}`:' · do cadastro'}</p>}
    {error&&<p role="alert">{error} Os registros deste navegador continuam disponíveis; os dados da conta podem estar desatualizados. <button onClick={load}>Tentar novamente</button></p>}
    {!remote&&!error&&<p role="status">Buscando seus registros…</p>}
    {note&&<p role="status">{note}</p>}
    <div className="pg-line pg-range"><h2>Últimos {period} dias</h2><div>{[7,30,90].map(n=><button key={n} aria-pressed={period===n} onClick={()=>{filter(n);more(7);}}>{n} dias</button>)}</div></div>
    
    <BeyondScale rows={rows} period={period} selectMetric={k=>{select(k);chart.current?.scrollIntoView({block:'start'});}} showHistory={()=>{more(rows.length);history.current?.scrollIntoView({block:'start'});}}/>
    <BehaviorLinks place="progress"/>
    <div className="pg-grid">
      <section className="pg-card pg-evolution" ref={chart}>
        <div className="pg-line"><h2>Evolução</h2><select aria-label="Indicador do gráfico" value={shownMetric} onChange={e=>select(e.target.value)}>{Object.entries(metrics).filter(([k])=>!hideWeight||k!=="weight").map(([k,[title]])=><option key={k} value={k}>{title}</option>)}</select></div>
        <ProgressChart key={shownMetric+period} {...{rows,metric:shownMetric,today,period}} goal={local.goals[shownMetric]}/>
        {!hideWeight&&metric==='weight'&&remote?.initial?.weight>0&&<small>Peso no cadastro · {number(remote.initial.weight)} kg</small>}
        {metric==='mood'&&<small>1 · Muito baixo até 5 · Muito bom</small>}
        {metric==='energy'&&<small>Semana 1 · 1: baixa · 5: alta</small>}
        {metric==='bloating'&&<small>Semana 1 · 1: nenhum · 5: bastante</small>}
        {metric==='digestion'&&<small>Semana 2 · 1: muito ruim · 5: ótimo</small>}
        {metric==='stress'&&<small>Semana 3 · 1: calma · 5: muito alto</small>}
        {metric==='lunchEnergy'&&<small>Semana 4 · 1: muito baixa · 5: muito boa · percepção após o almoço, não medida de glicose</small>}
        {metric==='hunger'&&<small>Semana 5 · 1: pouca ou nenhuma · 5: muito intensa · sem meta ou julgamento</small>}
        {metric==='restartDifficulty'&&<small>Semana 11 · 1: fácil · 5: difícil · percepção da assinante</small>}
        {metric==='restartFit'&&<small>Semana 11 · 1: pouco · 5: muito · percepção da assinante</small>}
        {metric==='satisfaction'&&<small>Semana 5 · 1: pouca · 5: muito boa · autorrelato após uma refeição</small>}
        {metric==='sweetUrge'&&<small>Semana 4 · 1: nenhuma · 5: muito intensa · percepção, não medida de glicose</small>}
        {metric==='emotionalUrge'&&<small>Semana 3 · 1: nenhuma · 5: muito alta</small>}
      </section>
      <section className="pg-card pg-habits">
        <div className="pg-line"><h2>Microações</h2><Sun size={23}/></div>
        <div className="pg-action-count"><strong>{actions}</strong><span>{actions===1?'concluída':'concluídas'} no período</span></div>
        <div className="pg-dots" aria-label="Últimos sete dias">{Array.from({length:7},(_,i)=>{
          const d=shift(today,i-6);
          return <div key={d} title={label(d)}><i>{local.actions[d]?<Check aria-label="Concluída" size={16}/>:null}</i>{d.slice(8)}</div>;
        })}</div>
        <small>Últimos 7 dias · {local.total} de 84 microações na jornada</small>
        <Link to="/fluxo-4d?section=inicio">Ver atividade de hoje <ArrowUpRight size={16}/></Link>
      </section>
      <Nutrition today={current} goals={local.goals} select={k=>{select(k);chart.current.scrollIntoView({block:'center'});}}/>
      <section className="pg-card pg-wins"><h2>Vitórias além da balança</h2>
        {wins.length?<><blockquote>“{wins.at(-1).win}”</blockquote><small>{label(wins.at(-1).date)} · {wins.length} {wins.length===1?'vitória':'vitórias'} no período</small></>:<p>O que ficou mais fácil na sua rotina? Guarde aqui uma conquista, por menor que pareça.</p>}
        <button disabled={!remote||busy||!!error} onClick={()=>edit(today)}>{current?.win?'Rever a vitória de hoje':'Anotar uma vitória'} <ArrowUpRight size={16}/></button>
      </section>
    </div>
    <section className="pg-card pg-log" ref={history}>
      <div className="pg-line"><h2>Histórico</h2><small>{rows.length} {rows.length===1?'dia':'dias'} com registros</small></div>
      {!rows.length&&<p>Seus registros vão aparecer aqui. Você pode começar com o sono ou o humor de hoje.</p>}
      {rows.slice().reverse().slice(0,limit).map(r=><article key={r.date}>
        <strong>{r.date===today?'Hoje':label(r.date)}</strong>
        <div><div className="pg-tags">{Object.keys(metrics).filter(k=>!hideWeight||k!=="weight").map(k=>r[k]!=null&&<span key={k}>{metrics[k][0]} {number(r[k])} {metrics[k][1]}{k==='weight'&&r.baseline?' (cadastro)':''}</span>)}
        {r.meals&&<span>{r.meals} {r.meals===1?'refeição':'refeições'}{r.partial?' · dados parciais':''}</span>}
        {r.drinkChoice&&<span>Bebida: {r.drinkChoice}</span>}{r.sweetContext&&<span>Doce: {r.sweetContext}</span>}{r.movementChoice&&<span>Movimento escolhido: {r.movementChoice}</span>}{r.movementEffort&&<span>Esforço percebido: {r.movementEffort}</span>}{r.symptom&&<span>{r.symptom}</span>}{r.feeling&&<span>{r.feeling}</span>}{r.glasses&&r.entry?.water==null&&<span>{r.glasses} copos</span>}</div>
        {r.win&&<p>{r.win}</p>}</div>
        <div className="pg-buttons"><button disabled={!remote||busy||!!error} onClick={()=>edit(r.date)}>{r.entry?'Editar':'Adicionar'}</button>{r.entry&&<button disabled={busy||!!error} onClick={()=>remove(r)}>Excluir</button>}</div>
      </article>)}
      {limit<rows.length&&<button onClick={()=>more(limit+7)}>Ver mais dias <ChevronDown size={16}/></button>}
    </section>
    <ProgressPhotos id={user.user_id} today={today}/>
    <small>Os registros manuais são salvos na sua conta. Refeições locais, sintomas, check-ins das semanas e parte das atividades dependem deste navegador. Dias sem informação ficam em branco.</small>
    {editing&&<Editor user={user} date={editing} hideWeight={hideWeight} entries={remote.entries} today={today} save={save} close={()=>edit(null)}/>}
  </main>;
}
