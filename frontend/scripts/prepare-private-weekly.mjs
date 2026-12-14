// Run after CRA build. Fail if assets are missing; never deploy frontend/public.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const build=path.join(root,'build');
const target=path.resolve(root,'../backend/data/private_weekly');
const rx=/^semana-(?:[1-9]|1[0-2])-[a-z0-9-]+\.(?:html|js|css)$/;
const files=fs.readdirSync(path.join(root,'public')).filter(f=>rx.test(f)).sort();
if(files.filter(f=>f.endsWith('.html')).length!==12 || files.filter(f=>f.endsWith('.js')).length!==13 || files.filter(f=>f.endsWith('.css')).length!==12) throw Error('Inventário semanal incompleto');
// Validate every original before mutating the build.
for(const f of files){if(!fs.readFileSync(path.join(build,f)).equals(fs.readFileSync(path.join(root,'public',f)))) throw Error('Conteúdo semanal divergente: '+f);}
fs.mkdirSync(target,{recursive:true});
for(const f of files) fs.copyFileSync(path.join(build,f),path.join(target,f));
for(const f of fs.readdirSync(target)) if(rx.test(f) && !files.includes(f)) fs.unlinkSync(path.join(target,f));
for(const f of files) fs.unlinkSync(path.join(build,f));
if(fs.readdirSync(build).some(f=>rx.test(f))) throw Error('Conteúdo exclusivo ainda público');
console.log(`PASS: ${files.length} arquivos exclusivos transferidos para backend/data/private_weekly`);
