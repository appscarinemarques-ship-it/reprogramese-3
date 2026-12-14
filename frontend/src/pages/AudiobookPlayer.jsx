import React, {useEffect, useRef, useState} from 'react';
import {Headphones} from 'lucide-react';
import {getValidToken} from '../utils/sanitize';
const api = process.env.REACT_APP_BACKEND_URL || '';
export const audioDuration = seconds => `${Math.floor(seconds/3600) ? `${Math.floor(seconds/3600)} h ` : ''}${Math.ceil((seconds%3600)/60)} min`;
function loadProgress(key) {try {return JSON.parse(localStorage.getItem(key) || '{}');} catch {return {};}}
export default function AudiobookPlayer({book, audio, scope, onClose}) {
  const key = `rp-audio-v1:${scope}:${book.id}`;
  const saved = useRef(loadProgress(key));
  const [trackId, setTrackId] = useState(audio.tracks.some(t=>t.id===saved.current.track) ? saved.current.track : audio.tracks[0].id);
  const [source, setSource] = useState('');
  const [error, setError] = useState('');
  const [retry,setRetry] = useState(0);
  const [speed,setSpeed] = useState(1);
  const player = useRef(null);
  const heading = useRef(null);
  const lastSaved = useRef(0);
  const resume = useRef(saved.current.track===trackId ? Number(saved.current.seconds)||0 : 0);
  const track = audio.tracks.find(t=>t.id===trackId);
  useEffect(()=>{heading.current?.focus();},[]);
  useEffect(()=>{
    const ctrl=new AbortController();
    setSource(''); setError('');
    fetch(`${api}/api/biblioteca/audio-ticket/${book.id}/${trackId}`, {method:'POST',headers:{Authorization:`Bearer ${getValidToken()}`},cache:'no-store',signal:ctrl.signal})
      .then(r=>{if(!r.ok) throw Error();return r.json();})
      .then(r=>{if(!ctrl.signal.aborted) setSource(`${api}/api/biblioteca/audio-stream/${book.id}/${trackId}?ticket=${encodeURIComponent(r.ticket)}`);})
      .catch(e=>{if(e.name!=='AbortError')setError('Não foi possível liberar o áudio. Verifique seu acesso e conexão.');});
    return ()=>ctrl.abort();
  },[book.id,trackId,retry]);
  function persist(force=false){const a=player.current;if(!a||!Number.isFinite(a.currentTime)||(!force&&Date.now()-lastSaved.current<3000))return;lastSaved.current=Date.now();try{localStorage.setItem(key,JSON.stringify({track:trackId,seconds:a.currentTime}));}catch{}}
  function changeTrack(id){if(id===trackId)return;persist(true);resume.current=0;setSource('');setTrackId(id);}
  function seek(delta){const a=player.current;if(a&&Number.isFinite(a.duration))a.currentTime=Math.min(a.duration,Math.max(0,a.currentTime+delta));}
  function retryAudio(){resume.current=player.current?.currentTime||Number(loadProgress(key).seconds)||0;setRetry(n=>n+1);}
  function next(){const i=audio.tracks.findIndex(t=>t.id===trackId);persist(true);if(i+1<audio.tracks.length)changeTrack(audio.tracks[i+1].id);}
  useEffect(()=>{if(!('mediaSession' in navigator))return;try{navigator.mediaSession.metadata=new MediaMetadata({title:track.title==='Audiobook integral'?book.title:track.title,artist:book.author||'Carine Marques',album:book.title,artwork:[{src:new URL(book.cover,window.location.origin).href}]});}catch{}return()=>{try{navigator.mediaSession.metadata=null;}catch{}};},[book,track]);
  return <section className="rp-page-card rp-audiobook-player" aria-label={`Audiobook de ${book.title}`}>
    <div className="rp-audio-heading"><Headphones aria-hidden="true"/><div><p className="rp-eyebrow">Audiobook · {audioDuration(audio.duration)}</p><h2 tabIndex={-1} ref={heading}>{book.title}</h2></div><button type="button" className="rp-book-action" onClick={()=>{persist(true);onClose();}}>Fechar áudio</button></div>
    {audio.tracks.length>1&&<label className="rp-audio-select">Capítulo<select value={trackId} onChange={e=>changeTrack(e.target.value)}>{audio.tracks.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select></label>}
    <p>{track.title}</p>
    {source&&<audio key={source} ref={player} src={source} controls preload="metadata" controlsList="nodownload" onLoadedMetadata={()=>{const a=player.current;a.playbackRate=speed;if(resume.current>0&&resume.current<a.duration-1)a.currentTime=resume.current;resume.current=0;}} onTimeUpdate={()=>persist()} onPause={()=>persist(true)} onSeeked={()=>persist(true)} onEnded={next} onError={()=>setError('Não foi possível continuar. Tente renovar o acesso ao áudio.')} />}
    {!source&&!error&&<p role="status">Preparando áudio…</p>}
    {error&&<div role="alert"><p>{error}</p><button className="rp-book-action" type="button" onClick={retryAudio}>Tentar novamente</button></div>}
    <div className="rp-audio-controls"><button type="button" disabled={!source} onClick={()=>seek(-15)}>−15 s</button><button type="button" disabled={!source} onClick={()=>seek(15)}>+15 s</button><label>Velocidade <select value={speed} onChange={e=>{const v=Number(e.target.value);setSpeed(v);if(player.current)player.current.playbackRate=v;}}>{[.75,1,1.25,1.5,1.75,2].map(v=><option key={v} value={v}>{v}×</option>)}</select></label></div>
    <p className="rp-book-meta">Sua posição é salva neste navegador. Ao trocar de capítulo, toque em reproduzir.</p>
  </section>;
}
