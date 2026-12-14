# Substituto mínimo: o notifications.py original não veio no ZIP 2026.12.04.x. Envio e webhook ficam DESATIVADOS.
import uuid
from datetime import datetime, timezone
from typing import Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field


class NotificationPreferencesCreate(BaseModel):
    user_id: str
    push_enabled: Optional[bool] = False
    whatsapp_enabled: Optional[bool] = False
    notifications_paused: Optional[bool] = False
    is_subscriber: Optional[bool] = False
    reminder_times: Optional[List[str]] = None
    journey_reminders_enabled: Optional[bool] = False
    journey_reminder_time: Optional[str] = Field(default="08:00", pattern=r"^(?:[01]\d|2[0-3]):[0-5]\d$")


class NotificationPreferencesUpdate(BaseModel):
    push_enabled: Optional[bool] = None
    whatsapp_enabled: Optional[bool] = None
    notifications_paused: Optional[bool] = None
    reminder_times: Optional[List[str]] = None
    journey_reminders_enabled: Optional[bool] = None
    journey_reminder_time: Optional[str] = Field(default=None, pattern=r"^(?:[01]\d|2[0-3]):[0-5]\d$")


class NotificationPreferences(NotificationPreferencesCreate):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class PushSubscriptionCreate(BaseModel):
    user_id: str
    endpoint: str
    keys: Dict[str, str]


class PushSubscription(PushSubscriptionCreate):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class _DisabledService:
    async def send_push(self, **kwargs) -> bool:
        return False

    async def send_whatsapp(self, *args, **kwargs) -> bool:
        return False


push_service = _DisabledService()
whatsapp_service = _DisabledService()
RITUAL_MESSAGES: Dict = {}


def get_random_quote() -> str:
    return ""


def get_ritual_message(*args, **kwargs) -> Optional[str]:
    return None


def verify_hotmart_hottok(payload, header_token, expected_token) -> bool:
    return False


async def process_hotmart_webhook(payload, db):
    raise RuntimeError("Webhook Hotmart desativado neste ambiente")
