import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
// Teste de lógica do service worker, sem browser ou rede reais.
const handlers={}, storage=new Map();let calls=0,offline=false,mime='image/webp';
const mockResponse=()=>({ok:true,type:'basic',headers:new Headers({'content-type':mime}),clone(){return this;}});
const cache={async match(req){return storage.get(req.url)},async put(req,res){storage.set(req.url,res)}};
const env={URL,Response,Headers,console,self:{location:{origin:'https://test.invalid'},addEventListener:(k,fn)=>handlers[k]=fn},caches:{open:async()=>cache},fetch:async()=>{calls++;if(offline)throw Error('offline');return mockResponse();}};
vm.runInNewContext(fs.readFileSync('public/sw.js','utf8'),env);
async function request(path,origin='https://test.invalid',method='GET'){let result;const waits=[];handlers.fetch({request:{url:origin+path,method,mode:'cors'},respondWith:p=>{result=p},waitUntil:p=>waits.push(p)});const response=await result;await Promise.all(waits);return response;}
for(const dir of ['receitas-v18','receitas-low-carb','receitas-fase4','images/receitas-importadas','images/receitas/whey']){
 const path='/'+dir+'/foto.webp';const before=calls;assert((await request(path)).ok);assert((await request(path)).ok);assert.equal(calls,before+1);offline=true;assert((await request(path)).ok);offline=false;
}
mime='text/html';await request('/receitas-v18/missing.webp');assert(!storage.has('https://test.invalid/receitas-v18/missing.webp'));mime='image/webp';
await request('/api/private/receitas/foto.webp');assert(!storage.has('https://test.invalid/api/private/receitas/foto.webp'));
assert.equal(await request('/receitas-v18/foto.webp','https://other.invalid'),undefined);assert.equal(await request('/receitas-v18/foto.webp','https://test.invalid','POST'),undefined);
assert.equal(await request('/receitas-v18/page.pdf'),undefined);
const app=fs.readFileSync('src/App.js','utf8');for(const name of ['AdminPage','CoraAdminPage','GLP1ScanSeguro'])assert(app.includes(`const ${name} = lazy(() => import('@/pages/${name}'))`));
assert(app.includes('<Suspense fallback={<PageLoading />}>'));assert(!fs.readFileSync('src/components/BetaFeedback.jsx','utf8').includes("from '@/pages/AdminPage'"));
const version=JSON.parse(fs.readFileSync('public/release.json')).version;assert(fs.readFileSync('public/index.html','utf8').includes(`content="${version}"`));assert(fs.readFileSync('public/sw.js','utf8').includes(`const RELEASE = '${version}'`));
// Sincronização: 20 solicitações simultâneas para uma conta compartilham um único GET.
const data=new Map();globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k),get length(){return data.size},key:i=>[...data.keys()][i]};
Object.defineProperty(globalThis,'navigator',{value:{onLine:true},configurable:true});const events={};let tick;globalThis.window={dispatchEvent(){},setInterval(fn){tick=fn;return 1},clearInterval(){},addEventListener(k,fn){events[k]=fn},removeEventListener(){}};globalThis.document={addEventListener(){},removeEventListener(){}};
let gets=0,puts=0,resolvePut;const pending=[];globalThis.fetch=async(_url,opts)=>{if(opts.method==='GET'){gets++;return new Promise(resolve=>pending.push(()=>resolve({ok:true,json:async()=>({items:[]})})));}puts++;return new Promise(resolve=>{resolvePut=()=>resolve({ok:true,json:async()=>({})})});};
const {pullAccountState,startAccountSync,stopAccountSync}=await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync('src/utils/accountSync.js')).toString('base64'));
const twenty=Array.from({length:20},()=>pullAccountState('A','tokenA'));const another=pullAccountState('B','tokenB');assert.equal(gets,2);pending.splice(0).forEach(f=>f());await Promise.all([...twenty,another]);
const again=pullAccountState('A','tokenA');assert.equal(gets,3);pending.splice(0).forEach(f=>f());await again;
const key='rp:v2:A:ponto_de_partida_v1';data.set('menopausa_user_id','A');data.set(key,'1');startAccountSync('A','tokenA');assert.equal(puts,1);for(let i=0;i<20;i++)tick();assert.equal(puts,1);data.set(key,'2');resolvePut();await new Promise(r=>setTimeout(r,0));tick();assert.equal(puts,2);resolvePut();await new Promise(r=>setTimeout(r,0));tick();assert.equal(puts,2);stopAccountSync();
console.log('PASS: cache público por versão, 5 diretórios, offline simulado, sem cache API/HTML, lazy routes, sincronização concorrente 20→1 GET e 21→1 PUT; nova edição preservada.');
