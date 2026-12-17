import {MOVEMENT_CHANGED} from '@/utils/movement';
import React,{useEffect,useState} from 'react';
import {Sparkles,ChevronRight} from 'lucide-react';
import {accountStorage} from '@/utils/accountStorage';
import {mentorPreference} from '@/utils/coraMentor';
import {activeOwner,mentorAuthorized,localMentorSnapshot} from '@/utils/coraLocalSnapshot';
import {homeMentorEnabled,mentorPaused,pauseMentor,homeMentorCard,MENTOR_CHANGED} from '@/utils/coraPresentation';
import './CoraMentorPanel.css';
export default function CoraHomeCard({owner,model,onOpenCora,onOpenWeek,onOpenProgress}){
  const [,refresh]=useState(0);const [error,setError]=useState(false);
  useEffect(()=>{const update=()=>{refresh(n=>n+1);setError(false);};window.addEventListener(MENTOR_CHANGED,update);window.addEventListener(MOVEMENT_CHANGED,update);window.addEventListener('nutriscan:meal-registered',update);window.addEventListener('storage', update);window.addEventListener('rp:account-sync-pulled', update);return()=>{window.removeEventListener(MENTOR_CHANGED,update);window.removeEventListener(MOVEMENT_CHANGED,update);window.removeEventListener('nutriscan:meal-registered',update);window.removeEventListener('storage', update);window.removeEventListener('rp:account-sync-pulled', update);};},[]);
  const enabled=mentorAuthorized(owner)&&mentorPreference(owner,accountStorage,activeOwner)&&homeMentorEnabled(owner,accountStorage,activeOwner);
  const paused=enabled&&mentorPaused(owner,accountStorage,activeOwner);
  const mentor=enabled&&!paused?localMentorSnapshot(owner,false,model):null;
  const card=homeMentorCard({enabled,paused,mentor});
  // Only the existing weekly and progress destinations; no duplicate primary journey CTA.
  const reflect=mentor?.actions?.find(a=>a.id==='reflect');
  const week=reflect?.destination?.match(/^\/semana-(\d+)\?conteudos=1&visao=semana$/)?.[1];
  const direct=card.personalized&&week&&onOpenWeek?()=>onOpenWeek(Number(week),'semana'):card.personalized&&['consistency','energy_progress'].includes(mentor?.kind)&&onOpenProgress?onOpenProgress:null;
  const pause=()=>{if(!mentorAuthorized(owner)||!pauseMentor(owner,accountStorage,activeOwner)){setError(true);return;}window.dispatchEvent(new Event(MENTOR_CHANGED));};
  return <article className="j12-home-cora cora-home" data-testid="cora-home-card">
    <div className="cora-home-heading"><span className="cora-home-icon"><Sparkles size={21} aria-hidden="true"/></span><div><h3>Um momento com Cora</h3><small>Sua mentora de hábitos</small></div></div>
    <p className="cora-home-message">{card.text}</p>
    <div className="cora-home-actions">
      {direct&&<button type="button" className="cora-home-primary" onClick={direct}>{week?'Rever aprendizado':'Ver minhas conquistas'} <ChevronRight size={16} aria-hidden="true"/></button>}
      <button type="button" className={direct?'j12-home-text-link':'cora-home-primary'} onClick={onOpenCora}>Conversar com Cora <ChevronRight size={16} aria-hidden="true"/></button>
      {card.personalized&&<button type="button" className="cora-home-dismiss" onClick={pause}>Agora não</button>}
    </div>
    {error&&<p role="alert">Não foi possível guardar sua preferência. Tente novamente.</p>}
  </article>;
}
