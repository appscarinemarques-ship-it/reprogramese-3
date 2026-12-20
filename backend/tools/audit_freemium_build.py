#!/usr/bin/env python3
"""Read-only compiled-build leak check. Must be run after the real web build.
Checks known source-map, filename and recipe instruction signatures; not a proof
against every leak, nor a substitute for network entitlement tests.
"""
import argparse, json, re, hashlib
from collections import Counter
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
PRIVATE_NAMES=re.compile(r'(private_recipe_catalog|cora_knowledge\.generated|cora_recipes\.generated|CatalogoReceitas|NutricaoGuiadaPlanos|NutricaoGuiadaSemana[23]|NutricaoGuiadaFase[23]|semana-(?:[1-9]|1[0-2])-[a-z0-9-]+\.(?:html|js|css))', re.I)

def check(root):
    build=root/'frontend/build';data=root/'backend/data';r=[]
    def add(name,ok,**details):r.append(dict(check=name,ok=bool(ok),**details))
    built=(build/'index.html').is_file() and any(build.rglob('*.js'))
    add('compiled_build_exists',built)
    catalog=json.loads((data/'private_recipe_catalog.json').read_text());free=set(json.loads((data/'freemium_recipe_ids.json').read_text()))
    all_text=Counter(t for rec in catalog['recipes'] for t in rec.get('instructions',[]) if isinstance(t,str))
    markers={t for rec in catalog['recipes'] if str(rec['id']) not in free for t in rec.get('instructions',[]) if isinstance(t,str) and len(t)>=55 and all_text[t]==1}
    # JSON dumps capture literal and escaped forms. Match only unique longer instructions.
    literals=set()
    for t in markers:
        literals.update((t.encode(),json.dumps(t,ensure_ascii=True)[1:-1].encode(),json.dumps(t,ensure_ascii=False)[1:-1].encode()))
    pattern=re.compile(b'|'.join(re.escape(v) for v in sorted(literals))) if literals else None
    add('unique_recipe_signatures_available',len(markers)>100,count=len(markers))
    maps=[];names=[];hits=[];media=[];inline_maps=[]
    for p in build.rglob('*'):
        if not p.is_file():continue
        rel=str(p.relative_to(build));low=p.name.lower()
        if low.endswith('.map'):maps.append(rel)
        if PRIVATE_NAMES.search(p.name):names.append(rel)
        if p.suffix.lower() in {'.pdf','.mp3','.m4a','.wav'}:media.append(rel)
        if p.suffix.lower() in {'.js','.mjs','.json','.html','.txt','.css','.map'}:
            content=p.read_bytes()
            if b'sourceMappingURL=data:' in content:inline_maps.append(rel)
            if pattern and pattern.search(content):hits.append(rel)
    add('no_public_source_maps',built and not maps and not inline_maps,files=maps+inline_maps)
    add('no_known_private_content_files',built and not names,files=names)
    add('no_private_recipe_instruction_signatures',built and not hits and bool(pattern),files=hits)
    add('no_public_book_or_audio_files',built and not media,files=media)
    return r
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=ROOT);a=p.parse_args();result=check(a.root)
    print(json.dumps({'checks':result,'production_authorized':False},indent=2));raise SystemExit(0 if all(x['ok'] for x in result) else 2)
