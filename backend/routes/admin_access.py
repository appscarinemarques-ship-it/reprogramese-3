"""Administrative identity is provisioned out of band, never by self-registration."""
import os
from fastapi import HTTPException, Request
from routes.authz import authenticated_user_id

async def is_admin(db, uid):
    allowed = {x.strip() for x in os.getenv('RP_ADMIN_USER_IDS', '').split(',') if x.strip()}
    return uid in allowed and bool(await db.users.find_one({'user_id': uid}, {'_id': 1}))

async def require_admin(request: Request):
    uid = authenticated_user_id(request)
    if not await is_admin(request.app.state.db, uid):
        raise HTTPException(403, 'Acesso restrito à administração.')
    return uid
