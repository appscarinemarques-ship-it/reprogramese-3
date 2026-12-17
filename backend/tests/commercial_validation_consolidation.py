import ast, os, re, unittest
from pathlib import Path
from urllib.parse import urlparse
from decimal import Decimal, InvalidOperation
class HTTPException(Exception):
    def __init__(self, status_code, detail): self.status_code=status_code
source=Path(__file__).resolve().parents[1]/'routes'/'commercial.py'
tree=ast.parse(source.read_text())
exec(compile(ast.Module(body=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in ('checkout_url','checked_state','promo_kind')],type_ignores=[]),str(source),'exec'))
class Tests(unittest.TestCase):
    def test_urls(self):
        self.assertEqual(checkout_url({'init_point':'https://www.mercadopago.com.br/pay'}),'https://www.mercadopago.com.br/pay')
        for url in ['http://mercadopago.com.br','https://evil.com','https://x@mercadopago.com.br','https://mercadopago.com.br:444']:
            with self.assertRaises(HTTPException): checkout_url({'init_point':url})
    def test_payment(self):
        from unittest.mock import patch
        with patch.dict(os.environ,{'MP_COLLECTOR_ID':'42','ENVIRONMENT':'production'}):
            p={'id':1,'collector_id':42,'currency_id':'BRL','transaction_amount':48.5,'live_mode':True,'status':'approved'}
            self.assertEqual(checked_state(p,'1',{'cents':4850}),'approved')
            self.assertEqual(checked_state(dict(p,transaction_amount_refunded=1),'1',{'cents':4850}),'partial_refund')
            for change in [{'live_mode':False},{'transaction_amount':97},{'collector_id':43},{'currency_id':'USD'}]:
                with self.assertRaises(HTTPException): checked_state(dict(p,**change),'1',{'cents':4850})
    def test_promo(self):
        import hashlib
        from unittest.mock import patch
        with patch.dict(os.environ,{'PROMO_HALF_CODE_SHA256':hashlib.sha256(b'ABC').hexdigest(),'PROMO_FREE_CODE_SHA256':''}):
            self.assertEqual(promo_kind(' a b c '),'half'); self.assertIsNone(promo_kind('wrong'))
if __name__=='__main__': unittest.main()
