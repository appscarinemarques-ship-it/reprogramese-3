"""Offline unit tests for profile and annual commercial flows; no real database or provider."""
import asyncio, copy, os, sys, importlib.util
from pathlib import Path
from types import ModuleType, SimpleNamespace
from unittest.mock import patch
from fastapi import HTTPException
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

def load(name):
    spec=importlib.util.spec_from_file_location('ux_test_'+name, ROOT/'routes'/f'{name}.py')
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod);return mod

class Users:
    def __init__(self):
        self.rows={'A': {'user_id':'A','configuracao_inicial':{'config_complete':True,'etapa_atual':4,'etapas_completas':[1,2,3]},'perfil_saude':{'peso_inicial':91,'peso':85,'altura':168,'other_field':'preserved'},'metas':{'meta_principal':'mais_energia','frase_intencao':'Minha intenção'},'progress':'keep'}, 'B':{'user_id':'B','configuracao_inicial':{'config_complete':False}}}
    async def update_one(self,q,u,**kwargs):
        assert not kwargs.get('upsert'); row=self.rows.get(q['user_id']);
        if not row or row['configuracao_inicial']['config_complete']!=q['configuracao_inicial.config_complete']: return SimpleNamespace(matched_count=0)
        for k,v in u['$set'].items():
            obj=row;bits=k.split('.')
            for part in bits[:-1]: obj=obj.setdefault(part,{})
            obj[bits[-1]]=v
        return SimpleNamespace(matched_count=1)

async def expect(code,coro):
    try: await coro
    except HTTPException as e: assert e.status_code==code,(e.status_code,code)
    else: raise AssertionError(f'expected HTTP {code}')

async def main():
    auth=ModuleType('routes.authz')
    auth.authenticated_user_id=lambda req:req.uid
    def require_owner(req,uid):
        if req.uid!=uid: raise HTTPException(403)
        return uid
    auth.require_owner=require_owner
    mongo=ModuleType('pymongo.errors');mongo.DuplicateKeyError=type('DuplicateKeyError',(Exception,),{})
    with patch.dict(sys.modules,{'routes.authz':auth,'pymongo.errors':mongo}):
        profile=load('configuracao_inicial');commercial=load('commercial')
        users=Users();profile.set_db(SimpleNamespace(users=users)); before=copy.deepcopy(users.rows)
        req=SimpleNamespace(uid='A',app=SimpleNamespace(state=SimpleNamespace(db=SimpleNamespace())))
        p=profile.Etapa1Perfil(nome='Nome atualizado',data_nascimento='1980-01-01',whatsapp='',objetivo_principal='bem estar')
        await expect(403,profile.editar_perfil('B',p,req));assert users.rows==before
        await expect(409,profile.editar_perfil('B',p,SimpleNamespace(uid='B')));assert users.rows==before
        await profile.editar_perfil('A',p,req)
        await profile.editar_saude('A',profile.EditarSaude(peso=80,altura=168,sintomas=['Fadiga'],meta_selecionada='melhorar_sono'),req)
        a=users.rows['A'];assert a['configuracao_inicial']==before['A']['configuracao_inicial'];assert a['progress']=='keep';assert a['perfil_saude']['peso_inicial']==91 and a['perfil_saude']['other_field']=='preserved';assert a['metas']=={'meta_principal':'melhorar_sono','frase_intencao':'Minha intenção'};assert a['perfil_saude']['peso']==80
        await profile.editar_saude('A',profile.EditarSaude(sintomas=[]),req);assert a['perfil_saude']['peso']==80
        await expect(400,profile.editar_saude('A',profile.EditarSaude(peso=80,sintomas=[]),req))
        try: profile.EditarSaude(peso=0,altura=168,sintomas=[])
        except ValueError: pass
        else: raise AssertionError('invalid weight accepted')
        async def forbid(*args,**kwargs): raise AssertionError('provider must never run in this test')
        commercial.provider=forbid
        with patch.dict(os.environ,{'ENABLE_CHECKOUT':'false'}):
            catalog=await commercial.plans(req);assert catalog=={'plans':{'annual':{'name':'Anual','cents':14700,'months':12}},'checkout_enabled':False,'founder_available':False}
            await expect(503,commercial.checkout(commercial.Checkout(plan='annual'),req))
        with patch.dict(os.environ,{'ENABLE_CHECKOUT':'true'}):
            assert (await commercial.plans(req))['checkout_enabled'] is True
            for old in ['founder','monthly','unknown']: await expect(400,commercial.checkout(commercial.Checkout(plan=old),req))
        assert commercial.PLANS['founder']['cents']==9700 and commercial.PLANS['monthly']['months']==1
        # Historical annual/monthly/founder access remains calculable with original durations.
        rows=[{'_id':'old','user_id':'A','state':'approved','paid_at':datetime(2020,1,1,tzinfo=timezone.utc),'plan':'founder'},{'_id':'old2','user_id':'A','state':'approved','paid_at':datetime(2020,2,1,tzinfo=timezone.utc),'plan':'monthly'}]
        async def to_list(_): return rows.copy()
        db=SimpleNamespace(commercial_orders=SimpleNamespace(find=lambda q:SimpleNamespace(to_list=to_list)))
        assert (await commercial.status(db,'A'))['expires_at'].startswith('2021-02-01')
    print('PASS: profile owner guard, completed-profile filter, metadata and baseline preservation, target save, optional measurements, annual catalog, checkout disabled, old new purchases denied, historical expiry unchanged. Fake DB and identity only.')

if __name__=='__main__':asyncio.run(main())
