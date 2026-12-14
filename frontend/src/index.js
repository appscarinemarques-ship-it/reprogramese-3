import React from "react";
import ReactDOM from "react-dom/client";
import axios from "axios";
import "@/index.css";
import "@/styles/designSystem.css";
import "@/styles/reprogramePages.css";
import App from "@/App";
import { startReleaseUpdates } from "@/utils/releaseUpdates";
import { startReleaseGate } from "@/utils/releaseGate";

// A API exige JWT nas rotas que carregam user_id. Centralizamos o header para
// chamadas fetch e axios antigas sem duplicar lógica em dezenas de componentes.
const getStoredAccessToken = () => {
  try {
    const directToken = localStorage.getItem('menopausa_token');
    if (directToken) return directToken;
    const user = JSON.parse(localStorage.getItem('menopausa_user') || 'null');
    return user?.token || null;
  } catch {
    return null;
  }
};

const configuredBackendOrigin = process.env.REACT_APP_BACKEND_URL
  ? new URL(process.env.REACT_APP_BACKEND_URL, window.location.href).origin
  : window.location.origin;
const isApiRequest = (rawUrl) => {
  try {
    const url = new URL(rawUrl, window.location.href);
    return url.pathname.startsWith('/api/') &&
      (url.origin === window.location.origin || url.origin === configuredBackendOrigin);
  } catch {
    return false;
  }
};

const nativeFetch = window.fetch.bind(window);
window.fetch = (input, init = {}) => {
  init = init || {};
  const rawUrl = typeof input === 'string' || input instanceof URL ? String(input) : input.url;
  if (!isApiRequest(rawUrl)) return nativeFetch(input, init);
  const headers = new Headers(init.headers || (input instanceof Request ? input.headers : undefined));
  const token = getStoredAccessToken();
  if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);
  return nativeFetch(input, { ...init, headers }).then(response => {
    if (response.status === 401 && token && token === getStoredAccessToken() &&
        headers.get('Authorization') === 'Bearer ' + token &&
        !/\/api\/auth\/(login|registrar|alterar-senha)/.test(String(rawUrl))) {
      window.dispatchEvent(new Event('rp-session-ended'));
    }
    return response;
  });
};

axios.interceptors.request.use((config) => {
  const rawUrl = config.baseURL ? new URL(config.url || '', config.baseURL).toString() : (config.url || '');
  const token = getStoredAccessToken();
  if (token && isApiRequest(rawUrl)) {
    config.headers = config.headers || {};
    if (typeof config.headers.set === 'function') config.headers.set('Authorization', `Bearer ${token}`);
    else if (!config.headers.Authorization && !config.headers.authorization) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

startReleaseGate();
startReleaseUpdates();

try {
  const rootElement = document.getElementById("root");
  if (!rootElement) throw new Error("Missing root");
  const root = ReactDOM.createRoot(rootElement);
  root.render(<React.StrictMode><App /></React.StrictMode>);
} catch (error) {
  console.error('Falha na inicialização', error);
  const message = document.createElement('main');
  message.textContent = 'Não foi possível abrir o ReprogrAme-se. Atualize a página e tente novamente.';
  document.body.replaceChildren(message);
}
