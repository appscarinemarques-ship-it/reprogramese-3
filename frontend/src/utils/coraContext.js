import { homeJourney } from './dailyHome';
import { readJourneyProgress } from './journeyProgress';
import { readEditorialProgress } from './editorialProgress';

// Read the same account-bound model as Home, at send time, never a second progress store.
export function coraContext({ userId, consent, page, timeOfDay }, readProgress = readJourneyProgress, readEditorial = readEditorialProgress) {
  const basic = { page_context: page, time_of_day: timeOfDay, share_journey: false };
  if (!consent || !userId || localStorage.getItem('menopausa_user_id') !== userId) return basic;
  const progress = readProgress(userId);
  const states = Array.from({length: 12}, (_, i) => readEditorial(i + 1));
  const model = homeJourney(progress.currentWeek, progress.completedWeeks, week => states[week - 1]);
  const state = model.complete ? 'complete' : model.waiting ? 'waiting' : model.dayAvailable ? 'active' : 'review';
  return { ...basic, share_journey: true, journey: { week: model.week, day: model.day, state,
    ...(state === 'active' ? { activity_index: states[model.week - 1].taskIndex ?? model.day - 1 } : {}) } };
}
