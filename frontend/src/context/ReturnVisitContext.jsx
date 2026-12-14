import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { recordVisit, RETURN_VISIT_KEY } from '@/utils/returnVisit';

const ReturnVisitContext = createContext({ pending: false, acknowledge: () => {} });
export const useReturnVisit = () => useContext(ReturnVisitContext);

// Mounted once for each authenticated, eligible account across all product routes.
export function ReturnVisitProvider({ owner, children }) {
  const [pending, setPending] = useState(false);
  useEffect(() => {
    const touch = () => {
      if (document.visibilityState === 'visible') setPending(recordVisit(owner));
    };
    const sync = event => {
      if (event.key === `rp:v2:${encodeURIComponent(owner)}:${RETURN_VISIT_KEY}` && document.visibilityState === 'visible') {
        // Read the other tab's state without writing back and causing storage-event loops.
        try { setPending(JSON.parse(event.newValue)?.pending === true); } catch { setPending(false); }
      }
    };
    touch();
    const timer = window.setInterval(touch, 60000);
    window.addEventListener('focus', touch);
    document.addEventListener('visibilitychange', touch);
    window.addEventListener('storage', sync);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', touch);
      document.removeEventListener('visibilitychange', touch);
      window.removeEventListener('storage', sync);
    };
  }, [owner]);
  const acknowledge = useCallback(() => {
    recordVisit(owner, { acknowledge: true });
    setPending(false);
  }, [owner]);
  return <ReturnVisitContext.Provider value={{ pending, acknowledge }}>{children}</ReturnVisitContext.Provider>;
}
