import {MOVEMENT_ENABLED,MOVEMENT_CHANGED,movementMentorEnabled,setMovementMentorEnabled} from '@/utils/movement';
import React,{useState,useEffect,useRef} from 'react';
import {accountStorage} from '@/utils/accountStorage';
import {useReturnVisit} from '@/context/ReturnVisitContext';
import {chooseMentor,mentorReply,mentorPreference,setMentorPreference,mealMentorEnabled,setMealMentorEnabled} from '@/utils/coraMentor';
import {useNavigate} from 'react-router-dom';
import {activeOwner,mentorAuthorized,localMentorSnapshot} from '@/utils/coraLocalSnapshot';
import {homeMentorEnabled,setHomeMentorEnabled,mentorPaused,pauseMentor,clearMentorPause,MENTOR_CHANGED} from '@/utils/coraPresentation';
import {useCommunity,CommunityJoinDialog} from './Comunidade';
import './CoraMentorPanel.css';
export default function CoraMentorPanel({owner,onNavigate}) {
  const navigate=useNavigate();
  const [community]=useCommunity();
  const [communityOpen,setCommunityOpen]=useState(false);
  const {pending,acknowledge}=useReturnVisit();
  const [enabled,setEnabled]=useState(()=>mentorPreference(owner,accountStorage,activeOwner));
  const [prefsOpen,setPrefsOpen]=useState(()=>!mentorPreference(owner,accountStorage,activeOwner));
  const [mealEnabled,setMealEnabled]=useState(()=>mealMentorEnabled(owner,accountStorage,activeOwner));
  const [movementEnabled,setMovementEnabled]=useState(()=>movementMentorEnabled(owner,accountStorage,activeOwner));
  const [homeEnabled,setHomeEnabled]=useState(()=>homeMentorEnabled(owner,accountStorage,activeOwner));
  const [paused,setPaused]=useState(()=>mentorPaused(owner,accountStorage,activeOwner));
  const latestReply=useRef(null);
  const previousMealConsent=useRef(mealEnabled);
  const previousMovementConsent=useRef(movementEnabled);
  const [error,setError]=useState('');
  const [turns,setTurns]=useState([]);
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    const refresh=()=>{const next=mentorAuthorized(owner)&&mentorPreference(owner,accountStorage,activeOwner);setEnabled(next);const meals=next&&mealMentorEnabled(owner,accountStorage,activeOwner);if(previousMealConsent.current&&!meals)setTurns([]);previousMealConsent.current=meals;setMealEnabled(meals);const movement=next&&movementMentorEnabled(owner,accountStorage,activeOwner);if(previousMovementConsent.current&&!movement)setTurns([]);previousMovementConsent.current=movement;setMovementEnabled(movement);setHomeEnabled(next&&homeMentorEnabled(owner,accountStorage,activeOwner));setPaused(mentorPaused(owner,accountStorage,activeOwner));if(!next)setTurns([]);setRevision(n=>n+1);};
    const movementRefresh=()=>{setTurns([]);refresh();};window.addEventListener(MOVEMENT_CHANGED,movementRefresh);refresh();const timer=window.setInterval(refresh,60000);window.addEventListener('nutriscan:meal-registered',refresh);window.addEventListener('storage', refresh);window.addEventListener('rp:account-sync-pulled', refresh);window.addEventListener('focus',refresh);window.addEventListener(MENTOR_CHANGED,refresh);
    return()=>{window.removeEventListener(MOVEMENT_CHANGED,movementRefresh);window.clearInterval(timer);window.removeEventListener('nutriscan:meal-registered',refresh);window.removeEventListener('storage', refresh);window.removeEventListener('rp:account-sync-pulled', refresh);window.removeEventListener('focus',refresh);window.removeEventListener(MENTOR_CHANGED,refresh);};
  },[owner]);
  useEffect(()=>{if(turns.length)latestReply.current?.focus({preventScroll:false});},[turns]);
  const authorized=()=>mentorAuthorized(owner);
  const initial=enabled?localMentorSnapshot(owner,pending):chooseMentor();
  const messages=turns.length&&authorized()&&(!enabled||mentorPreference(owner,accountStorage,activeOwner))?turns:[{role:'assistant',...initial}];
  const current=messages.at(-1);
  const change=checked=>{
    if(!authorized() || !setMentorPreference(owner,checked,accountStorage,activeOwner)){setError('Não foi possível salvar a preferência neste aparelho.');setEnabled(false);setTurns([]);return;}
    if(!checked){setHomeMentorEnabled(owner,false,accountStorage,activeOwner);clearMentorPause(owner,accountStorage,activeOwner);}
    setEnabled(checked);setTurns([]);setError('');window.dispatchEvent(new Event(MENTOR_CHANGED));
  };
  const changeMeals=checked=>{if(!authorized()||!setMealMentorEnabled(owner,checked,accountStorage,activeOwner)){setError('Não foi possível salvar a preferência.');return;}setMealEnabled(checked);setTurns([]);setError('');window.dispatchEvent(new Event(MENTOR_CHANGED));};
  const changeMovement=checked=>{if(!authorized()||!setMovementMentorEnabled(owner,checked,accountStorage,activeOwner)){setError('Não foi possível salvar a preferência.');return;}setMovementEnabled(checked);setTurns([]);setError('');window.dispatchEvent(new Event(MENTOR_CHANGED));};
  const changeHome=checked=>{
    if(!authorized()||!mentorPreference(owner,accountStorage,activeOwner)||!setHomeMentorEnabled(owner,checked,accountStorage,activeOwner)){setError('Não foi possível salvar a preferência.');return;}
    if(checked)clearMentorPause(owner,accountStorage,activeOwner);
    setError('');window.dispatchEvent(new Event(MENTOR_CHANGED));
  };
  const resume=()=>{if(authorized()&&clearMentorPause(owner,accountStorage,activeOwner)){setError('');window.dispatchEvent(new Event(MENTOR_CHANGED));}else setError('Não foi possível retomar as sugestões.');};
  const respond=choice=>{
    if(!authorized()){setTurns([]);setError('Entre novamente para continuar.');return;}
    if(enabled&&!mentorPreference(owner,accountStorage,activeOwner)){setEnabled(false);setTurns([]);return;}
    if(choice.destination){if(choice.id==='continue'&&pending)acknowledge();onNavigate?.();navigate(choice.destination);return;}
    if(choice.id==='later'&&enabled&&homeEnabled){if(pauseMentor(owner,accountStorage,activeOwner))window.dispatchEvent(new Event(MENTOR_CHANGED));else setError('Não foi possível pausar as sugestões da página inicial.');}
    const reply=mentorReply(choice.id);
    if(reply)setTurns([...messages,{role:'user',text:choice.label},{role:'assistant',...reply}].slice(-8));
  };
  return <section className="cora-mentor" data-testid="cora-mentor" data-revision={revision}>
    <details className="cora-mentor-consent" open={prefsOpen} onToggle={e=>setPrefsOpen(e.currentTarget.open)}><summary>Preferências de personalização</summary>
      <label><input type="checkbox" checked={enabled} onChange={e=>change(e.target.checked)} data-testid="cora-mentor-consent"/><span><strong>Personalizar com meus registros neste aparelho</strong><small>Usa conclusões, datas e check-ins estruturados. Não envia esses dados a um modelo de IA.</small></span></label>
      {enabled&&<label><input type="checkbox" checked={mealEnabled} onChange={e=>changeMeals(e.target.checked)}/><span><strong>Considerar meus registros de refeições</strong><small>Usa somente as datas de fotos confirmadas neste aparelho para sugerir hábitos e receitas. Não envia dados à IA.</small></span></label>}
      {enabled&&MOVEMENT_ENABLED&&<label><input type="checkbox" checked={movementEnabled} onChange={e=>changeMovement(e.target.checked)}/><span><strong>Considerar meus registros de movimento</strong><small>Usa somente as datas de movimento registradas neste aparelho, sem enviar dados à IA.</small></span></label>}
      {enabled&&<label><input type="checkbox" checked={homeEnabled} onChange={e=>changeHome(e.target.checked)}/><span><strong>Mostrar sugestões na página inicial</strong><small>Mensagens discretas, sem exibir notas ou sintomas.</small></span></label>}
      {enabled&&homeEnabled&&paused&&<button type="button" className="cora-mentor-restart" onClick={resume}>Retomar sugestões na página inicial</button>}
    </details>{error&&<p className="cora-error" role="alert">{error}</p>}
    <div className="cora-mentor-messages" role="log" aria-label="Mentoria guiada" aria-live="polite">
      {messages.map((m,i)=><p className={'cora-mentor-'+m.role} key={i} ref={i===messages.length-1?latestReply:null} tabIndex={i===messages.length-1?-1:undefined}>{m.text}</p>)}
      <div className="cora-mentor-actions">{current.actions?.map(a=><button type="button" key={a.id} onClick={()=>respond(a)} data-testid={'cora-mentor-'+a.id}>{a.label}</button>)}</div>
      {turns.length>0&&<button type="button" className="cora-mentor-restart" onClick={()=>setTurns([])}>Voltar ao início da mentoria</button>}
      {turns.length>0&&community?.available&&!community.invite_opened&&<p className="cora-mentor-community" data-testid="cora-community-suggestion">Se fizer sentido para você, a comunidade também pode ser um apoio nos dias difíceis. <button type="button" className="cora-mentor-restart" onClick={()=>setCommunityOpen(true)}>Conhecer a comunidade</button></p>}
      {communityOpen&&<CommunityJoinDialog onClose={()=>setCommunityOpen(false)}/>}
    </div>
    <p className="cora-mentor-note">Mentoria guiada por regras · Sem IA generativa. Não substitui acompanhamento profissional. Se ativadas, as sugestões da página inicial podem ser pausadas por 7 dias com “Agora não” ou “Por agora, está bom”. Lembretes têm preferências próprias.</p>
  </section>;
}
