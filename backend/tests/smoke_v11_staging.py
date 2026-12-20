"""Smoke determinístico V11 em staging (contas fictícias, sem IA paga, sem pagamento).
Uso: python tests/smoke_v11_staging.py  (backend em localhost:8001, RP_FREEMIUM_STAGING=true)"""
import json, sys, httpx

B = 'http://localhost:8001/api'
PW = 'Teste@Staging2026'
ACC = {'premium': 'stg.teste.a', 'premium_b': 'stg.teste.b', 'vencida': 'stg.teste.expirada',
       'essencial': 'stg.teste.semplano', 'promo': 'stg.teste.promo', 'admin': 'stg.admin'}
out = []

def rec(cid, ok, ev):
    out.append((cid, 'APROVADO' if ok else 'REPROVADO', ev)); print(('OK ' if ok else 'XX ') + cid, '|', ev)

def login(name):
    c = httpx.Client(base_url=B, timeout=20)
    r = c.post('/auth/login', json={'email': ACC[name] + '@example.com', 'senha': PW}); r.raise_for_status()
    d = r.json(); tok = d.get('access_token') or d.get('token'); uid = d.get('user_id') or d.get('user', {}).get('user_id')
    c.headers['Authorization'] = 'Bearer ' + tok
    return c, uid

S = {k: login(k) for k in ACC}
anon = httpx.Client(base_url=B, timeout=20)

# Tier
for k in ACC:
    c, _ = S[k]; r = c.get('/freemium/me')
    print('tier', k, r.status_code, json.dumps(r.json(), ensure_ascii=False)[:160])

# Planos / preço / checkout
r = anon.get('/commercial/plans'); print('plans', r.status_code, r.text[:300])
c, _ = S['essencial']; r = c.post('/commercial/checkout', json={'plan': 'annual'})
rec('checkout-desligado', r.status_code >= 400, f'POST /commercial/checkout essencial -> {r.status_code}')

# Semanas (conteúdo privado, cookie de sessão)
def weekly(name, f):
    c, _ = S[name]
    s = c.post('/content/session'); ck = s.cookies.get('__Host-rp_weekly')
    if s.status_code != 200 or not ck: return f'session {s.status_code}'
    r = httpx.get(B + '/content/weekly/' + f, cookies={'__Host-rp_weekly': ck}, timeout=20)
    return r.status_code, r.headers.get('content-security-policy', ''), r.headers.get('x-frame-options')
import os, glob
files = sorted(os.path.basename(p) for p in glob.glob(os.path.join(os.path.dirname(__file__), '..', 'data', 'private_weekly', 'semana-*.html')))
w1 = next(f for f in files if f.startswith('semana-1-')); w12 = next(f for f in files if f.startswith('semana-12-'))
res = {k: (weekly(k, w1), weekly(k, w12)) for k in ('premium', 'essencial', 'vencida', 'promo')}
print('weekly', res)
ok = res['premium'][0][0] == 200 and res['premium'][1][0] == 200 and res['promo'][1][0] == 200 \
     and res['essencial'][0][0] == 200 and res['essencial'][1][0] == 403 and res['vencida'][1][0] == 403 and res['vencida'][0][0] == 200
rec('T1-semanas', ok, f"premium s1/s12={res['premium'][0][0]}/{res['premium'][1][0]}; essencial={res['essencial'][0][0]}/{res['essencial'][1][0]}; vencida={res['vencida'][0][0]}/{res['vencida'][1][0]}; promo s12={res['promo'][1][0]}")
r = anon.get('/content/weekly/' + w1); rec('T1-url-direta-anonima', r.status_code in (401, 403), f'GET weekly sem cookie -> {r.status_code}')
rec('T4-preview-frame', "frame-ancestors" in (res['premium'][0][1] or '') and not res['premium'][0][2], f"CSP={res['premium'][0][1]} XFO={res['premium'][0][2]}")

# Comunidade
def comm(name):
    c, _ = S[name]; st = c.get('/community/status').json(); inv = c.post('/community/invite', json={'accept_rules': True, 'accept_privacy': True})
    return st.get('available'), inv.status_code, ('chat.whatsapp.com' in inv.text)
cm = {k: comm(k) for k in ('premium', 'essencial', 'vencida', 'promo')}
print('community', cm)
ok = cm['premium'][1] == 200 and cm['premium'][2] and all(cm[k][1] == 403 and not cm[k][2] and not cm[k][0] for k in ('essencial', 'vencida'))
rec('T2-comunidade', ok, f'premium invite={cm["premium"][1]}; essencial={cm["essencial"][1]}; vencida={cm["vencida"][1]}; anon={anon.post("/community/invite", json={"accept_rules": True, "accept_privacy": True}).status_code}')

# Receitas
def cat(name):
    c, _ = S[name]; r = c.get('/nutrition/catalog'); d = r.json() if r.status_code == 200 else {}
    return r.status_code, len(d.get('recipes', [])), len(d.get('plans', {}))
rc = {k: cat(k) for k in ('premium', 'essencial')}
rec('F05-receitas', rc['premium'][1] == 593 and rc['essencial'][1] == 50 and anon.get('/nutrition/catalog').status_code in (401, 403),
    f'premium={rc["premium"]} essencial={rc["essencial"]} (status, receitas, planos)')

# IA: teto global 0 bloqueia antes do provedor
for name in ('premium', 'essencial'):
    c, uid = S[name]
    r = c.post('/cora/chat', json={'user_id': uid, 'message': 'Oi', 'context': {}})
    print('cora', name, r.status_code, r.text[:140])
    fx = c.get('/cora/free-experiences'); print('free-exp', name, fx.status_code, fx.text[:160])

# Sync: isolamento entre contas
ca, ua = S['premium']; cb, ub = S['premium_b']
k_other = f'reprograme:nutricao-guiada:v1:{ub}:semana-1'
r = ca.put('/sync/state', json={'items': [{'key': k_other, 'value': '{"x":1}', 't': 1}]})
got = cb.get('/sync/state').json().get('items', [])
leak = any(i['key'] == k_other and i.get('value') == '{"x":1}' for i in got)
rec('T3-sync-isolamento', not leak, f'PUT chave de outra conta -> {r.status_code}; vazou={leak}')

# Admin
c, _ = S['admin']; r1 = c.get('/admin/dashboard'); r2 = S['premium'][0].get('/admin/dashboard'); r3 = anon.get('/admin/dashboard')
rec('F18-admin', r1.status_code == 200 and r2.status_code == 403 and r3.status_code in (401, 403), f'admin={r1.status_code} nao-admin={r2.status_code} anon={r3.status_code}')
print('admin-dashboard', r1.text[:400])

# Biblioteca
for name in ('premium', 'essencial'):
    c, _ = S[name]; r = c.get('/biblioteca/acesso'); print('biblio', name, r.status_code, r.text[:200])

json.dump(out, open('/tmp/smoke_v11.json', 'w'), ensure_ascii=False)
sys.exit(0 if all(s == 'APROVADO' for _, s, _ in out) else 1)
