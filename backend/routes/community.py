"""Comunidade ReprogrAme-se (WhatsApp): convite opcional, somente para assinantes ativos.

O link nunca vai para o frontend antes de: assinatura ativa validada no servidor + aceite do regulamento e do aviso
de privacidade. Abrir o convite é registrado como "convite aberto" — não significa ingresso no grupo.
Sem IA e sem APIs pagas.
"""
import os
import re
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel

from routes.authz import authenticated_user_id
from routes.commercial import access_required, status as subscription_status

router = APIRouter()
RULES_VERSION = "2026-12-v1"
SETTINGS_ID = "community"
LINK_RE = re.compile(r"^https://chat\.whatsapp\.com/[A-Za-z0-9]{10,40}(\?[A-Za-z0-9=&_%.-]*)?$")


def now():
    return datetime.now(timezone.utc)


class AcceptPayload(BaseModel):
    accept_rules: bool
    accept_privacy: bool


class AdminPayload(BaseModel):
    url: str = ""
    enabled: bool = True


async def _settings(db):
    doc = await db.app_settings.find_one({"_id": SETTINGS_ID}) or {}
    url = doc.get("url") or os.getenv("COMMUNITY_WHATSAPP_URL", "").strip()
    return {"url": url if LINK_RE.match(url or "") else "", "enabled": doc.get("enabled", True)}


async def _active(db, uid):
    return (not access_required()) or (await subscription_status(db, uid))["active"]


async def _is_admin(db, uid):
    admins = {e.strip().lower() for e in os.getenv("ADMIN_EMAILS", "").split(",") if e.strip()}
    user = await db.users.find_one({"user_id": uid}, {"email": 1})
    return bool(user and (user.get("email") or "").lower() in admins)


@router.get("/community/status")
async def community_status(request: Request):
    db = request.app.state.db
    uid = authenticated_user_id(request)
    cfg = await _settings(db)
    member = await db.community_members.find_one({"user_id": uid}) or {}
    return {
        "available": bool(cfg["enabled"] and cfg["url"]) and await _active(db, uid),
        "rules_version": RULES_VERSION,
        "accepted": member.get("rules_version") == RULES_VERSION,
        "invite_dismissed": bool(member.get("invite_dismissed_at")),
        "invite_opened": bool(member.get("invite_opened_at")),
        "is_admin": await _is_admin(db, uid),
    }


@router.post("/community/invite")
async def community_invite(data: AcceptPayload, request: Request):
    db = request.app.state.db
    uid = authenticated_user_id(request)
    if not (data.accept_rules and data.accept_privacy):
        raise HTTPException(400, "É preciso aceitar o regulamento e o aviso de privacidade.")
    if not await _active(db, uid):
        raise HTTPException(403, "Comunidade exclusiva para assinantes ativos.")
    cfg = await _settings(db)
    if not (cfg["enabled"] and cfg["url"]):
        raise HTTPException(404, "A comunidade ainda não está disponível.")
    at = now()
    await db.community_members.update_one(
        {"user_id": uid},
        {"$set": {"rules_version": RULES_VERSION, "accepted_at": at, "invite_opened_at": at},
         "$inc": {"invite_opened_count": 1}},
        upsert=True,
    )
    return {"url": cfg["url"], "status": "convite_aberto"}


@router.post("/community/dismiss")
async def community_dismiss(request: Request):
    db = request.app.state.db
    uid = authenticated_user_id(request)
    await db.community_members.update_one({"user_id": uid}, {"$set": {"invite_dismissed_at": now()}}, upsert=True)
    return {"ok": True}


@router.get("/admin/community")
async def admin_get(request: Request):
    db = request.app.state.db
    uid = authenticated_user_id(request)
    if not await _is_admin(db, uid):
        raise HTTPException(403, "Acesso restrito à administração.")
    cfg = await _settings(db)
    opened = await db.community_members.count_documents({"invite_opened_at": {"$exists": True}})
    return {**cfg, "invites_opened": opened}


@router.put("/admin/community")
async def admin_put(data: AdminPayload, request: Request):
    db = request.app.state.db
    uid = authenticated_user_id(request)
    if not await _is_admin(db, uid):
        raise HTTPException(403, "Acesso restrito à administração.")
    url = data.url.strip()
    if url and not LINK_RE.match(url):
        raise HTTPException(400, "Informe um link de convite do WhatsApp (https://chat.whatsapp.com/...).")
    await db.app_settings.update_one(
        {"_id": SETTINGS_ID}, {"$set": {"url": url, "enabled": data.enabled, "updated_at": now(), "updated_by": uid}}, upsert=True
    )
    return await _settings(db)
