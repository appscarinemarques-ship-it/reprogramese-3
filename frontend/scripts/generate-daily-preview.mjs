// Generated projection: weekly HTMLs remain the only editorial source.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { parseExpressionAt } = require(process.env.ACORN_PATH || 'acorn');
const dir = new URL('../public/', import.meta.url);
const dest = new URL('../src/data/DailyPreview.generated.json', import.meta.url);
function literal(node) {
  if (node.type === 'Literal') return node.value;
  if (node.type === 'ArrayExpression') return node.elements.map(literal);
  if (node.type === 'ObjectExpression') return Object.fromEntries(node.properties.map(p => {
    assert.equal(p.type, 'Property'); assert(!p.computed && p.kind === 'init');
    return [p.key.name ?? p.key.value, literal(p.value)];
  }));
  throw new Error('Non-literal editorial data: ' + node.type);
}
const catalog = Array.from({length:12}, (_,i) => {
  const week = i+1;
  const files = readdirSync(dir).filter(f=>f.startsWith(`semana-${week}-`) && f.endsWith('.html'));
  assert.equal(files.length,1);
  const html = readFileSync(new URL(files[0],dir),'utf8');
  const declaration = html.match(week<=3 ? /\b(?:const|var)\s+D\s*=\s*(?=\[)/ : /\bconst\s+days\s*=\s*(?=\[)/);
  assert(declaration,`Semana ${week}: declaration missing`);
  const days = literal(parseExpressionAt(html,declaration.index+declaration[0].length,{ecmaVersion:'latest'}));
  assert.equal(days.length,7);
  return days.map(d=>{
    const title = week<=3 ? d.t : week===6 ? d[0] : d.title;
    const action = week===2 ? d.s : week<=3 ? d.r : week===6 ? d[2] : week===12 ? d.activity : d.action;
    assert(typeof title==='string' && title.trim() && typeof action==='string' && action.trim(),`Semana ${week}: missing data`);
    return {title,action};
  });
});
const serialized=JSON.stringify(catalog,null,2)+'\n';
const serverDest = new URL('../../backend/data/daily_preview.generated.json', import.meta.url);
if(process.argv.includes('--check')) {
  assert.equal(readFileSync(dest,'utf8'),serialized,'Regenerate daily preview after editing weekly data.');
  if (existsSync(serverDest) || process.argv.includes('--check-server')) assert.equal(readFileSync(serverDest,'utf8'),serialized,'Regenerate Cora editorial projection together with frontend.');
} else { writeFileSync(dest,serialized); writeFileSync(serverDest,serialized); }
console.log('PASS: 84 previews extracted from original weekly declarations; no independent editorial copy.');
