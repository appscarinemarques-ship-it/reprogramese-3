import React, {useEffect, useState} from 'react';
const API = process.env.REACT_APP_BACKEND_URL || '';
export async function legalRequest(path, token, body, signal) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort',abort,{once:true});
  const timer = setTimeout(abort,15000);
  try {
    const r = await fetch(API + '/api/auth/' + path, {method:body?'POST':'GET',cache:'no-store',signal:controller.signal,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
    if (!r.ok) throw new Error('Não foi possível confirmar os documentos. Consulte novamente.');
    return await r.json();
  } finally { clearTimeout(timer);signal?.removeEventListener('abort',abort); }
}
export function useLegalDocuments(enabled=true, token=null) {
  const [state,setState]=useState({ready:false,documents:null,acceptance:null,error:false});
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    if (!enabled) return;
    const controller=new AbortController();
    setState({ready:false,documents:null,acceptance:null,error:false});
    legalRequest(token?'legal-acceptance':'legal-documents',token,null,controller.signal).then(d=>{
      if(!controller.signal.aborted)setState({ready:true,documents:d.documents,acceptance:d.acceptance||null,error:false});
    }).catch(()=>{if(!controller.signal.aborted)setState({ready:false,documents:null,acceptance:null,error:true});});
    return ()=>controller.abort();
  },[enabled,token,revision]);
  return {...state,reload:()=>setRevision(v=>v+1)};
}
export function LegalLinks({documents}) {
  if (!documents) return null;
  return <p><a href={documents.terms_url} target="_blank" rel="noopener noreferrer">Termos de uso</a> · <a href={documents.privacy_url} target="_blank" rel="noopener noreferrer">Política de privacidade</a> <small> (versão {documents.version})</small></p>;
}
