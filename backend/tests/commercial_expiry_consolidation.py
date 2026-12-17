import ast, unittest, pathlib
from datetime import datetime, timezone, timedelta
source = pathlib.Path(__file__).resolve().parents[1] / 'routes/commercial.py'
tree = ast.parse(source.read_text())
ns = {'datetime':datetime,'timezone':timezone}
exec(compile(ast.Module(body=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in ('aware','offer_link_expired')],type_ignores=[]),str(source),'exec'),ns)
class Expiry(unittest.TestCase):
    def test_boundary(self):
        at=datetime.now(timezone.utc)
        self.assertTrue(ns['offer_link_expired']({'expires_at':at},at))
    def test_future(self):
        at=datetime.now(timezone.utc)
        self.assertFalse(ns['offer_link_expired']({'expires_at':at+timedelta(seconds=1)},at))
    def test_legacy(self):
        self.assertFalse(ns['offer_link_expired']({},datetime.now(timezone.utc)))
    def test_naive_mongo(self):
        at=datetime.now(timezone.utc)
        self.assertTrue(ns['offer_link_expired']({'expires_at':at.replace(tzinfo=None)},at))
if __name__=='__main__': unittest.main()
