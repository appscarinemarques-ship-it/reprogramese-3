import { useEffect, useState } from 'react';
import { getValidToken } from '@/utils/sanitize';
const API = process.env.REACT_APP_BACKEND_URL || '';
export default function useMeuMomentoAccess(scope) {
  const token = getValidToken();
  const [access, setAccess] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    setAccess(null);
    if (!scope || scope === 'guest' || !token) return () => controller.abort();
    fetch(`${API}/api/meu-momento/acesso`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store', signal: controller.signal })
      .then(r => { if (!r.ok) throw Error('access'); return r.json(); })
      .then(a => { if (!controller.signal.aborted) setAccess({ scope, token, enabled: a.enabled === true && a.user_id === scope }); })
      .catch(() => { if (!controller.signal.aborted) setAccess({ scope, token, enabled: false, error: true }); });
    return () => controller.abort();
  }, [scope, token]);
  const current = access?.scope === scope && access?.token === token ? access : null;
  return { enabled: current?.enabled === true, loading: Boolean(scope && scope !== 'guest' && token && !current), error: current?.error === true };
}
