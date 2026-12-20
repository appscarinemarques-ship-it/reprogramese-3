import {MOVEMENT_CHANGED} from '@/utils/movement';
import React,{useEffect,useState} from 'react';
import {ChevronRight} from 'lucide-react';
import {accountStorage} from '@/utils/accountStorage';
import {mentorPreference} from '@/utils/coraMentor';
import {activeOwner,mentorAuthorized,localMentorSnapshot} from '@/utils/coraLocalSnapshot';
import {homeMentorEnabled,mentorPaused,pauseMentor,homeMentorCard,MENTOR_CHANGED} from '@/utils/coraPresentation';
import './CoraMentorPanel.css';
export default function CoraHomeCard({owner,model,onOpenCora}){
  const [,refresh]=useState(0);const [error,setError]=useState(false);
  useEffect(()=>{const update=()=>{refresh(n=>n+1);setError(false);};window.addEventListener(MENTOR_CHANGED,update);window.addEventListener(MOVEMENT_CHANGED,update);window.addEventListener('nutriscan:meal-registered',update);window.addEventListener('storage', update);window.addEventListener('rp:account-sync-pulled', update);return()=>{window.removeEventListener(MENTOR_CHANGED,update);window.removeEventListener(MOVEMENT_CHANGED,update);window.removeEventListener('nutriscan:meal-registered',update);window.removeEventListener('storage', update);window.removeEventListener('rp:account-sync-pulled', update);};},[]);
  const enabled=mentorAuthorized(owner)&&mentorPreference(owner,accountStorage,activeOwner)&&homeMentorEnabled(owner,accountStorage,activeOwner);
  const paused=mentorAuthorized(owner)&&mentorPaused(owner,accountStorage,activeOwner);
  const mentor=enabled&&!paused?localMentorSnapshot(owner,false,model):null;
  const card=homeMentorCard({enabled,paused,mentor});
  const pause=()=>{if(!mentorAuthorized(owner)||!pauseMentor(owner,accountStorage,activeOwner)){setError(true);return;}window.dispatchEvent(new Event(MENTOR_CHANGED));};
  if(paused)return null;
  return <article className="j12-home-cora cora-home cora-home-inline" data-testid="cora-home-card">
    <span className="cora-home-inline-name">cora.</span><p className="cora-home-message">{card.personalized?card.text:'Que tal conversarmos sobre sua jornada?'}</p>
    <button type="button" className="cora-home-primary" onClick={onOpenCora}>Conversar <ChevronRight size={16} aria-hidden="true"/></button>
    {card.personalized&&<button type="button" className="cora-home-dismiss" onClick={pause}>Agora não</button>}
    {error&&<p role="alert">Não foi possível guardar sua preferência. Tente novamente.</p>}
  </article>;
}
