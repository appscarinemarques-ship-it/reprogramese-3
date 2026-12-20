import React,{useEffect,useRef,useState} from 'react';
const API=process.env.REACT_APP_BACKEND_URL||'';
const EVENT='rp:freemium-analytics-consent';
async function request(token,path,method='GET',body){
 const r=await fetch(API+'/api/commercial/analytics/'+path,{method,cache:'no-store',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 if(!r.ok)throw Error('Não foi possível confirmar a preferência. Tente novamente.');return r.json();
}
// Only these broad categories are measured. Never transmit URLs or health sections.
export function analyticsModule(path,search){
 if(path==='/planos')return 'planos';if(path==='/pagamento')return 'checkout';
 if(path==='/')return 'inicio';if(/^\/semana-(?:[1-9]|1[0-2])$/.test(path))return 'jornada';
 if(path==='/biblioteca')return 'biblioteca';if(/^\/nutricao(?:-guiada|-livre)?(?:\/\d+)?$/.test(path))return 'nutricao';
 if(path==='/fluxo-4d'){const section=new URLSearchParams(search).get('section');if(!section||['inicio','home'].includes(section))return 'inicio';if(['nutriscan','alimentacao-funcional','alimentacao-funcional-legado'].includes(section))return 'nutricao';}
 return null;
}
export function useFreemiumAnalytics(user,location){
 const token=user?.token,owner=user?.user_id,active=user?.subscription?.freemium_staging===true;
 const [consent,setConsent]=useState(null);const sent=useRef(new Set());
 useEffect(()=>{let live=true;setConsent(null);sent.current.clear();if(!active||!token)return;const load=()=>request(token,'consent').then(d=>{if(live)setConsent({owner,token,...d});}).catch(()=>{if(live)setConsent(null);});const changed=e=>{if(e.detail?.owner===owner){sent.current.clear();setConsent({owner,token,...e.detail.preference});}};load();window.addEventListener(EVENT,changed);return()=>{live=false;window.removeEventListener(EVENT,changed);};},[owner,token,active]);
 const module=analyticsModule(location.pathname,location.search);
 useEffect(()=>{if(!active||!module||!token||consent?.token!==token||consent?.owner!==owner||!consent?.enabled||!consent?.available)return;const key=new Date().toISOString().slice(0,10)+':'+module;if(sent.current.has(key))return;sent.current.add(key);request(token,'visit','POST',{module}).then(d=>{if(!d.recorded)sent.current.delete(key);}).catch(()=>sent.current.delete(key));},[active,module,owner,token,consent]);
}
export default function FreemiumAnalyticsConsent({user}){
 const token=user?.token,owner=user?.user_id;const [value,setValue]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{let live=true;if(user?.subscription?.freemium_staging&&token)request(token,'consent').then(d=>{if(live)setValue(d);}).catch(()=>{if(live)setError('Não foi possível consultar a preferência.');});return()=>{live=false;};},[token,owner,user?.subscription?.freemium_staging]);
 if(!user?.subscription?.freemium_staging)return null;
 async function save(enabled){setBusy(true);setError('');try{const d=await request(token,'consent','PUT',{enabled});setValue(d);window.dispatchEvent(new CustomEvent(EVENT,{detail:{owner,preference:d}}));}catch(e){setError(e.message);}finally{setBusy(false);}}
 return <section className="rp-set-card"><h2>Ajudar a melhorar o aplicativo</h2><p>Opcional. Se autorizar, registraremos apenas a abertura de áreas gerais (início, jornada, nutrição, biblioteca e planos) e a visita à tela de contratação, uma vez por área e dia. Não enviamos peso, sintomas, textos, conversas ou dados de medicamentos. Os indicadores usam os últimos 30 dias; registros são excluídos ao revogar a autorização; o banco elimina o documento após 30 dias sem atividade medida. A medição usa apenas a janela recente, e registros antigos são descartados ao registrar nova atividade. Isso não muda seu acesso.</p>{(value?.available||value?.enabled)?<label className="rp-set-check"><input type="checkbox" checked={value.enabled} disabled={busy} onChange={e=>save(e.target.checked)}/>Autorizo essa medição opcional.</label>:<p>{value?'Medição indisponível nesta versão.':'Consultando disponibilidade…'}</p>}{error&&<p role="alert">{error}</p>}</section>;
}
