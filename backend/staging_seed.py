"""STAGING ONLY — creates fictitious accounts via the real API and fictitious approved orders.
Never run in production. Idempotent. Usage: python staging_seed.py"""
import asyncio, os, uuid
from datetime import datetime, timedelta, timezone
import httpx
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient

load_dotenv(os.path.join(os.path.dirname(__file__), '.env'))
assert os.environ.get('DB_NAME', '').endswith('_staging'), 'Seed permitido somente no banco de staging.'
BASE = 'http://localhost:8001/api'
PW = 'Teste@Staging2026'
ACCOUNTS = {
    'stg.teste.a@example.com': ('Conta A Fictícia', 'annual', 0),
    'stg.teste.b@example.com': ('Conta B Fictícia', 'monthly', 0),
    'stg.teste.expirada@example.com': ('Conta Expirada', 'monthly', 60),
    'stg.teste.semplano@example.com': ('Conta Sem Plano', None, 0),
}

async def main():
    db = AsyncIOMotorClient(os.environ['MONGO_URL'])[os.environ['DB_NAME']]
    async with httpx.AsyncClient(timeout=20) as c:
        for email, (nome, plan, days_ago) in ACCOUNTS.items():
            if not await db.users.find_one({'email': email}):
                r = await c.post(f'{BASE}/auth/registrar', json={'email': email, 'senha': PW, 'nome': nome})
                print(email, 'registrar', r.status_code)
            user = await db.users.find_one({'email': email})
            uid = user['user_id']
            if plan and not await db.commercial_orders.find_one({'user_id': uid, 'staging_seed': True}):
                paid = datetime.now(timezone.utc) - timedelta(days=days_ago)
                await db.commercial_orders.insert_one({'_id': f'stg-{uuid.uuid4()}', 'user_id': uid, 'plan': plan,
                    'cents': 0, 'state': 'approved', 'paid_at': paid, 'payment_id': f'FICTICIO-STAGING-{uid}', 'staging_seed': True})
            print(email, uid, plan or 'sem plano')

asyncio.run(main())
