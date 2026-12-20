import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=n=>readFileSync(new URL('../src/'+n,import.meta.url),'utf8');
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const {homeMentorEnabled,setHomeMentorEnabled,mentorPaused,pauseMentor,clearMentorPause,homeMentorCard,HOME_CONSENT,MENTOR_PAUSE}=await import(url(src('utils/coraPresentation.js')));
const {mentorReply}=await import(url(src('utils/coraMentor.js')));
const t=new Date(2026,11,13,12),n=t.getTime(),day=86400000;
let owner='A';const saved=new Map(),active=()=>owner;
const storage={getItem:k=>saved.get(owner+':'+k)??null,setItem:(k,v)=>saved.set(owner+':'+k,v),removeItem:k=>saved.delete(owner+':'+k)};
let calls=0;globalThis.fetch=()=>{calls++;throw Error('No model calls allowed');};
assert(!homeMentorEnabled('A',storage,active));assert(!setHomeMentorEnabled('B',true,storage,active));assert(!setHomeMentorEnabled('guest',true,storage,active));
assert(setHomeMentorEnabled('A',true,storage,active));assert(homeMentorEnabled('A',storage,active));assert(!mentorPaused('A',storage,active,n));
const secret={kind:'stress',text:'3 days SECRET 5/5',actions:[]};
assert(!homeMentorCard({mentor:secret}).personalized);assert(!homeMentorCard({enabled:true,paused:true,mentor:secret}).personalized);
for(const kind of ['stress','emotionalUrge','restartDifficulty','energy_progress','consistency','maintenance','waiting','task','phase','review','complete_history']){
 const mentor={...secret,kind};const card=homeMentorCard({enabled:true,mentor,now:t});assert(card.personalized);assert(!JSON.stringify(card).includes('SECRET'));assert(!JSON.stringify(card).includes('5/5'));assert.equal(card.text,homeMentorCard({enabled:true,mentor,now:new Date(2026,11,14,12)}).text);
}
assert(!homeMentorCard({enabled:true,mentor:{kind:'return'}}).personalized);assert(!homeMentorCard({enabled:true,mentor:{kind:'generic'}}).personalized);
assert(pauseMentor('A',storage,active,n));assert(mentorPaused('A',storage,active,n));assert(mentorPaused('A',storage,active,n+7*day-1));assert(!mentorPaused('A',storage,active,n+7*day));
owner='B';assert(!homeMentorEnabled('A',storage,active));assert(!homeMentorEnabled('B',storage,active));assert(!mentorPaused('B',storage,active,n));assert(!clearMentorPause('A',storage,active));owner='A';assert(clearMentorPause('A',storage,active));assert(!saved.has('A:'+MENTOR_PAUSE));assert(setHomeMentorEnabled('A',false,storage,active));assert(!saved.has('A:'+HOME_CONSENT));
assert(!setHomeMentorEnabled('A',true,{setItem(){throw Error('quota');}},active));assert(!pauseMentor('A',{setItem(){throw Error('quota');}},active,n));assert(mentorPaused('A',{getItem(){throw Error('quota');}},active,n));
assert.equal(mentorReply('help',t).text,mentorReply('help',new Date(2026,11,14,12)).text);assert.equal(calls,0);
const panel=src('components/CoraMentorPanel.jsx'),home=src('components/CoraHomeCard.jsx'),snapshot=src('utils/coraLocalSnapshot.js'),chat=src('components/CoraChat.jsx'),css=src('components/CoraMentorPanel.css');
assert(!/\bfetch\s*\(|\/api\//.test(home+panel+snapshot));assert(home.includes('mentorAuthorized(owner)&&mentorPreference(owner,accountStorage,activeOwner)&&homeMentorEnabled(owner,accountStorage,activeOwner)'));assert(home.includes('enabled&&!paused?localMentorSnapshot'));assert(panel.includes('setHomeMentorEnabled(owner,false'));assert(panel.includes('clearMentorPause'));assert(panel.includes('MENTOR_CHANGED'));assert(chat.includes('d.showModal()'));assert(chat.includes('onCancel'));assert(chat.includes('opener.current?.isConnected'));assert(!chat.includes("mode !== 'ai'"));assert(chat.includes("if(!allowAI)"));assert(chat.includes('Compartilhar uma reflexão'));assert(css.includes('88dvh'));assert(css.includes('prefers-reduced-motion'));assert(!css.includes('#7c3fb0'));assert(home.includes("onClick={onOpenCora}"));
console.log('PASS: explicit home opt-in, account isolation, privacy-safe copy, stable context-based copy, suppression of duplicate return, seven-day pause and early resume, storage failures, zero network calls, modal and route wiring (static).');
