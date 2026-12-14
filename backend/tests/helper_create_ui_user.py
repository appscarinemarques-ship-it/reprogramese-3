# Helper: cria conta TEST_ com perfil completo para testes de UI (iteração 6)
import os, uuid, requests, json
BASE_URL = [l.split('=',1)[1].strip() for l in open('/app/frontend/.env') if l.startswith('REACT_APP_BACKEND_URL=')][0].rstrip('/')
email = f"test_ui_nav_{uuid.uuid4().hex[:8]}@example.com"
r = requests.post(f"{BASE_URL}/api/auth/registrar", json={"nome": "TEST_Nav", "email": email, "senha": "Teste@2026!"})
d = r.json(); uid = d['user_id']
s = requests.Session(); s.headers.update({"Authorization": f"Bearer {d['token']}"})
print(s.post(f"{BASE_URL}/api/configuracao/etapa1/{uid}", json={"nome": "TEST_Nav", "data_nascimento": "1985-05-10", "whatsapp": "", "objetivo_principal": "Emagrecer com saúde"}).status_code)
print(s.post(f"{BASE_URL}/api/configuracao/etapa2/{uid}", json={"peso": 80, "altura": 165, "uso_glp1": "nao_uso", "sintomas": []}).status_code)
print(s.post(f"{BASE_URL}/api/configuracao/etapa3/{uid}", json={"meta_selecionada": "Emagrecer com saúde", "frase_intencao": "Iniciando"}).status_code)
print(json.dumps({"email": email, "user_id": uid}))
