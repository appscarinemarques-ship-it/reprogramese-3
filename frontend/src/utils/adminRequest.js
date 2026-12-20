const API=process.env.REACT_APP_BACKEND_URL||'';
export async function adminRequest(token,path,method='GET',body){
  const r=await fetch(`${API}/api/${path}`,{method,cache:'no-store',headers:{Authorization:`Bearer ${token}`,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
  const d=await r.json().catch(()=>({})); if(!r.ok)throw new Error(typeof d.detail==='string'?d.detail:'Não foi possível concluir.'); return d;
}
