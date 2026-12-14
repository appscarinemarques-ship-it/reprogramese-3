# Jejum Inteligente: acesso liberado para todas as contas autenticadas (iteração 6)
import os
import requests
import pytest

BASE_URL = os.environ.get('RP_TEST_BASE_URL', '').rstrip('/')
if not BASE_URL:
    pytest.skip('Defina RP_TEST_BASE_URL para um servidor exclusivo de testes.', allow_module_level=True)



def _token(email, senha):
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": email, "senha": senha}, timeout=20)
    if r.status_code != 200:
        pytest.skip(f"login falhou {r.status_code} {r.text[:200]}")
    d = r.json()
    return d.get('token') or d.get('access_token'), d


def test_jejum_unauthenticated():
    r = requests.get(f"{BASE_URL}/api/jejum/acesso", timeout=20)
    assert r.status_code in (401, 403)


def test_jejum_enabled_for_common_account():
    tok, d = _token("teste.homologacao@example.com", "Teste@2026!")
    r = requests.get(f"{BASE_URL}/api/jejum/acesso", headers={"Authorization": f"Bearer {tok}"}, timeout=20)
    assert r.status_code == 200, r.text
    data = r.json()
    assert data['enabled'] is True
    assert isinstance(data['user_id'], str) and data['user_id']
    assert data['current_week'] is None or 1 <= data['current_week'] <= 12
    assert 'no-store' in r.headers.get('cache-control', '')
