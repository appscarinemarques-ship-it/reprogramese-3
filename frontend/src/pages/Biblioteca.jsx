import AudioSample from '@/components/AudioSample';
import {useEssential,PremiumNotice} from '@/components/FreemiumOffer';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ArrowLeft, Search, Lock, Headphones } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getValidToken } from '../utils/sanitize';
import { pullAccountState } from '../utils/accountSync';
import {resolveChapter} from '../utils/coraLibrary';
import books from './bibliotecaCatalog.json';
import './Biblioteca.css';
import AudiobookPlayer, { audioDuration, clearOfflineAudio } from './AudiobookPlayer';

const api = process.env.REACT_APP_BACKEND_URL || '';
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const clock = sec => { const t=Math.max(0,Math.floor(sec||0)), h=Math.floor(t/3600), m=Math.floor(t%3600/60), x=String(t%60).padStart(2,'0'); return h?`${h}:${String(m).padStart(2,'0')}:${x}`:`${m}:${x}`; };

// Último audiobook ouvido (posição salva na conta, sincronizada entre aparelhos).
function useResume(access, books, listening) {
  const [tick, setTick] = useState(0);
  useEffect(()=>{
    if (!access?.enabled || access.offline) return;
    const uid = localStorage.getItem('menopausa_user_id');
    pullAccountState(uid, getValidToken()).then(changed=>{ if (changed) setTick(n=>n+1); });
  },[access]);
  return useMemo(()=>{
    if (!access?.audiobooks || listening) return null;
    let best = null;
    for (const book of books) {
      const audio = access.audiobooks[book.id]; if (!audio) continue;
      let saved; try { saved = JSON.parse(localStorage.getItem(`rp-audio-v1:${access.progress_scope}:${book.id}`) || 'null'); } catch { saved = null; }
      if (!saved || !(saved.seconds > 5) || !saved.at) continue;
      const track = audio.tracks.find(t=>t.id===saved.track) || audio.tracks[0];
      if (saved.seconds >= track.duration - 5 && track === audio.tracks[audio.tracks.length-1]) continue; // já terminou
      if (best && best.at >= saved.at) continue;
      const chapter = (track.chapters||[]).filter(c=>c.start<=saved.seconds).pop()?.title || (audio.tracks.length>1 ? track.title : '');
      best = { book, at: saved.at, seconds: saved.seconds, total: track.duration, chapter };
    }
    return best;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[access, books, listening, tick]);
}

export default function Biblioteca() {
  const navigate = useNavigate();
  const essential=useEssential();
  const location = useLocation();
  const [chapterRequest,setChapterRequest]=useState(null);
  const [query, setQuery] = useState('');
  const [access, setAccess] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(null);
  const [reader, setReader] = useState(null);
  const [listening, setListening] = useState(null);
  const readerRef = useRef(null);
  const token = getValidToken();
  useEffect(() => {
    const controller = new AbortController();
    setAccess(null); setListening(null);
    if (token) fetch(`${api}/api/biblioteca/acesso`, {headers:{Authorization:`Bearer ${token}`}, cache:'no-store',signal:controller.signal})
      .then(r=>{if(!r.ok) throw Error(); return r.json();}).then(data=>{
        const uid=localStorage.getItem('menopausa_user_id');
        try { if(uid){ localStorage.setItem(`rp-audio-scope:${uid}`, data.progress_scope||''); localStorage.setItem(`rp-library-access:${uid}`, JSON.stringify({...data, cachedAt:Date.now()})); } } catch {}
        if(!data.enabled || essential) clearOfflineAudio();
        setAccess(data);
      })
      .catch(e=>{if(e.name==='AbortError') return;
        const uid=localStorage.getItem('menopausa_user_id');
        let cached=null; try { cached=uid ? JSON.parse(localStorage.getItem(`rp-library-access:${uid}`)||'null') : null; } catch {}
        setAccess(!essential && cached?.enabled ? {...cached, offline:true} : {enabled:false,unavailable:true});});
    return ()=>controller.abort();
  }, [token,essential]);
  useEffect(() => () => { if(readerRef.current) URL.revokeObjectURL(readerRef.current); }, []);
  useEffect(() => { if(reader) document.getElementById("rp-reader-heading")?.focus(); }, [reader]);
  useEffect(()=>{if(essential){closeReader();setListening(null);setChapterRequest(null);}},[essential]);
  function closeReader(){if(readerRef.current) URL.revokeObjectURL(readerRef.current); readerRef.current=null; setReader(null);}
  async function read(book){
    setMessage(''); setListening(null); setLoading(book.id);
    try {
      const response = await fetch(`${api}/api/biblioteca/livros/${book.id}`, {headers:{Authorization:`Bearer ${getValidToken()}`},cache:'no-store'});
      if(!response.ok || !response.headers.get('content-type')?.includes('application/pdf')) throw Error();
      const blob=await response.blob(); closeReader(); const url=URL.createObjectURL(blob); readerRef.current=url; setReader({url,title:book.title});
    } catch {setMessage('Não foi possível abrir o livro. Verifique sua conexão e tente novamente.');}
    finally {setLoading(null);}
  }
  const recommendation=resolveChapter(location.search,books,access);
  const featured=books.find(b=>b.featured);
  const resumeItem=useResume(access, books, listening);
  const visible=books.filter(b=>!b.featured && normalize(`${b.title} ${b.description} ${b.category}`).includes(normalize(query.trim()))).sort((a,b)=>essential?Number(b.id==='peso-invisivel')-Number(a.id==='peso-invisivel'):0);
  const card=book=><article key={book.id} className="rp-book-card"><img src={book.cover} alt={`Capa de ${book.title}`} loading="lazy" decoding="async"/><div className="rp-book-copy"><p className="rp-book-category">{book.category}</p><h3>{book.title}</h3><p>{book.description}</p><p className="rp-book-meta">Carine Marques · {book.pages} páginas{access?.audiobooks?.[book.id] ? ` · Áudio ${audioDuration(access.audiobooks[book.id].duration)}` : ''}</p></div>{action(book)}{essential&&access?.samples?.[book.id]&&<AudioSample bookId={book.id} meta={access.samples[book.id]} token={token}/>}</article>;
  function action(book){
    const freeBook=essential && access?.free_book_ids?.includes(book.id);
    const locked=book.release_policy==='end_of_program' && !access?.journey_complete && !freeBook;
    const canRead=essential?freeBook:access?.enabled;
    const audio = access?.audiobooks?.[book.id];
    return <div className="rp-book-actions"><button type="button" className="rp-book-action" disabled={!token || !canRead || locked || !!loading} onClick={()=>read(book)}>
      {locked?<Lock size={15} aria-hidden="true"/>:<BookOpen size={15} aria-hidden="true"/>}
      {essential&&!freeBook?'Livro Premium':locked?'Ao concluir a jornada':loading===book.id?'Abrindo…':'Ler livro'}
    </button>{audio && !essential && !locked && access?.enabled && <button type="button" className="rp-book-action rp-audio-action" disabled={!!loading} onClick={()=>{closeReader();setChapterRequest(null);setListening(book);}}><Headphones size={15} aria-hidden="true"/> Ouvir audiobook</button>}</div>;
  }
  return (
    <main className="rp-page rp-library-page" aria-label="Biblioteca">
      <button className="rp-page-back" type="button" onClick={() => navigate('/fluxo-4d?section=home')}><ArrowLeft size={18} aria-hidden="true" /> Voltar ao Método 4R</button>
      {(!token || (!access?.enabled&&!access?.free_book_ids?.length)) && <p className="rp-library-notice" role="status">{!token?'Entre na sua conta para acessar os livros.':!access?'Verificando acesso ao acervo…':access.unavailable?'Não foi possível verificar o acesso ao acervo.':'Sua conta ainda não tem acesso à biblioteca.'}</p>}
      {!essential && recommendation && token && <section className="rp-page-card"><p className="rp-eyebrow">Sugestão da Cora</p><h2>{recommendation.title}</h2><button type="button" className="rp-book-action" onClick={()=>{closeReader();setChapterRequest(recommendation);setListening(recommendation.book);}}>Abrir capítulo</button></section>}
      {location.search.includes('livro=') && access && !recommendation && <p role="status">Este capítulo não está disponível para sua conta agora. Você pode explorar o acervo liberado.</p>}
      {message && <p role="alert" className="rp-library-notice">{message}</p>}
      {!essential && resumeItem && <section className="rp-page-card rp-continue" aria-labelledby="continue-title" data-testid="continue-listening">
        <img src={resumeItem.book.cover} alt="" />
        <div><p className="rp-eyebrow">Continuar ouvindo</p><h2 id="continue-title">{resumeItem.book.title}</h2>
        <p className="rp-book-meta" data-testid="continue-listening-position">{resumeItem.chapter ? `${resumeItem.chapter} · ` : ''}parou em {clock(resumeItem.seconds)} de {clock(resumeItem.total)}</p>
        <div className="rp-continue-bar" aria-hidden="true"><span style={{width:`${Math.min(100,Math.round(resumeItem.seconds/resumeItem.total*100))}%`}}/></div>
        <button type="button" className="rp-book-action rp-audio-action" data-testid="continue-listening-button" onClick={()=>{setChapterRequest(null);setListening(resumeItem.book);}}><Headphones size={15} aria-hidden="true"/> Continuar de onde parei</button></div>
      </section>}
      <section className="rp-page-card rp-founder" aria-labelledby="founder-title">
        <img src={featured.cover} alt="Capa de ReprogrAme-se" />
        <div><p className="rp-eyebrow">O livro que deu origem ao programa</p><h2 id="founder-title">ReprogrAme-se</h2><p className="rp-founder-subtitle">A ciência de emagrecer. A inteligência de sustentar.</p><p>{featured.description}</p><p className="rp-book-meta">Carine Marques · {featured.pages} páginas{access?.audiobooks?.[featured.id] ? ` · Áudio ${audioDuration(access.audiobooks[featured.id].duration)}` : ''}</p>{action(featured)}</div>
      </section>
      <section className="rp-page-card" aria-labelledby="colecao-title"><div className="rp-section-heading"><div><h2 id="colecao-title">Coleção Além do Óbvio</h2><p>Escolha uma leitura pelo assunto que mais interessa a você.</p></div></div>
      <label className="rp-book-search"><Search size={19} aria-hidden="true"/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar por título ou assunto" aria-label="Buscar livros"/></label>
      <div className="rp-books-grid">{visible.map(card)}</div>
      {visible.length===0 && <p role="status">Nenhum livro encontrado. Experimente outro assunto.</p>}</section>
      {essential&&<PremiumNotice title="Uma biblioteca para continuar aprendendo">O Peso Invisível é seu livro gratuito. Você também pode ouvir os capítulos gratuitos disponíveis. Os demais títulos e audiobooks completos integram o Premium.</PremiumNotice>}
      {!essential && listening && access?.audiobooks?.[listening.id] && <AudiobookPlayer key={listening.id+":"+(chapterRequest?.track||"")+":"+(chapterRequest?.start??"")} initialChapter={chapterRequest} book={listening} audio={access.audiobooks[listening.id]} scope={access.progress_scope} offline={!!access.offline} onClose={()=>{setListening(null);setChapterRequest(null);}}/> }
      {reader && <section className="rp-page-card rp-book-reader" aria-label={`Leitura de ${reader.title}`}><h2 id="rp-reader-heading" tabIndex={-1}>{reader.title}</h2><div className="rp-reader-actions"><button className="rp-book-action" onClick={closeReader}>Fechar leitura</button><a href={reader.url} target="_blank" rel="noopener noreferrer">Abrir PDF em outra aba</a></div><iframe src={reader.url} title={`PDF de ${reader.title}`} /></section>}
    </main>
  );
}
