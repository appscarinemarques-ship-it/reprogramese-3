// Testes isolados do módulo, sem dependências externas: node tests/jejum-regression.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
const source = fs.readFileSync(new URL('../src/utils/jejumInteligente.js', import.meta.url),'utf8');
const m = await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const storage = {map:new Map(),getItem(k){return this.map.get(k)??null},setItem(k,v){this.map.set(k,v)}};
const clear=Array(7).fill('nao');
assert.equal(m.assessInterval(clear),'clear');
for(let i=0;i<7;i++)for(const value of ['sim','incerto','',null]){const a=[...clear];a[i]=value;assert.equal(m.assessInterval(a),'blocked');}
for(const a of [null,[],clear.slice(1),[...clear,'nao']])assert.equal(m.assessInterval(a),'blocked');
for(const f of m.FEELINGS)assert.equal(m.shouldEndInterval(f),f!=='Bem e disposto');
assert.equal(m.formatInterval(60*60*1000+24*60000),'01:24');assert.equal(m.formatInterval(-1),'00:00');
const r={history:[{end:1000,duration:60000,feel:'Com fome'}],completed:[0],remember:false,answers:['sim'],started:42};
assert(m.writeFastingRecords('A',r,storage));assert.deepEqual(m.readFastingRecords('A',storage),{history:[],completed:[0],remember:false});
assert(m.writeFastingRecords('A',{...r,remember:true},storage));assert.equal(m.readFastingRecords('A',storage).history.length,1);
assert.deepEqual(m.readFastingRecords('B',storage),{history:[],completed:[],remember:false});
assert(!m.writeFastingRecords('',r,storage));
assert(!JSON.stringify([...storage.map.values()]).includes('answers'));assert(!JSON.stringify([...storage.map.values()]).includes('started'));
assert(m.writeFastingRecords('A',{...r,remember:false},storage));assert.equal(m.readFastingRecords('A',storage).history.length,0);
const content=JSON.parse(fs.readFileSync(new URL('../src/data/JejumInteligente.json',import.meta.url)));
assert.equal(content.lessons.length,8);assert.equal(content.q.length,7);assert.equal(content.studies.length,3);assert(content.studies.every(x=>x.url.startsWith('https://')&&x.paragraphs.length===2));
const release=JSON.parse(fs.readFileSync(new URL('../public/release.json',import.meta.url))).version;
for(const f of ['../public/index.html','../public/sw.js'])assert(fs.readFileSync(new URL(f,import.meta.url),'utf8').includes(release));
assert(fs.readFileSync(new URL('../src/App.js',import.meta.url),'utf8').includes('path="/jejum-inteligente"'));
assert(fs.readFileSync(new URL('../src/pages/Home.jsx',import.meta.url),'utf8').includes("navigate('/jejum-inteligente')"));
console.log('PASS: triagem (28 casos de risco + entradas inválidas), encerramento, formatação, armazenamento segregado/opt-in, privacidade, aulas, referências e rotas/release.');
