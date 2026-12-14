import React from 'react';
const Link = () => <a href="/pagamento">Consultar planos</a>;
export function BetaBanner() { return <Link/>; }
export function ProBenefitCard() { return <Link/>; }
export function ProBadge() { return null; }
export function UpgradeSection() { return <Link/>; }
export function PlansComparison({onClose}) { return <section><Link/>{onClose && <button onClick={onClose}>Fechar</button>}</section>; }
export default {BetaBanner,ProBenefitCard,ProBadge,UpgradeSection,PlansComparison};
