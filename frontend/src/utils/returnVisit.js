// UI-only metadata, never a source of journey completion or a clinical record.
import { accountStorage } from './accountStorage';
export const RETURN_VISIT_KEY = 'journey_return_visit_v1';
export const ABSENCE_MS = 5 * 24 * 60 * 60 * 1000;

function validTime(value, now) {
  return Number.isSafeInteger(value) && value > 0 && value <= now;
}

export function visitState(previous, now) {
  const valid = validTime(previous?.lastSeen, now);
  return {
    lastSeen: now,
    pending: Boolean(valid && (previous.pending === true || now - previous.lastSeen >= ABSENCE_MS))
  };
}

// Read/write only within the validated account. Storage failures must not prevent navigation.
export function recordVisit(owner, { now = Date.now(), acknowledge = false, storage = accountStorage, activeOwner = () => localStorage.getItem('menopausa_user_id') } = {}) {
  try {
    if (!owner || owner === 'guest' || activeOwner() !== owner || !validTime(now, now)) return false;
    let previous;
    try { previous = JSON.parse(storage.getItem(RETURN_VISIT_KEY)); } catch { previous = null; }
    const next = visitState(previous, now);
    if (acknowledge) next.pending = false;
    storage.setItem(RETURN_VISIT_KEY, JSON.stringify(next));
    return next.pending;
  } catch { return false; }
}
