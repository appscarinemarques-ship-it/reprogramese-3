import {getValidToken} from './sanitize';
const base=(process.env.REACT_APP_BACKEND_URL||'')+'/api/progresso';
// Bind each request to the authenticated dashboard instance, never an ID
// supplied by a form. The backend remains authoritative for access.
export async function requestProgress(user,path='',method='GET',data) {
  const token=getValidToken();
  if(!user?.user_id || localStorage.getItem('menopausa_user_id')!==user.user_id || !token || token!==user.token) throw new Error('Entre novamente para consultar seus registros.');
  const claims=JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
  if(String(claims.user_id)!==user.user_id) throw new Error('Entre novamente para consultar seus registros.');
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),15000);
  try {
    const res=await fetch(base+path,{method,signal:controller.signal,cache:'no-store',
      headers:{Authorization:'Bearer '+token,...(data?{'Content-Type':'application/json'}:{})},body:data?JSON.stringify(data):undefined});
    if(!res.ok) throw new Error(res.status===401||res.status===403?'Entre novamente para consultar seus registros.':res.status===409?'Esse dia foi alterado. Recarregue a página antes de editar.':res.status===422?'Confira a data e os valores informados.':'Não foi possível confirmar a operação. Tente novamente.');
    const result=await res.json();
    if(localStorage.getItem('menopausa_user_id')!==user.user_id || getValidToken()!==token) throw new Error('Sessão alterada. Entre novamente.');
    return result;
  } finally {clearTimeout(timer);}
}
