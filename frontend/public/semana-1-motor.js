/* Ordem das atividades originais, separada dos dias cronológicos. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WeekOneEngine=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  const canonical=()=>[0,1,2,3,4,5,6];
  function order(state){const a=state.dailyOrder;return Array.isArray(a)&&a.length===7&&a[6]===6&&a.every(n=>Number.isInteger(n)&&n>=0&&n<7)&&new Set(a).size===7?a.slice():canonical();}
  function next(state){const i=canonical().find(i=>!state.dn[i]);return i===undefined?6:i;}
  function recommend(state,task){
    const a=order(state), slot=next(state);
    if(!Number.isInteger(task)||task<0||task>4||state.dn.every(Boolean))return a;
    // The recommendation may change only unfinished slots; the closing is fixed.
    const position=a.indexOf(task);
    if(slot<6 && position>=slot && position<6 && !state.dn[position] && !state.dn[slot]){
      [a[slot],a[position]]=[a[position],a[slot]];
    }
    return a;
  }
  function apply(state,task,signature){
    if(state.recommendationSignature===signature)return false;
    state.dailyOrder=recommend(state,task);
    state.recommendationSignature=signature;
    return true;
  }
  function elapsed(start,now){const a=Date.parse(start+'T12:00:00Z'),b=Date.parse(now+'T12:00:00Z');return Number.isFinite(a)&&Number.isFinite(b)?Math.max(0,Math.floor((b-a)/86400000)):0;}
  function available(state,slot,now){if(!Number.isInteger(slot)||slot<0||slot>6)return false;return !!state.dn[slot]||slot===0||(!!state.dn[slot-1]&&slot<=elapsed(state.start,now)&&(!state.completedOn[slot-1]||state.completedOn[slot-1]<now));}
  return {order,next,recommend,apply,available};
});
