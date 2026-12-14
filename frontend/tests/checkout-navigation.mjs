import assert from 'node:assert/strict';
import {selectedPlan, checkoutQuery, afterAuth} from '../src/utils/checkoutNavigation.js';
for (const plan of ['founder','annual','monthly']) {
 assert.equal(selectedPlan('?plan='+plan),plan);
 assert.equal(checkoutQuery('?next=pagamento&plan='+plan),'?next=pagamento&plan='+plan);
 assert.equal(afterAuth('?next=pagamento&plan='+plan),'/pagamento?plan='+plan);
}
assert.equal(selectedPlan('?plan=invalid'),'annual');
assert.equal(afterAuth('?next=https://example.com'),'/' );
assert.equal(afterAuth(''),'/' );
console.log('12 verificações aprovadas');
