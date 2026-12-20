#!/usr/bin/env python3
"""Read-only staging inventory for a single existing deletion protocol. No delete/update functions."""
import argparse
import asyncio
import json
import os
from pathlib import Path

USER_ID = '''users perfis perfil_nutricional reprograme_profiles jornada jornada_perfil jornada_registros journey_v2_states dias_gerados semanas_geradas daily_symptoms questionnaire_results radar_diario radar_menopausa painel_tarefas painel_acesso_rapido reprograme_daily reprograme_progress historico_peso nutrition_meals nutrition_goals reprograme_nutrition_meals reprograme_food_workspace reprograme_recipe_choices reprograme_substitutions favoritos listas_compras planos_semanais reprograme_glp1_applications reprograme_glp1_purchases reprograme_glp1_symptoms reprograme_preferences insights_feedback community_members notification_preferences push_subscriptions reprograme_push_subscriptions reprograme_push_deliveries account_sync commercial_orders founder_slots promo_attempts'''.split()
REVIEW = {'ai_request_budget', 'auth_attempts', 'revoked_sessions', 'receitas', 'admin_audit', 'cora_prompt_audit', 'cora_prompt_versions'}
SHARED = {'app_settings', 'cora_settings', 'cora_feedback', 'status_checks'}
FINANCIAL = {'commercial_orders', 'founder_slots', 'promo_attempts', 'commercial_checkout_claims', 'privacy_deletion_requests', 'users', 'admin_crm'}


def selectors(uid):
    if not isinstance(uid, str) or not uid or len(uid) > 200:
        raise ValueError('Identidade inválida')
    result = {name: {'user_id': uid} for name in USER_ID}
    result.update({name: {'_id': uid} for name in ('cora_memory','admin_crm','commercial_checkout_claims','privacy_deletion_requests','freemium_analytics')})
    result['beta_feedback'] = {'owner': uid}
    result['admin_audit'] = {'$or': [{'actor': uid}, {'target': uid}]}
    result['cora_prompt_audit'] = {'actor': uid}
    result['cora_prompt_versions'] = {'created_by': uid}
    return result


async def inventory(db, protocol):
    request = await db.privacy_deletion_requests.find_one({'request_id': protocol}, {'_id': 1, 'status': 1})
    if not request or request.get('status') != 'requested':
        raise ValueError('Protocolo pendente não encontrado')
    uid = request['_id']
    if not await db.users.find_one({'user_id': uid}, {'_id': 1}):
        raise ValueError('Conta não encontrada; revisão manual necessária')
    plans = selectors(uid)
    names = set(await db.list_collection_names())
    rows = []
    for name in sorted(names & plans.keys()):
        rows.append({'collection': name, 'matched': await db[name].count_documents(plans[name]),
                     'classification': 'retention_review' if name in FINANCIAL or name in REVIEW else 'owner_candidate'})
    return {'mode': 'read_only', 'matched_collections': rows, 'known_not_present': sorted(plans.keys()-names),
            'manual_review': sorted(names & REVIEW), 'shared_review': sorted(names & SHARED),
            'unmapped_collections': sorted(names - plans.keys() - REVIEW - SHARED),
            'external_and_local_review_required': True, 'deletion_authorized': False}


async def main(protocol):
    from dotenv import load_dotenv
    load_dotenv(Path(__file__).resolve().parents[1] / '.env')
    if os.getenv('ENVIRONMENT', '').lower() not in {'staging', 'test', 'testing'}:
        raise SystemExit('Permitido somente em staging/teste com banco separado.')
    from motor.motor_asyncio import AsyncIOMotorClient
    client = AsyncIOMotorClient(os.environ['MONGO_URL'], serverSelectionTimeoutMS=5000)
    try:
        print(json.dumps(await inventory(client[os.environ['DB_NAME']], protocol), ensure_ascii=False, indent=2))
    finally:
        client.close()


if __name__ == '__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--protocol', required=True, help='Protocolo de uma solicitação em conta de teste')
    asyncio.run(main(p.parse_args().protocol))
