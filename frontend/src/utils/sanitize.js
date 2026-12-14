/**
 * Utility functions for safely handling user data across all browsers
 * Solves "object cannot be cloned" error on mobile browsers
 * V2: Fixed token storage, added expiration handling
 */

const TOKEN_KEY = 'menopausa_token';
const USER_KEY = 'menopausa_user';

export const createCleanUserObject = (responseData) => {
  return {
    user_id: String(responseData?.user_id ?? ''),
    email: String(responseData?.email ?? ''),
    name: String(responseData?.name ?? ''),
    picture: responseData?.picture ? String(responseData.picture) : null,
    auth_provider: String(responseData?.auth_provider ?? 'email'),
    token: responseData?.token ? String(responseData.token) : null,
    token_exp: responseData?.token_exp || null,
  };
};

export const safeLocalStorageSet = (key, value) => {
  try {
    // Para token, salvar como string direta (não JSON)
    if (key === TOKEN_KEY && typeof value === 'string') {
      localStorage.setItem(key, value);
      return true;
    }
    const serialized = JSON.stringify(value);
    localStorage.setItem(key, serialized);
    return true;
  } catch (e) {
    try {
      if (key === TOKEN_KEY && typeof value === 'string') {
        sessionStorage.setItem(key, value);
        return true;
      }
      sessionStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e2) {
      console.warn('Storage failed:', e2);
      return false;
    }
  }
};

export const safeLocalStorageGet = (key) => {
  try {
    const item = localStorage.getItem(key) || sessionStorage.getItem(key);
    if (!item) return null;
    
    // Para token, pode ser string direta ou JSON
    if (key === TOKEN_KEY) {
      // Se começa com aspas, é JSON stringified
      if (item.startsWith('"')) {
        try {
          return JSON.parse(item);
        } catch {
          return item;
        }
      }
      return item;
    }
    
    return JSON.parse(item);
  } catch (e) {
    console.warn('Storage get failed:', e);
    return null;
  }
};

export const safeLocalStorageRemove = (key) => {
  try {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  } catch (e) {
    console.warn('Storage remove failed:', e);
  }
};

// Verificar se token JWT está expirado
export const isTokenExpired = (token) => {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    const exp = payload.exp * 1000; // JWT exp em segundos

    return !Number.isFinite(exp) || !payload.user_id || Date.now() >= exp;
  } catch {
    return true;
  }
};

// Obter token atual (validando expiração)
export const getValidToken = () => {
  const token = safeLocalStorageGet(TOKEN_KEY);
  if (!token || isTokenExpired(token)) {
    return null;
  }
  return token;
};

// Limpar todos os dados de sessão
export const clearSession = () => {
  const keysToRemove = [
    'menopausa_user',
    'menopausa_token',
    'menopausa_session_token',
    'menopausa_user_id',
    'menopausa_email',
    'menopausa_user_name',
    'oauth_processed',
    'oauth_processing',
    'nome_preferido',
    'menopausa_questionnaire_completed'
  ];
  keysToRemove.forEach(key => {
    try {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    } catch (e) {}
  });
};
