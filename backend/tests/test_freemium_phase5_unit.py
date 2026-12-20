"""No network or real DB. Exercise metric calculations, strict payload and endpoint writes."""
import asyncio, sys, os, calendar
from pathlib import Path
from datetime import datetime, timezone, timedelta
from types import ModuleType, SimpleNamespace
from unittest.mock import patch
from pydantic import ValidationError
from fastapi import HTTPException
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
auth=ModuleType('routes.authz');auth.authenticated_user_id=lambda req:req.uid
commercial=ModuleType('routes.commercial');commercial.PLANS={'annual':{'months':12}}
commercial.aware=lambda v:v if v.tzinfo else v.replace(tzinfo=timezone.utc)
def add_months(d,n):
    y,m=divmod(d.year*12+d.month-1+n,12);return d.replace(year=y,month=m+1,day=min(d.day,calendar.monthrange(y,m+1)[1]))
commercial.add_months=add_months
with patch.dict(sys.modules,{'routes.authz':auth,'routes.commercial':commercial}):
    from routes import freemium_metrics as fm
from routes.ai_usage import reserve_ai_call,reservation_key
from test_ai_usage_unit import Collection
now=datetime(2026,12,19,tzinfo=timezone.utc)
def order(days,cents=14700):return {'state':'approved','paid_at':now-timedelta(days=days),'plan':'annual','cents':cents}
class Rows:
    def __init__(self,rows):self.rows=rows
    async def aggregate(self,p,**kw):
        for r in self.rows:yield r
class Analytics:
    def __init__(self):self.row=None;self.last=None
    async def find_one(self,q,projection):return {'_id':'F'} if self.row and self.row['enabled'] and self.row['expires']>q['expires']['$gt'] else None
    async def delete_one(self,q):self.row=None
    async def update_one(self,q,p,upsert=False):
        self.last=(q,p,upsert)
        if upsert:self.row={'enabled':True,'expires':now+timedelta(days=30)};return SimpleNamespace(matched_count=1)
        return SimpleNamespace(matched_count=int(bool(self.row)))
class Quota(Collection):
    async def update_one(self,q,u,upsert=False):
        if u.get('$inc',{}).get('count')==-1:
            self.rows[q['_id']]['count']-=1;return SimpleNamespace(modified_count=1)
        return await super().update_one(q,u,upsert)
async def main():
    rows=[{'created_at':now.isoformat(),'orders':[],'journey':[{'week_id':1,'updated_at':now.isoformat(),'state':{'completedDays':[True]*7}}],'observation':[{'enabled':True,'expires':now+timedelta(days=1),'events':[{'day':'2026-12-19','module':'planos'},{'day':'2026-12-18','module':'jornada'},{'day':'2026-12-18','module':'jornada'},{'day':'2026-10-01','module':'biblioteca'}]}]}, {'created_at':now-timedelta(days=4),'orders':[order(1)]}, {'orders':[order(2,0)]}, {'orders':[order(400),{'state':'pending','checkout_url':True,'created_at':now-timedelta(days=8)}]}, {'orders':[{'state':'approved','paid_at':'broken'}]}]
    db=SimpleNamespace(users=Rows(rows),ai_request_budget=Rows([{'_id':'cora__free','attempts':3,'accounts':2}]))
    out=await fm.report(db,now)
    assert (out['accounts'],out['essential'],out['premium'],out['unknown'],out['expired'])==(5,2,2,1,1)
    assert (out['premium_paid_history'],out['premium_only_promo'],out['ever_paid'],out['ever_paid_pct'])==(1,1,2,50)
    assert out['new_30d']==2 and out['new_paid_30d']==1 and out['new_paid_pct_30d'] is None
    assert out['essential_week1_completed']==1 and out['journey_7d']==1 and out['pending_link_7d_accounts']==1
    assert out['observed_30d']==1 and out['returning_30d']==1 and out['modules']['jornada']==1 and out['modules']['biblioteca']==0
    assert out['free_ai_reservations']['cora__free']['attempts']==3
    for model,payload in [(fm.Consent,{'enabled':'true'}),(fm.Visit,{'module':'glp1'}),(fm.Visit,{'module':'planos','url':'private'})]:
        try:model(**payload)
        except ValidationError:pass
        else:raise AssertionError('unapproved field accepted')
    analytics=Analytics();req=SimpleNamespace(uid='F',app=SimpleNamespace(state=SimpleNamespace(db=SimpleNamespace(freemium_analytics=analytics))));response=SimpleNamespace(headers={})
    with patch.object(fm,'now',return_value=now),patch.dict(os.environ,{'RP_FREEMIUM_STAGING':'true','ENVIRONMENT':'staging','RP_FREEMIUM_ANALYTICS_ENABLED':'true'}):
        assert not (await fm.consent(req,response))['enabled'];assert not (await fm.visit(fm.Visit(module='planos'),req,response))['recorded'];assert not analytics.last[2]
        assert (await fm.save_consent(fm.Consent(enabled=True),req,response))['enabled'];assert (await fm.visit(fm.Visit(module='planos'),req,response))['recorded'];assert '$setUnion' in str(analytics.last)
        await fm.save_consent(fm.Consent(enabled=False),req,response);assert not (await fm.visit(fm.Visit(module='planos'),req,response))['recorded'];assert response.headers['Cache-Control']=='private, no-store'
        with patch.dict(os.environ,{'RP_FREEMIUM_ANALYTICS_ENABLED':'false'}):
            assert not (await fm.visit(fm.Visit(module='planos'),req,response))['recorded']
    commercial.status=lambda *a: asyncio.sleep(0,result={'active':False})
    q=SimpleNamespace(ai_request_budget=Quota())
    with patch.dict(sys.modules,{'routes.commercial':commercial}),patch.dict(os.environ,{'RP_FREEMIUM_STAGING':'true','RP_AI_CORA_GLOBAL_MONTHLY_LIMIT':'1','RP_AI_CORA_MONTHLY_LIMIT':'40'}):
        await reserve_ai_call(q,'A','cora',now)
        try:await reserve_ai_call(q,'B','cora',now)
        except HTTPException as e:assert e.status_code==429
        else:raise AssertionError('global ceiling exceeded')
        assert q.ai_request_budget.rows[reservation_key('B','cora__free','lifetime')]['count']==0
    print('PASS phase 5: metrics and unknown/promo separation, activity windows, strict opt-in/opt-out and denied-global reservation refund (simulated).')
if __name__=='__main__':asyncio.run(main())
