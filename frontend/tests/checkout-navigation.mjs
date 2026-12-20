import assert from 'node:assert/strict';
import {selectedPlan, checkoutQuery, afterAuth} from '../src/utils/checkoutNavigation.js';
for (const plan of ['founder','annual','monthly','invalid']) {
 assert.equal(selectedPlan('?plan='+plan),'annual');
 assert.equal(checkoutQuery('?next=pagamento&plan='+plan),'?next=pagamento&plan=annual');
 assert.equal(afterAuth('?next=pagamento&plan='+plan),'/pagamento?plan=annual');
}
assert.equal(afterAuth('?next=https://example.com'),'/' );
assert.equal(afterAuth(''),'/' );
assert.equal(afterAuth('?next=excluir-conta'),'/excluir-conta');
assert.equal(checkoutQuery('?next=excluir-conta'),'?next=excluir-conta');
console.log('16 verificações: oferta pública anual, links legados normalizados e redirecionamento restrito.');
