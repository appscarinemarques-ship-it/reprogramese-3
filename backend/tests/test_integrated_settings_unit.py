"""Offline tests of canonical settings and weight. No MongoDB, AI or provider calls."""
import asyncio, copy, json, sys
from pathlib import Path
from types import ModuleType, SimpleNamespace
from unittest.mock import patch
from fastapi import HTTPException
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
class Collection:
    def __init__(self,rows): self.rows=rows
    async def find_one(self,q,projection=None,sort=None):
        rows=[r for r in self.rows if r['user_id']==q['user_id']]
        if 'weight' in q: rows=[r for r in rows if isinstance(r.get('weight'),(int,float)) and r['weight']>0]
        if sort: rows.sort(key=lambda r:r['date'],reverse=True)
        return copy.deepcopy(rows[0]) if rows else None
    async def update_one(self,q,u,upsert=False):
        r=next((r for r in self.rows if r['user_id']==q['user_id']),None)
        if r is None and upsert: r={'user_id':q['user_id']};self.rows.append(r)
        if r is None:return SimpleNamespace(matched_count=0)
        if isinstance(u,list):
            if 'peso_inicial' not in r['perfil_saude']:r['perfil_saude']['peso_inicial']=r['perfil_saude']['peso']
        else:
            for k,v in u['$set'].items():
                o=r;parts=k.split('.')
                for a in parts[:-1]:o=o.setdefault(a,{})
                o[parts[-1]]=copy.deepcopy(v)
        return SimpleNamespace(matched_count=1)
async def expect(code,call):
    try: await call
    except HTTPException as e: assert e.status_code==code
    else: raise AssertionError(code)
async def main():
    auth=ModuleType('routes.authz');auth.authenticated_user_id=lambda r:r.uid
    def require_owner(r,uid):
        if r.uid!=uid:raise HTTPException(403)
    auth.require_owner=require_owner
    mongo=ModuleType('pymongo.errors');mongo.DuplicateKeyError=type('DuplicateKeyError',(Exception,),{})
    journey=ModuleType('routes.journey_v2');journey.journey_summary_for_user=lambda *a:None
    with patch.dict(sys.modules,{'routes.authz':auth,'pymongo.errors':mongo,'routes.journey_v2':journey}):
        from routes import configuracao_inicial as c, progresso as p
        users=Collection([{'user_id':'A','perfil_saude':{'peso':85,'peso_inicial':90,'altura':170},'metas':{'meta_principal':'melhorar_sono'},'configuracao_inicial':{'config_complete':True}},{'user_id':'B'}]);prefs=Collection([{'user_id':'A','allergens':['leite'],'glp1':{'keep':True}},{'user_id':'B','allergens':['ovo']}]); daily=Collection([{'user_id':'A','date':'2026-12-17','weight':84}]);progress=Collection([{'user_id':'A','date':'2026-12-18','weight':82},{'user_id':'B','date':'2026-12-19','weight':30}]);db=SimpleNamespace(users=users,reprograme_preferences=prefs,reprograme_daily=daily,reprograme_progress=progress);c.set_db(db);req=SimpleNamespace(uid='A')
        legacy=json.loads((await c.get_integrated_preferences('A',req)).body);assert legacy['legacy_restrictions']==['milk'] and legacy['goal']=='melhorar_sono'
        model=c.IntegratedPreferences(food_consent=True,restrictions=['lactose','lactose','egg'],hide_weight=True)
        await expect(403,c.save_integrated_preferences('B',model,req));assert prefs.rows[1]['allergens']==['ovo']
        saved=json.loads((await c.save_integrated_preferences('A',model,req)).body);assert saved['restrictions']==['egg','lactose'] and saved['hide_weight'];assert prefs.rows[0]['glp1']=={'keep':True};assert prefs.rows[0]['allergens']==['leite','ovo']
        await expect(422,c.save_integrated_preferences('A',c.IntegratedPreferences(food_consent=False,restrictions=['milk'],hide_weight=True),req))
        await c.save_integrated_preferences('A',c.IntegratedPreferences(food_consent=False,restrictions=[],hide_weight=False),req);assert prefs.rows[0]['allergens']==[] and not prefs.rows[0]['food_profile']['food_consent']
        await c.editar_saude('A',c.EditarSaude(altura=169,sintomas=[]),req);assert users.rows[0]['perfil_saude']['peso']==85 and users.rows[0]['perfil_saude']['peso_inicial']==90
        await p.sync_profile_weight(db,'A');assert users.rows[0]['perfil_saude']['peso']==82
        await expect(403,c.measurement_reference('B',req));ref=json.loads((await c.measurement_reference('A',req)).body);assert ref['weight']==82 and ref['height']==169
        progress.rows=[r for r in progress.rows if r['user_id']!='A'];await p.sync_profile_weight(db,'A');assert users.rows[0]['perfil_saude']['peso']==84
        daily.rows=[];await p.sync_profile_weight(db,'A');assert users.rows[0]['perfil_saude']['peso']==90 and users.rows[0]['perfil_saude']['peso_inicial']==90
    print('PASS: owner isolation, legacy migration, consent revocation, GLP-1 preserved, height-only edits, latest weight including legacy and fallback after deletion. Simulated DB.')
if __name__=='__main__':asyncio.run(main())
