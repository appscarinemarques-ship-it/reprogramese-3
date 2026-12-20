"""Durable verified deletion requests; deliberately not a destructive deletion worker."""
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Request, Response, Depends, Query
from pydantic import BaseModel, Field
from pymongo.errors import DuplicateKeyError
from starlette.concurrency import run_in_threadpool
from routes.authz import authenticated_user_id
from routes.admin_access import require_admin
from routes.auth import verify_senha
from routes.auth_throttle import throttle

router = APIRouter(prefix='/auth')
admin_router = APIRouter(prefix='/admin', dependencies=[Depends(require_admin)])

class DeletionRequest(BaseModel):
    password: str = Field(min_length=1, max_length=256)


def view(row):
    return {'request_id': row['request_id'], 'status': row['status'], 'created_at': row['created_at']} if row else None

@router.get('/deletion-request')
async def get_deletion(request: Request, response: Response):
    response.headers['Cache-Control'] = 'private, no-store'
    uid = authenticated_user_id(request)
    return {'request': view(await request.app.state.db.privacy_deletion_requests.find_one({'_id': uid}))}

@router.post('/deletion-request', status_code=202)
async def request_deletion(data: DeletionRequest, request: Request, response: Response):
    response.headers['Cache-Control'] = 'private, no-store'
    uid = authenticated_user_id(request)
    db = request.app.state.db
    await throttle(db, request, 'deletion', uid)
    account = await db.users.find_one({'user_id': uid}, {'senha_hash': 1, 'password': 1})
    stored = (account or {}).get('senha_hash') or (account or {}).get('password')
    if not stored or not await run_in_threadpool(verify_senha, data.password, stored):
        raise HTTPException(401, 'Senha atual incorreta.')
    # No password, health details, contact address or free-form input in the queue.
    # _id uniquely binds the request to its authenticated owner; retries reuse the protocol.
    try:
        await db.privacy_deletion_requests.update_one({'_id': uid}, {'$setOnInsert': {
            'request_id': str(uuid.uuid4()), 'status': 'requested',
            'created_at': datetime.now(timezone.utc)
        }}, upsert=True)
    except DuplicateKeyError:
        pass  # Concurrent retry of the same owner.
    record = view(await db.privacy_deletion_requests.find_one({'_id': uid}))
    if not record:
        raise HTTPException(503, 'Protocolo não confirmado. Tente novamente.')
    return {'request': record}

@admin_router.get('/privacy')
async def list_deletion_requests(request: Request, response: Response, page: int = Query(1, ge=1, le=10000)):
    response.headers['Cache-Control'] = 'private, no-store'
    col = request.app.state.db.privacy_deletion_requests
    rows = await col.find({}, {'request_id':1,'status':1,'created_at':1}).sort([('created_at',1),('_id',1)]).skip((page-1)*25).limit(25).to_list(25)
    return {'items': [{'user_id': row['_id'], **view(row)} for row in rows], 'total': await col.count_documents({}), 'page': page}
