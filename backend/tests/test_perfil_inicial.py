# Perfil inicial (configuração etapas 1-3) - ReprogrAme-se: whatsapp opcional, uso_glp1, imc, config_complete
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get('RP_TEST_BASE_URL', '').rstrip('/')
if not BASE_URL:
    pytest.skip('Defina RP_TEST_BASE_URL para um servidor exclusivo de testes.', allow_module_level=True)
CREATED_USER_IDS = []


def _register():
    email = f"test_perfil_{uuid.uuid4().hex[:8]}@example.com"
    r = requests.post(f"{BASE_URL}/api/auth/registrar", json={"nome": "TEST_Perfil", "email": email, "senha": "Teste@2026!"})
    assert r.status_code == 200, r.text
    d = r.json()
    CREATED_USER_IDS.append(d["user_id"])
    s = requests.Session()
    s.headers.update({"Authorization": f"Bearer {d['token']}", "Content-Type": "application/json"})
    return s, d["user_id"]


@pytest.fixture(scope="module")
def user():
    return _register()


def test_status_initial_incomplete(user):
    s, uid = user
    r = s.get(f"{BASE_URL}/api/configuracao/status/{uid}")
    assert r.status_code == 200
    assert r.json()["config_complete"] is False


def test_status_requires_auth(user):
    _, uid = user
    r = requests.get(f"{BASE_URL}/api/configuracao/status/{uid}")
    assert r.status_code == 401


def test_status_other_user_forbidden(user):
    s, _ = user
    r = s.get(f"{BASE_URL}/api/configuracao/status/{uuid.uuid4()}")
    assert r.status_code == 403


def test_etapa2_before_etapa1_forbidden():
    s, uid = _register()
    r = s.post(f"{BASE_URL}/api/configuracao/etapa2/{uid}", json={"peso": 80, "altura": 165, "uso_glp1": "nao_uso", "sintomas": []})
    assert r.status_code == 403


def test_full_flow_whatsapp_empty(user):
    s, uid = user
    r1 = s.post(f"{BASE_URL}/api/configuracao/etapa1/{uid}", json={
        "nome": "TEST_Ana", "data_nascimento": "1985-05-10", "whatsapp": "", "objetivo_principal": "Emagrecer com saúde"})
    assert r1.status_code == 200, r1.text
    r2 = s.post(f"{BASE_URL}/api/configuracao/etapa2/{uid}", json={"peso": 80, "altura": 165, "uso_glp1": "uso_atual", "sintomas": []})
    assert r2.status_code == 200, r2.text
    d = s.get(f"{BASE_URL}/api/configuracao/dados-completos/{uid}").json()
    assert d["perfil"]["whatsapp"] == ""
    assert d["perfil"]["objetivo_principal"] == "Emagrecer com saúde"
    assert d["saude"]["imc"] == 29.4
    assert d["saude"]["uso_glp1"] == "uso_atual"
    st = s.get(f"{BASE_URL}/api/configuracao/status/{uid}").json()
    assert st["config_complete"] is False and st["etapas_completas"] == [1, 2]
    r3 = s.post(f"{BASE_URL}/api/configuracao/etapa3/{uid}", json={"meta_selecionada": "Emagrecer com saúde", "frase_intencao": "Iniciando o Método 4R"})
    assert r3.status_code == 200
    st = s.get(f"{BASE_URL}/api/configuracao/status/{uid}").json()
    assert st["config_complete"] is True


def test_etapa1_whatsapp_omitted():
    s, uid = _register()
    r = s.post(f"{BASE_URL}/api/configuracao/etapa1/{uid}", json={
        "nome": "TEST_B", "data_nascimento": "1990-01-01", "objetivo_principal": "Mais energia e equilíbrio metabólico"})
    assert r.status_code == 200


def test_etapa2_invalid_glp1_rejected(user):
    s, uid = user
    r = s.post(f"{BASE_URL}/api/configuracao/etapa2/{uid}", json={"peso": 80, "altura": 165, "uso_glp1": "talvez", "sintomas": []})
    assert r.status_code == 422


def test_etapa1_missing_objetivo_rejected(user):
    s, uid = user
    r = s.post(f"{BASE_URL}/api/configuracao/etapa1/{uid}", json={"nome": "TEST_Ana", "data_nascimento": "1985-05-10", "objetivo_principal": ""})
    assert r.status_code == 400


def test_etapa2_zero_altura_rejected(user):
    s, uid = user
    r = s.post(f"{BASE_URL}/api/configuracao/etapa2/{uid}", json={"peso": 80, "altura": 0, "uso_glp1": "nao_uso", "sintomas": []})
    assert r.status_code == 400, f"{r.status_code} {r.text}"
