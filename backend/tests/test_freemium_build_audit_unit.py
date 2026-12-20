from pathlib import Path
import sys, tempfile, shutil, json
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from tools.audit_freemium_build import check
source=Path(__file__).resolve().parents[1]/'data'
with tempfile.TemporaryDirectory() as td:
    root=Path(td);data=root/'backend/data';data.mkdir(parents=True)
    for name in ('private_recipe_catalog.json','freemium_recipe_ids.json'):shutil.copy2(source/name,data/name)
    def result():return {x['check']:x['ok'] for x in check(root)}
    assert not result()['compiled_build_exists'] and not result()['no_public_source_maps']
    build=root/'frontend/build';build.mkdir(parents=True);(build/'index.html').write_text('<html></html>');(build/'main.js').write_text('console.log("fixture")')
    assert all(result().values())
    (build/'main.js.map').write_text('{}');assert not result()['no_public_source_maps'];(build/'main.js.map').unlink()
    catalog=json.loads((data/'private_recipe_catalog.json').read_text());ids=set(json.loads((data/'freemium_recipe_ids.json').read_text()))
    from collections import Counter
    counts=Counter(t for r in catalog['recipes'] for t in r.get('instructions',[]) if isinstance(t,str))
    marker=next(t for r in catalog['recipes'] if str(r['id']) not in ids for t in r.get('instructions',[]) if isinstance(t,str) and len(t)>=55 and counts[t]==1)
    (build/'main.js').write_text(json.dumps(marker,ensure_ascii=True));assert not result()['no_private_recipe_instruction_signatures']
    (build/'main.js').write_text('console.log("fixture")');(build/'test.mp3').write_bytes(b'fake');assert not result()['no_public_book_or_audio_files']
print('PASS: missing build fails; synthetic safe build passes; source map, private recipe signature and public audio detected.')
