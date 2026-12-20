"""No build/deployment or real environment; tests the read-only checker."""
from pathlib import Path
import tempfile, sys, json
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from tools.preflight_web import checks
with tempfile.TemporaryDirectory() as tmp:
    root=Path(tmp);pub=root/'frontend/public';build=root/'frontend/build';private=root/'backend/data/private_weekly'
    for p in (pub,build,private):p.mkdir(parents=True)
    (pub/'release.json').write_text(json.dumps({'version':'test1'}))
    (build/'index.html').write_text('<meta name="reprograme-release" content="test1">')
    (build/'release.json').write_text(json.dumps({'version':'test1'}))
    (build/'sw.js').write_text("const RELEASE = 'test1';")
    for i in range(1,13):
        for ext in ('html','js','css'):(private/f'semana-{i}-test.{ext}').write_text('fixture')
    (private/'semana-1-extra.js').write_text('fixture')
    for f in private.iterdir(): (pub/f.name).write_bytes(f.read_bytes())
    env={'ENVIRONMENT':'staging','MONGO_URL':'fake','DB_NAME':'test','JWT_SECRET':'x'*48,'RP_ADMIN_USER_IDS':'fake-admin','ENABLE_CHECKOUT':'false'}
    assert all(x['ok'] for x in checks(root,env))
    assert not all(x['ok'] for x in checks(root,env,True))
    (build/'nested').mkdir()
    (build/'nested/semana-1-test.html').write_text('fixture')
    report={r['check']:r['ok'] for r in checks(root,env)};assert not report['no_weekly_assets_in_public_build']
    (private/'semana-1-test.css').write_text('changed')
    assert not {r['check']:r['ok'] for r in checks(root,env)}['private_assets_match_source']
    (build/'sw.js').write_text("const RELEASE = 'old';")
    assert not {r['check']:r['ok'] for r in checks(root,env)}['built_worker_and_release_match_source']
    (build/'index.html').write_text('<meta name="reprograme-release" content="old">')
    assert not {r['check']:r['ok'] for r in checks(root,env)}['built_release_matches_source']
print('PASS: staging config + release + 37 assets fixture; sales blockers and publicly exposed weekly asset detected; no network.')
