// Only the approved annual offer is available for new purchases. Historical URLs normalize to annual.
export function selectedPlan() { return 'annual'; }
export function checkoutQuery(search) {
  const next = new URLSearchParams(search).get('next');
  if (['excluir-conta','documentos-legais'].includes(next)) return '?next='+next;
  return next === 'pagamento' ? '?next=pagamento&plan=annual' : '';
}
export function afterAuth(search) {
  const next = new URLSearchParams(search).get('next');
  if (['excluir-conta','documentos-legais'].includes(next)) return '/'+next;
  return checkoutQuery(search) ? '/pagamento?plan=annual' : '/';
}
