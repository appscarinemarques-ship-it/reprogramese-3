# Iteration 7: "tudo livre" - jejum, biblioteca, meu momento access open for common accounts
import json
import uuid
import pytest
import requests

import os
from pathlib import Path
BASE_URL = os.environ.get('RP_TEST_BASE_URL', '').rstrip('/')
if not BASE_URL:
    pytest.skip('Defina RP_TEST_BASE_URL para um servidor exclusivo de testes.', allow_module_level=True)
CATALOG = json.loads((Path(__file__).resolve().parents[1]/'data/ebooks/catalog.json').read_text(encoding='utf-8'))



@pytest.fixture(scope="module")
def fresh_client():
    # Fresh common account without plan/profile
    email = f"test_livre_{uuid.uuid4().hex[:8]}@example.com"
    r = requests.post(f"{BASE_URL}/api/auth/registrar", json={"nome": "TEST_Livre", "email": email, "senha": "Teste@2026!"})
    assert r.status_code in (200, 201), r.text
    d = r.json()
    s = requests.Session()
    s.headers.update({"Authorization": f"Bearer {d['token']}"})
    s.uid = d['user_id']
    print("CREATED_UID", d['user_id'])
    return s


@pytest.fixture(scope="module")
def homolog_client():
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": "teste.homologacao@example.com", "senha": "Teste@2026!"})
    if r.status_code != 200:
        pytest.skip("login failed")
    s = requests.Session()
    s.headers.update({"Authorization": f"Bearer {r.json()['token']}"})
    return s


@pytest.mark.parametrize("who", ["fresh_client", "homolog_client"])
def test_jejum_acesso(who, request):
    s = request.getfixturevalue(who)
    r = s.get(f"{BASE_URL}/api/jejum/acesso")
    assert r.status_code == 200
    assert r.json()["enabled"] is True


@pytest.mark.parametrize("who", ["fresh_client", "homolog_client"])
def test_meu_momento_acesso(who, request):
    s = request.getfixturevalue(who)
    r = s.get(f"{BASE_URL}/api/meu-momento/acesso")
    assert r.status_code == 200
    assert r.json()["enabled"] is True


@pytest.mark.parametrize("who", ["fresh_client", "homolog_client"])
def test_biblioteca_acesso(who, request):
    s = request.getfixturevalue(who)
    r = s.get(f"{BASE_URL}/api/biblioteca/acesso")
    assert r.status_code == 200
    d = r.json()
    assert d["enabled"] is True and d["journey_complete"] is True


def test_catalog_has_9_books():
    assert len(CATALOG) == 9


@pytest.mark.parametrize("book_id", [b["id"] for b in CATALOG])
def test_biblioteca_pdf_download(book_id, fresh_client):
    r = fresh_client.get(f"{BASE_URL}/api/biblioteca/livros/{book_id}")
    assert r.status_code == 200, f"{book_id}: {r.status_code} {r.text[:200]}"
    assert "application/pdf" in r.headers.get("content-type", "")
    assert r.content[:4] == b"%PDF"


def test_unauthenticated_blocked():
    r = requests.get(f"{BASE_URL}/api/biblioteca/acesso")
    assert r.status_code in (401, 403)
