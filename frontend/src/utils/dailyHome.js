import catalog from '../data/DailyPreview.generated.json';
import { readEditorialProgress } from './editorialProgress';
import { firstPendingWeek, weekRoute } from './journeyProgress';

export function dailyRoute(week) {
  return weekRoute(week);
}
export function homeJourney(week, completedWeeks = [], read = readEditorialProgress) {
  const done = new Set(completedWeeks.filter(w => Number.isInteger(w) && w >= 1 && w <= 12));
  const states = Array.from({length:12}, (_,i)=>read(i+1));
  states.forEach((s,i)=>{if(s.completedDays.length===7) done.add(i+1);});
  const total = states.reduce((sum,s,i)=>sum+(done.has(i+1)?7:s.completedDays.length),0);
  // A completed pointer can coexist with an unfinished earlier week in legacy data.
  // Never display a new task in a completed week or falsely mark the journey finished.
  const active = firstPendingWeek([...done]);
  const current = states[active-1];
  const day = current.nextDay === undefined || done.has(active) ? 7 : current.waiting ? current.nextDay-1 : current.nextDay;
  const complete = done.size===12;
  const preview = !complete && !done.has(active) && !current.waiting && current.nextDay ? catalog[active-1][current.taskIndex ?? current.nextDay-1] : null;
  const tomorrowTitle = !complete && current.waiting && Number.isInteger(current.nextTaskIndex)
    ? catalog[active-1][current.nextTaskIndex]?.title : null;
  return {week:active,total,tomorrowTitle,completedWeeks:done.size,completedWeekNumbers:[...done].sort((a,b)=>a-b),day,globalDay:complete?84:(active-1)*7+day,complete,waiting:current.waiting,dayAvailable:Boolean(preview),preview};
}
