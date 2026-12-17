"""Consulta oficial de alertas públicos da Anvisa para o GLP-1 Scan Seguro.

Esta integração identifica lotes mencionados em alertas publicados pela Anvisa.
A ausência de um lote nos alertas não confirma autenticidade nem segurança.
"""
import asyncio
import smtplib
import os
import re
import time
import unicodedata
from datetime import datetime, timezone
from email.message import EmailMessage
from html.parser import HTMLParser
from typing import Optional
from urllib.parse import urljoin

import aiohttp
from fastapi import APIRouter
from pydantic import BaseModel, Field

router = APIRouter(prefix="/glp1-seguranca", tags=["glp1-seguranca"])
ANVISA_ALERTS_URL = os.getenv(
    "ANVISA_ALERTS_URL",
    "https://www.gov.br/anvisa/pt-br/assuntos/medicamentos/alertas",
)
ANVISA_SOURCE_LABEL = "Anvisa — alertas oficiais publicados"
CACHE_TTL_SECONDS = int(os.getenv("ANVISA_ALERTS_CACHE_TTL", "900"))
MAX_ALERT_PAGES = int(os.getenv("ANVISA_ALERTS_MAX_PAGES", "40"))
RETRY_ATTEMPTS = max(1, int(os.getenv("ANVISA_RETRY_ATTEMPTS", "3")))
RETRY_BASE_DELAY = max(0.0, float(os.getenv("ANVISA_RETRY_BASE_DELAY", "1")))
EMAIL_COOLDOWN_SECONDS = max(60, int(os.getenv("ANVISA_403_EMAIL_COOLDOWN", "3600")))


class MedicationVerificationPayload(BaseModel):
    productName: Optional[str] = Field(default="", max_length=160)
    manufacturer: Optional[str] = Field(default="", max_length=160)
    lot: str = Field(default="", max_length=80)
    expiration: Optional[str] = Field(default="", max_length=20)
    registration: Optional[str] = Field(default="", max_length=80)
    serial: Optional[str] = Field(default="", max_length=100)


class AlertLinkParser(HTMLParser):
    """Extrai links dos cartões de alertas sem depender de JavaScript."""

    def __init__(self):
        super().__init__()
        self.links: list[dict[str, str]] = []
        self._current: Optional[dict[str, str]] = None

    def handle_starttag(self, tag, attrs):
        if tag != "a":
            return
        attributes = dict(attrs)
        href = attributes.get("href", "")
        if href and ("informacoes-tecnicas" in href or "alerta" in href.lower()):
            self._current = {"url": href, "title": ""}

    def handle_data(self, data):
        if self._current:
            self._current["title"] += f" {data.strip()}"

    def handle_endtag(self, tag):
        if tag == "a" and self._current:
            item = {key: value.strip() for key, value in self._current.items()}
            if item["title"] and item not in self.links:
                self.links.append(item)
            self._current = None


_cache: dict[str, object] = {"expires_at": 0.0, "alerts": [], "error": None, "last_email_alert": None, "email_alert_error": None}
_cache_lock = asyncio.Lock()
_last_403_alert_monotonic = float("-inf")


def normalize(value: str = "") -> str:
    value = unicodedata.normalize("NFKD", str(value or ""))
    value = "".join(char for char in value if not unicodedata.combining(char))
    return re.sub(r"[^A-Z0-9]", "", value.upper().replace("LOTE", ""))


def result(status, title, message, *, record=None, differences=None, recommendations=None, source_url=ANVISA_ALERTS_URL):
    return {
        "status": status,
        "title": title,
        "message": message,
        "sourceLabel": ANVISA_SOURCE_LABEL,
        "sourceUrl": source_url,
        "checkedAt": datetime.now(timezone.utc).isoformat(),
        "product": record,
        "differences": differences or [],
        "recommendations": recommendations or [],
        "canConfirmAuthenticity": False,
    }


def _send_email_sync(subject: str, body: str) -> None:
    host = os.getenv("SMTP_HOST")
    recipient = os.getenv("ANVISA_ALERT_EMAIL_TO")
    if not host or not recipient:
        raise RuntimeError("SMTP_HOST e ANVISA_ALERT_EMAIL_TO são necessários para alertas por email")
    port = int(os.getenv("SMTP_PORT", "587"))
    sender = os.getenv("SMTP_FROM") or os.getenv("SMTP_USER") or "reprograme-se@localhost"
    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = sender
    message["To"] = recipient
    message.set_content(body)
    with smtplib.SMTP(host, port, timeout=20) as smtp:
        if os.getenv("SMTP_USE_TLS", "true").lower() in {"1", "true", "yes"}:
            smtp.starttls()
        user = os.getenv("SMTP_USER")
        password = os.getenv("SMTP_PASSWORD")
        if user and password:
            smtp.login(user, password)
        smtp.send_message(message)


async def _notify_anvisa_403(url: str, attempts: int) -> None:
    global _last_403_alert_monotonic
    now = time.monotonic()
    if now - _last_403_alert_monotonic < EMAIL_COOLDOWN_SECONDS:
        return
    _last_403_alert_monotonic = now
    subject = "Alerta do Scan Seguro das canetas emagrecedoras (GLP-1): Anvisa devolveu HTTP 403"
    body = (
        "A consulta à fonte oficial de alertas da Anvisa foi bloqueada com HTTP 403.\n\n"
        f"URL: {url}\nTentativas concluídas: {attempts}\n"
        f"Momento UTC: {datetime.now(timezone.utc).isoformat()}\n\n"
        "O sistema não deve interpretar este estado como confirmação de segurança."
    )
    try:
        await asyncio.to_thread(_send_email_sync, subject, body)
        _cache["last_email_alert"] = datetime.now(timezone.utc).isoformat()
        _cache["email_alert_error"] = None
    except Exception as exc:
        _cache["email_alert_error"] = str(exc)


async def _get_text(session: aiohttp.ClientSession, url: str) -> str:
    last_error = None
    for attempt in range(1, RETRY_ATTEMPTS + 1):
        try:
            async with session.get(url, timeout=aiohttp.ClientTimeout(total=20)) as response:
                if response.status == 403:
                    error = aiohttp.ClientResponseError(response.request_info, response.history, status=403, message="Forbidden", headers=response.headers)
                    last_error = error
                    if attempt == RETRY_ATTEMPTS:
                        await _notify_anvisa_403(url, attempt)
                        raise error
                else:
                    response.raise_for_status()
                    return await response.text(errors="replace")
        except asyncio.TimeoutError as exc:
            last_error = exc
            if attempt == RETRY_ATTEMPTS:
                raise
        except aiohttp.ClientResponseError:
            if attempt == RETRY_ATTEMPTS:
                raise
        except aiohttp.ClientError as exc:
            last_error = exc
            if attempt == RETRY_ATTEMPTS:
                raise
        await asyncio.sleep(RETRY_BASE_DELAY * (2 ** (attempt - 1)))
    raise last_error or RuntimeError("Falha sem diagnóstico na consulta Anvisa")


async def _load_alerts() -> list[dict[str, str]]:
    now = time.monotonic()
    if now < float(_cache["expires_at"]):
        return _cache["alerts"]  # type: ignore[return-value]
    async with _cache_lock:
        if time.monotonic() < float(_cache["expires_at"]):
            return _cache["alerts"]  # type: ignore[return-value]
        headers = {"User-Agent": "ReprogrAme-se-GLP1Scan/1.0 (consulta de alertas sanitarios)"}
        try:
            async with aiohttp.ClientSession(headers=headers) as session:
                listing = await _get_text(session, ANVISA_ALERTS_URL)
                parser = AlertLinkParser()
                parser.feed(listing)
                links = parser.links[:MAX_ALERT_PAGES]
                alerts = []
                for link in links:
                    url = urljoin(ANVISA_ALERTS_URL, link["url"])
                    try:
                        detail = await _get_text(session, url)
                    except (aiohttp.ClientError, asyncio.TimeoutError):
                        detail = ""
                    plain = re.sub(r"<[^>]+>", " ", detail)
                    plain = re.sub(r"\s+", " ", plain).strip()
                    alerts.append({"title": link["title"], "url": url, "text": plain})
                _cache.update({"alerts": alerts, "expires_at": time.monotonic() + CACHE_TTL_SECONDS, "error": None})
                return alerts
        except (aiohttp.ClientError, asyncio.TimeoutError, ValueError) as exc:
            _cache["error"] = str(exc)
            # Expira rapidamente para permitir recuperação sem martelar a origem.
            _cache["expires_at"] = time.monotonic() + 60
            raise


def _contains(value: str, haystack: str) -> bool:
    return bool(value and normalize(value) in normalize(haystack))


@router.post("/verificar")
async def verify_lot(payload: MedicationVerificationPayload):
    lot = normalize(payload.lot)
    if not lot:
        return result(
            "dados_insuficientes",
            "Informe o lote para continuar",
            "É necessário informar o lote que aparece na embalagem.",
            differences=["Lote não informado"],
            recommendations=["Revise a embalagem e tente novamente."],
        )

    try:
        alerts = await _load_alerts()
    except Exception:
        return result(
            "fonte_indisponivel",
            "Não foi possível consultar a Anvisa agora",
            "A fonte oficial de alertas está temporariamente indisponível. Não use este resultado para confirmar segurança.",
            differences=["Consulta à fonte oficial não concluída"],
            recommendations=["Tente novamente mais tarde.", "Se houver suspeita sobre a embalagem, não utilize o produto e contacte a farmácia, o fabricante ou a Anvisa."],
        )

    matching_alerts = [alert for alert in alerts if _contains(lot, alert["text"])]
    if matching_alerts:
        alert = matching_alerts[0]
        return result(
            "lote_alerta_oficial",
            "Atenção: lote mencionado num alerta da Anvisa",
            "O lote informado aparece no conteúdo de um alerta oficial publicado pela Anvisa. Leia o alerta completo antes de tomar qualquer decisão.",
            record={"name": payload.productName or "Medicamento não identificado", "manufacturer": payload.manufacturer or "Não informado", "lot": payload.lot, "alertTitle": alert["title"]},
            recommendations=["Não utilize o produto até esclarecer a situação.", "Conserve a embalagem e o comprovativo de compra.", "Consulte o alerta oficial e contacte a farmácia, o fabricante ou a Anvisa."],
            source_url=alert["url"],
        )

    return result(
        "nao_conclusivo_oficial",
        "Nenhum alerta correspondente foi localizado",
        "A Anvisa não apresentou, na consulta realizada, um alerta cujo conteúdo mencionasse este lote. Isto não confirma autenticidade, origem, qualidade ou segurança.",
        differences=["O lote não foi localizado nos alertas públicos consultados"],
        recommendations=["Confirme a compra numa farmácia autorizada.", "Compare fabricante, nome, validade e número de registo com a embalagem.", "Em caso de dúvida, contacte directamente o fabricante ou a Anvisa."],
    )


@router.get("/fonte/status")
async def source_status():
    cache_expires_at = float(_cache["expires_at"])
    return {
        "source": "Anvisa",
        "url": ANVISA_ALERTS_URL,
        "cache_ttl_seconds": CACHE_TTL_SECONDS,
        "cached_alerts": len(_cache["alerts"]),
        "cache_active": time.monotonic() < cache_expires_at,
        "cache_error": _cache["error"],
        "last_email_alert": _cache["last_email_alert"],
        "email_alert_error": _cache["email_alert_error"],
        "retry_attempts": RETRY_ATTEMPTS,
        "cache_expires_monotonic": cache_expires_at,
        "scope": "Alertas públicos; não é uma confirmação de autenticidade por lote.",
    }
