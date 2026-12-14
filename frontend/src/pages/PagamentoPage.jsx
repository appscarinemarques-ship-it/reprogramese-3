import React, { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Check, LockKeyhole, ShieldCheck } from 'lucide-react';
import './PagamentoPage.css';

import { commercial, money } from '@/utils/commercial';
import { selectedPlan } from '@/utils/checkoutNavigation';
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
  const [selected, select] = useState(() => selectedPlan(window.location.search));
  const [checkoutUnavailable, setCheckoutUnavailable] = useState(false);
  const [founderUnavailable, setFounderUnavailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [codeMsg, setCodeMsg] = useState('');
  const applyCode = async () => {
    if (!code.trim()) return;
    if (!user) { window.location.assign('/registo?next=pagamento&plan=' + selected); return; }
    setBusy(true); setCodeMsg('');
    try {
      const r = await commercial('redeem', user.token, {code});
      if (r.kind === 'free') { setCodeMsg('Acesso liberado por 12 meses.'); window.location.assign('/'); }
      else { setDiscount(r.percent); setCodeMsg(`Desconto de ${r.percent}% aplicado.`); }
    } catch { setDiscount(0); setCodeMsg('Código inválido ou já utilizado.'); } finally { setBusy(false); }
  };
  const loadPlans = () => { setCheckoutUnavailable(false); commercial('plans').then(data => { setCatalog(data); if (!data.founder_available && selected === 'founder') { setFounderUnavailable(true); select('annual'); } }).catch(() => setCheckoutUnavailable(true)); };
  useEffect(loadPlans, []);
  const plan = catalog?.plans?.[selected];
  const handleCheckout = async () => {
    if (!catalog?.checkout_enabled) return;
    if (!user) { window.location.assign('/registo?next=pagamento&plan=' + selected); return; }
    if (!plan || (selected === 'founder' && !catalog.founder_available)) return;
    setBusy(true); setCheckoutUnavailable(false);
    try { const result = await commercial('checkout', user.token, discount ? {plan:selected, code} : {plan:selected}); window.location.assign(result.url); }
    catch { setCheckoutUnavailable(true); } finally { setBusy(false); }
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

          {catalog && <fieldset><legend>Planos disponíveis</legend>
            {Object.entries(catalog.plans).filter(([id]) => id !== 'founder' || catalog.founder_available).map(([id, p]) => <label key={id} style={{display:'block',padding:'0.5rem'}}><input type="radio" name="plan" checked={selected === id} onChange={() => select(id)} /> {p.name} — {money(p.cents)} / {p.months === 12 ? 'ano' : 'mês'}</label>)}
          </fieldset>}
          {founderUnavailable && <p role="status">A oferta fundadora não está disponível. Confira o plano anual e confirme sua escolha antes de continuar.</p>}
          <div className="payment-price" data-testid="payment-price">{plan ? money(discount ? Math.floor(plan.cents * (100 - discount) / 100) : plan.cents) : 'Consultando planos…'}</div>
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

          <div className="payment-code" style={{display:'flex',gap:'0.5rem',margin:'0 0 0.75rem'}}>
            <input data-testid="promo-code-input" aria-label="Código de acesso" placeholder="Tem um código?" value={code} onChange={e => setCode(e.target.value)} style={{flex:1,minWidth:0,padding:'0.55rem 0.7rem',border:'1px solid currentColor',borderRadius:'8px',opacity:0.8,background:'transparent',color:'inherit'}} />
            <button data-testid="promo-code-apply" type="button" onClick={applyCode} disabled={busy || !code.trim()} style={{padding:'0.55rem 0.9rem',borderRadius:'8px',border:'1px solid currentColor',background:'transparent',color:'inherit',cursor:'pointer'}}>Aplicar</button>
          </div>
          {codeMsg && <p role="status" data-testid="promo-code-message">{codeMsg}</p>}

          <button className="payment-button" type="button" onClick={handleCheckout} disabled={busy || isLoading || !plan || !catalog?.checkout_enabled}>
            Continuar para pagamento seguro
            <ArrowRight size={19} aria-hidden="true" />
          </button>

          {catalog && !catalog.checkout_enabled && <p role="status">As inscrições ainda não estão abertas.</p>}
          {checkoutUnavailable && (
            <p className="payment-config-message" role="status">
              Pagamento temporariamente indisponível. <button type="button" onClick={loadPlans}>Consultar planos novamente</button>.
            </p>
          )}

          <p className="payment-small-print">
            Ao continuar, será redirecionada para o Mercado Pago para concluir a compra.
          </p>
        </section>
      </div>

      <footer className="payment-footer">
        <span>ReprogrAme-se</span>
        {process.env.REACT_APP_PRIVACY_POLICY_URL && <a href={process.env.REACT_APP_PRIVACY_POLICY_URL}>Política de Privacidade</a>}
      </footer>
    </main>
  );
}
