import React,{useState} from 'react';
import {Link} from 'react-router-dom';
import {useAuth} from '@/context/AuthContext';
import {useLegalDocuments,LegalLinks,legalRequest} from '@/components/LegalDocuments';
export default function LegalDocumentsPage(){
  const {user}=useAuth(); const legal=useLegalDocuments(true,user?.token||null);
  const [selected,setSelected]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  async function submit(e){e.preventDefault();if(!legal.documents||selected!==legal.documents.document_id||busy||!user?.token)return;setBusy(true);setError('');try{await legalRequest('legal-acceptance',user.token,{document_id:selected,accepted:true});legal.reload();}catch(e){setError(e.message);legal.reload();}finally{setBusy(false);}}
  return <main className="rp-page" style={{maxWidth:650,margin:'auto',padding:24}}><Link to="/">Voltar ao ReprogrAme-se</Link><h1>Documentos legais e privacidade</h1>
    {!legal.ready?<p role="status">{legal.error?<button onClick={legal.reload}>Não foi possível consultar. Tentar novamente</button>:'Consultando…'}</p>:legal.documents?<><LegalLinks documents={legal.documents}/>{user?(legal.acceptance?<p role="status">Aceite registrado em {new Date(legal.acceptance.accepted_at).toLocaleDateString('pt-BR')}.</p>:<form onSubmit={submit}><label><input type="checkbox" required checked={selected===legal.documents.document_id} onChange={e=>setSelected(e.target.checked?legal.documents.document_id:null)}/> Li a política de privacidade e aceito os termos de uso.</label><p><button disabled={busy||selected!==legal.documents.document_id}>Registrar aceite</button></p></form>):<p><Link to="/login?next=documentos-legais">Entre na sua conta</Link> para consultar ou registrar seu aceite.</p>}</>:<p>Os documentos aprovados ainda não foram disponibilizados nesta versão.</p>}
    <p>O aceite contratual não substitui as autorizações específicas para recursos opcionais que tratam dados de saúde.</p><p><Link to="/excluir-conta">Solicitar exclusão da conta</Link></p><p>Para exercer outros direitos de privacidade, <a href="mailto:apps.carinemarques@gmail.com">fale com o suporte</a>.</p>{error&&<p role="alert">{error}</p>}</main>;
}
