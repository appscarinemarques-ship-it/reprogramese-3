"""Testes determinísticos do conector de alertas Anvisa.

Execução:
    python3 backend/tests/test_glp1_seguranca.py
    python3 backend/tests/test_glp1_seguranca.py --live

O modo normal não depende da rede: injeta uma resposta oficial controlada em memória.
O modo --live tenta carregar a fonte configurada e aceita HTTP 403/indisponibilidade como
estado operacional, sem converter isso em resultado de segurança.
"""
import argparse
import asyncio
import os
import sys
import time
import unittest
from unittest.mock import AsyncMock, Mock, patch

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import routes.glp1_seguranca as source


OFFICIAL_FIXTURE = [
    {
        "title": "Alerta oficial de recolha — medicamento GLP-1",
        "url": "https://www.gov.br/anvisa/alerta-teste",
        "text": "A Anvisa informa o recolhimento do produto semaglutida. Lote AB-123-XY.",
    }
]


class FakeResponse:
    def __init__(self, status=200, body="<html></html>"):
        self.status = status
        self.headers = {}
        self.request_info = Mock()
        self.history = ()
        self._body = body

    async def __aenter__(self):
        return self

    async def __aexit__(self, *args):
        return False

    def raise_for_status(self):
        if self.status >= 400:
            raise RuntimeError(f"HTTP {self.status}")

    async def text(self, errors="replace"):
        return self._body


class FakeSession:
    def __init__(self, timeout_failures=0, status=200):
        self.calls = 0
        self.timeout_failures = timeout_failures
        self.status = status

    def get(self, url, timeout=None):
        self.calls += 1
        if self.calls <= self.timeout_failures:
            raise asyncio.TimeoutError()
        return FakeResponse(status=self.status)


class AnvisaSourceTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        source._cache.update({"alerts": OFFICIAL_FIXTURE, "expires_at": time.monotonic() + 600, "error": None})

    async def test_diagnostic_reports_active_cache(self):
        status = await source.source_status()
        self.assertEqual(status["source"], "Anvisa")
        self.assertTrue(status["cache_active"])
        self.assertEqual(status["cached_alerts"], 1)
        self.assertIsNone(status["cache_error"])
        self.assertIn("não é uma confirmação", status["scope"])

    async def test_lot_found_in_official_alert(self):
        result = await source.verify_lot(source.MedicationVerificationPayload(lot="AB123XY"))
        self.assertEqual(result["status"], "lote_alerta_oficial")
        self.assertFalse(result["canConfirmAuthenticity"])
        self.assertEqual(result["sourceUrl"], OFFICIAL_FIXTURE[0]["url"])
        self.assertIn("alerta", result["title"].lower())

    async def test_lot_not_found_is_inconclusive(self):
        result = await source.verify_lot(source.MedicationVerificationPayload(lot="NAOEXISTE999"))
        self.assertEqual(result["status"], "nao_conclusivo_oficial")
        self.assertFalse(result["canConfirmAuthenticity"])
        self.assertIn("não confirma", result["message"])

    async def test_empty_lot_does_not_query_source(self):
        with patch.object(source, "_load_alerts", new_callable=AsyncMock) as load_alerts:
            result = await source.verify_lot(source.MedicationVerificationPayload(lot="   "))
        self.assertEqual(result["status"], "dados_insuficientes")
        load_alerts.assert_not_awaited()

    async def test_source_unavailable_is_explicit(self):
        with patch.object(source, "_load_alerts", new_callable=AsyncMock, side_effect=RuntimeError("HTTP 403")):
            result = await source.verify_lot(source.MedicationVerificationPayload(lot="AB123XY"))
        self.assertEqual(result["status"], "fonte_indisponivel")
        self.assertFalse(result["canConfirmAuthenticity"])
        self.assertIn("consultar a Anvisa", result["title"])

    async def test_normalization_ignores_accents_and_separators(self):
        self.assertEqual(source.normalize("lote AB-123-XY"), "AB123XY")
        self.assertEqual(source.normalize("Lóte ab 123 xy"), "AB123XY")

    async def test_timeout_retries_and_recovers(self):
        session = FakeSession(timeout_failures=2)
        with patch.object(source, "RETRY_BASE_DELAY", 0):
            body = await source._get_text(session, "https://anvisa.example/alertas")
        self.assertEqual(body, "<html></html>")
        self.assertEqual(session.calls, 3)

    async def test_timeout_after_all_retries_is_raised(self):
        session = FakeSession(timeout_failures=10)
        with patch.object(source, "RETRY_BASE_DELAY", 0):
            with self.assertRaises(asyncio.TimeoutError):
                await source._get_text(session, "https://anvisa.example/alertas")
        self.assertEqual(session.calls, source.RETRY_ATTEMPTS)

    async def test_http_403_retries_and_notifies_once(self):
        session = FakeSession(status=403)
        notify = AsyncMock()
        with patch.object(source, "RETRY_BASE_DELAY", 0), patch.object(source, "_notify_anvisa_403", notify):
            with self.assertRaises(Exception):
                await source._get_text(session, "https://anvisa.example/alertas")
        self.assertEqual(session.calls, source.RETRY_ATTEMPTS)
        notify.assert_awaited_once_with("https://anvisa.example/alertas", source.RETRY_ATTEMPTS)

    async def test_email_alert_uses_smtp_and_respects_cooldown(self):
        source._last_403_alert_monotonic = time.monotonic() - 3601
        sender = Mock()
        with patch.dict(os.environ, {"SMTP_HOST": "smtp.example", "ANVISA_ALERT_EMAIL_TO": "ops@example.com"}), patch.object(source, "_send_email_sync", sender), patch.object(source, "EMAIL_COOLDOWN_SECONDS", 3600):
            await source._notify_anvisa_403("https://anvisa.example/alertas", 3)
            await source._notify_anvisa_403("https://anvisa.example/alertas", 3)
        sender.assert_called_once()
        self.assertIsNotNone(source._cache["last_email_alert"])


async def live_diagnostic():
    """Tenta carregar a fonte real e imprime o estado final do cache."""
    source._cache.update({"alerts": [], "expires_at": 0.0, "error": None})
    try:
        alerts = await source._load_alerts()
        outcome = f"consulta concluída; alertas carregados={len(alerts)}"
    except Exception as exc:  # 403, timeout ou manutenção são estados operacionais esperados.
        outcome = f"consulta não concluída ({type(exc).__name__}: {exc})"
    status = await source.source_status()
    print(f"LIVE_DIAGNOSTIC: {outcome}")
    print(f"CACHE_STATUS: active={status['cache_active']} alerts={status['cached_alerts']} error={status['cache_error']}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--live", action="store_true", help="Tenta consultar a fonte pública real da Anvisa")
    args = parser.parse_args()
    if args.live:
        asyncio.run(live_diagnostic())
    result = unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(AnvisaSourceTests))
    raise SystemExit(0 if result.wasSuccessful() else 1)


if __name__ == "__main__":
    main()
