import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Layers, Footprints, Utensils, ScanLine, BarChart3, BookOpen, Pill, Clock, MoreHorizontal, Sun, Moon, SunMoon, UserRound } from 'lucide-react';
import { fetchJourneySummary, includeEditorialProgress, mergeJourneyProgress, readJourneyProgress } from '@/utils/journeyProgress';
import { LogoCompacto } from '@/components/Logo';
import './GlobalNavigation.css';

const currentUserId = () => { try { return localStorage.getItem('menopausa_user_id') || 'guest'; } catch { return 'guest'; } };

export default function GlobalNavigation({ children, onLogout }) {
  const location = useLocation();
  const [more, setMore] = useState(false);
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('reprograme-theme') || 'system'; } catch { return 'system'; }
  });
  const { pathname, search } = location;
  const section = new URLSearchParams(search).get('section');
  const nutrition = pathname.startsWith('/nutricao-') || section === 'alimentacao-funcional';
  const enabled = pathname === '/meu-ritmo' || pathname === '/minha-conta' || pathname === '/' || pathname === '/biblioteca' || pathname === '/progresso' || pathname === '/jejum-inteligente' || pathname === '/meu-momento' || /^\/(semana-\d+|nutricao-(guiada|livre)\/\d+|fluxo-4d|glp1-seguranca)$/.test(pathname);
  useEffect(() => { setMore(false); }, [pathname, search]);
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);
    try { localStorage.setItem('reprograme-theme', theme); } catch { /* storage opcional */ }
  }, [theme]);
  useEffect(() => {
    if (!more) return;
    const close = e => { if (e.key === 'Escape') setMore(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [more]);
  const [remoteWeek, setRemoteWeek] = useState(null);
  useEffect(() => {
    const token = localStorage.getItem('menopausa_token');
    if (!enabled || !token) return undefined;
    let cancelled = false;
    // Semana atual do assinante a partir do servidor, para o link da Nutrição Estratégica.
    fetchJourneySummary(token).then(summary => {
      if (cancelled || !summary) return;
      const week = includeEditorialProgress(mergeJourneyProgress(readJourneyProgress(currentUserId()), summary)).currentWeek;
      if (Number.isInteger(week)) setRemoteWeek(week);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [enabled, pathname]);
  if (!enabled) return children;
  const semanaAtual = Math.max(remoteWeek || 1, includeEditorialProgress(readJourneyProgress(currentUserId())).currentWeek || 1);
  const items = [
    ['Início', '/fluxo-4d?section=inicio', Home, pathname === '/fluxo-4d' && section === 'inicio'],
    ['Método 4R', '/fluxo-4d?section=home', Layers, (pathname === '/fluxo-4d' && (!section || section === 'home')) || (pathname.startsWith('/semana-') && !nutrition)],
    ['Nutrição Estratégica', `/nutricao-livre/${semanaAtual}?view=strategy`, Utensils, nutrition || section === 'alimentacao-funcional'],
    ['NutriScan', '/fluxo-4d?section=nutriscan', ScanLine, section === 'nutriscan'],
    ['Meu Progresso', '/progresso', BarChart3, pathname === '/progresso'],
    ['Meu Ritmo', '/meu-ritmo', Footprints, pathname === '/meu-ritmo'],
    ['Biblioteca', '/biblioteca', BookOpen, pathname === '/biblioteca'],
    ['Jejum Inteligente', '/jejum-inteligente', Clock, pathname === '/jejum-inteligente'],
    ['Acompanhamento das canetas emagrecedoras (GLP-1)', '/fluxo-4d?section=glp1', Pill, section === 'glp1' || pathname === '/glp1-seguranca'],
  ];
  const link = ([label, to, Icon, active]) => <NavLink key={label} to={to} className={'rp-nav-link' + (active ? ' rp-nav-active' : '')} aria-current={active ? 'page' : false} onClick={() => setMore(false)}><Icon size={21} aria-hidden="true"/><span>{label}</span></NavLink>;
  const toggleTheme = () => setTheme(current => current === 'dark' ? 'light' : current === 'light' ? 'system' : 'dark');
  const tools = onLogout && <button type="button" className="rp-nav-link" onClick={onLogout}>Sair da conta</button>;
  const themeLabel = theme === 'system' ? 'sistema' : theme === 'dark' ? 'escuro' : 'claro';
  const themeButton = <button type="button" className="rp-theme-toggle" data-testid="theme-toggle" onClick={toggleTheme} aria-label={`Tema: ${themeLabel}. Alternar tema`} title={`Tema: ${themeLabel}`}>{theme === 'dark' ? <Moon size={18} aria-hidden="true"/> : theme === 'light' ? <Sun size={18} aria-hidden="true"/> : <SunMoon size={18} aria-hidden="true"/>}</button>;
  const profileButton = <NavLink to="/minha-conta" className={'rp-profile-button' + (pathname === '/minha-conta' ? ' rp-profile-active' : '')} data-testid="profile-button" aria-label="Meu perfil" title="Meu perfil"><UserRound size={18} aria-hidden="true"/></NavLink>;
  const mobileItems = items.slice(0, 4);
  const mobileExtras = <>{items.slice(4).map(link)}{tools}</>;
  return <div className="rp-global-shell">{profileButton}{themeButton}<aside className="rp-desktop-nav"><NavLink to="/fluxo-4d?section=inicio" className="rp-nav-logo" aria-label="ReprogrAme-se · Início" data-testid="sidebar-logo"><LogoCompacto variant="light" showTagline={false} /></NavLink><nav aria-label="Menu principal">{items.map(link)}{tools}</nav></aside><div className="rp-global-content">{children}</div><nav className="rp-mobile-nav" aria-label="Menu principal móvel">{mobileItems.map(link)}<button type="button" className={'rp-nav-link' + (more || items.slice(4).some(item => item[3]) ? ' rp-nav-active' : '')} aria-expanded={more} aria-controls="rp-more-menu" onClick={() => setMore(v => !v)}><MoreHorizontal size={21} aria-hidden="true"/><span>Mais</span></button></nav>{more && <div className="rp-more-panel" id="rp-more-menu" role="region" aria-label="Mais opções">{mobileExtras}<button type="button" className="rp-nav-link" onClick={() => setMore(false)}>Fechar</button></div>}</div>;
}
