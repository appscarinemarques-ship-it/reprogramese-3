"""Offline checks; no external provider or Mongo connection."""
import asyncio, io, os, sys
from datetime import datetime, timezone
from pathlib import Path
from types import ModuleType, SimpleNamespace
from unittest.mock import patch
from fastapi import HTTPException
from PIL import Image
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from test_ai_usage_unit import Collection
from routes.ai_usage import reserve_ai_call, reserve_tts_call
from routes.query_indexes import INDEXES, ensure_query_indexes
from routes.nutriscan import prepare_meal_image
from routes import tts

async def status(coro):
    try: await coro; return 200
    except HTTPException as e: return e.status_code

async def main():
    db=SimpleNamespace(ai_request_budget=Collection()); now=datetime(2026,12,19,tzinfo=timezone.utc)
    with patch.dict(os.environ,{'RP_AI_CORA_MONTHLY_LIMIT':'40','RP_AI_CORA_GLOBAL_MONTHLY_LIMIT':'3','RP_AI_NUTRISCAN_GLOBAL_MONTHLY_LIMIT':'','RP_TTS_MONTHLY_LIMIT':'2','RP_AI_TTS_GLOBAL_MONTHLY_LIMIT':''}):
        results=await asyncio.gather(*(status(reserve_ai_call(db,str(i),'cora',now)) for i in range(20)))
        assert results.count(200)==3 and results.count(429)==17
        assert await status(reserve_ai_call(db,'x','nutriscan',now))==200
        assert await status(reserve_ai_call(db,'x','cora',datetime(2027,1,1,tzinfo=timezone.utc)))==200
        assert [await status(reserve_tts_call(db,'a',now)) for _ in range(3)]==[200,200,429]
        assert await status(reserve_tts_call(db,'b',now))==200
    with patch.dict(os.environ,{'RP_AI_CORA_GLOBAL_MONTHLY_LIMIT':'0'}):
        before=len(db.ai_request_budget.rows);assert await status(reserve_ai_call(db,'stop','cora',now))==429;assert len(db.ai_request_budget.rows)==before
    with patch.dict(os.environ,{'RP_AI_CORA_GLOBAL_MONTHLY_LIMIT':'bad'}):
        assert await status(reserve_ai_call(db,'stop','cora',now))==503
    # Image metadata removed, orientation retained and dimensions bounded.
    im=Image.new('RGB',(2000,1000),'white');exif=im.getexif();exif[270]='private test';exif[274]=6
    buf=io.BytesIO();im.save(buf,format='JPEG',exif=exif)
    result=prepare_meal_image(buf.getvalue(),'image/jpeg')
    with Image.open(io.BytesIO(result)) as clean:
        assert clean.size==(800,1600) and not clean.getexif() and clean.format=='JPEG'
    for data,mime in [(b'invalid','image/jpeg'),(buf.getvalue(),'image/png')]:
        try: prepare_meal_image(data,mime)
        except HTTPException as e: assert e.status_code==400
        else: raise AssertionError('invalid image accepted')
    # Index failures are isolated, no destructive operation.
    seen=[]
    class DB:
        def __getitem__(self,name):
            async def create(keys):
                seen.append((name,keys))
                if name=='users': raise RuntimeError('legacy index conflict')
            return SimpleNamespace(create_index=create)
    results=await ensure_query_indexes(DB());assert seen==list(INDEXES) and sum(ok for _,ok in results)==5
    # Route rejects invalid voice and denied budget before constructing provider.
    auth=ModuleType('routes.authz');auth.authenticated_user_id=lambda req:'A'
    req=SimpleNamespace(app=SimpleNamespace(state=SimpleNamespace(db=db)))
    fake=ModuleType('elevenlabs')
    def forbidden(*a,**k): raise AssertionError('provider must not run')
    fake.ElevenLabs=forbidden
    with patch.dict(sys.modules,{'routes.authz':auth,'elevenlabs':fake}),patch.dict(os.environ,{'ELEVENLABS_API_KEY':'fake','RP_TTS_MONTHLY_LIMIT':'0'}):
        assert await status(tts.generate_tts(tts.TTSRequest(text='test',voice_id='invalid'),req))==422
        assert await status(tts.generate_tts(tts.TTSRequest(text='test'),req))==429
    try: tts.TTSRequest(text='x'*1001)
    except ValueError: pass
    else: raise AssertionError('text cap missing')
    print('PASS: global quota, concurrent reservations, disabled/invalid configuration, TTS quota and validation, image metadata removal, independent additive indexes (simulated)')
if __name__=='__main__': asyncio.run(main())
