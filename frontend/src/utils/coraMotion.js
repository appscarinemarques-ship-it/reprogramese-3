// Presentation only: no network, model calls, persistence or inferred progress.
export const MAX_WRITING_MS = 2000;
export function writingDuration(text){return Math.min(MAX_WRITING_MS,Math.max(480,Array.from(text||'').length*6));}
export function writingFrame(text,elapsed,duration){const chars=Array.from(text||'');return chars.slice(0,Math.min(chars.length,Math.ceil(chars.length*Math.max(0,elapsed)/Math.max(1,duration)))).join('');}
export const motionState=(stage,expression)=>stage==='writing'?'digita':stage==='waiting'?'reflete':expression||'calma';
// Reveal a response already received. Never claim that this is a streamed model response.
export function presentCoraReply(text,{signal,onFrame,reduce=false,now=()=>performance.now(),schedule=cb=>requestAnimationFrame(cb),unschedule=id=>cancelAnimationFrame(id),visibility=typeof document==='undefined'?null:document}={}){
  if(signal?.aborted)return Promise.resolve(false);
  if(reduce||!text){onFrame?.(text);return Promise.resolve(true);}
  return new Promise(resolve=>{
    const start=now(),duration=writingDuration(text);let frame,finished=false;
    const end=ok=>{if(finished)return;finished=true;if(frame!==undefined)unschedule(frame);signal?.removeEventListener('abort',abort);visibility?.removeEventListener('visibilitychange',onVisibility);resolve(ok);};
    const abort=()=>end(false);
    const onVisibility=()=>{if(visibility?.hidden&&!finished){onFrame?.(text);end(true);}};
    visibility?.addEventListener('visibilitychange',onVisibility);
    signal?.addEventListener('abort',abort,{once:true});
    const tick=()=>{if(signal?.aborted){end(false);return;}const elapsed=now()-start;onFrame?.(writingFrame(text,elapsed,duration));if(elapsed>=duration)end(true);else frame=schedule(tick);};
    onFrame?.('');frame=schedule(tick);
  });
}
