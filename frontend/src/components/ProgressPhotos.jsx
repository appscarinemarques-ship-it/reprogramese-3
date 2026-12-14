import React,{useEffect,useState} from 'react';
import {Camera, Trash2} from 'lucide-react';
import {label} from '../utils/progress';

async function photos(id,action,date,blob) {
  if(!id || id!==localStorage.getItem('menopausa_user_id')) throw Error();
  const db=await new Promise((resolve,reject)=>{
    const request=indexedDB.open('rp-progress-photos',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('photos');
    request.onerror=reject;
    request.onsuccess=()=>resolve(request.result);
  });
  try {
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('photos',action==='read'?'readonly':'readwrite');
      const store=tx.objectStore('photos');
      if(action==='add') store.add(blob,[id,date]);
      if(action==='delete') store.delete([id,date]);
      const keys=store.getAllKeys(IDBKeyRange.bound([id,''],[id,'9999-12-31']));
      const image=action==='read'&&date?store.get([id,date]):null;
      tx.oncomplete=()=>resolve({dates:keys.result.map(key=>key[1]),blob:image?.result});
      tx.onabort=reject;
    });
  } finally { db.close(); }
}

function Picture({id,date,dates,change,remove,position}) {
  const [url,setUrl]=useState('');
  useEffect(()=>{
    let active=true,src;
    setUrl('');
    photos(id,'read',date).then(data=>{
      if(active && data.blob) {src=URL.createObjectURL(data.blob);setUrl(src);}
    }).catch(()=>{});
    return ()=>{active=false;if(src)URL.revokeObjectURL(src);};
  },[id,date]);
  return <figure>
    <select aria-label={'Data da foto '+position} value={date} onChange={e=>change(e.target.value)}>
      {dates.map(d=><option key={d} value={d}>{label(d)}/{d.slice(0,4)}</option>)}
    </select>
    {url?<img alt={'Registro de '+label(date)} src={url}/>:<p>Foto indisponível</p>}
    <button type="button" onClick={()=>remove(date)}><Trash2 size={15}/> Excluir</button>
  </figure>;
}

export default function ProgressPhotos({id,today}) {
  const [dates,setDates]=useState([]),[pair,setPair]=useState([]),[date,setDate]=useState(today);
  const [message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  function display(data) {
    setDates(data.dates);
    setPair([data.dates[0],data.dates.at(-1)]);
  }
  useEffect(()=>{photos(id,'read').then(display).catch(()=>setMessage('Armazenamento de fotos indisponível neste navegador.'));},[id]);
  async function add(event){
    const file=event.target.files[0];
    event.target.value='';
    if(!file) return;
    setBusy(true);
    try {
      if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15000000) throw Error();
      const image=await createImageBitmap(file);
      const scale=Math.min(1,1400/Math.max(image.width,image.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(image.width*scale));
      canvas.height=Math.max(1,Math.round(image.height*scale));
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      image.close();
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.88));
      if(!blob) throw Error();
      display(await photos(id,'add',date,blob));
      setMessage('Foto salva neste navegador.');
    } catch { setMessage('Não foi possível salvar. Confira o arquivo e o espaço disponível.'); }
    finally { setBusy(false); }
  }
  async function remove(d) {
    if(!window.confirm('Excluir a foto de '+label(d)+' deste navegador?')) return;
    try {display(await photos(id,'delete',d));setMessage('Foto excluída.');}
    catch {setMessage('Não foi possível excluir a foto.');}
  }
  return <details className="pg-card pg-photos"><summary><Camera size={20}/> Comparar fotos <small>Opcional</small></summary>
    <p>As fotos ficam só neste navegador, separadas por conta e sem senha própria. Use um aparelho pessoal. Limpar os dados do navegador apaga as fotos.</p>
    <div className="pg-add-photo"><label>Data da foto<input type="date" max={today} value={date} onChange={e=>setDate(e.target.value)}/></label>
    <label>Adicionar foto<input type="file" accept="image/jpeg,image/png,image/webp" onChange={add} disabled={busy||!date||date>today||dates.includes(date)}/></label></div>
    <small>{dates.includes(date)?'Já existe uma foto neste dia. Escolha outra data para comparar.':'Uma foto por dia. JPG, PNG ou WebP até 15 MB.'}</small>
    <p role="status">{message}</p>
    <div className="pg-pair">{pair.slice(0,Math.min(2,dates.length)).map((d,i)=><Picture key={i} id={id} position={i+1} date={d} dates={dates.filter(x=>x!==pair[1-i]||dates.length===1)} change={v=>setPair(pair.map((x,j)=>j===i?v:x))} remove={remove}/>)}</div>
  </details>;
}
