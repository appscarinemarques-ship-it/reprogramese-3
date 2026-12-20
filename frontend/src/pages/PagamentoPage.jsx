import React, { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Check, LockKeyhole, ShieldCheck } from 'lucide-react';
import './PagamentoPage.css';

import { commercial, money } from '@/utils/commercial';
import { useAuth } from '@/context/AuthContext';

const benefits = [
  'Acesso à jornada de 12 semanas em quatro fases',
  'NutriScan, histórico alimentar, receitas e lista de compras',
  'Meu Progresso e Biblioteca',
  'GLP-1 Scan Seguro opcional: consulta informativa, sem certificação de autenticidade',
  'Alimentação Guiada nas semanas 1 a 9 e autonomia nas semanas 10 a 12',
  'Plano de continuidade de 30 dias e acompanhamento GLP-1 opcional',
  'Conteúdos educativos e acompanhamento no seu ritmo',
];

export default function PagamentoPage() {
  const {user, isLoading} = useAuth();
  const [catalog, setCatalog] = useState(null);
  const selected = 'annual';
  const [checkoutUnavailable, setCheckoutUnavailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checkoutConflict, setCheckoutConflict] = useState(false);
  const [code, setCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [codeMsg, setCodeMsg] = useState(() => {
    try {
      if (sessionStorage.getItem('rp-access-code-error')) { sessionStorage.removeItem('rp-access-code-error'); return 'Sua conta foi criada, mas o código não foi aceito. Confira e tente novamente.'; }
      if (sessionStorage.getItem('rp-checkout-discount-help')) { sessionStorage.removeItem('rp-checkout-discount-help'); return 'Seu código é de desconto. Informe-o novamente nesta página para consultar o valor.'; }
    } catch { /* armazenamento opcional */ }
    return '';
  });
  const applyCode = async () => {
    if (!code.trim()) return;
    if (!user) { window.location.assign('/registo?next=pagamento&plan=' + selected); return; }
    setBusy(true); setCodeMsg('');
    try {
      const r = await commercial('redeem', user.token, {code});
      if (r.kind === 'free') { setCodeMsg('Acesso liberado por 12 meses.'); window.location.assign('/'); }
      else { setDiscount(r.percent); setCodeMsg("Código aplicado."); }
    } catch { setDiscount(0); setCodeMsg('Código inválido ou já utilizado.'); } finally { setBusy(false); }
  };
  const loadPlans = () => { setCheckoutUnavailable(false); commercial('plans').then(setCatalog).catch(() => setCheckoutUnavailable(true)); };
  useEffect(loadPlans, []);
  const plan = catalog?.plans?.annual;
  const validOffer = plan?.cents === 14700 && plan?.months === 12;
  const handleCheckout = async () => {
    if (!catalog?.checkout_enabled) return;
    if (!user) { window.location.assign('/registo?next=pagamento&plan=' + selected); return; }
    if (!validOffer) return;
    setBusy(true); setCheckoutUnavailable(false); setCheckoutConflict(false);
    try { const result = await commercial('checkout', user.token, discount ? {plan:selected, code} : {plan:selected}); window.location.assign(result.url); }
    catch (error) { if (error.status === 409) setCheckoutConflict(true); else setCheckoutUnavailable(true); } finally { setBusy(false); }
  };

  return (
    <main className="payment-page">
      <header className="payment-header">
        <a className="payment-back" href="/vendas" aria-label="Voltar à página de vendas">
          <ArrowLeft size={18} aria-hidden="true" />
          Voltar à página de vendas
        </a>
        <div className="payment-secure-label">
          <LockKeyhole size={16} aria-hidden="true" />
          Pagamento seguro
        </div>
      </header>

      <div className="payment-shell">
        <section className="payment-intro" aria-labelledby="payment-title">
          <span className="payment-eyebrow">ReprogrAme-se</span>
          <h1 id="payment-title">Comece a sua jornada com tranquilidade.</h1>
          <p>
            Reveja os detalhes do plano escolhido e continue para o ambiente seguro do Mercado Pago.
          </p>
          <div className="payment-trust-note">
            <ShieldCheck size={21} aria-hidden="true" />
            <span>Os dados do cartão são tratados diretamente pelo Mercado Pago.</span>
          </div>
        </section>

        <section className="payment-card" aria-labelledby="offer-title">
          <div className="payment-card-heading">
            <div>
              <span className="payment-card-kicker">Escolha seu plano</span>
              <h2 id="offer-title">Jornada ReprogrAme-se</h2>
            </div>
            <span className="payment-badge">Sem renovação automática</span>
          </div>

          <p>Acesso anual · 12 meses</p>
          {validOffer && <p>Equivalente a R$ 12,25/mês, sem renovação automática.</p>}
          {catalog && !validOffer && <p role="alert">Não foi possível confirmar o valor da oferta anual. Consulte o suporte antes de pagar.</p>}
          <div className="payment-price" data-testid="payment-price">{validOffer ? money(discount ? Math.floor(plan.cents * (100 - discount) / 100) : plan.cents) : 'Valor não confirmado'}</div>
          <ul className="payment-benefits">
            {benefits.map((benefit) => (
              <li key={benefit}>
                <Check size={17} aria-hidden="true" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>

          <div className="payment-divider" />

          <p className="payment-disclaimer">
            O acompanhamento GLP-1 é opcional. O aplicativo é uma ferramenta educativa e de organização pessoal; não substitui orientação médica ou nutricional.
          </p>

          {user ? <div className="payment-code" style={{display:'flex',gap:'0.5rem',margin:'0 0 0.75rem'}}>
            <input data-testid="promo-code-input" aria-label="Código de acesso" placeholder="Tem um código?" disabled={busy} value={code} onChange={e => {setCode(e.target.value);setDiscount(0);setCodeMsg('');}} style={{flex:1,minWidth:0,padding:'0.55rem 0.7rem',border:'1px solid currentColor',borderRadius:'8px',opacity:0.8,background:'transparent',color:'inherit'}} />
            <button data-testid="promo-code-apply" type="button" onClick={applyCode} disabled={busy || !code.trim()} style={{padding:'0.55rem 0.9rem',borderRadius:'8px',border:'1px solid currentColor',background:'transparent',color:'inherit',cursor:'pointer'}}>Aplicar</button>
          </div> : <p>Tem um código? <a href="/login?next=pagamento&plan=annual">Entre na sua conta</a> ou <a href="/registo?next=pagamento&plan=annual">crie uma conta</a> para utilizá-lo.</p>}
          {codeMsg && <p role="status" data-testid="promo-code-message">{codeMsg}</p>}

          <button className="payment-button" type="button" onClick={handleCheckout} disabled={busy || isLoading || !validOffer || !catalog?.checkout_enabled}>
            {user ? 'Continuar para pagamento seguro' : 'Criar conta para continuar'}
            <ArrowRight size={19} aria-hidden="true" />
          </button>

          {catalog && !catalog.checkout_enabled && <p role="status">Pagamento online ainda indisponível. Se você recebeu um código de acesso, <a href={user ? '/' : '/registo'}>acesse sua conta</a>. Dúvidas? <a href="mailto:apps.carinemarques@gmail.com">Fale com o suporte</a>.</p>}
          {checkoutConflict && <p role="alert" className="payment-config-message">Já existe uma tentativa de pagamento que precisa ser conferida. Não faça outro pagamento sem verificar o anterior. <a href="mailto:apps.carinemarques@gmail.com">Fale com o suporte</a>.</p>}
          {checkoutUnavailable && (
            <p className="payment-config-message" role="status">
              Pagamento temporariamente indisponível. <button type="button" onClick={loadPlans}>Consultar planos novamente</button>.
            </p>
          )}

          <p className="payment-small-print">
            {user ? 'Quando o pagamento estiver disponível, você poderá concluí-lo no Mercado Pago.' : 'Já tem uma conta?'} {!user && <a href="/login?next=pagamento&plan=annual">Entrar</a>}
          </p>
        </section>
      </div>

      <footer className="payment-footer">
        <span>ReprogrAme-se</span>
        <a href="/documentos-legais">Documentos legais e privacidade</a>
      </footer>
    </main>
  );
}
