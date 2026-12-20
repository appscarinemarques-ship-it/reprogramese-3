import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { clearSession, createCleanUserObject, getValidToken, isTokenExpired } from '@/utils/sanitize';
import { bindAccount, accountStorage } from '@/utils/accountStorage';
import { pullAccountState, startAccountSync, stopAccountSync } from '@/utils/accountSync';

const AuthContext = createContext(null);
const API = process.env.REACT_APP_BACKEND_URL || '';
const resetEndpoint = '/api/auth/password-reset';
export const AUTH_API_ENABLED = true;

async function request(path, body, token) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(API + path, {
      method: body ? 'POST' : 'GET', cache: 'no-store', signal: controller.signal,
      headers: { ...(body && {'Content-Type':'application/json'}), ...(token && {Authorization:'Bearer ' + token}) },
      body: body ? JSON.stringify(body) : undefined
    });
    if (!response.ok) {
      const error = new Error(response.status === 401 ? 'Confira seu e-mail e senha ou entre novamente.' :
        response.status === 400 ? 'Confira o cadastro. Se já tem conta, faça login.' :
        response.status === 409 ? 'Confira a versão dos documentos e confirme seu aceite.' :
        response.status === 429 ? 'Muitas tentativas. Tente novamente mais tarde.' :
        'Não foi possível concluir. Tente novamente.');
      error.status = response.status;
      throw error;
    }
    return await response.json();
  } finally { clearTimeout(timer); }
}

// Sessão já validada neste aparelho, usada só sem conexão (mesmo token, ainda não expirado).
function offlineUser(token) {
  try {
    const cached = JSON.parse(localStorage.getItem('menopausa_user') || 'null');
    if (!cached || cached.token !== token || isTokenExpired(token) || localStorage.getItem('menopausa_user_id') !== cached.user_id) return null;
    if (!cached.config || cached.subscription?.required && !cached.subscription?.active) return null;
    const expires = Date.parse(cached.subscription?.expires_at || '');
    if(cached.subscription?.freemium_staging&&cached.subscription?.tier==='premium'&&Number.isFinite(expires)&&expires<=Date.now())return {...cached,subscription:{...cached.subscription,active:false,tier:'essencial'}};
    if (cached.subscription?.required && Number.isFinite(expires) && expires < Date.now()) return null; // assinatura vencida não abre offline
    return cached;
  } catch { return null; }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setLoading] = useState(true);
  const [isSubmitting, submitting] = useState(false);
  const [error, setError] = useState(null);
  const generation = useRef(0);
  const forget = useCallback(() => {
    generation.current++;
    stopAccountSync();
    bindAccount(null);
    clearSession();
    setUser(null);
    setLoading(false);
  }, []);
  const validate = useCallback(async (token, epoch) => {
    if (isTokenExpired(token)) throw Object.assign(new Error('Entre novamente.'), {status:401});
    const me = await request('/api/auth/me', null, token);
    if (!me.user_id || !me.success) throw new Error('Sessão não confirmada.');
    const config = await request('/api/configuracao/status/' + encodeURIComponent(me.user_id), null, token);
    if (typeof config.config_complete !== 'boolean') throw new Error('Cadastro indisponível.');
    const blocked = me.subscription?.required && !me.subscription?.active; // sem acesso ativo: sincronização é recusada pelo servidor
    if (!blocked) await pullAccountState(me.user_id, token);
    if (epoch !== generation.current) return null;
    const next = {...createCleanUserObject({...me, token}), config, subscription: me.subscription};
    const id = next.user_id;
    try {
      localStorage.setItem('menopausa_user_id', id);
      localStorage.setItem('menopausa_email', next.email);
      localStorage.setItem('menopausa_user_name', next.name);
      localStorage.setItem('menopausa_user', JSON.stringify(next));
      localStorage.setItem('menopausa_token', token);
      bindAccount(id);
      if (!accountStorage.getItem('nome_preferido')) accountStorage.setItem('nome_preferido', next.name);
    } catch {
      forget();
      throw new Error('Libere espaço e permita o armazenamento neste navegador.');
    }
    setUser(next);
    if (blocked) stopAccountSync(); else startAccountSync(id, token);
    return next;
  }, [forget]);

  const refreshSession = useCallback(async () => {
    const epoch = ++generation.current;
    setLoading(true);
    setError(null);
    const token = getValidToken();
    if (!token) { forget(); return; }
    try { await validate(token, epoch); }
    catch (e) {
      if (epoch !== generation.current) return;
      if ([401,403].includes(e.status)) forget();
      else if ((!e.status || e.status >= 500) && offlineUser(token)) { const cached = offlineUser(token); bindAccount(cached.user_id); setUser({...cached, offline: true}); startAccountSync(cached.user_id, token); }
      else { setUser(null); setError('Não foi possível verificar sua sessão. Confira a conexão.'); }
    } finally { if (epoch === generation.current) setLoading(false); }
  }, [validate, forget]);

  useEffect(() => {
    refreshSession();
    const cancelPending = () => { generation.current++; };
    const changed = event => {
      if (!event.key || ['menopausa_user_id','menopausa_token'].includes(event.key)) {
        generation.current++;
        window.location.reload();
      }
    };
    const restored = event => { if (event.persisted) window.location.reload(); };
    window.addEventListener('storage', changed);
    window.addEventListener('pageshow', restored);
    return () => {
      cancelPending();
      window.removeEventListener('storage', changed);
      window.removeEventListener('pageshow', restored);
    };
  }, [refreshSession]);

  useEffect(() => {
    if (!user) return;
    let pending = false;
    let checkedTierAt=Date.now();
    const check = async () => {
      const token = getValidToken();
      if (!token) return forget();
      if (user.token !== token) return window.location.reload();
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (pending) return;
      const checkTier=user.subscription?.freemium_staging&&(Date.now()-checkedTierAt>=60000 || (user.subscription.tier==='premium'&&Date.parse(user.subscription.expires_at||'')<=Date.now()));
      if(payload.exp*1000-Date.now()>900000){if(checkTier){checkedTierAt=Date.now();pending=true;const epoch=generation.current;try{const me=await request('/api/auth/me',null,token);if(epoch===generation.current&&me.user_id===user.user_id&&me.subscription){const subscription=me.subscription;setUser(old=>{if(old?.user_id!==user.user_id)return old;const next={...old,subscription};try{localStorage.setItem('menopausa_user',JSON.stringify(next));}catch{}return next;});}}catch(err){if(epoch===generation.current&&err.status===401)forget();}finally{pending=false;}}return;}
      pending = true;
      const epoch = generation.current;
      try {
        const next = await request('/api/auth/refresh-token', {}, token);
        if (epoch === generation.current && token === getValidToken() && next.user_id === user.user_id) {
          await validate(next.token, epoch);
        }
      } catch (err) {
        if (epoch === generation.current && err.status === 401) forget();
      } finally { pending = false; }
    };
    const timer = setInterval(check, 30000);
    window.addEventListener('focus', check);
    window.addEventListener('rp-session-ended', forget);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', check);
      window.removeEventListener('rp-session-ended', forget);
    };
  }, [user, forget, validate]);

  async function submit(path, body, reset = false) {
    const epoch = ++generation.current;
    setError(null);
    submitting(true);
    try {
      const data = await request(path, body);
      if (reset) return data;
      if (epoch !== generation.current) return {};
      return {user: await validate(data.token, epoch)};
    } catch (e) {
      const message = e.status ? e.message : 'Não foi possível confirmar a operação. Verifique a conexão e tente novamente.';
      setError(message);
      throw new Error(message);
    } finally { submitting(false); setLoading(false); }
  }
  function logout() {
    const token = getValidToken();
    try { window.caches?.delete('rp-audio-offline'); } catch {}
    forget();
    setError(null);
    if (token) return request('/api/auth/logout', {}, token).catch(() => null);
  }
  const value = {
    user, isLoading, isSubmitting, error, apiEnabled:true, isAuthenticated:!!user,
    login: ({email,password}) => submit('/api/auth/login',{email:email.trim(),senha:password}),
    register: ({name,email,password,legalDocumentId,legalAccepted=false}) => submit('/api/auth/registrar',{nome:name.trim(),email:email.trim(),senha:password,legal_document_id:legalDocumentId||null,legal_accepted:legalAccepted}),
    resetEnabled: Boolean(resetEndpoint),
    requestPasswordReset: email => resetEndpoint ? submit(resetEndpoint,{email},true) : Promise.reject(new Error('Recuperação indisponível.')),
    refreshSession, logout
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
