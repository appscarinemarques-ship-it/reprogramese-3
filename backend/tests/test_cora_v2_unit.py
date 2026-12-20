"""Local tests. Mock provider tests live in test_cora_context_unit.py; this is not a clinical audit."""
import sys, json, asyncio, os
from pathlib import Path
from types import SimpleNamespace, ModuleType
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from routes.cora_knowledge import index, retrieve, focus, recipe_index, relevant_recipes, explicit_action, editorial_link
from routes.cora_personality import MODULES,SYSTEM_PROMPT
assert len(MODULES)==13
assert 'Consciência, Orientação, Reconexão, Autonomia' in SYSTEM_PROMPT
assert len(index()[0]['sources'])==9 and len(index()[0]['chapters'])==149
assert len(recipe_index())==593
assert all(s['indexed_chunks']>0 for s in index()[0]['sources'])
for text,expected in [('sono e dormir','sono'),('minha fome emocional','emocional'),('intestino microbiota','intestinal'),('dose caneta GLP-1','glp1'),('movimento músculo','movimento')]:assert expected in [r[1] for r in focus(text)], text
for text in ['fome emocional','sono e ritmo','músculo e força','medo de recuperar o peso']:
    result=retrieve(text); assert result and len(result)<=4; assert result==retrieve(text);assert all(r['release']!='end_of_program' for r in result)
assert any(r['book']=='reprograme-se' for r in retrieve('ReprogrAme-se método 4R'))
assert explicit_action('Abrir lista de compras')['destination']=='shopping-list'
assert explicit_action('Abrir meu planejamento')['destination']=='/nutricao?tab=planejador'
assert explicit_action('Abrir biblioteca')['destination']=='/biblioteca'
assert explicit_action('Qual dose devo usar?') is None
rs=relevant_recipes('Sugira receitas rápidas de jantar',1);assert 0<len(rs)<=3 and all(1 in r['weeks'] and r['minutes']<=20 for r in rs)
assert not relevant_recipes('Receita sem leite',1)
assert not relevant_recipes('Receita para diabetes',1)
assert all('frango' in r['name'].lower() or any('frango' in i.lower() for i in r['ingredients']) for r in relevant_recipes('Quero receita de frango'))
for text in ['ouvir capítulo sobre sono','capítulo sobre fome emocional','livro músculos movimento']:
    result=retrieve(text);link=editorial_link(result,message=text)
    if link:assert link['destination'].startswith('/biblioteca?livro=')
# Validate local identity/shortcuts reserve no model quota and do not need a provider key.
auth=ModuleType('routes.authz');auth.authenticated_user_id=lambda request:request.owner
with patch.dict(sys.modules,{'routes.authz':auth}):from routes import cora
async def main():
    req=SimpleNamespace(owner='A',app=SimpleNamespace(state=SimpleNamespace(db=None)))
    async def fail(*args):raise AssertionError('unexpected AI reservation')
    with patch.object(cora,'reserve_ai_call',fail),patch.dict(os.environ,{'EMERGENT_LLM_KEY':''}):
        for message in ['Quem é você?','Abrir biblioteca','Abrir lista de compras','Abrir Meu Ritmo','Abrir Meu Movimento','Quais são as fases do método 4R?','Quanto tempo dura o método 4R?']:
            r=await cora.chat(cora.ChatRequest(user_id='A',message=message),req);assert not r['used_ai']
        try:await cora.chat(cora.ChatRequest(user_id='B',message='Abrir biblioteca'),req)
        except Exception as e:assert e.status_code==403
        else:raise AssertionError('foreign account accepted')
asyncio.run(main())
print('PASS: 9 works, 149 chapters, 593 recipes, 13 modules, deterministic retrieval, release filtering, dietary restriction refusal for automatic recipe suggestions, real destinations, zero-AI shortcuts, ownership.')
