"""Versioned acceptance of approved legal documents. Never treats it as health consent."""
import hashlib
import json
import os
import re
from datetime import datetime, timezone
from urllib.parse import urlsplit
from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field, StrictBool

router = APIRouter(prefix='/auth')


def configuration(env=None):
    env = os.environ if env is None else env
    keys = ('RP_LEGAL_VERSION', 'RP_LEGAL_TERMS_URL', 'RP_LEGAL_PRIVACY_URL')
    version, terms, privacy = (env.get(k, '').strip() for k in keys)
    if not any((version, terms, privacy)) and env.get('RP_LEGAL_APPROVED', '').lower() != 'true':
        return None  # Preserve existing beta access until the owner approves publication.
    def valid_url(value):
        try:
            parsed = urlsplit(value)
            return (parsed.scheme == 'https' and bool(parsed.hostname) and not parsed.username
                    and not parsed.password and not parsed.fragment and not any(c.isspace() for c in value))
        except ValueError:
            return False
    if env.get('RP_LEGAL_APPROVED', '').lower() != 'true' or not re.fullmatch(r'[A-Za-z0-9._-]{1,64}', version) or not valid_url(terms) or not valid_url(privacy) or terms == privacy:
        raise HTTPException(503, 'Documentos legais temporariamente indisponíveis.')
    result = {'version': version, 'terms_url': terms, 'privacy_url': privacy}
    result['document_id'] = hashlib.sha256(json.dumps(result, sort_keys=True).encode()).hexdigest()
    return result


def acceptance(document_id, accepted, env=None):
    docs = configuration(env)
    if docs is None:
        if accepted or document_id:
            raise HTTPException(409, 'Documentos legais indisponíveis. Consulte novamente.')
        return None
    if accepted is not True or document_id != docs['document_id']:
        raise HTTPException(409, 'Leia os documentos vigentes e confirme o aceite.')
    return {**docs, 'accepted_at': datetime.now(timezone.utc)}


class LegalAcceptance(BaseModel):
    document_id: str = Field(min_length=64, max_length=64)
    accepted: StrictBool


@router.get('/legal-documents')
async def documents(response: Response):
    response.headers['Cache-Control'] = 'no-store'
    return {'documents': configuration()}


@router.get('/legal-acceptance')
async def acceptance_status(request: Request, response: Response):
    from routes.authz import authenticated_user_id
    response.headers['Cache-Control'] = 'private, no-store'
    uid = authenticated_user_id(request)
    docs = configuration()
    row = await request.app.state.db.users.find_one({'user_id': uid}, {'legal_acceptances': 1})
    if row is None:
        raise HTTPException(401, 'Conta indisponível.')
    record = next((r for r in row.get('legal_acceptances', []) if docs and r.get('document_id') == docs['document_id']), None)
    return {'documents': docs, 'acceptance': record}


@router.post('/legal-acceptance')
async def record_acceptance(data: LegalAcceptance, request: Request, response: Response):
    from routes.authz import authenticated_user_id
    uid = authenticated_user_id(request)
    record = acceptance(data.document_id, data.accepted)
    if record is None:
        raise HTTPException(409, 'Documentos indisponíveis.')
    db = request.app.state.db
    # Conditional append on the owner's document: concurrent identical submissions cannot duplicate records.
    await db.users.update_one({'user_id': uid, 'legal_acceptances.document_id': {'$ne': record['document_id']}},
                              {'$push': {'legal_acceptances': record}})
    status = await acceptance_status(request, response)
    if not status['acceptance'] or status['acceptance']['document_id'] != record['document_id']:
        raise HTTPException(409, 'Aceite não confirmado. Consulte os documentos novamente.')
    return status
