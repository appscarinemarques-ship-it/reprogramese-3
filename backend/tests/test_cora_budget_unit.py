"""Deterministic offline comparison; no provider, no actual token or price claims."""
import json, os, sys, logging
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
from io import StringIO
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from routes.cora_budget import history_for_message, compact_json, compact_knowledge
from routes.cora_knowledge import explicit_action, retrieve, focus, relevant_recipes, editorial_link
from routes.ai_usage import log_ai_payload
from routes.cora_personality import SYSTEM_PROMPT
from routes.cora_context import Context, model_context

def legacy(history):
    chosen=[]; budget=11500
    for item in reversed(history[-16:]):
        content=item.content[:2400]
        if len(content)>budget:break
        budget-=len(content);chosen.insert(0,(item.role,content))
    return chosen

history=[SimpleNamespace(role='user' if i%2==0 else 'assistant',content=(f'Turno {i}: reflexão de teste sobre a rotina. '*25)[:1000]) for i in range(16)]
for text in ['Sim.','Isso não funcionou.','Tenho muita dor e quero saber como posso organizar uma caminhada amanhã no bairro.','Quero entender melhor o que você disse anteriormente sobre aquela escolha durante o fim de semana.']:
    assert history_for_message(text,history)==legacy(history)
standalone='Gostaria de organizar uma rotina semanal de refeições práticas utilizando ingredientes baratos encontrados no mercado local.'
assert len(history_for_message(standalone,history))<len(legacy(history))
assert history_for_message(standalone,history)[-1]==legacy(history)[-1]
assert history_for_message(standalone,[])==[]
assert explicit_action('Abrir meu ritmo')['destination']=='/meu-ritmo'
assert explicit_action('Abrir meu movimento')['destination']=='/meu-ritmo'
assert model_context(Context(page_context='meu-ritmo'))=={'page':'home'}
assert model_context(Context(page_context='meu-ritmo',health={'steps':12345}))=={'page':'home'}
# Compare the exact variable portions that changed, with original fixed prompt retained in denominator.
scenarios=json.loads((Path(__file__).resolve().parents[2]/'controle-entrega/cora-2.0/cenarios.json').read_text())
old_total=new_total=0; shorter=0; history_reduced=0
for scenario in scenarios:
    text=scenario['mensagem']; rows=retrieve(text,history); modules=focus(text); recipes=relevant_recipes(text,1); link=editorial_link(rows,message=text)
    editorial=[{'obra':r['title'],'local':r['location'],'trecho':r['text']} for r in rows]
    notes={'rotina':'Nota de teste','preferencias':'','dificuldades':'','funciona':'','objetivos':''}
    original={'diretriz_editorial_adicional_subordinada_a_seguranca':'','orientacoes_especializadas':[m[2] for m in modules],'fontes_editoriais':editorial,'memoria_autorizada':notes,'leitura_disponivel':link['label'] if link else None,'receitas_reais':[{'id':r['id'],'nome':r['name'],'tempo_min':r['minutes'],'ingredientes':r['ingredients']} for r in recipes]}
    compact=compact_knowledge(guidance='',modules=modules,editorial=editorial,notes=notes,candidate_link=link,recipes=recipes)
    expected={k:v for k,v in original.items() if v};expected['memoria_autorizada']={'rotina':'Nota de teste'}
    assert json.loads(compact)==expected
    old_h=legacy(history);new_h=history_for_message(text,history)
    old=len(SYSTEM_PROMPT)+len(text)+len(json.dumps(old_h,ensure_ascii=False))+len(json.dumps(original,ensure_ascii=False))
    new=len(SYSTEM_PROMPT)+len(text)+len(compact_json(new_h))+len(compact)
    assert new<=old
    old_total+=old;new_total+=new;shorter+=new<old;history_reduced+=new_h!=old_h
stream=StringIO(); logger=logging.getLogger('rp.ai.payload');handler=logging.StreamHandler(stream);logger.addHandler(handler);logger.setLevel(logging.INFO)
with patch.dict(os.environ,{'RP_AI_PAYLOAD_METRICS':'false'}):log_ai_payload('cora','test','model',input_chars=123)
assert not stream.getvalue()
with patch.dict(os.environ,{'RP_AI_PAYLOAD_METRICS':'true'}):log_ai_payload('cora','test','model',input_chars=123)
assert 'input_chars=123' in stream.getvalue();logger.removeHandler(handler)
print(f'PASS: {len(scenarios)} scenarios, {shorter} smaller, {history_reduced} reduced history, {old_total} -> {new_total} chars ({100*(old_total-new_total)/old_total:.2f}% reduction); synthetic long history; no provider calls. Preserved sources, nonempty memory, sensitive follow-ups, old/new routes, metric opt-in.')
