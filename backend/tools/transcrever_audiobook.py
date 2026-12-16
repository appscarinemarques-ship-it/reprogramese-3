"""Transcrição única (whisper-1, segmentos com tempo) de um audiobook, para marcar capítulos.
Uso: PYTHONPATH=/tmp/ei22 python tools/transcrever_audiobook.py <livro> [faixa]
Grava data/audiobooks/<livro>/transcript.json; se o arquivo já existir, nada é reenviado à IA."""
import asyncio, json, os, sys, tempfile
from pathlib import Path
from dotenv import load_dotenv
from mutagen.mp3 import MP3

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / '.env')
CHUNK = 20 * 1024 * 1024


def id3_size(data):
    if data[:3] != b'ID3':
        return 0
    s = data[6:10]
    return 10 + ((s[0] << 21) | (s[1] << 14) | (s[2] << 7) | s[3])


def next_frame(data, pos):
    while pos < len(data) - 1 and not (data[pos] == 0xFF and (data[pos + 1] & 0xE0) == 0xE0):
        pos += 1
    return pos


async def main(book, track_id=None):
    folder = ROOT / 'data' / 'audiobooks' / book
    out = folder / (f'transcript-{track_id}.json' if track_id else 'transcript.json')
    if out.exists():
        print('transcript.json já existe; nada a fazer.'); return
    tracks = json.loads((folder / 'manifest.json').read_text())['tracks']
    track = next(t for t in tracks if t['id'] == track_id) if track_id else tracks[0]
    path = folder / track['file']
    info = MP3(path).info
    data = path.read_bytes()
    start = id3_size(data)
    bytes_per_sec = info.bitrate / 8
    from emergentintegrations.llm.openai import OpenAISpeechToText
    stt = OpenAISpeechToText(api_key=os.environ['EMERGENT_LLM_KEY'])
    segments, pos = [], start
    while pos < len(data):
        end = len(data) if pos + CHUNK >= len(data) else next_frame(data, pos + CHUNK)
        offset = (pos - start) / bytes_per_sec
        with tempfile.NamedTemporaryFile(suffix='.mp3') as tmp:
            tmp.write(data[pos:end]); tmp.flush()
            with open(tmp.name, 'rb') as f:
                resp = await stt.transcribe(file=f, model='whisper-1', response_format='verbose_json',
                                            language='pt', temperature=0, timestamp_granularities=['segment'])
        for s in getattr(resp, 'segments', None) or []:
            g = (lambda k: s.get(k) if isinstance(s, dict) else getattr(s, k))
            segments.append({'start': round(offset + g('start'), 2), 'end': round(offset + g('end'), 2), 'text': g('text').strip()})
        print(f'trecho {offset/60:.1f} min ok ({len(segments)} segmentos)', flush=True)
        pos = end
    out.write_text(json.dumps({'track': track['id'], 'model': 'whisper-1', 'segments': segments}, ensure_ascii=False, indent=1), encoding='utf-8')
    print('gravado', out)


if __name__ == '__main__':
    asyncio.run(main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None))
