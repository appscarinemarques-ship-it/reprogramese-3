import ast, hashlib, hmac, os, re, time, unittest
from pathlib import Path
from types import SimpleNamespace
class HTTPException(Exception):
    def __init__(self,status_code,detail): self.status_code=status_code
source=Path(__file__).resolve().parents[1]/'routes/commercial.py'
node=next(n for n in ast.parse(source.read_text()).body if isinstance(n,ast.FunctionDef) and n.name=='signed_payment_id')
exec(compile(ast.Module(body=[node],type_ignores=[]),str(source),'exec'))
class Tests(unittest.TestCase):
    def test_signature(self):
        from unittest.mock import patch
        with patch.dict(os.environ,{'MP_WEBHOOK_SECRET':'test-only'}):
            ts=str(int(time.time())); rid='request'; pid='123'
            sig=hmac.new(b'test-only',f'id:{pid};request-id:{rid};ts:{ts};'.encode(),hashlib.sha256).hexdigest()
            req=SimpleNamespace(query_params=SimpleNamespace(getlist=lambda k:[pid]),headers={'x-request-id':rid,'x-signature':f'ts={ts},v1={sig}'})
            self.assertEqual(signed_payment_id(req),pid)
            req.headers['x-signature']=f'ts={ts},v1='+('0'*64)
            with self.assertRaises(HTTPException) as e: signed_payment_id(req)
            self.assertEqual(e.exception.status_code,401)
            req.headers['x-signature']=f'ts={int(ts)-600},v1={sig}'
            with self.assertRaises(HTTPException): signed_payment_id(req)
        with patch.dict(os.environ,{'MP_WEBHOOK_SECRET':''}):
            with self.assertRaises(HTTPException) as e: signed_payment_id(req)
            self.assertEqual(e.exception.status_code,503)
if __name__=='__main__': unittest.main()
