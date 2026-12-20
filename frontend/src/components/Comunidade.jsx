import {useEssential,PremiumNotice} from '@/components/FreemiumOffer';
import React, { useEffect, useState } from 'react';
import { Users, ChevronRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import './Comunidade.css';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

async function call(path, token, method = 'GET', body) {
  const r = await fetch(`${API_URL}/api/${path}`, {
    method, headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.detail || 'Não foi possível concluir.'), { status: r.status });
  return data;
}

const listeners = new Set();
let cache = null; // { token, state } — nunca reaproveita o estado de outra conta
export function useCommunity() {
  const auth = useAuth();
  const token = auth?.user?.token;
  const [state, setState] = useState(token && cache?.token === token ? cache.state : null);
  useEffect(() => {
    listeners.add(setState);
    if (!token) { setState(null); return () => listeners.delete(setState); }
    if (cache?.token === token) setState(cache.state);
    let active=true;
    if(cache?.token !== token)call('community/status', token).then(s => {if(!active)return; cache = { token, state: s }; setState(s); }).catch(() => {});
    return () => {active=false;listeners.delete(setState);};
  }, [token]);
  const update = patch => { if (!cache || cache.token !== token) return; cache = { token, state: { ...cache.state, ...patch } }; listeners.forEach(f => f(cache.state)); };
  return [token&&cache?.token===token?state:null, update, token];
}

export const COMMUNITY_RULES = [
  'A participação é voluntária e você pode sair do grupo quando quiser.',
  'É um espaço de troca de experiências, educação nutricional e incentivo entre participantes, não de atendimento individual, diagnóstico ou orientação médica.',
  'Respeito, acolhimento e sigilo sobre o que outras participantes compartilham.',
  'Não são permitidos vendas, propagandas, correntes ou indicação de medicamentos e doses.',
  'Mensagens que desrespeitem estas regras podem ser removidas pela moderação.',
];

export function CommunityJoinDialog({ onClose }) {
  const [state, update, token] = useCommunity();
  const [rules, setRules] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [link, setLink] = useState('');
  const join = async () => {
    setBusy(true); setError('');
    const win = window.open('', '_blank');
    try {
      const r = await call('community/invite', token, 'POST', { accept_rules: rules, accept_privacy: privacy });
      update({ accepted: true, invite_opened: true });
      if (win) { win.opener = null; win.location.href = r.url; onClose?.(); } else setLink(r.url);
    } catch (e) { if (win) win.close(); setError(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="rp-community-overlay" role="dialog" aria-modal="true" aria-labelledby="rp-community-rules-title" data-testid="community-join-dialog">
      <div className="rp-community-modal">
        <h2 id="rp-community-rules-title">Antes de entrar na comunidade</h2>
        <h3>Regulamento</h3>
        <ul>{COMMUNITY_RULES.map(r => <li key={r}>{r}</li>)}</ul>
        <h3>Aviso de privacidade</h3>
        <p>O grupo funciona no WhatsApp, fora do aplicativo. Conforme o grupo e as configurações do WhatsApp, outras participantes poderão ver seu número e suas informações de perfil. O ReprogrAme-se registra apenas que você aceitou estas condições e abriu o convite; ele não recebe suas mensagens do grupo e não compartilha seus dados de saúde.</p>
        <label className="rp-community-check"><input type="checkbox" data-testid="community-accept-rules" checked={rules} onChange={e => setRules(e.target.checked)} /> Li e aceito o regulamento.</label>
        <label className="rp-community-check"><input type="checkbox" data-testid="community-accept-privacy" checked={privacy} onChange={e => setPrivacy(e.target.checked)} /> Li o aviso de privacidade.</label>
        {state && !state.available && <p className="rp-community-note" data-testid="community-unavailable">A comunidade está disponível para assinantes ativas quando o convite estiver liberado.</p>}
        {error && <p className="rp-community-note" role="alert" data-testid="community-error">{error}</p>}
        {link && <p className="rp-community-note">Toque para abrir o convite: <a href={link} target="_blank" rel="noopener noreferrer" data-testid="community-open-link">abrir no WhatsApp</a></p>}
        <div className="rp-community-actions">
          <button type="button" className="rp-community-primary" data-testid="community-open-invite" disabled={!rules || !privacy || busy || !state?.available} onClick={join}>Abrir convite no WhatsApp</button>
          <button type="button" className="rp-community-text" data-testid="community-dialog-close" onClick={onClose}>Voltar</button>
        </div>
        <p className="rp-community-fine">Abrir o convite não confirma sua entrada: o ingresso acontece no próprio WhatsApp.</p>
      </div>
    </div>
  );
}

/** Convite de boas-vindas: aparece uma vez depois da configuração inicial e nunca bloqueia o programa. */
export function CommunityWelcome() {
  const [state, update, token] = useCommunity();
  const [step, setStep] = useState('invite');
  if (!state?.available || state.invite_dismissed || state.invite_opened || step === 'closed') return null;
  const later = () => { update({ invite_dismissed: true }); setStep('closed'); call('community/dismiss', token, 'POST').catch(() => {}); };
  if (step === 'rules') return <CommunityJoinDialog onClose={() => { setStep('closed'); if (!cache?.state?.invite_opened) later(); }} />;
  return (
    <div className="rp-community-overlay" role="dialog" aria-modal="true" aria-labelledby="rp-community-welcome-title" data-testid="community-welcome">
      <div className="rp-community-modal rp-community-welcome">
        <span className="rp-community-icon"><Users size={22} aria-hidden="true" /></span>
        <h2 id="rp-community-welcome-title">Sua jornada começa aqui. E você não está só.</h2>
        <p>Conheça nossa comunidade exclusiva no WhatsApp. Um espaço para compartilhar experiências, celebrar conquistas e encontrar incentivo nos dias difíceis.</p>
        <div className="rp-community-actions">
          <button type="button" className="rp-community-primary" data-testid="community-welcome-join" onClick={() => setStep('rules')}>Quero participar da comunidade</button>
          <button type="button" className="rp-community-text" data-testid="community-welcome-later" onClick={later}>Agora não, talvez mais tarde.</button>
        </div>
      </div>
    </div>
  );
}

/** Acesso discreto na página inicial, abaixo das atividades do dia. */
export function CommunityHomeLink() {
  const essential=useEssential();
  const [state] = useCommunity();
  const [open, setOpen] = useState(false);
  if (!state?.available) return essential?<PremiumNotice title="Nossa comunidade">O Premium inclui uma comunidade de apoio com participação de nutricionista e dicas educativas. Não é atendimento nutricional individual.</PremiumNotice>:null;
  return <>
    <button type="button" className="rp-community-home" data-testid="community-home-link" onClick={() => setOpen(true)}>
      <Users size={18} aria-hidden="true" />
      <span><strong>Nossa comunidade</strong><small>Troca de experiências e dicas educativas com nutricionista.</small></span>
      <ChevronRight size={16} aria-hidden="true" />
    </button>
    {open && <CommunityJoinDialog onClose={() => setOpen(false)} />}
  </>;
}

function CommunityAdmin({ token }) {
  const [cfg, setCfg] = useState(null);
  const [url, setUrl] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => { call('admin/community', token).then(c => { setCfg(c); setUrl(c.url || ''); }).catch(() => {}); }, [token]);
  if (!cfg) return null;
  const save = async enabled => {
    setMsg('');
    try { const c = await call('admin/community', token, 'PUT', { url, enabled }); setCfg({ ...cfg, ...c }); setMsg('Configuração salva.'); }
    catch (e) { setMsg(e.message); }
  };
  return <div className="rp-community-admin" data-testid="community-admin">
    <strong>Administração da comunidade</strong>
    <label htmlFor="rp-community-url">Link do convite do WhatsApp</label>
    <input id="rp-community-url" data-testid="community-admin-url" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://chat.whatsapp.com/..." />
    <p>{cfg.enabled ? 'Comunidade ativa' : 'Comunidade pausada'} · {cfg.invites_opened} convite(s) aberto(s) — não significa ingresso no grupo.</p>
    <div className="rp-community-actions">
      <button type="button" className="rp-community-primary" data-testid="community-admin-save" onClick={() => save(true)}>Salvar e ativar</button>
      <button type="button" className="rp-community-text" data-testid="community-admin-pause" onClick={() => save(false)}>Pausar comunidade</button>
    </div>
    {msg && <p role="status" data-testid="community-admin-message">{msg}</p>}
  </div>;
}

/** Acesso permanente em Minha Conta. */
export function CommunityAccountSection() {
  const [state, , token] = useCommunity();
  const [open, setOpen] = useState(false);
  if (!state) return null;
  return <section className="rp-community-account" data-testid="community-account-section">
    <div className="rp-community-account-title"><Users size={24} color="var(--rp-soft)" aria-hidden="true" /><h2>Comunidade ReprogrAme-se</h2></div>
    <p>Um espaço no WhatsApp com participação de nutricionista, dicas educativas, troca de experiências e incentivo. Participação opcional; não substitui consulta individual.</p>
    <h3>Programação da comunidade</h3><p style={{whiteSpace:"pre-wrap"}}>{state.nutritionist_schedule||"Os dias e horários serão divulgados após confirmação da profissional."}</p>
    {state.available
      ? <button type="button" className="rp-community-primary" data-testid="community-account-join" onClick={() => setOpen(true)}>{state.invite_opened ? 'Abrir convite novamente' : 'Conhecer a comunidade'}</button>
      : <p className="rp-community-note">Disponível para assinantes ativas quando o convite estiver liberado.</p>}
    {state.is_admin && <CommunityAdmin token={token} />}
    {open && <CommunityJoinDialog onClose={() => setOpen(false)} />}
  </section>;
}
