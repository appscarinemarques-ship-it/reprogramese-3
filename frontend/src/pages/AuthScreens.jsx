import React, { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import './AccessScreens.css';
import { afterAuth, checkoutQuery } from '@/utils/checkoutNavigation';
import { commercial } from '@/utils/commercial';
import { useLegalDocuments, LegalLinks } from '@/components/LegalDocuments';

const CONFIG = {
  nova: {eyebrow:'Recuperar acesso', title:'Crie sua nova senha.', text:'Use pelo menos oito caracteres.', submit:'Salvar nova senha', footerText:'Já tem acesso?', footerLink:'Entrar', footerHref:'/login'},
  login: {
    eyebrow: 'Bem-vinda de volta',
    title: 'Entre para continuar a sua jornada.',
    text: 'Acesse seus registros e avance no seu ritmo.',
    submit: 'Entrar',
    footerText: 'Ainda não tem uma conta?',
    footerLink: 'Criar conta',
    footerHref: '/registo',
  },
  registo: {
    eyebrow: 'Um começo simples',
    title: 'Crie a sua conta ReprogrAme-se.',
    text: 'Salve sua jornada e escolha como quer começar.',
    submit: 'Criar a minha conta',
    footerText: 'Já tem uma conta?',
    footerLink: 'Entrar',
    footerHref: '/login',
  },
  recuperar: {
    eyebrow: 'Recuperar acesso',
    title: 'Vamos ajudar a recuperar a sua conta.',
    text: 'Informe seu e-mail e enviaremos as instruções de recuperação.',
    submit: 'Enviar instruções',
    footerText: 'Lembrou da senha?',
    footerLink: 'Voltar ao login',
    footerHref: '/login',
  },
};

export default function AuthScreens({ mode = 'login' }) {
  const config = CONFIG[mode] || CONFIG.login;
  const navigate = useNavigate();
  const { login, register, requestPasswordReset, isSubmitting, error, resetEnabled, refreshSession } = useAuth();
  const legal = useLegalDocuments(mode === 'registo');
  const [freeAvailable,setFreeAvailable]=useState(false);
  useEffect(()=>{let alive=true;if(mode==='registo')commercial('plans').then(x=>{if(alive)setFreeAvailable(x.freemium_staging===true);}).catch(()=>{});return()=>{alive=false;};},[mode]);
  const [acceptedId, setAcceptedId] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '', code: '' });

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    try {
      if (mode === 'nova') {
        const response = await fetch((process.env.REACT_APP_BACKEND_URL || '') + '/api/auth/password-reset/confirm', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:window.location.hash.slice(1),senha:form.password})});
        if (!response.ok) throw new Error('Link inválido ou expirado. Solicite uma nova recuperação.');
        window.location.replace('/login'); return;
      } else if (mode === 'login') {
        const result = await login({ email: form.email, password: form.password });
        if (result?.user) navigate(afterAuth(window.location.search), { replace: true });
      } else if (mode === 'registo') {
        if (!legal.ready || (legal.documents && acceptedId !== legal.documents.document_id)) throw new Error('Confira os documentos vigentes antes de criar a conta.');
        const result = await register({ name: form.name, email: form.email, password: form.password, legalDocumentId: legal.documents?.document_id, legalAccepted: Boolean(legal.documents && acceptedId === legal.documents.document_id) });
        if (result?.user) {
          // Código de acesso opcional: validado só no servidor; se falhar, a conta continua criada e o código pode ser usado depois.
          if (form.code.trim()) {
            try { const redeemed = await commercial('redeem', result.user.token, { code: form.code }); if (redeemed.kind === 'free') { await refreshSession(); navigate('/', {replace:true}); return; } if (redeemed.kind === 'half') { try { sessionStorage.setItem('rp-checkout-discount-help','1'); } catch {} navigate('/pagamento?plan=annual', {replace:true}); return; } }
            catch { sessionStorage.setItem('rp-access-code-error', '1'); window.dispatchEvent(new Event('rp-access-code-error')); }
          }
          navigate(afterAuth(window.location.search), { replace: true });
        }
      } else {
        await requestPasswordReset(form.email);
      }
      setSubmitted(true);
    } catch (requestError) {
      setFormError(requestError.message || 'Não foi possível concluir o pedido.');
    }
  };

  return (
    <main className="access-page auth-page">
      <header className="access-header">
        <a className="access-back" href="/vendas"><ArrowLeft size={18} aria-hidden="true" /> <img className="rp-access-logo" src="/branding/reprograme-logo.svg" alt="ReprogrAme-se" /></a>
        <span className="access-header-note"><LockKeyhole size={15} aria-hidden="true" /> Área segura</span>
      </header>

      <section className="auth-panel" aria-labelledby="auth-title">
        <span className="access-eyebrow">{config.eyebrow}</span>
        <h1 id="auth-title">{config.title}</h1>
        {mode==='registo'&&freeAvailable&&<p className="auth-legal">Essencial gratuito, sem cartão e sem prazo de expiração. Premium opcional: R$ 147 por 12 meses. <a href="/planos">Compare os planos antes de criar sua conta.</a></p>}
        <p className="auth-intro">{mode === 'recuperar' && !resetEnabled ? 'Recuperação temporariamente indisponível.' : config.text}</p>

        {mode === 'recuperar' && !resetEnabled ? null : submitted ? (
          <div className="auth-feedback" role="status">
            <CheckCircle2 size={21} aria-hidden="true" />
            <div>
              <strong>{mode === 'recuperar' ? 'Pedido recebido.' : 'Sessão pronta para continuar.'}</strong>
              <span>Se houver uma conta associada, confira seu e-mail.</span>
            </div>
          </div>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === 'registo' && (
              <label>
                Nome
                <input name="name" value={form.name} onChange={updateField} type="text" autoComplete="name" placeholder="Como prefere ser chamada?" required />
              </label>
            )}
            {mode === 'registo' && (
              <label>
                Código de acesso
                <input name="code" value={form.code} onChange={updateField} type="text" autoComplete="off" autoCapitalize="characters" spellCheck="false" placeholder="Se você recebeu um código, digite aqui" data-testid="register-access-code" />
              </label>
            )}
            {mode !== 'nova' && <label>
              E-mail
              <input name="email" value={form.email} onChange={updateField} type="email" autoComplete="email" placeholder="seuemail@exemplo.com" required />
            </label>}
            {mode !== 'recuperar' && (
              <label>
                Senha
                <span className="auth-password-wrap">
                  <input name="password" value={form.password} onChange={updateField} type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="Digite sua senha" minLength={mode === 'login' ? 1 : 8} required />
                  <button type="button" className="auth-password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>
                    {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                  </button>
                </span>
              </label>
            )}
            {mode === 'login' && resetEnabled && <a className="auth-forgot" href={'/recuperar-senha' + checkoutQuery(window.location.search)}>Esqueci minha senha</a>}
            {(formError || error) && <p className="auth-error" role="alert">{formError || error}</p>}
            {mode === 'registo' && (!legal.ready ? <p role="status">{legal.error ? <>Documentos indisponíveis. <button type="button" onClick={legal.reload}>Consultar novamente</button></> : 'Consultando documentos…'}</p> : legal.documents ? <div className="auth-legal"><LegalLinks documents={legal.documents}/><label style={{display:'flex',alignItems:'center',gap:8}}><input type="checkbox" required checked={acceptedId === legal.documents.document_id} onChange={e=>setAcceptedId(e.target.checked?legal.documents.document_id:null)}/> Li a política de privacidade e aceito os termos de uso.</label></div> : <p className="auth-legal">Documentos da versão de testes ainda não publicados. Nenhum aceite será registrado.</p>)}
            <button className="auth-submit" type="submit" disabled={isSubmitting || (mode === 'registo' && (!legal.ready || Boolean(legal.documents && acceptedId !== legal.documents.document_id)))}>
              {isSubmitting ? 'Aguarde…' : config.submit}
              {!isSubmitting && <ArrowRight size={18} aria-hidden="true" />}
            </button>
          </form>
        )}

        <div className="auth-footer-link"><span>{config.footerText}</span> <a href={config.footerHref + checkoutQuery(window.location.search)}>{config.footerLink}</a></div>
        <p className="auth-legal"><a href="/documentos-legais">Documentos legais e privacidade</a></p>
      </section>
    </main>
  );
}
