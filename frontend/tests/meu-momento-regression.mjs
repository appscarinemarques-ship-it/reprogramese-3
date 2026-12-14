import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd();
const data=JSON.parse(fs.readFileSync('src/data/MeuMomento.json','utf8'));
const {getPriorities,weekLink,getMomentEntry,hungerMessage,weekAnchor,WEEK_TOOLS}=await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync('src/utils/meuMomento.js')).toString('base64'));
assert.equal(data.questions.length,9);assert.equal(data.notes.length,12);assert.equal(data.thoughts.length,4);assert.equal(data.letters.length,4);
assert.deepEqual(getPriorities(data.questions,Array(9).fill(4)),[]);
assert.deepEqual(getPriorities(data.questions,Array(9).fill(null)),[]);
const answers=[2,0,3,1,0,2,3,0,0];assert.deepEqual(getPriorities(data.questions,answers).map(x=>x.q[2]),[3,8,1]);assert.equal(getPriorities(data.questions,answers).filter(x=>x.q[2]===8).length,1);
assert.equal(getPriorities(data.questions,Array(9).fill(1)).length,0);
assert.equal(getMomentEntry('?semana=8&ferramenta=thought').back,'/semana-8?conteudos=1');assert.equal(getMomentEntry('?semana=9&origem=fechamento&ferramenta=quiz').back,'/semana-9?conteudos=1&fechamento=1');assert.equal(getMomentEntry('?semana=99&ferramenta=javascript:foo').tool,'home');assert.equal(getMomentEntry('?semana=99').back,'/fluxo-4d?section=inicio');
assert.match(hungerMessage(['physical','emotion','specific']),/Cuide da alimentação agora/);assert.match(hungerMessage(['emotion']),/Se estiver com fome.*coma/);assert.match(hungerMessage(['specific']),/não exclui fome/);
assert.equal(weekLink(0,'atividade'),'/fluxo-4d?section=home');assert.equal(weekAnchor(5,'<script>'),'');
const names=['sono-e-ritmo','intestino-variedade','estresse-regulacao','glicemia-energia','saciedade-fome-emocional','agua-bebidas-doces','musculo-movimento','gatilhos-habitos-autoperdao','imagem-corporal-redes-apoio','comer-fora-festas-imprevistos','persistencia-retomada','autonomia-identidade'];
for(let n=1;n<=12;n++){assert.ok(WEEK_TOOLS[n]);const source=fs.readFileSync(path.join(root,'public',`semana-${n}-${names[n-1]}.html`),'utf8');const anchor=weekAnchor(n,'atividade');assert.ok(source.includes(`id="${anchor}"`)||source.includes(`id='${anchor}'`),`Âncora inexistente na semana ${n}: ${anchor}`);}
for(const [week,focus] of [[1,'sono'],[2,'intestino'],[3,'respiracao'],[5,'fome']]){const source=fs.readFileSync(`public/semana-${week}-${names[week-1]}.html`,'utf8');assert.ok(source.includes(`id="${weekAnchor(week,focus)}"`));}
const ui=fs.readFileSync('src/pages/MeuMomento.jsx','utf8');assert.ok(!/localStorage|sessionStorage|fetch\(/.test(ui));assert.match(ui,/pubmed.ncbi.nlm.nih.gov\/28989726/);assert.match(ui,/pubmed.ncbi.nlm.nih.gov\/42045803/);assert.match(ui,/rel="noopener noreferrer"/);
const release=JSON.parse(fs.readFileSync('public/release.json')).version;assert.ok(fs.readFileSync('public/sw.js','utf8').includes(release));assert.ok(fs.readFileSync('public/index.html','utf8').includes(release));
console.log('PASS: dados do protótipo, prioridades/deduplicação, respostas omitidas, fome e segurança, retorno interno, 12 âncoras diárias, 4 âncoras temáticas, privacidade do componente e release.');
