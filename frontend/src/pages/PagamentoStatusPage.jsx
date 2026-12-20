import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Clock3, Home, RefreshCw, XCircle } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { usePayment } from '@/context/PaymentContext';
import './AccessScreens.css';
import {useAuth} from '@/context/AuthContext';
import {commercial} from '@/utils/commercial';

const STATES = {
  pendente: {
    tone: 'pending',
    icon: Clock3,
    eyebrow: 'Pagamento pendente',
    title: 'Aguardando confirmação.',
    text: 'Ainda não recebemos a confirmação. Confira a situação da compra no Mercado Pago antes de tentar novamente.',
    primary: 'Ir para o login',
    primaryHref: '/login',
    secondary: 'Voltar à página de vendas',
    secondaryHref: '/vendas',
  },
  recusado: {
    tone: 'error',
    icon: XCircle,
    eyebrow: 'Pagamento não aprovado',
    title: 'Não foi possível concluir o pagamento.',
    text: 'Pode tentar novamente com outro meio de pagamento ou verificar os dados diretamente no Mercado Pago.',
    primary: 'Tentar novamente',
    primaryHref: '/pagamento',
    secondary: 'Voltar à página de vendas',
    secondaryHref: '/vendas',
  },
  cancelado: {
    tone: 'neutral',
    icon: RefreshCw,
    eyebrow: 'Pagamento cancelado',
    title: 'A compra não foi concluída.',
    text: 'Não foi realizado nenhum acesso através desta tentativa. Quando quiser, pode voltar ao checkout para recomeçar.',
    primary: 'Voltar ao pagamento',
    primaryHref: '/pagamento',
    secondary: 'Voltar à página de vendas',
    secondaryHref: '/vendas',
  },
};

export default function PagamentoStatusPage({ status = 'pendente' }) {
  const {user, isLoading} = useAuth();
  const [confirmed, setConfirmed] = useState(false);
  const [checking, setChecking] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const state = confirmed ? { ...STATES.pendente, eyebrow:'Assinatura ativa', title:'Acesso ativo confirmado.', text:'Sua conta tem acesso ativo. Isso não confirma isoladamente esta tentativa de pagamento. Você pode continuar sua jornada.', primary:'Abrir minha jornada', primaryHref:'/' } : STATES[status] || STATES.pendente;
  const Icon = state.icon;
  const location = useLocation();
  const { setPaymentResult } = usePayment();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setPaymentResult({
      status: status === 'sucesso' ? 'pendente' : status,
      paymentId: params.get('payment_id') || params.get('collection_id'),
      preferenceId: params.get('preference_id'),
    });
  }, [location.search, setPaymentResult, status]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const pid = params.get('payment_id') || params.get('collection_id');
    let active = true;
    setConfirmed(false);
    if (!user?.token) { setChecking(false); return; }
    setChecking(true);
    const request = pid ? commercial('verify/' + encodeURIComponent(pid), user.token, {}) : commercial('status', user.token);
    request.then(r => { if (active) setConfirmed(r.active === true); }).catch(() => {}).finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [location.search, user?.token, attempt]);
  return (
    <main className={`access-page access-page-${state.tone}`}>
      <header className="access-header">
        <a className="access-back" href="/vendas"><ArrowLeft size={18} aria-hidden="true" /> <img className="rp-access-logo" src="/branding/reprograme-logo.svg" alt="ReprogrAme-se" /></a>
        <span className="access-header-note">Mercado Pago</span>
      </header>

      <section className="access-panel" aria-labelledby="payment-status-title">
        <div className="access-icon" aria-hidden="true"><Icon size={34} strokeWidth={1.8} /></div>
        <span className="access-eyebrow">{state.eyebrow}</span>
        <h1 id="payment-status-title">{state.title}</h1>
        <p>{state.text}</p>{isLoading && <p role="status">Verificando sua sessão…</p>}
        <div className="access-actions">
          <a className="access-primary" href={state.primaryHref}>{state.primary}<ArrowRight size={18} aria-hidden="true" /></a>
          {user && !confirmed && <button className="access-secondary" type="button" disabled={checking} onClick={() => setAttempt(n => n + 1)}>{checking ? "Verificando…" : "Verificar novamente"}</button>}
          <a className="access-secondary" href={state.secondaryHref}>{state.secondary}</a>
        </div>
        <p className="access-footnote"><Home size={15} aria-hidden="true" /> O estado definitivo do pagamento será confirmado pelo sistema.</p>
      </section>
    </main>
  );
}
