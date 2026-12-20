import React,{useEffect,useState} from 'react';
import {useAuth} from '@/context/AuthContext';
import {isEssential} from '@/utils/freemium.mjs';
const EMPTY=Object.freeze({recipes:[],basic_ids:[],plans:{}});
let current=null;
function load(key,token){
  if(current?.key===key && (current.pending || Date.now()-current.at<60000))return current.promise;
  const entry={key,pending:true,at:Date.now()};current=entry;
  entry.promise=fetch((process.env.REACT_APP_BACKEND_URL||'')+'/api/nutrition/catalog',{headers:{Authorization:`Bearer ${token}`},cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Catálogo indisponível');return r.json();}).then(data=>{if(!Array.isArray(data.recipes)||!data.plans)throw Error('Catálogo inválido');entry.at=Date.now();entry.pending=false;return data;}).catch(e=>{if(current===entry)current=null;throw e;});
  return entry.promise;
}
export function usePrivateCatalog(active=true){
  const user=useAuth()?.user;const token=user?.token;const essential=Boolean(isEssential(user));const key=token&&active?`${token}:${essential?'free':'full'}`:null;
  const [state,setState]=useState(null);const [retry,setRetry]=useState(0);
  useEffect(()=>{let alive=true;if(!key){setState(null);return;}load(key,token).then(data=>{if(alive)setState({key,data});}).catch(()=>{if(alive)setState({key,error:true});});return()=>{alive=false;};},[key,token,retry]);
  const valid=state?.key===key&&!!key;
  return {data:valid&&state.data?state.data:EMPTY,loading:!!key&&(!valid||!state.data&&!state.error),error:!!key&&valid&&state.error,retry:()=>{if(current?.key===key)current=null;setState(null);setRetry(n=>n+1);}};
}
export function CatalogStatus({catalog}){return React.createElement('section',{className:'rp-freemium',role:catalog.error?'alert':'status'},catalog.error?'Não foi possível consultar as receitas. Seus registros continuam preservados.':'Carregando receitas autorizadas…',catalog.error&&React.createElement('button',{type:'button',onClick:catalog.retry},'Tentar novamente'),React.createElement('a',{href:'/fluxo-4d?section=inicio',style:{display:'block',marginTop:12}},'Voltar ao início'));}
