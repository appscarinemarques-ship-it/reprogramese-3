import {withLibrarySuggestion} from '@/utils/coraLibrary';
import {movementMentorEnabled,readMovement,movementSummary} from '@/utils/movement';
import {accountStorage} from '@/utils/accountStorage';
import {getValidToken} from '@/utils/sanitize';
import {homeJourney} from '@/utils/dailyHome';
import {readEditorialProgress} from '@/utils/editorialProgress';
import {readJourneyProgress} from '@/utils/journeyProgress';
import {readWeeklyCheckins} from '@/utils/progress';
import {continuityStatus,readContinuityRecord} from '@/utils/continuityStatus';
import {chooseMentor,mentorPreference,mealMentorEnabled} from '@/utils/coraMentor';
import {confirmedMealDays} from '@/utils/photoMealDraft';
export const activeOwner=()=>localStorage.getItem('menopausa_user_id');
export function mentorAuthorized(owner){try{const token=getValidToken();return Boolean(owner&&activeOwner()===owner&&token&&JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).user_id===owner);}catch{return false;}}
export function localMentorSnapshot(owner,returning=false,modelOverride=null){
  try {
    if(!mentorAuthorized(owner)||!mentorPreference(owner,accountStorage,activeOwner))return chooseMentor();
    const p=readJourneyProgress(owner);
    const states=Array.from({length:12},(_,i)=>readEditorialProgress(i+1));
    const model=modelOverride||homeJourney(p.currentWeek,p.completedWeeks,w=>states[w-1]);
    const dates=states.map(s=>s.dates||[]);
    const continuity=continuityStatus({complete:model.complete,dates,record:readContinuityRecord(accountStorage)});
    let mealDays=[];
    if(mealMentorEnabled(owner,accountStorage,activeOwner)){try{mealDays=confirmedMealDays(JSON.parse(accountStorage.getItem('nutriscan_history')||'[]'));}catch{}}
    let movementDays=[];
    if(movementMentorEnabled(owner,accountStorage,activeOwner)){try{movementDays=movementSummary(readMovement(owner,accountStorage,activeOwner)).dates;}catch{}}
    let startingPoint=null;
    try{startingPoint=JSON.parse(accountStorage.getItem('ponto_de_partida_v1')||'null');}catch{}
    return withLibrarySuggestion(chooseMentor({startingPoint,enabled:true,model,dates,returning,continuity,checkins:readWeeklyCheckins(),mealDays,movementDays}),{model,startingPoint});
  }catch{return chooseMentor();}
}
