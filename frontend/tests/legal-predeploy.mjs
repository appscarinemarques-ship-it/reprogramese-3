import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8');
const auth=read('src/pages/AuthScreens.jsx');assert(auth.includes("useLegalDocuments(mode === 'registo')"));assert(auth.includes('type="checkbox" required'));assert(auth.includes('acceptedId === legal.documents.document_id'));assert(auth.includes('!legal.ready'));assert(!auth.includes('Ao continuar, concorda'));
const ctx=read('src/context/AuthContext.jsx');assert(ctx.includes('legal_document_id:legalDocumentId||null'));assert(ctx.includes('legal_accepted:legalAccepted'));
const app=read('src/App.js');assert(app.indexOf("if (location.pathname === '/documentos-legais')")<app.indexOf('if (user.subscription?.required && !user.subscription.active)'));
const page=read('src/pages/LegalDocumentsPage.jsx');assert(page.includes('legal.acceptance.accepted_at'));assert(page.includes('legalRequest(\'legal-acceptance\',user.token'));assert(page.includes('não substitui as autorizações específicas'));
const links=read('src/components/LegalDocuments.jsx');assert(links.includes('rel="noopener noreferrer"'));assert(links.includes("cache:'no-store'"));
console.log('PASS: explicit versioned legal acceptance, public legal route, authenticated consultation, no implicit acceptance (source contracts only).');
