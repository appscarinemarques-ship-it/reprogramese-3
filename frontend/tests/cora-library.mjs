import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const {withLibrarySuggestion,resolveChapter}=await import('data:text/javascript;base64,'+Buffer.from(readFileSync(new URL('../src/utils/coraLibrary.js',import.meta.url))).toString('base64'));
const books=read('../src/pages/bibliotecaCatalog.json');
const audiobooks={};for(const b of books){try{audiobooks[b.id]=read('../../backend/data/audiobooks/'+b.id+'/manifest.json');}catch{}}
let calls=0;globalThis.fetch=()=>{calls++;throw Error('network');};
for(const kind of ['stress','emotionalUrge','restartDifficulty','movement_consistency','maintenance','sono','fome','movimento','refeicoes','constancia']){
 const focus=['sono','fome','movimento','refeicoes','constancia'].includes(kind);
 const mentor={kind:focus?'focus':kind,actions:[{id:'help'},{id:'later'}]};
 const result=withLibrarySuggestion(mentor,{model:{complete:kind==='maintenance'},startingPoint:{prioridade:kind}});
 const a=result.actions.find(a=>a.id==='chapter');assert.ok(a,kind);
 const search=a.destination.split('?')[1];const access={enabled:true,journey_complete:true,audiobooks};
 assert.ok(resolveChapter(search,books,access),kind);assert.equal(resolveChapter(search,books,{...access,enabled:false}),null);
 if(kind==='maintenance')assert.equal(resolveChapter(search,books,{...access,journey_complete:false}),null);
 assert.equal(resolveChapter(search.replace(/inicio=[^&]+/,'inicio=999999'),books,access),null);
}
assert.equal(withLibrarySuggestion({kind:'generic',actions:[]},{model:{}}).actions.length,0);
assert.equal(withLibrarySuggestion({kind:'maintenance',actions:[]},{model:{complete:false}}).actions.length,0);
assert.equal(calls,0);console.log('PASS: 10 editorial mappings, authorized catalog, invalid offsets, locked content, generic consent path, zero network');
