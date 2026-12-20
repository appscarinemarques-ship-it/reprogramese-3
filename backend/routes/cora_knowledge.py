"""Local lexical retrieval, bounded prompt budget; source text stays on the server."""
import json, re, unicodedata, math
from collections import Counter
from pathlib import Path
from urllib.parse import urlencode
from functools import lru_cache
from routes.cora_personality import MODULES
ROOT=Path(__file__).resolve().parents[1]/'data'
STOP=set('para como esta este isso uma umas uns dos das que com por não nao seu sua seus suas mais muito quando pelo pela você voce sobre hoje tenho quero pode posso minha meu meus minhas fazer gostaria qual quais onde ainda mesmo também tambem estou'.split())
def words(text):
    text=unicodedata.normalize('NFKD',str(text).lower())
    return [w for w in re.findall(r'[a-z0-9]+',''.join(c for c in text if not unicodedata.combining(c))) if len(w)>2 and w not in STOP]
@lru_cache(maxsize=1)
def index():
    data=json.loads((ROOT/'cora_knowledge.generated.json').read_text(encoding='utf8'))
    rows=data['chunks']; counts=[Counter(words(r['title']+' '+r['location']+' '+r['text'])) for r in rows]
    df=Counter(w for c in counts for w in c)
    return data,counts,df

def focus(message):
    query=set(words(message)); ranked=[]
    for key,(terms,rule) in MODULES.items():
        overlap=len(query.intersection(words(terms)))
        if overlap:ranked.append((overlap,key,rule))
    return sorted(ranked,key=lambda x:(-x[0],x[1]))[:3]

def retrieve(message,history=(),complete=False):
    noise={'livro','livros','capitulo','capitulos','ouvir','leitura','biblioteca','receita','receitas','ideia','ideias','sugestao','sugestoes','opcoes','entender','ajudar','gostaria','explicar'}
    query=Counter(w for w in words(message) if w not in noise); data,counts,df=index(); rows=data['chunks'];n=len(rows)
    # Only resolve references in genuinely short follow-ups, and do not include old context on opt-out.
    if len(query)<2:
        for h in reversed(list(history)[-4:]):
            if h.role=='user':
                for w in words(h.content[:700]):query[w]+=.35
                break
    def score(c,i):
        r=rows[i]; title=set(words(r.get('chapter','')+' '+r['title']));
        return sum((min(2,c[w])+ (2 if w in title else 0))*min(2,q)*math.log(1+n/(1+df[w])) for w,q in query.items() if w in c)
    candidates=sorted(((score(c,i),i) for i,c in enumerate(counts) if rows[i]['release']!='end_of_program' or complete),reverse=True)
    selected=[];per=Counter();seen=set()
    for s,i in candidates:
        if s<4.5:break
        r=rows[i]; key=(r['book'],r['location'])
        if key in seen or per[r['book']]>=2:continue
        selected.append(r);seen.add(key);per[r['book']]+=1
        if len(selected)>=4:break
    return selected

def editorial_link(rows,complete=False,message=""):
    # Only actual chapter starts from locally available media. The library revalidates entitlement.
    for r in rows:
        if not r.get('track'):continue
        for c in index()[0]['chapters']:
            if all(c[k]==r[k] for k in ('book','track','start')) and c['media_present'] and (complete or c['release']!='end_of_program'):
                return {'label':c['title']+' · '+c['chapter'],'destination':'/biblioteca?'+urlencode({'livro':c['book'],'faixa':c['track'],'inicio':c['start']})}
    q=set(words(message))
    ranked=[]
    for c in index()[0]['chapters']:
        if not c['media_present'] or (c['release']=='end_of_program' and not complete):continue
        overlap=q.intersection(words(c['chapter']))
        if overlap:ranked.append((len(overlap),c))
    ranked.sort(key=lambda x:x[0],reverse=True)
    if ranked and ranked[0][0]>=2:
        c=ranked[0][1];return {'label':c['title']+' · '+c['chapter'],'destination':'/biblioteca?'+urlencode({'livro':c['book'],'faixa':c['track'],'inicio':c['start']})}
    return None

ACTIONS={'mapa de gatilhos':('Meu mapa de gatilhos','/meu-momento?ferramenta=map'),'onda da vontade':('A onda da vontade','/meu-momento?ferramenta=wave'),'comer com atencao':('Comer com atenção','/meu-momento?ferramenta=attention'),'estrategias de retomada':('Minhas estratégias de retomada','/meu-momento?ferramenta=cards'),'ambiente a meu favor':('Ambiente a meu favor','/meu-momento?ferramenta=environment'),'plano de continuidade':('Meu plano de continuidade','/meu-momento?ferramenta=continuity'),'outra perspectiva':('Um pensamento, outra perspectiva','/meu-momento?ferramenta=reflection'),'biblioteca':('Explorar biblioteca','/biblioteca'),'progresso':('Ver meu progresso','/progresso'),'movimento':('Meu Ritmo','/meu-ritmo'),'momento':('Meu Momento','/meu-momento'),'jejum':('Jejum Inteligente','/jejum-inteligente'),'nutriscan':('Abrir NutriScan','/fluxo-4d?section=nutriscan'),'jornada':('Voltar à minha jornada','/fluxo-4d?section=home'),'receitas':('Explorar receitas','/fluxo-4d?section=alimentacao-funcional'),'planejamento':('Meu planejamento','/nutricao?tab=planejador'),'lista compras':('Abrir lista de compras','shopping-list'),'glp1':('Área de acompanhamento','/fluxo-4d?section=glp1')}
def explicit_action(message):
    normalized=' '.join(words(message))
    # Strict explicit commands only; never interpret a medical question as navigation.
    match=re.fullmatch(r'(?:abrir|mostrar|acessar|ver|ir) (.+)',normalized)
    if not match:return None
    key=match.group(1).replace('lista de compras','lista compras')
    if key.startswith(('meu mapa de','meu plano de','minhas estrategias','a onda')):key=re.sub(r'^(?:meu |minhas |a )','',key)
    if key=='lista compras':key='lista compras'
    if key=='meu progresso':key='progresso'
    if key in ('meu movimento','ritmo','meu ritmo'):key='movimento'
    if key=='meu momento':key='momento'
    if key=='jejum inteligente':key='jejum'
    if key=='meu planejamento':key='planejamento'
    if key=='minha jornada':key='jornada'
    aliases={' '.join(words(name)):name for name in ACTIONS}
    aliases.update({' '.join(words(label)):name for name,(label,_) in ACTIONS.items()})
    key=aliases.get(key,key)
    if key in ACTIONS:
        label,destination=ACTIONS[key];return {'label':label,'destination':destination}
    return None


@lru_cache(maxsize=1)
def recipe_index():
    return json.loads((ROOT/'cora_recipes.generated.json').read_text(encoding='utf8'))

def relevant_recipes(message,week=None):
    """Only explicit culinary requests, not symptom/clinical advice. Bounded and deterministic."""
    q=set(words(message)); text=' '.join(words(message))
    if not re.search(r'\b(receitas?|refeicoes?|cozinhar|almoco|jantar|lanche|cafe manha|comer hoje)\b',text):return []
    if re.search(r'\b(alergia|alergico|alergica|diabetes|renal|intolerancia|celiaca|celiaco|sem|evitar|restricao|vomito|vomitos|compulsao|jejum|calorias|medicamento|glp1|caneta|hipoglicemia)\b',text):return []
    # "sem" is filtered as a word above; explicit exclusions need separate evaluation.
    if re.search(r'\b(?:sem|não posso|nao posso|não como|nao como|sou alérgic[oa])\b',message,re.I):return []
    if not re.search(r'\b(?:ideias?|sugerir|sugira|sugestao|sugestoes|receitas?|opcoes|escolher|cozinhar|comer hoje|almoco|jantar|lanche)\b',text):return []
    fast=bool(q&{'rapido','rapida','rapidos','rapidas','minutos','pratica','pratico','pressa'})
    meal=None
    if 'lanche' in q:meal={'lanches','cafe manha'}
    elif 'jantar' in q or 'almoco' in q:meal={'refeicoes','saladas','sopas','marmitas inteligentes'}
    elif 'manha' in q:meal={'cafe manha','lanches'}
    generic=set('receita receitas refeicao refeicoes ideia ideias opcoes sugestao sugestoes rapido rapida rapidos rapidas pratica pratico minutos cozinhar comer almoco jantar lanche cafe manha comida proteina'.split())
    terms=q-generic
    scored=[]
    for r in recipe_index():
        if week and week not in r['weeks']:continue
        categories={' '.join(words(c)) for c in r['categories']}
        if meal and not (meal&categories):continue
        if meal and ('jantar' in q or 'almoco' in q) and (categories & {'bebidas','sobremesas','doces','cha'} or set(words(r['name'])) & {'mingau','smoothie','shake','cafe','vitamina','cookie','brigadeiro'}):continue
        if fast and (not r['minutes'] or r['minutes']>20):continue
        if any('detox' in c for c in categories) or 'detox' in words(r['name']):continue
        name=set(words(r['name']));ingredients=set(words(' '.join(r['ingredients'])))
        score=3*len(terms&name)+len(terms&ingredients)+ (1 if fast else 0)
        if terms and not (terms&name or terms&ingredients) and not fast and not meal:continue
        scored.append((score,r))
    scored.sort(key=lambda t:(-t[0],t[1]['minutes'] or 999,t[1]['id']))
    selected=[];seen=set()
    for _,r in scored:
        signature=' '.join(words(r['name'])[:3])
        if signature in seen:continue
        seen.add(signature);selected.append(r)
        if len(selected)==3:break
    return selected
