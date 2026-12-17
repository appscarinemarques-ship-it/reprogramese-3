"""Empacota o ReprogrAme-se em dois ZIPs sem alterar o app.
Uso: python scripts/exportar_pacotes.py [destino]   (padrão: /root/exports)
DEV: código, dados, testes e docs, sem mídia da biblioteca, imagens pesadas, builds, caches, Git e segredos.
ACERVO: PDFs, áudios, manifests de capítulos, capas e catálogo, com hash SHA-256 de cada arquivo."""
import hashlib, json, os, re, sys, zipfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEST = Path(sys.argv[1] if len(sys.argv) > 1 else '/root/exports')
SKIP_DIRS = {'.git', 'node_modules', 'build', '__pycache__', '.pytest_cache', '.emergent', 'venv', '.venv',
             'test-results', 'playwright-report', '.cache', 'screenshots'}
SKIP_FILES = {'.env', '.env.staging-gateway', 'test_credentials.md'}
MEDIA = {'.pdf', '.mp3', '.m4b', '.m4a', '.wav'}
IMAGES = {'.png', '.jpg', '.jpeg', '.webp', '.gif', '.heic'}
HEAVY_IMAGE = 300 * 1024
ACERVO_DIRS = ['backend/data/ebooks', 'backend/data/audiobooks', 'frontend/public/branding/book-covers']
ACERVO_FILES = ['frontend/src/pages/bibliotecaCatalog.json']
SECRET_RE = re.compile(rb'(sk-emergent-[A-Za-z0-9]{6,}|sk-[A-Za-z0-9]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY|APP_USR-[0-9a-f-]{20,})')


def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()


def walk(base):
    for dirpath, dirs, files in os.walk(base):
        dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRS)
        for name in sorted(files):
            yield Path(dirpath) / name


def rel(p): return p.relative_to(ROOT).as_posix()


def in_acervo(r): return any(r == d or r.startswith(d + '/') for d in ACERVO_DIRS) or r in ACERVO_FILES


def main():
    DEST.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    dev_zip, acervo_zip = DEST / 'ReprogrAme-se_DEV.zip', DEST / 'ReprogrAme-se_ACERVO.zip'
    external, dev_count, alerts = [], 0, []
    with zipfile.ZipFile(dev_zip, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for p in walk(ROOT):
            r = rel(p); ext = p.suffix.lower()
            if p.name in SKIP_FILES or p.name.endswith(('.pyc', '.swp', '.log')):
                continue
            size = p.stat().st_size
            photo = ext in IMAGES and (size > HEAVY_IMAGE or re.match(r'frontend/public/(images|receitas-[^/]+)/', r))
            if ext in MEDIA or photo:
                external.append({'path': r, 'bytes': size, 'sha256': sha(p), 'pacote': 'ACERVO' if in_acervo(r) else 'omitido (foto de receita ou imagem pesada; permanece no app)'})
                continue
            data = p.read_bytes()
            if SECRET_RE.search(data):
                alerts.append(r); continue
            z.writestr(r, data); dev_count += 1
        z.writestr('MANIFESTO-EXTERNOS.json', json.dumps({'gerado_em': stamp, 'arquivos_fora_do_pacote': external,
                                                          'excluidos_por_seguranca': sorted(SKIP_FILES) + alerts}, ensure_ascii=False, indent=1))
    acervo, ac_count = [], 0
    with zipfile.ZipFile(acervo_zip, 'w', zipfile.ZIP_STORED) as z:
        targets = [p for d in ACERVO_DIRS for p in walk(ROOT / d)] + [ROOT / f for f in ACERVO_FILES]
        for p in targets:
            r = rel(p)
            if p.name.startswith('.'): continue
            z.write(p, r); acervo.append({'path': r, 'bytes': p.stat().st_size, 'sha256': sha(p)}); ac_count += 1
        z.writestr('MANIFESTO-ACERVO.json', json.dumps({'gerado_em': stamp, 'arquivos': acervo}, ensure_ascii=False, indent=1))
    # integridade: relê os dois pacotes
    for zp in (dev_zip, acervo_zip):
        with zipfile.ZipFile(zp) as z: assert z.testzip() is None, zp
    with zipfile.ZipFile(acervo_zip) as z:
        for a in acervo:
            h = hashlib.sha256(z.read(a['path'])).hexdigest(); assert h == a['sha256'], a['path']
    mb = lambda p: round(p.stat().st_size / 1048576, 1)
    print(json.dumps({'DEV': {'zip': str(dev_zip), 'MB': mb(dev_zip), 'arquivos': dev_count + 1, 'fora_do_pacote': len(external), 'alertas_segredo': alerts},
                      'ACERVO': {'zip': str(acervo_zip), 'MB': mb(acervo_zip), 'arquivos': ac_count + 1}}, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
