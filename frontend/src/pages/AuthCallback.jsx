import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { createCleanUserObject, safeLocalStorageSet, safeLocalStorageGet } from '../utils/sanitize';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

// ============ DEBUG MODE ============
const DEBUG_MODE = false;

const debugLog = (step, data) => {
  if (!DEBUG_MODE) return;
  const msg = `[OAUTH ${step}] ${typeof data === 'object' ? JSON.stringify(data) : data}`;
  console.log(msg);
};
// ============ FIM DEBUG ============

export default function AuthCallback({ onLoginSuccess }) {
  const navigate = useNavigate();
  const hasProcessed = useRef(false);

  useEffect(() => {
    // Prevent double processing
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    debugLog('1-START', 'Iniciando processamento OAuth');
    debugLog('2-URL', window.location.href);

    // ANTI-LOOP: Verificar se já processamos este callback
    const processedFlag = sessionStorage.getItem('oauth_processed');
    if (processedFlag) {
      debugLog('ALREADY_PROCESSED', 'Callback já processado nesta sessão');
      sessionStorage.removeItem('oauth_processed');
      window.history.replaceState({}, '', '/');
      window.location.replace('/');
      return;
    }

    // ANTI-LOOP: Se já está logado, apenas redireciona
    const existingUser = safeLocalStorageGet('menopausa_user');
    if (existingUser && existingUser.user_id) {
      debugLog('ALREADY_LOGGED', 'Usuário já autenticado, redirecionando');
      window.history.replaceState({}, '', '/');
      window.location.replace('/');
      return;
    }

    // Marcar que estamos processando
    sessionStorage.setItem('oauth_processing', 'true');

    const processAuth = async () => {
      // Get session_id from multiple sources
      let sessionId = null;

      // Source 1: URL fragment (#session_id=xxx)
      const hash = window.location.hash;
      debugLog('3-HASH', hash || 'vazio');

      if (hash && hash.includes('session_id=')) {
        const hashParams = new URLSearchParams(hash.substring(1));
        sessionId = hashParams.get('session_id');
        debugLog('4-SESSION_HASH', sessionId);
      }

      // Source 2: Query params (?session_id=xxx)
      if (!sessionId) {
        const searchParams = new URLSearchParams(window.location.search);
        sessionId = searchParams.get('session_id');
        debugLog('5-SESSION_QUERY', sessionId || 'não encontrado');
      }

      // Source 3: Full URL parsing
      if (!sessionId) {
        const fullUrl = window.location.href;
        const match = fullUrl.match(/session_id=([^&#\s]+)/);
        if (match) {
          sessionId = match[1];
          debugLog('6-SESSION_REGEX', sessionId);
        }
      }

      if (!sessionId) {
        debugLog('ERROR', 'Nenhum session_id encontrado');
        navigate('/login', { replace: true });
        return;
      }

      debugLog('7-SESSION_FOUND', sessionId);

      try {
        debugLog('8-FETCH', 'Chamando /api/auth/google/session');

        const response = await fetch(`${API_URL}/api/auth/google/session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ session_id: sessionId })
        });

        debugLog('9-RESPONSE', `Status: ${response.status}`);

        if (!response.ok) {
          const errorText = await response.text();
          debugLog('ERROR', `Falha: ${errorText}`);
          throw new Error('Session exchange failed');
        }

        const responseData = await response.json();
        debugLog('10-DATA', responseData);

        // CRITICAL: Create clean, serializable user object
        const userData = createCleanUserObject(responseData);
        debugLog('11-CLEAN_USER', userData);

        // Store session token separately - como string direta
        if (responseData.session_token) {
          debugLog('12-TOKEN', 'Salvando session_token');
          localStorage.setItem('menopausa_token', responseData.session_token);
        }

        // Se tiver token JWT no response, usar esse
        if (responseData.token) {
          localStorage.setItem('menopausa_token', responseData.token);
        }

        // Store clean user data
        const storageOk = safeLocalStorageSet('menopausa_user', userData);
        debugLog('13-STORAGE', storageOk ? 'OK' : 'FALHOU');

        // Marcar callback como processado antes de redirecionar
        sessionStorage.removeItem('oauth_processing');
        sessionStorage.setItem('oauth_processed', 'true');

        // Clear URL params FIRST
        window.history.replaceState({}, '', '/');
        debugLog('14-URL_CLEAR', 'URL limpa');

        // Store user_id separately for quick access
        if (userData.user_id) {
          localStorage.setItem('menopausa_user_id', userData.user_id);
        }

        // Trigger login success with clean object
        if (onLoginSuccess) {
          debugLog('15-CALLBACK', 'Chamando onLoginSuccess');
          onLoginSuccess(userData);
          // O onLoginSuccess do App.js já faz o redirect, não precisa fazer aqui
        } else {
          // Fallback: redirect directly only if no callback
          debugLog('16-NAVIGATE', 'Redirecionando para /');
          window.location.href = '/';
        }

      } catch (error) {
        debugLog('ERROR', error.message);
        navigate('/login', { replace: true });
      }
    };

    processAuth();
  }, [navigate, onLoginSuccess]);

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #F5F2FA 0%, #F5F0EB 100%)'
    }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{
          width: '60px',
          height: '60px',
          border: '4px solid #DED4ED',
          borderTopColor: '#5C3B87',
          borderRadius: '50%',
          margin: '0 auto 1rem',
          animation: 'spin 1s linear infinite'
        }}></div>
        <p style={{ color: '#5C3B87', fontWeight: 500, fontSize: '1.1rem' }}>
          Autenticando...
        </p>
        <p style={{ color: '#5D5870', fontSize: '0.9rem', marginTop: '0.5rem' }}>
          Aguarde um momento
        </p>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    </div>
  );
}
