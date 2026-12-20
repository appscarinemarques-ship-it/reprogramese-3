export const FREE_BOOK = 'peso-invisivel';
export const FREE_TOOLS = Object.freeze(['map','environment']);
export const isEssential = user => user?.subscription?.freemium_staging === true && (user.subscription.tier !== 'premium' || (user.subscription.expires_at && Date.parse(user.subscription.expires_at) <= Date.now()));
export const weekAllowed = (essential, week) => !essential || Number(week) === 1;
export const recipeAllowed = (essential, id, ids) => !essential || ids.includes(String(id));
export const dayAllowed = (essential, day) => !essential || Number(day) === 0;
export const essentialJourney = (essential, actual) => essential && actual.completedWeekNumbers.includes(1) ? {...actual,week:1,day:7,globalDay:7,dayAvailable:false,waiting:false,preview:null,tomorrowTitle:null,complete:false} : actual;
