import {useEffect,useState,useCallback} from 'react';
import {useAuth} from '@/context/AuthContext';
import {getValidToken} from '@/utils/sanitize';
const EVENT='rp:integrated-profile-changed';
const pending=new Map();
export async function integratedProfileRequest(owner,method='GET',body){
 const token=getValidToken();
 const active=()=>owner&&localStorage.getItem('menopausa_user_id')===owner&&getValidToken()===token;
 if(!token||!active())throw Error('Sessão indisponível.');
 const key=owner+':'+token;
 if(method==='GET'&&pending.has(key))return pending.get(key);
 const task=(async()=>{const r=await fetch((process.env.REACT_APP_BACKEND_URL||'')+'/api/configuracao/preferencias-integradas/'+encodeURIComponent(owner),{method,cache:'no-store',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});if(!r.ok||!active())throw Error('Não foi possível confirmar as preferências.');const data=await r.json();if(!active())throw Error('Sessão alterada.');return data;})();
 if(method==='GET'){pending.set(key,task);try{return await task;}finally{if(pending.get(key)===task)pending.delete(key);}}
 const data=await task;pending.delete(key);window.dispatchEvent(new Event(EVENT));return data;
}
export function useIntegratedProfile(){
 const {user}=useAuth()||{};const owner=user?.user_id;const [result,setResult]=useState({owner:null,data:null,error:false});const [revision,refresh]=useState(0);
 useEffect(()=>{const update=()=>refresh(n=>n+1);const invalidate=()=>{setResult({owner:null,data:null,error:false});update();};window.addEventListener(EVENT,invalidate);window.addEventListener('focus',update);return()=>{window.removeEventListener(EVENT,invalidate);window.removeEventListener('focus',update);};},[]);
 useEffect(()=>{let live=true;if(owner)integratedProfileRequest(owner).then(data=>{if(live)setResult({owner,data,error:false});}).catch(()=>{if(live)setResult({owner,data:null,error:true});});return()=>{live=false;};},[owner,revision]);
 const reload=useCallback(()=>refresh(n=>n+1),[]);
 return {profile:result.owner===owner?result.data:null,error:result.owner===owner&&result.error,loading:!!owner&&(result.owner!==owner||(!result.data&&!result.error)),reload};
}
