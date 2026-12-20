"""Run from the app repository root after copying frontend/ and backend/ from the package.
Only modifies App.js, Home.jsx and optionally AdminPage.jsx using exact anchors; aborts on conflicts.
"""
from pathlib import Path
import re
root=Path.cwd(); app=root/'frontend/src/App.js'; home=root/'frontend/src/pages/Home.jsx'; admin=root/'frontend/src/pages/AdminPage.jsx'
changes={}
s=app.read_text()
if "import CoraChat from '@/components/CoraChat';" not in s:
    anchor="import ShoppingList from '@/components/ShoppingList';"
    if s.count(anchor)!=1:raise SystemExit('Conflito App.js: localizar import ShoppingList manualmente.')
    s=s.replace(anchor,anchor+"\nimport CoraChat from '@/components/CoraChat';\nimport CoraAdminPage from '@/pages/CoraAdminPage';")
if "import CoraAdminPage from" not in s:s="import CoraAdminPage from '@/pages/CoraAdminPage';\n"+s
if "location.pathname === '/admin/cora'" not in s:
    anchor="  const configStatus = user.config;"
    if s.count(anchor)!=1:raise SystemExit('Conflito App.js: inserir rota /admin/cora após verificação de assinatura e autenticação.')
    s=s.replace(anchor,"  if (location.pathname === '/admin/cora') return <CoraAdminPage key={user.user_id}/>;\n"+anchor)
if '<CoraChat ' not in s:
    anchor='        </Routes>\n        </GlobalNavigation>'
    if s.count(anchor)!=1:raise SystemExit('Conflito App.js: montar CoraChat depois das Routes privadas.')
    s=s.replace(anchor,"        </Routes>\n        <CoraChat key={user.user_id} contextPage={location.pathname.startsWith('/nutricao')?'receitas':location.pathname==='/biblioteca'?'biblioteca':location.pathname.startsWith('/semana-')?'jornada':new URLSearchParams(location.search).get('section')||'home'} userData={{user_id:user.user_id}} />\n        </GlobalNavigation>")
changes[app]=s
s=home.read_text();s=re.sub(r"^import CoraChat from '@/components/CoraChat';\n",'',s,flags=re.M);s=re.sub(r'^\s*<CoraChat key=\{user\?\.user_id[^\n]*\n','\n',s,flags=re.M)
if '<CoraChat ' in s:raise SystemExit('Conflito Home.jsx: remover montagem antiga para evitar duplicação.')
changes[home]=s
if admin.exists():
    s=admin.read_text()
    if 'to="/admin/cora"' not in s:
        anchor='<Link to="/">Voltar ao aplicativo</Link><button onClick={logout}>Sair</button>'
        if s.count(anchor)!=1:raise SystemExit('Conflito AdminPage.jsx: adicionar link /admin/cora manualmente.')
        s=s.replace(anchor,'<Link to="/admin/cora">Inteligência da Cora</Link>'+anchor)
    changes[admin]=s
for p,s in changes.items():p.write_text(s,encoding='utf-8')
print('Integração Cora aplicada:',', '.join(str(p) for p in changes))
