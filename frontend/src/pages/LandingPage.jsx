import React, { useEffect, useRef } from 'react';
import { LANDING_CSS, LANDING_HTML } from './LandingMarkup.generated';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

/**
 * Landing aprovada (ReprogrAme-se_Landing_PrePublicacao.html) renderizada num Shadow DOM:
 * o CSS da landing não afeta o app e o CSS do app não altera a landing.
 */
export default function LandingPage({ onGetStarted, onLogin }) {
  const host = useRef(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return undefined;
    const root = el.shadowRoot || el.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${LANDING_CSS}</style><div class="rp-landing-root">${LANDING_HTML}</div>`;
    const menu = root.querySelector('#menu');
    const toggle = root.querySelector('.menu-toggle');
    const closeMenu = () => { menu?.classList.remove('open'); toggle?.setAttribute('aria-expanded', 'false'); };
    const start = plan => (onGetStarted ? onGetStarted(plan) : window.location.assign(`/pagamento?plan=${plan || 'annual'}`));
    const login = () => (onLogin ? onLogin() : window.location.assign('/login'));
    const onClick = event => {
      if (event.target.closest('.menu-toggle')) {
        const open = menu.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
        return;
      }
      const planButton = event.target.closest('[data-plan]');
      if (planButton && !planButton.disabled) { start(planButton.dataset.plan); return; }
      const link = event.target.closest('a[href]');
      if (!link) return;
      const href = link.getAttribute('href');
      if (href.startsWith('#')) {
        event.preventDefault();
        closeMenu();
        root.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (href === '/login') {
        event.preventDefault();
        login();
      }
    };
    root.addEventListener('click', onClick);
    let alive = true;
    fetch(`${API_URL}/api/commercial/plans`).then(r => (r.ok ? r.json() : null)).then(data => {
      const button = root.querySelector('[data-testid="landing-plan-button"]');
      if (!alive || !button || !data?.checkout_enabled) return;
      button.disabled = false;
      button.removeAttribute('aria-disabled');
      button.textContent = 'Começar minha jornada';
    }).catch(() => {});
    return () => { alive = false; root.removeEventListener('click', onClick); };
  }, [onGetStarted, onLogin]);
  return <div ref={host} data-testid="landing-page" />;
}
