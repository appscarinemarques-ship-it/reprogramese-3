"""Restore original audio assets only, from the original reprogramese-2-main.zip."""
import hashlib,json,sys,zipfile,tempfile,shutil
from pathlib import Path
root=Path(__file__).resolve().parents[1]
items=json.loads((root/'controle-entrega/consolidacao-final/audios-existentes.json').read_text())
if len(sys.argv)!=2:raise SystemExit('Uso: python scripts/restaurar_audios_originais.py CAMINHO_DO_ZIP_ORIGINAL')
with zipfile.ZipFile(sys.argv[1]) as z:
    names=set(z.namelist())
    for item in items:
        path=root/item['path']
        if path.exists():
            with path.open('rb') as f: match=hashlib.file_digest(f,'sha256').hexdigest()==item['sha256']
            if match:continue
            raise SystemExit(f'Áudio existente diverge do original; não será sobrescrito: {path}')
        candidates=[n for n in names if n==item['path'] or n.endswith('/'+item['path'])]
        if len(candidates)!=1:raise SystemExit(f'Áudio ausente ou ambíguo: {item["path"]}')
        path.parent.mkdir(parents=True,exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:
            temp=Path(f.name)
            with z.open(candidates[0]) as source:shutil.copyfileobj(source,f)
        with temp.open('rb') as f:match=hashlib.file_digest(f,'sha256').hexdigest()==item['sha256']
        if not match:temp.unlink();raise SystemExit(f'Hash incorreto: {item["path"]}')
        temp.replace(path)
        print('Restaurado:',item['path'])
print('Áudios originais conferidos/restaurados.')
