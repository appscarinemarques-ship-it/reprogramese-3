import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, ArrowLeft, Search, Lock, Headphones } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getValidToken } from '../utils/sanitize';
import books from './bibliotecaCatalog.json';
import './Biblioteca.css';
import AudiobookPlayer, { audioDuration, clearOfflineAudio } from './AudiobookPlayer';

const api = process.env.REACT_APP_BACKEND_URL || '';
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Vitrine em prateleiras, na ordem de consumo prioritário da leitora.
const SHELVES = [
  {id:'partida', title:'Ponto de Partida: Base, GLP-1 e Proteção Muscular', text:'O livro que originou o aplicativo e os dois temas mais críticos de quem está emagrecendo hoje, especialmente com GLP-1: não perder músculo e saber o que o remédio não faz.', books:['caneta','musculos']},
  {id:'impulsos', title:'Comportamento e Impulsos: O Que Move a Mesa', text:'Quando a rotina aperta, a vontade aparece fora de hora ou os sinais do corpo confundem.', books:['cerebro-fome']},
  {id:'corpo', title:'Corpo em Mudança: Estética, Hormônios e Identidade', text:'Conforme o corpo muda e o emagrecimento avança, surgem os efeitos na imagem, nos hormônios e na relação com o próprio espelho.', books:['pele','peso-invisivel']},
  {id:'plenitude', title:'Longevidade e Plenitude: Mente, Intimidade e Maturidade', text:'Para aprofundar o cuidado de longo prazo com o corpo que amadurece, pensa, sente e deseja.', books:['recomeco','prazer','cerebro-idade']},
];

export default function Biblioteca() {
  const navigate = useNavigate();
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
        if(!data.enabled) clearOfflineAudio();
        setAccess(data);
      })
      .catch(e=>{if(e.name==='AbortError') return;
        const uid=localStorage.getItem('menopausa_user_id');
        let cached=null; try { cached=uid ? JSON.parse(localStorage.getItem(`rp-library-access:${uid}`)||'null') : null; } catch {}
        setAccess(cached?.enabled ? {...cached, offline:true} : {enabled:false,unavailable:true});});
    return ()=>controller.abort();
  }, [token]);
  useEffect(() => () => { if(readerRef.current) URL.revokeObjectURL(readerRef.current); }, []);
  useEffect(() => { if(reader) document.getElementById("rp-reader-heading")?.focus(); }, [reader]);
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
  const featured=books.find(b=>b.featured);
  const visible=books.filter(b=>!b.featured && normalize(`${b.title} ${b.description} ${b.category}`).includes(normalize(query.trim())));
  const card=book=><article key={book.id} className="rp-book-card"><img src={book.cover} alt={`Capa de ${book.title}`} loading="lazy" decoding="async"/><div className="rp-book-copy"><p className="rp-book-category">{book.category}</p><h3>{book.title}</h3><p>{book.description}</p><p className="rp-book-meta">Carine Marques · {book.pages} páginas{access?.audiobooks?.[book.id] ? ` · Áudio ${audioDuration(access.audiobooks[book.id].duration)}` : ''}</p></div>{action(book)}</article>;
  function action(book){
    const locked=book.release_policy==='end_of_program' && !access?.journey_complete;
    const audio = access?.audiobooks?.[book.id];
    return <div className="rp-book-actions"><button type="button" className="rp-book-action" disabled={!token || !access?.enabled || locked || !!loading} onClick={()=>read(book)}>
      {locked?<Lock size={15} aria-hidden="true"/>:<BookOpen size={15} aria-hidden="true"/>}
      {locked?'Ao concluir a jornada':loading===book.id?'Abrindo…':'Ler livro'}
    </button>{audio && !locked && access?.enabled && <button type="button" className="rp-book-action rp-audio-action" disabled={!!loading} onClick={()=>{closeReader();setListening(book);}}><Headphones size={15} aria-hidden="true"/> Ouvir livro</button>}</div>;
  }
  return (
    <main className="rp-page rp-library-page" aria-label="Biblioteca">
      <button className="rp-page-back" type="button" onClick={() => navigate('/fluxo-4d?section=home')}><ArrowLeft size={18} aria-hidden="true" /> Voltar ao Método 4R</button>
      {(!token || !access?.enabled) && <p className="rp-library-notice" role="status">{!token?'Entre na sua conta para acessar os livros.':!access?'Verificando acesso ao acervo…':access.unavailable?'Não foi possível verificar o acesso ao acervo.':'Acervo ainda não liberado para sua conta.'}</p>}
      {message && <p role="alert" className="rp-library-notice">{message}</p>}
      <section className="rp-page-card rp-shelf" aria-labelledby="shelf-partida-title" data-testid="shelf-partida">
        <p className="rp-eyebrow">Prateleira 1</p><h2 id="shelf-partida-title" className="rp-shelf-title">{SHELVES[0].title}</h2><p className="rp-shelf-text">{SHELVES[0].text}</p>
      <section className="rp-founder rp-founder-inshelf" aria-labelledby="founder-title">
        <img src={featured.cover} alt="Capa de ReprogrAme-se" />
        <div><p className="rp-eyebrow">Comece por aqui · Obra fundadora</p><h2 id="founder-title">ReprogrAme-se</h2><p className="rp-founder-subtitle">A ciência de emagrecer. A inteligência de sustentar.</p><p>{featured.description}</p><p className="rp-book-meta">Carine Marques · {featured.pages} páginas{access?.audiobooks?.[featured.id] ? ` · Áudio ${audioDuration(access.audiobooks[featured.id].duration)}` : ''}</p>{action(featured)}</div>
      </section>
        <div className="rp-books-grid">{SHELVES[0].books.map(id=>books.find(b=>b.id===id)).filter(Boolean).map(card)}</div>
      </section>
      <section className="rp-page-card" aria-labelledby="colecao-title"><div className="rp-section-heading"><div><h2 id="colecao-title">Coleção Além do Óbvio</h2><p>Explore os assuntos que complementam sua jornada.</p></div></div>
      <label className="rp-book-search"><Search size={19} aria-hidden="true"/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar por título ou assunto" aria-label="Buscar livros"/></label>
      {query.trim()
        ? <div className="rp-books-grid">{visible.map(card)}</div>
        : SHELVES.slice(1).map((shelf,i)=><div key={shelf.id} className="rp-shelf" data-testid={`shelf-${shelf.id}`}><p className="rp-eyebrow">Prateleira {i+2}</p><h3 className="rp-shelf-title">{shelf.title}</h3><p className="rp-shelf-text">{shelf.text}</p><div className="rp-books-grid">{shelf.books.map(id=>books.find(b=>b.id===id)).filter(Boolean).map(card)}</div></div>)}
      {query.trim() && visible.length===0 && <p role="status">Nenhum livro encontrado. Experimente outro assunto.</p>}</section>
      {listening && access?.audiobooks?.[listening.id] && <AudiobookPlayer key={listening.id} book={listening} audio={access.audiobooks[listening.id]} scope={access.progress_scope} offline={!!access.offline} onClose={()=>setListening(null)}/> }
      {reader && <section className="rp-page-card rp-book-reader" aria-label={`Leitura de ${reader.title}`}><h2 id="rp-reader-heading" tabIndex={-1}>{reader.title}</h2><div className="rp-reader-actions"><button className="rp-book-action" onClick={closeReader}>Fechar leitura</button><a href={reader.url} target="_blank" rel="noopener noreferrer">Abrir PDF em outra aba</a></div><iframe src={reader.url} title={`PDF de ${reader.title}`} /></section>}
    </main>
  );
}
