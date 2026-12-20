"""Acervo privado: ativação explícita para homologação; nunca serve PDFs estáticos."""
import json
import hashlib
import hmac
import re
from pathlib import Path
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from routes.authz import authenticated_user_id
from routes.auth import get_jwt_secret, verify_jwt_token
from routes.session_security import issue_grant, read_grant, validate_session
from routes.commercial import status, access_required

router = APIRouter(prefix='/biblioteca', tags=['biblioteca'])
ROOT = Path(__file__).resolve().parents[1] / 'data' / 'ebooks'
BOOKS = {book['id']: book for book in json.loads((ROOT / 'catalog.json').read_text(encoding='utf-8'))}
NO_CACHE = {'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff'}

async def access(request):
    return await access_for_user(request, authenticated_user_id(request))

async def access_for_user(request, user_id):
    # Preserva a política de acervo completo para assinantes; revalida também o áudio.
    if access_required() and not (await status(request.app.state.db, user_id))["active"]:
        return False, False
    return True, True

@router.get('/acesso')
async def library_access(request: Request):
    enabled, complete = await access(request)
    user_id = authenticated_user_id(request)
    from routes.freemium import enabled as freemium_enabled, FREE_BOOK
    free_book = FREE_BOOK if freemium_enabled() and not enabled else None
    return JSONResponse({'enabled': enabled, 'journey_complete': complete,
        **({'free_book_ids': [free_book]} if free_book else {}),
        'samples': public_samples() if freemium_enabled() else {},
        'progress_scope': hmac.new(media_key(), user_id.encode(), hashlib.sha256).hexdigest()[:32],
        'audiobooks': {bid: public_audio(bid) for bid in BOOKS if enabled and (BOOKS[bid]['release_policy'] != 'end_of_program' or complete) and audio_tracks(bid)}}, headers=NO_CACHE)

@router.get('/livros/{book_id}')
async def read_book(book_id: str, request: Request):
    enabled, complete = await access(request)
    book = BOOKS.get(book_id)
    if not book:
        raise HTTPException(404, 'Livro não encontrado.')
    from routes.freemium import enabled as freemium_enabled, FREE_BOOK
    free_book = freemium_enabled() and book_id == FREE_BOOK
    if not enabled and not free_book:
        raise HTTPException(403, 'Acervo ainda não liberado.')
    if book['release_policy'] == 'end_of_program' and not complete and not free_book:
        raise HTTPException(403, 'Disponível após concluir as 12 semanas.')
    file = ROOT / book['file']
    if not file.is_file():
        raise HTTPException(404, 'Arquivo indisponível.')
    return FileResponse(file, media_type='application/pdf', headers=NO_CACHE)

# Acervo de áudio privado. O catálogo é lido em cada consulta: novos títulos
# não exigem alteração do frontend. Ingressos de mídia são separados do JWT.
AUDIO = ROOT.parent / 'audiobooks'
MEDIA_HEADERS = {**NO_CACHE, 'Accept-Ranges': 'bytes', 'Referrer-Policy': 'no-referrer'}

def media_key():
    return hmac.new(get_jwt_secret().encode(), b'reprograme-library-audio-v1', hashlib.sha256).digest()

def audio_tracks(book_id):
    if book_id not in BOOKS:
        return []
    folder = AUDIO / book_id
    try:
        manifest = json.loads((folder / 'manifest.json').read_text(encoding='utf-8'))
        if manifest.get('enabled') is not True:
            return []
        tracks = manifest['tracks']
        if not isinstance(tracks, list) or not tracks:
            return []
        ids = set()
        for t in tracks:
            if not re.fullmatch(r'[a-z0-9_-]{1,64}', t['id']) or t['id'] in ids:
                return []
            ids.add(t['id'])
            if not re.fullmatch(r'[A-Za-z0-9_-]+\.(?:mp3|m4b|m4a)', t['file']) or not isinstance(t['title'], str):
                return []
            if not isinstance(t['duration'], (float, int)) or not 0 < t['duration'] < 86400:
                return []
            path = folder / t['file']
            if not path.is_file() or path.is_symlink() or path.resolve().parent != folder.resolve():
                return []
        return tracks
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        return []

def public_audio(book_id):
    tracks = audio_tracks(book_id)
    def chapters(t):
        items = t.get('chapters') if isinstance(t.get('chapters'), list) else []
        ok = [{'title': str(c['title'])[:120], 'start': float(c['start'])} for c in items
              if isinstance(c, dict) and isinstance(c.get('title'), str) and isinstance(c.get('start'), (int, float)) and 0 <= c['start'] < t['duration']]
        return sorted(ok, key=lambda c: c['start'])
    return {'duration': sum(t['duration'] for t in tracks), 'tracks': [
        {**{k:t[k] for k in ('id','title','duration')}, **({'chapters': chapters(t)} if chapters(t) else {})} for t in tracks]}

async def require_audio_access(request, user_id, book_id):
    enabled, complete = await access_for_user(request, user_id)
    if not enabled or (BOOKS[book_id]['release_policy'] == 'end_of_program' and not complete):
        raise HTTPException(403, 'Áudio não liberado.')

@router.post('/audio-ticket/{book_id}/{track_id}')
async def audio_ticket(book_id: str, track_id: str, request: Request):
    user_id = authenticated_user_id(request)
    if not any(t['id'] == track_id for t in audio_tracks(book_id)):
        raise HTTPException(404, 'Áudio indisponível.')
    await require_audio_access(request, user_id, book_id)
    claims = verify_jwt_token(request.headers['Authorization'][7:].strip())
    ticket = issue_grant(get_jwt_secret(), 'rp-audio', claims, request.state.session_id, 4*3600, book=book_id, track=track_id)
    return JSONResponse({'ticket': ticket}, headers=NO_CACHE)

def byte_range(header, size):
    if not header:
        return 0, size-1, 200
    match = re.fullmatch(r'bytes=(\d*)-(\d*)', header)
    if not match or not any(match.groups()):
        raise ValueError('invalid range')
    a, b = match.groups()
    if not a:
        count = int(b)
        if count <= 0:
            raise ValueError('invalid suffix')
        return max(0, size-count), size-1, 206
    start = int(a)
    end = min(int(b), size-1) if b else size-1
    if start >= size or end < start:
        raise ValueError('invalid range')
    return start, end, 206

@router.get('/audio-stream/{book_id}/{track_id}')
async def audio_stream(book_id: str, track_id: str, request: Request, ticket: str = ''):
    try:
        claims = read_grant(get_jwt_secret(), 'rp-audio', ticket)
        if claims.get('book') != book_id or claims.get('track') != track_id:
            raise ValueError('wrong resource')
    except ValueError:
        raise HTTPException(401, 'Sessão de áudio inválida ou expirada.')
    track = next((t for t in audio_tracks(book_id) if t['id'] == track_id), None)
    if not track:
        raise HTTPException(404, 'Áudio indisponível.')
    await validate_session(request.app.state.db, claims['sub'], claims['sid'], claims['session_iat'])
    await require_audio_access(request, claims['sub'], book_id)
    path = AUDIO / book_id / track['file']
    size = path.stat().st_size
    try:
        start, end, status = byte_range(request.headers.get('range'), size)
    except ValueError:
        raise HTTPException(416, 'Intervalo inválido.', headers={**MEDIA_HEADERS,'Content-Range':f'bytes */{size}'})
    def chunks():
        with path.open('rb') as f:
            f.seek(start)
            remaining = end-start+1
            while remaining:
                chunk = f.read(min(65536, remaining))
                if not chunk:
                    break
                remaining -= len(chunk)
                yield chunk
    headers = {**MEDIA_HEADERS, 'Content-Length': str(end-start+1)}
    if status == 206:
        headers['Content-Range'] = f'bytes {start}-{end}/{size}'
    return StreamingResponse(chunks(), status_code=status, media_type='audio/mpeg' if path.suffix == '.mp3' else 'audio/mp4', headers=headers)

# Samples are actual independent audio files, not a client-side timer over a full book.
SAMPLE_ROOT=ROOT.parent/'audio_samples'
def public_samples():
    try:
        records=json.loads((SAMPLE_ROOT/'catalog.json').read_text(encoding='utf-8'))
        return {x['book_id']:{'title':x['title'],'duration':x['duration']} for x in records if x['book_id'] in {'peso-invisivel','cerebro-fome'} and (SAMPLE_ROOT/(x['book_id']+'.mp3')).is_file()}
    except (OSError,ValueError,KeyError,TypeError):
        return {}

@router.get('/samples/{book_id}')
async def sample_audio(book_id:str,request:Request):
    authenticated_user_id(request)
    from routes.freemium import enabled as freemium_enabled
    if not freemium_enabled() or book_id not in public_samples():
        raise HTTPException(404,'Amostra indisponível.')
    file=SAMPLE_ROOT/(book_id+'.mp3')
    if file.is_symlink():
        raise HTTPException(404,'Amostra indisponível.')
    return FileResponse(file,media_type='audio/mpeg',headers=NO_CACHE)
