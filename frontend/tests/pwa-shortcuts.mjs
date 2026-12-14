import assert from 'node:assert/strict';
import fs from 'node:fs';
import { nutritionShortcutRoute, legacyNutritionShortcutRoute } from '../src/utils/nutricaoMode.js';
const manifest = JSON.parse(fs.readFileSync('public/manifest.json'));
for (const icon of [...manifest.icons,...manifest.shortcuts.flatMap(s=>s.icons),...(manifest.screenshots||[])]) assert.ok(fs.existsSync('public'+icon.src), icon.src);
const app = fs.readFileSync('src/App.js','utf8');
const home = fs.readFileSync('src/pages/Home.jsx','utf8');
const nutrition=fs.readFileSync('src/pages/NutricaoLivreSemanal.jsx','utf8');
assert.ok(app.includes('path="/fluxo-4d"'));
assert.ok(app.includes('path="/nutricao-livre/:week"'));
assert.ok(home.includes('nutritionShortcutRoute(semanaAtualAlimentacao, location.search)'));
for (const [i,view] of ['alimentacao','planning'].entries()) {
 const url = new URL(manifest.shortcuts[i].url,'https://example.invalid');
 assert.equal(url.pathname,'/fluxo-4d');
 assert.equal(url.searchParams.get('section'),'alimentacao-funcional');
 assert.ok(nutrition.includes(`view === '${view}'`));
 for(let week=1;week<=12;week++) assert.equal(nutritionShortcutRoute(week,url.search),`/nutricao-livre/${week}?view=${view}`);
}
assert.equal(nutritionShortcutRoute(5,'?section=alimentacao-funcional'),'/nutricao-livre/5?view=strategy');
assert.equal(nutritionShortcutRoute(13,'?view=evil'),'/nutricao-livre/1?view=strategy');
assert.equal(nutritionShortcutRoute(0,'?view=planning'),'/nutricao-livre/1?view=planning');
assert.ok(home.includes("params.delete('view')"));
assert.ok(app.includes('path="/nutricao" element={<Navigate to={legacyNutritionShortcutRoute(location.search)} replace />}'));
assert.equal(legacyNutritionShortcutRoute('?tab=funcional'),manifest.shortcuts[0].url);
assert.equal(legacyNutritionShortcutRoute('?tab=planejador'),manifest.shortcuts[1].url);
assert.equal(legacyNutritionShortcutRoute('?tab=unknown'),'/fluxo-4d?section=alimentacao-funcional&view=strategy');
assert.ok(fs.existsSync('public/icons/icon-192x192.png'));
console.log('PASS: manifesto sem ativos inexistentes; 24 destinos de atalhos, fallback e navegação canônica verificados.');
