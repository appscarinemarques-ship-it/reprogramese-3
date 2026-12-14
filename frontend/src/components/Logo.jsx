import React from 'react';
const Brand = ({width=180, showTagline=true}) => <img src="/branding/reprograme-logo.svg" alt="ReprogrAme-se" style={{width, maxWidth:'100%',height:'auto',display:'block',background:'#f8f4f1',borderRadius:8,clipPath:showTagline?undefined:'inset(0 0 24% 0)'}} />;
export const LogoPrincipal = ({size='md'}) => <Brand width={{sm:140,md:200,lg:280}[size]||200}/>;
export const LogoCompacto = ({showTagline=true}) => <Brand width={160} showTagline={showTagline}/>;
export const LogoIcon = ({size=40}) => <img src="/icons/icon.svg" alt="ReprogrAme-se" width={size} height={size}/>;
export default {LogoPrincipal,LogoCompacto,LogoIcon};
