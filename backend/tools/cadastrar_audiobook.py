"""Cadastro administrativo local, sem alterações de código ou banco.
Execute no servidor com acesso autorizado ao diretório privado e ffprobe instalado.
Ex.: python backend/tools/cadastrar_audiobook.py cerebro-fome /pasta/manifest.json
Manifesto: {"tracks":[{"id":"cap01","title":"Capítulo 1","file":"01.mp3"}]}
Os arquivos devem estar na mesma pasta do manifesto. Duração é aferida pelo ffprobe.
"""
import argparse, json, re, shutil, subprocess, tempfile, os
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1] / 'data'

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('book_id');parser.add_argument('manifest',type=Path)
    parser.add_argument('--enable',action='store_true',help='Liberar após revisão editorial')
    args=parser.parse_args()
    books={b['id'] for b in json.loads((ROOT/'ebooks/catalog.json').read_text())}
    if args.book_id not in books: parser.error('Livro não cadastrado')
    tracks=json.loads(args.manifest.read_text(encoding='utf-8'))['tracks']
    if not isinstance(tracks,list) or not tracks: parser.error('Informe pelo menos uma faixa')
    base=ROOT/'audiobooks';base.mkdir(exist_ok=True); dest=base/args.book_id; dest.mkdir(exist_ok=True)
    output=[]; ids=set()
    with tempfile.TemporaryDirectory(dir=dest) as temp:
        staging=Path(temp)
        for t in tracks:
            tid=t['id']; title=t['title']; name=t['file']
            if not re.fullmatch(r'[a-z0-9_-]{1,64}',tid) or tid in ids or not isinstance(title,str) or not title.strip() or not re.fullmatch(r'[A-Za-z0-9_-]+\.mp3',name): parser.error('Faixa inválida ou duplicada')
            ids.add(tid); src=args.manifest.parent/name
            if not src.is_file():parser.error(f'Arquivo ausente: {name}')
            meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration:stream=codec_name,codec_type','-of','json',str(src)]))
            if not any(s.get('codec_name')=='mp3' and s.get('codec_type')=='audio' for s in meta.get('streams',[])):parser.error('Arquivo não contém MP3 válido')
            duration=float(meta['format']['duration'])
            if not 0<duration<86400:parser.error('Duração inválida')
            # Nome versionado evita substituir faixas em reprodução durante atualização.
            import hashlib
            hasher=hashlib.sha256()
            with src.open('rb') as f:
                for chunk in iter(lambda:f.read(65536),b''): hasher.update(chunk)
            digest=hasher.hexdigest()[:16]
            file=f'{tid}-{digest}.mp3';shutil.copyfile(src,staging/file)
            output.append({'id':tid,'title':title,'file':file,'duration':duration})
        for t in output:os.replace(staging/t['file'],dest/t['file'])
        (staging/'manifest.json').write_text(json.dumps({'enabled':args.enable,'tracks':output},ensure_ascii=False,indent=2),encoding='utf-8')
        os.replace(staging/'manifest.json',dest/'manifest.json')
    print(f'{args.book_id}: {len(output)} faixa(s); liberado={args.enable}')
if __name__=='__main__':main()
