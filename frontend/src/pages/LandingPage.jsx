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
    let checkoutEnabled = false;
    let freemium = false;
    const start = () => freemium ? window.location.assign('/planos') : (onGetStarted ? onGetStarted('annual') : window.location.assign(checkoutEnabled ? '/pagamento?plan=annual' : '/registo'));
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
      if (alive && data?.freemium_staging === true) {
        freemium = true;
        // Preserve V5 as the legacy landing; change only the staged Freemium offer.
        root.querySelectorAll('a[href="#planos"]').forEach(a=>{a.textContent='Começar gratuitamente';});
        const hero = root.querySelector('.hero .fine');
        if(hero) hero.insertAdjacentHTML('beforebegin','<p><strong>Sem cartão. Sem prazo de teste. Sem cobrança automática.</strong></p>');
        const offer = root.querySelector('#planos .offer');
        if(offer) offer.innerHTML = `<span class="kicker" style="color:#d7e4cf">Escolha seu acesso</span><h2>Dois caminhos. Uma escolha sua.</h2><p>Grátis de verdade para conhecer seus hábitos. Premium para aprofundar sua transformação.</p><div class="plans"><article class="plan featured"><b class="plan-label">Essencial</b><strong class="plan-price">R$ 0</strong><p class="plan-term">Sem prazo de expiração</p><ul class="value-list"><li>Registros pessoais e histórico</li><li>7 dias do Método 4R e 50 receitas</li><li>Planejamento alimentar de um dia</li><li>Livro O Peso Invisível e amostras de áudio</li><li>Experiências iniciais de Cora e NutriScan, com cotas</li><li>Informações de segurança GLP-1 e Jejum Inteligente</li></ul><a class="btn" href="/registo">Começar gratuitamente</a><p class="purchase-note">Sem cartão e sem cobrança automática.</p></article><article class="plan featured"><b class="plan-label">Premium</b><strong class="plan-price">R$ 147,00</strong><p class="plan-term">Pagamento único · 12 meses de acesso</p><ul class="value-list"><li>Método 4R: 84 dias e continuidade</li><li>Cora, com limites de uso informados</li><li>Nutrição Estratégica e planejamento completo</li><li>NutriScan por foto e leitura de rótulos</li><li>Biblioteca e audiobooks completos</li><li>Comunidade com participação de nutricionista</li></ul><a class="btn" href="/planos">Comparar os planos</a><p class="purchase-note">Sem renovação automática no plano web. 7 dias para exercer o direito de arrependimento.</p></article></div><p class="notice" id="checkout" role="status">Oferta em homologação. Contratação ainda indisponível.</p>`;
        const community=root.querySelector('#comunidade .community-included');
        if(community) community.textContent='Participação opcional, exclusiva do Premium, com participação de nutricionista. Programação a confirmar. Não substitui consulta individual.';
        const continuity=root.querySelector('#continuidade p');
        if(continuity) continuity.textContent='Construa seu plano de continuidade e revise suas escolhas periodicamente. O Premium mantém o acesso às ferramentas durante os 12 meses, sem recomeçar a jornada.';
        const faq=root.querySelector('#faq');
        if(faq){const support=faq.querySelector('.support');const free=document.createElement('details');free.innerHTML='<summary>O plano Essencial é realmente gratuito?</summary><p>Sim. Não é um período de teste: você não informa cartão, não recebe cobrança automática e conserva seus registros. O Premium é uma contratação opcional de R$ 147 por 12 meses.</p>';faq.insertBefore(free,support||null);for(const detail of faq.querySelectorAll('details')){const title=detail.querySelector('summary')?.textContent||'';const p=detail.querySelector('p');if(p&&title.includes('pagamento'))p.textContent='O Essencial é gratuito. O Premium custa R$ 147 por 12 meses, sem renovação automática no plano web. As formas de pagamento serão apresentadas antes da confirmação.';if(p&&title.includes('biblioteca ou pela Cora'))p.textContent='O Essencial inclui um livro completo, amostras de áudio e experiências limitadas. O Premium inclui o acervo e a Cora, respeitados os limites de uso apresentados na contratação.';}}
      }
      const button = root.querySelector('[data-testid="landing-plan-button"]');
      if(alive&&freemium&&button){button.disabled=false;button.removeAttribute('aria-disabled');button.textContent='Conhecer os planos';return;}
      if (!alive || !button || !data?.checkout_enabled || data?.plans?.annual?.cents !== 14700 || data?.plans?.annual?.months !== 12) return;
      checkoutEnabled = true;
      button.disabled = false;
      button.removeAttribute('aria-disabled');
      button.textContent = 'Começar minha jornada';
    }).catch(() => {});
    return () => { alive = false; root.removeEventListener('click', onClick); };
  }, [onGetStarted, onLogin]);
  return <div ref={host} data-testid="landing-page" />;
}
