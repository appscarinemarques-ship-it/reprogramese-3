import React from 'react';
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  CircleHelp,
  Heart,
  Leaf,
  LineChart,
  LockKeyhole,
  NotebookPen,
  Salad,
  ScanLine,
  ShieldCheck,
  ShoppingCart,
  Sprout,
  Utensils,
  Waves,
} from 'lucide-react';
import './LandingPageReprograme.css';

const phases = [
  { number: '01', theme: 'Desinflamar · Semanas 1 a 3', text: 'Sono e ritmo, variedade alimentar e regulação do estresse.' },
  { number: '02', theme: 'Reequilibrar · Semanas 4 a 6', text: 'Glicemia e energia, fome e saciedade, água, bebidas e doces.' },
  { number: '03', theme: 'Fortalecer · Semanas 7 a 9', text: 'Músculo e movimento, hábitos e imagem corporal.' },
  { number: '04', theme: 'Sustentar · Semanas 10 a 12', text: 'Comer fora, lidar com imprevistos e consolidar a autonomia.' },
];

const faqItems = [
  {
    question: 'Como funciona a jornada de 12 semanas?',
    answer: 'São quatro fases: Desinflamar, Reequilibrar, Fortalecer e Sustentar. A Alimentação Guiada está disponível nas semanas 1 a 9. Nas semanas 10 a 12, você usa a Alimentação Livre para montar seu planejamento.',
  },
  {
    question: 'Posso usar o aplicativo sem GLP-1?',
    answer: 'Sim. A jornada de hábitos, os recursos de alimentação e o plano de continuidade podem ser usados sem ativar o acompanhamento GLP-1.',
  },
  {
    question: 'O aplicativo indica ou ajusta medicamentos?',
    answer: 'Não. O app não recomenda iniciar, suspender, atrasar ou ajustar medicamentos. Decisões sobre GLP-1 devem ser conversadas com o profissional que acompanha você.',
  },
  {
    question: 'Que tipo de registro posso fazer?',
    answer: 'Você pode escolher registrar itens da rotina, como água, fibra, atividade de força, observações sobre alimentação e bem-estar. Se ativar a área GLP-1, os registros de sintomas são autorrelatos.',
  },
  {
    question: 'Como funciona a privacidade dos meus dados?',
    answer: 'Os registros incluem informações que você escolhe inserir. Consulte a Política de Privacidade para entender o tratamento dos seus dados.',
    privacy: true,
  },
  {
    question: 'O aplicativo substitui consulta médica ou nutricional?',
    answer: 'Não. É uma ferramenta educativa e de organização pessoal. Não faz diagnóstico nem substitui o acompanhamento de profissionais de saúde.',
  },
  {
    question: 'Quanto custa o acesso?',
    answer: 'Há opções mensal e anual, além da oferta fundadora enquanto disponível. Consulte os valores no pagamento.',
  },
];

function CheckLine({ children }) {
  return <li><Check aria-hidden="true" size={17} />{children}</li>;
}

export default function LandingPage({ onLogin, onGetStarted }) {
  const start = onGetStarted || (() => window.location.assign('/pagamento'));
  const login = onLogin || (() => window.location.assign('/login'));
  // Campo editável: preencher com a URL oficial antes da publicação.
  const privacyPolicyUrl = process.env.REACT_APP_PRIVACY_POLICY_URL || '';

  return (
    <main className="rp-landing" id="inicio">
      <a className="rp-skip-link" href="#conteudo">Pular para o conteúdo</a>
      <header className="rp-header">
        <a className="rp-brand" href="#inicio" aria-label="ReprogrAme-se — início">
          <img src="/branding/reprograme-logo.svg" alt="ReprogrAme-se — Emagrecer é uma fase. Cuidar de você é para a vida." />
        </a>
        <nav className="rp-nav" aria-label="Navegação principal">
          <a href="#jornada">A jornada</a>
          <a href="#recursos">O aplicativo</a>
          <a href="#glp1">GLP-1 Scan Seguro</a>
        </nav>
        <button className="rp-login" type="button" onClick={login}>Entrar</button>
      </header>

      <div id="conteudo">
        <section className="rp-hero" aria-labelledby="rp-hero-title">
          <div className="rp-hero-copy">
            <span className="rp-eyebrow"><Sprout size={15} aria-hidden="true" /> Cuidado que cabe na vida real</span>
            <h1 id="rp-hero-title">Uma nova relação com a comida, o corpo e você mesma.</h1>
            <p className="rp-hero-text">Organize escolhas de alimentação, acompanhe sua rotina e avance no seu ritmo — com ou sem acompanhamento GLP-1.</p>
            <div className="rp-hero-actions">
              <button className="rp-button rp-button-primary" type="button" onClick={start}>Começar minha jornada <ArrowRight size={18} aria-hidden="true" /></button>
              <a className="rp-text-link" href="#jornada">Conhecer o app <ArrowDown size={16} aria-hidden="true" /></a>
            </div>
            <p className="rp-price-note">Planos mensal e anual · consulte as ofertas</p>
            <a className="rp-scan-highlight" href="#glp1"><ShieldCheck size={22} aria-hidden="true" /><span><strong>GLP-1 Scan Seguro</strong><small>Conheça o recurso de consulta de informações da embalagem.</small></span><ArrowRight size={18} aria-hidden="true" /></a>
            <p className="rp-adult-note">Para pessoas adultas. O acompanhamento GLP-1 é opcional e destinado a quem utiliza tratamento prescrito.</p>
          </div>

          <div className="rp-preview-wrap" aria-label="Prévia ilustrativa de recursos do aplicativo">
            <div className="rp-leaf-mark rp-leaf-mark-one" aria-hidden="true"><Leaf /></div>
            <div className="rp-app-preview">
              <div className="rp-preview-top"><span className="rp-preview-dot" /><span>MINHA JORNADA</span><span className="rp-preview-menu">•••</span></div>
              <div className="rp-preview-welcome"><div><small>UM PASSO DE CADA VEZ</small><strong>Como foi seu dia?</strong></div><span className="rp-preview-heart"><Heart size={17} aria-hidden="true" /></span></div>
              <div className="rp-preview-week"><div><span>SEMANA 01 DE 12</span><h2>Sono</h2><p>Um espaço para observar sua rotina.</p></div><div className="rp-week-ring"><span>1</span></div></div>
              <div className="rp-preview-progress"><span /><span /><span /><span /><span /><span /><span /><span /></div>
              <div className="rp-preview-label">ESCOLHAS PARA ACOMPANHAR</div>
              <div className="rp-preview-log"><span className="rp-log-icon water"><Waves size={17} aria-hidden="true" /></span><span><strong>Água</strong><small>Um registro do seu dia</small></span><span className="rp-log-check"><Check size={14} aria-hidden="true" /></span></div>
              <div className="rp-preview-log"><span className="rp-log-icon food"><Salad size={17} aria-hidden="true" /></span><span><strong>Alimentação</strong><small>Suas observações</small></span><span className="rp-log-plus">+</span></div>
              <div className="rp-preview-bottom"><span>Receitas</span><span>Minha evolução</span><span>Bem-estar</span></div>
            </div>
            <span className="rp-preview-caption">Prévia ilustrativa de recursos do app</span>
          </div>
        </section>

        <section className="rp-intro-band" aria-label="Resumo do aplicativo">
          <p><span>12</span> semanas · quatro fases</p><i aria-hidden="true" />
          <p>Escolhas no seu ritmo</p><i aria-hidden="true" />
          <p>GLP-1 opcional</p>
        </section>

        <section className="rp-section rp-journey" id="jornada" aria-labelledby="journey-title">
          <div className="rp-section-heading">
            <span className="rp-eyebrow">Uma jornada prática, sem receita única</span>
            <h2 id="journey-title">12 semanas para construir escolhas que caibam na sua rotina.</h2>
            <p>Nas semanas 1 a 9, você pode usar a Alimentação Guiada ou montar seu próprio plano. Nas semanas 10 a 12, coloca em prática suas escolhas com a Alimentação Livre.</p>
          </div>
          <ol className="rp-week-grid">
            {phases.map((phase) => (
              <li className="rp-week-item" key={phase.number}>
                <span className="rp-week-number">{phase.number}</span>
                <div><h3>{phase.theme}</h3><p>{phase.text}</p></div>
              </li>
            ))}
          </ol>
          <p className="rp-section-footnote"><BookOpen size={16} aria-hidden="true" /> Conteúdos educativos para apoiar a organização da sua rotina — não são orientação clínica individual.</p>
        </section>

        <section className="rp-section rp-tools" id="recursos" aria-labelledby="resources-title">
          <div className="rp-section-heading rp-section-heading-left">
            <span className="rp-eyebrow">O app acompanha sua rotina</span>
            <h2 id="resources-title">Recursos para organizar, registrar e escolher.</h2>
            <p>Use o que for útil para você. Não é preciso preencher tudo nem seguir um cardápio rígido.</p>
          </div>
          <div className="rp-tools-grid">
            <article className="rp-tool-card rp-tool-card-featured">
              <span className="rp-tool-icon"><Utensils size={21} aria-hidden="true" /></span>
              <h3>Alimentação Funcional</h3>
              <p>Explore receitas, guarde favoritas, veja substituições possíveis e use filtros para algumas restrições alimentares.</p>
              <span className="rp-tool-art" aria-hidden="true"><Salad /><Leaf /></span>
            </article>
            <article className="rp-tool-card">
              <span className="rp-tool-icon"><NotebookPen size={21} aria-hidden="true" /></span>
              <h3>Histórico alimentar e rotina</h3>
              <p>Água, fibra, atividade de força, observações sobre alimentação, bem-estar e peso — se você quiser registrar.</p>
              <ul className="rp-check-list"><CheckLine>Você escolhe o que acompanhar</CheckLine><CheckLine>Seus registros são autorrelatos</CheckLine></ul>
            </article>
            <article className="rp-tool-card">
              <span className="rp-tool-icon"><LineChart size={21} aria-hidden="true" /></span>
              <h3>Meu Progresso</h3>
              <p>Reúna os registros que escolheu fazer e consulte seu histórico ao longo do tempo.</p>
              <div className="rp-mini-chart" aria-label="Ilustração decorativa de registros ao longo do tempo"><span /><span /><span /><span /><span /><span /><span /></div>
              <small className="rp-chart-caption">Ilustração; não representa resultado clínico.</small>
            </article>
            <article className="rp-tool-card"><span className="rp-tool-icon"><ScanLine size={21} aria-hidden="true" /></span><h3>NutriScan</h3><p>Registre refeições por foto ou busca de alimentos e consulte seu histórico. As estimativas nutricionais não substituem avaliação profissional.</p></article>
            <article className="rp-tool-card"><span className="rp-tool-icon"><ShoppingCart size={21} aria-hidden="true" /></span><h3>Lista de compras</h3><p>Organize os ingredientes das receitas escolhidas para facilitar o planejamento alimentar.</p></article>
            <article className="rp-tool-card"><span className="rp-tool-icon"><BookOpen size={21} aria-hidden="true" /></span><h3>Biblioteca</h3><p>Consulte receitas e conteúdos disponíveis na sua jornada.</p></article>
            <article className="rp-tool-card"><span className="rp-tool-icon"><ShieldCheck size={21} aria-hidden="true" /></span><h3>GLP-1 Scan Seguro</h3><p>Recurso opcional para leitura da embalagem e consulta de informações disponíveis. Não certifica autenticidade nem substitui orientação profissional.</p><a href="#glp1">Conheça o recurso</a></article>
          </div>
        </section>

        <section className="rp-glp-section" id="glp1" aria-labelledby="glp-title">
          <div className="rp-glp-orbit" aria-hidden="true"><Heart /></div>
          <div className="rp-glp-copy">
            <span className="rp-eyebrow">Opcional · para tratamento prescrito</span>
            <h2 id="glp-title">GLP-1 Scan Seguro: informação para cuidar de você.</h2>
            <p>Se você utiliza GLP-1 com prescrição, pode escolher ativar recursos para organizar registros e acessar conteúdos educativos. A jornada de hábitos continua disponível sem essa área.</p>
            <ul className="rp-check-list rp-glp-list">
              <CheckLine>Leitura da embalagem e consulta de dados do lote à fonte disponível, quando acessível</CheckLine>
              <CheckLine>Calendário e histórico de aplicações registradas</CheckLine>
              <CheckLine>Autorrelatos de sintomas e visualização dos registros</CheckLine>
              <CheckLine>Registro de compras e gastos</CheckLine>
              <CheckLine>Conteúdos educativos organizados em 12 semanas</CheckLine>
              <CheckLine>Resumo imprimível para levar a uma consulta, se você autorizar</CheckLine>
            </ul>
            <p className="rp-glp-boundary"><LockKeyhole size={16} aria-hidden="true" /> O Scan Seguro não comprova autenticidade nem segurança do medicamento. O app não orienta dose, início ou interrupção de medicamento. Conversas sobre tratamento cabem a você e ao profissional que acompanha seu cuidado.</p>
          </div>
          <aside className="rp-glp-aside">
            <span className="rp-aside-icon"><CircleHelp size={22} aria-hidden="true" /></span>
            <h3>Não usa GLP-1?</h3>
            <p>Tudo bem. Você pode percorrer a jornada alimentar e usar o plano de continuidade sem ativar o acompanhamento.</p>
            <a href="#manutencao">Ver como funciona a continuidade <ArrowRight size={15} aria-hidden="true" /></a>
          </aside>
        </section>

        <section className="rp-section rp-maintenance" id="manutencao" aria-labelledby="maintenance-title">
          <div className="rp-maintenance-mark" aria-hidden="true"><Sprout size={34} /></div>
          <div className="rp-maintenance-copy">
            <span className="rp-eyebrow">Continuidade, sem obrigação de usar tudo</span>
            <h2 id="maintenance-title">Seu plano para os 30 dias após a jornada.</h2>
            <p>Na Semana 12, reúna as escolhas que quer manter. Depois de 30 dias, volte ao seu plano para registrar o que funcionou e o que quer ajustar.</p>
          </div>
          <a className="rp-round-link" href="#como-comecar" aria-label="Saiba como começar"><ArrowRight size={21} aria-hidden="true" /></a>
        </section>

        <section className="rp-start-section" id="como-comecar" aria-labelledby="start-title">
          <div className="rp-section-heading">
            <span className="rp-eyebrow">Um começo simples</span>
            <h2 id="start-title">Você escolhe como começar.</h2>
          </div>
          <ol className="rp-start-steps">
            <li><span>1</span><div><h3>Conheça o aplicativo</h3><p>Veja os recursos e escolha o que combina com o momento que está vivendo.</p></div></li>
            <li><span>2</span><div><h3>Crie seu perfil</h3><p>Informe suas preferências para organizar sua experiência.</p></div></li>
            <li><span>3</span><div><h3>Escolha seu ritmo</h3><p>Use a jornada alimentar, os registros e a área opcional de acordo com suas escolhas.</p></div></li>
          </ol>
        </section>

        <section className="rp-price-section" aria-labelledby="price-title">
          <div>
            <span className="rp-eyebrow">Acesso anual</span>
            <h2 id="price-title">Um ano de acesso para seguir no seu ritmo.</h2>
            <p>Pagamento único. Jornada de 12 semanas e plano de continuidade disponíveis sem ativar GLP-1.</p>
          </div>
          <div className="rp-price-box"><span className="rp-price-value">Consultar planos</span><span className="rp-price-period">mensal ou anual</span><button className="rp-button rp-button-primary" type="button" onClick={start}>Começar minha jornada <ArrowRight size={18} aria-hidden="true" /></button></div>
        </section>

        <section className="rp-section rp-faq" aria-labelledby="faq-title">
          <div className="rp-section-heading rp-section-heading-left">
            <span className="rp-eyebrow">Informações importantes</span>
            <h2 id="faq-title">Perguntas frequentes</h2>
          </div>
          <div className="rp-faq-list">
            {faqItems.map((item) => (
              <details key={item.question} className="rp-faq-item">
                <summary>{item.question}<ChevronDown size={18} aria-hidden="true" /></summary>
                <p>{item.answer}{item.privacy && (privacyPolicyUrl ? <> <a href={privacyPolicyUrl} target="_blank" rel="noreferrer">Leia a Política de Privacidade.</a></> : <> <span> A política completa deverá estar disponível antes da contratação.</span></>)}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="rp-final-cta" aria-labelledby="final-title">
          <span className="rp-final-icon"><Leaf size={23} aria-hidden="true" /></span>
          <p className="rp-eyebrow">Uma escolha possível já é um começo</p>
          <h2 id="final-title">Sua jornada pode começar com um passo pequeno.</h2>
          <p>Conheça os recursos e encontre um jeito de usar que respeite sua vida real.</p>
          <button className="rp-button rp-button-light" type="button" onClick={start}>Começar minha jornada <ArrowRight size={18} aria-hidden="true" /></button>
        </section>
      </div>

      <footer className="rp-footer">
        <div className="rp-footer-brand"><img src="/branding/reprograme-logo.svg" alt="ReprogrAme-se" /></div>
        <div className="rp-footer-copy">
          <p>O ReprogrAme-se é uma ferramenta educativa e de organização pessoal. Não faz diagnóstico e não substitui acompanhamento médico, nutricional ou de outros profissionais de saúde.</p>
          <p>O acompanhamento GLP-1 é opcional e voltado a pessoas que utilizam tratamento prescrito. Não altere seu tratamento sem conversar com o profissional responsável.</p>
          <div className="rp-footer-meta"><span>© {new Date().getFullYear()} ReprogrAme-se</span><span className="rp-validation-field">Política de Privacidade: URL configurável em REACT_APP_PRIVACY_POLICY_URL</span></div>
        </div>
      </footer>
    </main>
  );
}
