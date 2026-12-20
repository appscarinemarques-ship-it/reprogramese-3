#!/usr/bin/env python3
"""Read-only configuration/build checks. Never calls a provider or a database."""
import argparse
import json
import os
from pathlib import Path
import re
import sys
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT/'backend'))
from routes.deployment import validate_deployment, valid_origin
from routes.legal_documents import configuration
from fastapi import HTTPException

WEEKLY = re.compile(r'semana-(?:[1-9]|1[0-2])-[a-z0-9-]+\.(?:html|js|css)')


def checks(root, env, sales=False):
    result=[]
    def add(name, ok): result.append({'check':name, 'ok':bool(ok)})
    try:
        validate_deployment(env); add('deployment_config',True)
    except RuntimeError: add('deployment_config',False)
    add('database_config_present', bool(env.get('MONGO_URL') and env.get('DB_NAME')))
    add('jwt_secret_present_and_length', len(env.get('JWT_SECRET',''))>=32 and not env.get('JWT_SECRET','').startswith('local-only-'))
    add('admin_allowlist_configured', bool(env.get('RP_ADMIN_USER_IDS','').strip()))
    try:
        docs=configuration(env); legal_ok=bool(docs)
    except HTTPException: legal_ok=False
    if sales:
        add('approved_legal_config',legal_ok)
        add('commercial_homologation_flag',env.get('COMMERCIAL_HOMOLOGATED','').lower()=='true')
        add('payment_config_present',bool(env.get('MP_ACCESS_TOKEN') and env.get('MP_COLLECTOR_ID','').isdigit() and env.get('MP_WEBHOOK_SECRET') and valid_origin(env.get('PUBLIC_APP_URL','').rstrip('/'))))
    else:
        add('checkout_remains_off',env.get('ENABLE_CHECKOUT','').lower()!='true')
    build=root/'frontend/build'; private=root/'backend/data/private_weekly'
    try:
        version=json.loads((root/'frontend/public/release.json').read_text())['version']
        built=(build/'index.html').read_text()
        add('built_release_matches_source', bool(re.search(r'<meta\s+name=["\']?reprograme-release["\']?\s+content=["\']?'+re.escape(version)+r'["\'\s/>]',built)))
    except (OSError,ValueError,KeyError,TypeError):add('built_release_matches_source',False)
    files=[p for p in private.glob('*') if WEEKLY.fullmatch(p.name) and p.is_file() and not p.is_symlink()]
    add('37_private_weekly_assets', {ext:sum(p.suffix==ext for p in files) for ext in ('.html','.js','.css')}=={'.html':12,'.js':13,'.css':12})
    # Counts alone miss renamed files, incorrect copies and nested public leaks.
    source=root/'frontend/public'
    originals={p.name:p for p in source.glob('*') if WEEKLY.fullmatch(p.name) and p.is_file() and not p.is_symlink()}
    copies={p.name:p for p in files}
    try:
        exact=bool(len(originals)==37 and originals.keys()==copies.keys() and all(originals[name].read_bytes()==copies[name].read_bytes() for name in originals))
    except OSError:
        exact=False
    add('private_assets_match_source',exact)
    add('no_weekly_assets_in_public_build',build.is_dir() and not any(WEEKLY.fullmatch(p.name) for p in build.rglob('*')))
    try:
        worker=(build/'sw.js').read_text()
        built_version=json.loads((build/'release.json').read_text())['version']
        add('built_worker_and_release_match_source',built_version==version and bool(re.search(r"const RELEASE\s*=\s*['\"]"+re.escape(version)+r"['\"]",worker)))
    except (OSError,ValueError,KeyError,TypeError,UnboundLocalError):
        add('built_worker_and_release_match_source',False)
    return result

if __name__=='__main__':
    from dotenv import load_dotenv
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--sales-readiness',action='store_true',help='checks configuration prerequisites only; never enables checkout');a=p.parse_args()
    load_dotenv(ROOT/'backend/.env')
    report=checks(ROOT,os.environ,a.sales_readiness)
    print(json.dumps({'checks':report,'network_tested':False,'database_tested':False,'production_authorized':False},indent=2))
    sys.exit(0 if all(row['ok'] for row in report) else 2)
