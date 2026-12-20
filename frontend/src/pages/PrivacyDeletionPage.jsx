import React, {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {useAuth} from '@/context/AuthContext';
const API = process.env.REACT_APP_BACKEND_URL || '';
export default function PrivacyDeletionPage() {
  const {user} = useAuth();
  const [record,setRecord] = useState(null), [password,setPassword] = useState('');
  const [loading,setLoading] = useState(Boolean(user)), [busy,setBusy] = useState(false), [error,setError] = useState('');
  useEffect(()=>{
    if (!user?.token) return;
    let alive = true; setLoading(true); setRecord(null); setError('');
    fetch(API+'/api/auth/deletion-request',{cache:'no-store',headers:{Authorization:'Bearer '+user.token}})
      .then(r=>{if(!r.ok) throw Error();return r.json()})
      .then(d=>{if(alive)setRecord(d.request)})
      .catch(()=>{if(alive)setError('Não foi possível consultar sua solicitação. Tente novamente com conexão.')})
      .finally(()=>{if(alive)setLoading(false)});
    return ()=>{alive=false};
  },[user?.token]);
  async function submit(e) {
    e.preventDefault(); if(busy || !password || !user?.token) return;
    setBusy(true);setError('');
    try {
      const r=await fetch(API+'/api/auth/deletion-request',{method:'POST',cache:'no-store',headers:{Authorization:'Bearer '+user.token,'Content-Type':'application/json'},body:JSON.stringify({password})});
      if(!r.ok) throw Error(r.status===401?'Confira a senha atual ou entre novamente.':r.status===429?'Muitas tentativas. Tente mais tarde.':'Não foi possível registrar a solicitação. Tente novamente.');
      const d=await r.json();if(!d.request?.request_id)throw Error('Protocolo não confirmado. Consulte novamente.');setRecord(d.request);
    } catch(e) {setError(e.message || 'Falha de conexão.');}
    finally {setPassword('');setBusy(false)}
  }
  return <main className="rp-page" style={{maxWidth:560,margin:'auto',padding:24}}>
    <Link to="/">Voltar ao ReprogrAme-se</Link><h1>Exclusão de conta e dados</h1>
    <p>Você pode solicitar a exclusão da sua conta, mesmo sem assinatura ativa. A solicitação será registrada e precisará ser processada; não representa exclusão imediata, cancelamento de cobrança ou reembolso.</p>
    <p>Alguns registros podem precisar ser mantidos por obrigação legal. O suporte informará a conclusão e eventuais retenções aplicáveis.</p>
    {!user ? <><Link to="/login?next=excluir-conta">Entrar para solicitar</Link><p>Não consegue acessar a conta? <a href="mailto:apps.carinemarques@gmail.com?subject=Exclusao%20de%20conta%20ReprogrAme-se">Fale com o suporte.</a></p></> : loading ? <p role="status">Consultando…</p> : record ? <section role="status"><h2>Solicitação registrada</h2><p>Protocolo: {record.request_id}</p><p>Aguardando tratamento. Sua conta ainda não foi excluída.</p><p>Para acompanhar, volte a esta página ou contate <a href="mailto:apps.carinemarques@gmail.com">o suporte</a> informando o protocolo.</p></section> : <form onSubmit={submit}><label htmlFor="delete-password">Confirme sua senha atual</label><input id="delete-password" type="password" autoComplete="current-password" required maxLength={256} value={password} onChange={e=>setPassword(e.target.value)} style={{display:'block',width:'100%',padding:12,margin:'12px 0'}}/><button type="submit" disabled={busy || !password}>{busy?'Registrando…':'Solicitar exclusão da conta'}</button></form>}
    {error&&<p role="alert">{error}</p>}
  </main>;
}
