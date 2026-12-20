import unittest
from tools.commercial_reconciliation_plan import classify

class TestPlan(unittest.TestCase):
    def test_cases(self):
        o={'_id':'x','state':'pending'}
        for payments, complete, expected in [
            ([],False,'unknown'), ([],True,'review_preference_before_release'),
            ([{'external_reference':'x','status':'approved'}],True,'reconcile_approved'),
            ([{'external_reference':'x','status':'approved'},{'external_reference':'x','status':'approved'}],True,'manual_review'),
            ([{'external_reference':'x','status':'pending'}],True,'preserve_pending'),
            ([{'external_reference':'x','status':'rejected'}],True,'review_preference_before_release'),
            ([{'external_reference':'y','status':'approved'}],True,'manual_review')]:
            with self.subTest(expected=expected):
                self.assertEqual(classify(o,payments,search_complete=complete),expected)
        self.assertEqual(classify({'state':'approved'},None),'preserve_approved')

if __name__=='__main__': unittest.main()
