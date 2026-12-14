const plans = new Set(['founder', 'annual', 'monthly']);
export function selectedPlan(search) {
  const plan = new URLSearchParams(search).get('plan');
  return plans.has(plan) ? plan : 'annual';
}
export function checkoutQuery(search) {
  return new URLSearchParams(search).get('next') === 'pagamento' ? '?next=pagamento&plan=' + selectedPlan(search) : '';
}
export function afterAuth(search) {
  return checkoutQuery(search) ? '/pagamento?plan=' + selectedPlan(search) : '/';
}
