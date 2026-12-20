import React, { useEffect, useState } from 'react';
import { ArrowRight, LockKeyhole } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { commercial } from '@/utils/commercial';
import './AccessScreens.css';

/** Conta sem acesso ativo: libera a jornada com um código de acesso validado no servidor. */
export default function AccessCodeScreen() {
  const { user, refreshSession, logout } = useAuth();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    // Código digitado no cadastro e recusado: a conta foi criada e o aviso aparece aqui.
    const show = () => {
      if (!sessionStorage.getItem('rp-access-code-error')) return;
      sessionStorage.removeItem('rp-access-code-error');
      setMessage('Sua conta foi criada, mas o código não foi aceito. Confira e tente novamente.');
    };
    show();
    window.addEventListener('rp-access-code-error', show);
    return () => window.removeEventListener('rp-access-code-error', show);
  }, []);

  const submit = async event => {
    event.preventDefault();
    if (!code.trim()) return;
    setBusy(true); setMessage('');
    try {
      const result = await commercial('redeem', user.token, { code });
      if (result.kind === 'free') await refreshSession();
      else if (result.kind === 'half') setMessage('Este é um código de desconto, não de acesso direto. Use-o na página de pagamento quando a compra online estiver disponível.');
      else setMessage('Não foi possível confirmar a liberação. Consulte o suporte.');
    } catch {
      setMessage('Código inválido ou já utilizado.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="access-page auth-page" data-testid="access-code-screen">
      <header className="access-header">
        <img className="rp-access-logo" src="/branding/reprograme-logo.svg" alt="ReprogrAme-se" />
        <span className="access-header-note"><LockKeyhole size={15} aria-hidden="true" /> Área segura</span>
      </header>
      <section className="auth-panel" aria-labelledby="access-code-title">
        <span className="access-eyebrow">Acesso à jornada</span>
        <h1 id="access-code-title">Digite seu código de acesso.</h1>
        <p className="auth-intro">Use o código que você recebeu para liberar a jornada ReprogrAme-se nesta conta.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>
            Código de acesso
            <input value={code} onChange={e => setCode(e.target.value)} type="text" autoComplete="off" autoCapitalize="characters" spellCheck="false" required data-testid="access-code-input" />
          </label>
          {message && <p className="auth-error" role="alert" data-testid="access-code-message">{message}</p>}
          <button className="auth-submit" type="submit" disabled={busy || !code.trim()} data-testid="access-code-submit">
            {busy ? 'Validando…' : 'Liberar acesso'} <ArrowRight size={18} aria-hidden="true" />
          </button>
        </form>
        <p><Link to="/pagamento?plan=annual">Consultar acesso anual</Link> · <a href="mailto:apps.carinemarques@gmail.com">Preciso de ajuda</a></p>
        <div className="auth-footer-link">
          <span>Entrou com outra conta?</span> <button type="button" className="rp-link-button" onClick={() => logout()} data-testid="access-code-logout" style={{ background: 'none', border: 0, color: 'inherit', textDecoration: 'underline', cursor: 'pointer', padding: 0, font: 'inherit' }}>Sair</button>
        </div>
      </section>
    </main>
  );
}
