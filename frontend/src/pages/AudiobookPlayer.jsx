import React, {useEffect, useRef, useState} from 'react';
import {Headphones} from 'lucide-react';
import {getValidToken} from '../utils/sanitize';
import {pullAccountState} from '../utils/accountSync';
const api = process.env.REACT_APP_BACKEND_URL || '';
const OFFLINE_CACHE = 'rp-audio-offline';
export const audioDuration = seconds => `${Math.floor(seconds/3600) ? `${Math.floor(seconds/3600)} h ` : ''}${Math.max(1, Math.round((seconds%3600)/60))} min`;
export const clearOfflineAudio = () => { try { window.caches?.delete(OFFLINE_CACHE); } catch {} };
function loadProgress(key) {try {return JSON.parse(localStorage.getItem(key) || '{}');} catch {return {};}}
// Chave local do download: separada por conta (scope) e por faixa; nunca exposta publicamente.
const offlineKey = (scope, bookId, trackId) => `/offline-audio/${scope}/${bookId}/${trackId}`;
async function offlineHit(scope, bookId, trackId) {
  try { return window.caches ? await (await caches.open(OFFLINE_CACHE)).match(offlineKey(scope, bookId, trackId)) : undefined; } catch { return undefined; }
}
async function issueTicket(bookId, trackId, signal) {
  const r = await fetch(`${api}/api/biblioteca/audio-ticket/${bookId}/${trackId}`, {method:'POST',headers:{Authorization:`Bearer ${getValidToken()}`},cache:'no-store',signal});
  if (!r.ok) throw Error('ticket');
  return (await r.json()).ticket;
}
export default function AudiobookPlayer({book, audio, scope, offline=false, initialChapter=null, onClose}) {
  const key = `rp-audio-v1:${scope}:${book.id}`;
  const saved = useRef(loadProgress(key));
  const requested = audio.tracks.find(t=>t.id===initialChapter?.track && t.chapters?.some(c=>c.start===initialChapter.start));
  const [trackId, setTrackId] = useState(requested ? requested.id : audio.tracks.some(t=>t.id===saved.current.track) ? saved.current.track : audio.tracks[0].id);
  const [source, setSource] = useState('');
  const [error, setError] = useState('');
  const [retry,setRetry] = useState(0);
  const [speed,setSpeed] = useState(1);
  const [synced,setSynced] = useState(offline);
  const [downloaded,setDownloaded] = useState(false);
  const [downloading,setDownloading] = useState(false);
  const player = useRef(null);
  const heading = useRef(null);
  const lastSaved = useRef(0);
  const objectUrl = useRef('');
  const resume = useRef(requested ? initialChapter.start : saved.current.track===trackId ? Number(saved.current.seconds)||0 : 0);
  const track = audio.tracks.find(t=>t.id===trackId);
  const chapters = track.chapters || [];
  const [chapterIdx, setChapterIdx] = useState(-1);
  const syncChapter = () => { const a=player.current; if(!a||!chapters.length) return; let i=-1; chapters.forEach((c,n)=>{ if(c.start<=a.currentTime+0.5) i=n; }); if(i!==chapterIdx) setChapterIdx(i); };
  function goChapter(i){ const a=player.current; const c=chapters[i]; if(!a||!c) return; a.currentTime=c.start; setChapterIdx(i); persist(true); }
  useEffect(()=>{heading.current?.focus();},[]);
  // Retomar de onde parou, inclusive em outro aparelho: busca a posição salva na conta antes de abrir o áudio.
  useEffect(()=>{
    if (offline) return;
    let alive = true;
    const uid = localStorage.getItem('menopausa_user_id');
    pullAccountState(uid, getValidToken()).finally(()=>{
      if (!alive) return;
      const latest = loadProgress(key);
      saved.current = latest;
      if (!requested && audio.tracks.some(t=>t.id===latest.track)) { setTrackId(latest.track); resume.current = Number(latest.seconds)||0; }
      setSynced(true);
    });
    return ()=>{alive=false;};
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  useEffect(()=>{
    if (!synced) return undefined;
    const ctrl=new AbortController();
    setSource(''); setError('');
    (async()=>{
      const hit = await offlineHit(scope, book.id, trackId);
      if (ctrl.signal.aborted) return;
      setDownloaded(!!hit);
      if (hit) {
        const blob = await hit.blob();
        if (ctrl.signal.aborted) return;
        if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
        objectUrl.current = URL.createObjectURL(blob);
        setSource(objectUrl.current);
        return;
      }
      if (offline || !navigator.onLine) { setError('Sem conexão. Baixe este áudio com internet para ouvir offline.'); return; }
      const ticket = await issueTicket(book.id, trackId, ctrl.signal);
      if(!ctrl.signal.aborted) setSource(`${api}/api/biblioteca/audio-stream/${book.id}/${trackId}?ticket=${encodeURIComponent(ticket)}`);
    })().catch(e=>{if(e.name!=='AbortError')setError('Não foi possível liberar o áudio. Verifique seu acesso e conexão.');});
    return ()=>ctrl.abort();
  },[book.id,trackId,retry,synced,scope,offline]);
  useEffect(()=>()=>{ if (objectUrl.current) URL.revokeObjectURL(objectUrl.current); },[]);
  function persist(force=false){const a=player.current;if(!a||!Number.isFinite(a.currentTime)||(!force&&Date.now()-lastSaved.current<3000))return;lastSaved.current=Date.now();try{localStorage.setItem(key,JSON.stringify({track:trackId,seconds:a.currentTime,at:Date.now()}));}catch{}}
  function changeTrack(id){if(id===trackId)return;persist(true);resume.current=0;setSource('');setTrackId(id);}
  function seek(delta){const a=player.current;if(a&&Number.isFinite(a.duration))a.currentTime=Math.min(a.duration,Math.max(0,a.currentTime+delta));}
  function retryAudio(){resume.current=player.current?.currentTime||Number(loadProgress(key).seconds)||0;setRetry(n=>n+1);}
  function next(){const i=audio.tracks.findIndex(t=>t.id===trackId);persist(true);if(i+1<audio.tracks.length)changeTrack(audio.tracks[i+1].id);}
  async function download(){
    if (!window.caches) { setError('Este navegador não permite guardar áudios offline.'); return; }
    setDownloading(true); setError('');
    try {
      const ticket = await issueTicket(book.id, trackId);
      const r = await fetch(`${api}/api/biblioteca/audio-stream/${book.id}/${trackId}?ticket=${encodeURIComponent(ticket)}`, {cache:'no-store'});
      if (!r.ok || r.status !== 200) throw Error('download');
      const blob = await r.blob();
      await (await caches.open(OFFLINE_CACHE)).put(offlineKey(scope, book.id, trackId), new Response(blob, {headers:{'Content-Type':r.headers.get('Content-Type')||'audio/mpeg'}}));
      setDownloaded(true);
    } catch { setError('Não foi possível baixar o áudio. Verifique a conexão e o espaço do aparelho.'); }
    finally { setDownloading(false); }
  }
  async function removeDownload(){
    try { await (await caches.open(OFFLINE_CACHE)).delete(offlineKey(scope, book.id, trackId)); } catch {}
    setDownloaded(false);
  }
  useEffect(()=>{if(!('mediaSession' in navigator))return;try{navigator.mediaSession.metadata=new MediaMetadata({title:track.title==='Audiobook integral'?book.title:track.title,artist:book.author||'Carine Marques',album:book.title,artwork:[{src:new URL(book.cover,window.location.origin).href}]});}catch{}return()=>{try{navigator.mediaSession.metadata=null;}catch{}};},[book,track]);
  return <section className="rp-page-card rp-audiobook-player" aria-label={`Audiobook de ${book.title}`}>
    <div className="rp-audio-heading"><Headphones aria-hidden="true"/><div><p className="rp-eyebrow">Audiobook · {audioDuration(audio.duration)}</p><h2 tabIndex={-1} ref={heading}>{book.title}</h2></div><button type="button" className="rp-book-action" onClick={()=>{persist(true);onClose();}}>Fechar áudio</button></div>
    {audio.tracks.length>1&&<label className="rp-audio-select">{chapters.length?'Parte':'Capítulo'}<select value={trackId} onChange={e=>changeTrack(e.target.value)}>{audio.tracks.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select></label>}
    {chapters.length>0&&<label className="rp-audio-select">Capítulo<select data-testid="audiobook-chapter-select" value={chapterIdx<0?'':String(chapterIdx)} disabled={!source} onChange={e=>goChapter(Number(e.target.value))}>{chapterIdx<0&&<option value="">Início</option>}{chapters.map((c,i)=><option key={i} value={i}>{c.title}</option>)}</select></label>}
    <p data-testid="audiobook-current">{chapterIdx>=0?chapters[chapterIdx].title:track.title}</p>
    {source&&<audio key={source} ref={player} src={source} controls preload="metadata" controlsList="nodownload" data-testid="audiobook-audio" onLoadedMetadata={()=>{const a=player.current;a.playbackRate=speed;if(resume.current>0&&resume.current<a.duration-1)a.currentTime=resume.current;resume.current=0;syncChapter();}} onTimeUpdate={()=>{persist();syncChapter();}} onPause={()=>persist(true)} onSeeked={()=>persist(true)} onEnded={next} onError={()=>setError('Não foi possível continuar. Tente renovar o acesso ao áudio.')} />}
    {!source&&!error&&<p role="status">Preparando áudio…</p>}
    {error&&<div role="alert"><p>{error}</p><button className="rp-book-action" type="button" onClick={retryAudio}>Tentar novamente</button></div>}
    <div className="rp-audio-controls"><button type="button" disabled={!source} onClick={()=>seek(-15)}>−15 s</button><button type="button" disabled={!source} onClick={()=>seek(15)}>+15 s</button><label>Velocidade <select value={speed} onChange={e=>{const v=Number(e.target.value);setSpeed(v);if(player.current)player.current.playbackRate=v;}}>{[.75,1,1.25,1.5,1.75,2].map(v=><option key={v} value={v}>{v}×</option>)}</select></label></div>
    <div className="rp-audio-controls">{downloaded
      ? <><span data-testid="audiobook-offline-status">Disponível offline neste aparelho</span>{!offline&&<button type="button" data-testid="audiobook-remove-download" onClick={removeDownload}>Remover download</button>}</>
      : !offline&&<button type="button" data-testid="audiobook-download" disabled={downloading} onClick={download}>{downloading?'Baixando…':'Baixar para ouvir offline'}</button>}</div>
    <p className="rp-book-meta">Sua posição é salva na sua conta e continua em outros aparelhos. Ao trocar de capítulo, toque em reproduzir.</p>
  </section>;
}
