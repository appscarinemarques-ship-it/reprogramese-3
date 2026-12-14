import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  fetchJourneySummary,
  journeyProgressKey,
  mergeJourneyProgress,
  readJourneyProgress,
} from '@/utils/journeyProgress';

export default function JourneyEntry({ userScope = 'guest', token }) {
  const [checked, setChecked] = useState(false);
  const checkServer = userScope !== 'guest' && Boolean(token);

  useEffect(() => {
    if (!checkServer) return;
    const controller = new AbortController();
    let active = true;
    const timeout = window.setTimeout(() => {
      controller.abort();
      if (active) setChecked(true);
    }, 2500);

    fetchJourneySummary(token, controller.signal)
      .then(summary => {
        if (!active || controller.signal.aborted) return;
        const progress = mergeJourneyProgress(readJourneyProgress(userScope), summary);
        try {
          localStorage.setItem(journeyProgressKey(userScope), JSON.stringify(progress));
        } catch {
          // The in-memory result still guides this visit when storage is unavailable.
        }
      })
      .catch(() => {
        // The saved progress is sufficient for offline entry.
      })
      .finally(() => {
        window.clearTimeout(timeout);
        if (active) setChecked(true);
      });

    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [checkServer, token, userScope]);

  if (checkServer && !checked) return <p role="status" style={{ textAlign: 'center', padding: 24 }}>Buscando sua semana atual…</p>;



  const destination = '/fluxo-4d?section=inicio';
  return <Navigate to={destination} replace />;
}
