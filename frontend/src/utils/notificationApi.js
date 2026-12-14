import { getValidToken } from './sanitize';
export async function notificationRequest(owner, path, method='GET', data, signal) {
  const token=getValidToken();
  const active=()=>localStorage.getItem('menopausa_user_id')===owner && getValidToken()===token;
  if (!owner || owner==='guest' || !token || !active()) throw Error('Sessão indisponível.');
  const claims=JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
  if (String(claims.user_id)!==owner) throw Error('Sessão alterada.');
  const res=await fetch((process.env.REACT_APP_BACKEND_URL||'')+'/api/notifications/'+path.replace('{owner}',encodeURIComponent(owner)),{method,signal,cache:'no-store',headers:{Authorization:'Bearer '+token,...(data?{'Content-Type':'application/json'}:{})},body:data?JSON.stringify(data):undefined});
  if (!res.ok || !active()) throw Error('Não foi possível confirmar a operação.');
  const result=await res.json();
  if (!active()) throw Error("Sessão alterada.");
  return result;
}
