import React, { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import NotificationSettings from './NotificationSettings';
import { notificationRequest } from '@/utils/notificationApi';
import { chooseReminder, claimReminder, readLedger, reminderPrefs } from '@/utils/journeyReminders';
import { readEditorialProgress } from '@/utils/editorialProgress';
import { accountStorage } from '@/utils/accountStorage';
import { continuityStatus, readContinuityRecord } from '@/utils/continuityStatus';

// Mounted only on the existing home dashboard. No background delivery or polling of legacy phase dates.
export default function SistemaNotificacoes({userId,model,recognition,returning,onContinue,onProgress,onContinuity}) {
  const [open,setOpen]=useState(false);
  const [revision,setRevision]=useState(0);
  const latest=useRef(null);
  latest.current={model,recognition,returning,onContinue,onProgress,onContinuity};
  useEffect(()=>{
    if (!userId || userId==='guest' || open) return;
    let disposed=false,running=false;
    const controller=new AbortController();
    const tick=async()=>{
      if(disposed||running||document.visibilityState!=='visible')return;
      running=true;
      try {
        const raw=await notificationRequest(userId,'preferences/{owner}','GET',undefined,controller.signal);
        if(disposed||document.visibilityState!=='visible'||localStorage.getItem('menopausa_user_id')!==userId)return;
        const snapshot=latest.current;
        const dates=Array.from({length:12},(_,i)=>readEditorialProgress(i+1).dates||[]);
        const phaseMilestones=(snapshot.recognition?.phases||[]).map(p=>{const group=dates.slice(p.firstWeek-1,p.lastWeek);return {...p,date:group.every(d=>d.length===7)?group.flat().sort().at(-1):null};});
        const continuity=continuityStatus({complete:snapshot.model.complete,dates,record:readContinuityRecord(accountStorage)});
        const completionDate=continuity.planAvailable ? continuity.completionDate : null;
        const reviewSaved=continuity.reviewSaved;
        const attempt=()=>{
          if(disposed||document.visibilityState!=='visible'||localStorage.getItem('menopausa_user_id')!==userId)return;
          const now=new Date();
          const candidate=chooseReminder({prefs:reminderPrefs(raw),model:latest.current.model,returning:latest.current.returning,phaseMilestones,completionDate,reviewSaved,ledger:readLedger(),now});
          if(!claimReminder(userId,candidate,now))return;
          toast('Cora · '+candidate.message,{id:'journey-reminder-'+userId,duration:8000,action:{label:candidate.label,onClick:()=>{
            if(disposed||localStorage.getItem('menopausa_user_id')!==userId)return;
            const current=latest.current;
            if(candidate.kind==='phase')current.onProgress?.();else if(candidate.kind==='review')current.onContinuity?.();else current.onContinue?.();
          }}});
        };
        if(navigator.locks?.request) await navigator.locks.request('rp-reminder:'+userId,attempt);else attempt();
      } catch { /* fail closed: no notifications without verified preferences */ } finally {running=false;}
    };
    tick();const timer=window.setInterval(tick,60000);
    window.addEventListener('focus',tick);document.addEventListener('visibilitychange',tick);
    return ()=>{disposed=true;controller.abort();clearInterval(timer);window.removeEventListener('focus',tick);document.removeEventListener('visibilitychange',tick);toast.dismiss('journey-reminder-'+userId);};
  },[userId,revision,open]);
  return <><button type="button" className="j12-home-text-link" onClick={()=>setOpen(true)}><Bell size={17} aria-hidden="true"/> Meus lembretes</button>{open&&<NotificationSettings userId={userId} onClose={()=>setOpen(false)} onSaved={()=>setRevision(n=>n+1)}/>}</>;
}
