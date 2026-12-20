"""Read-only reconciliation plan. Never releases slots or modifies orders."""
from datetime import datetime, timezone


def classify(order, payments, *, search_complete=False):
    if order.get('state') == 'approved':
        return 'preserve_approved'
    if order.get('state') != 'pending':
        return 'manual_review'
    if not search_complete or payments is None:
        return 'unknown'
    if any(p.get('external_reference') != order.get('_id') for p in payments):
        return 'manual_review'
    approved = sum(p.get('status') == 'approved' for p in payments)
    if approved > 1:
        return 'manual_review'
    if approved == 1:
        return 'reconcile_approved'
    if any(p.get('status') not in {'cancelled', 'rejected', 'refunded', 'charged_back'} for p in payments):
        return 'preserve_pending'
    # Even an empty or terminal search does not prove the preference cannot be paid later.
    return 'review_preference_before_release'


async def plan(db, search_payments, limit=100):
    if not isinstance(limit, int) or not 1 <= limit <= 100:
        raise ValueError('limit must be 1..100')
    rows = await db.commercial_orders.find({'state':'pending'}).sort('_id',1).to_list(limit)
    results = []
    for order in rows:
        try:
            payments, complete = await search_payments(order['_id'])
            decision = classify(order, payments, search_complete=complete)
        except Exception:
            decision = 'unknown'
        results.append({'order_id':order['_id'], 'decision':decision})
    return results


async def search_provider_payments(order_id, provider, page_size=50, max_pages=10):
    """Bounded read-only search. Incomplete or inconsistent results fail closed."""
    from urllib.parse import urlencode
    if not isinstance(order_id, str) or not order_id or len(order_id)>128:
        return [], False
    if not 1 <= page_size <= 50 or not 1 <= max_pages <= 10:
        raise ValueError('invalid pagination')
    rows=[]; seen=set(); expected_total=None
    for page in range(max_pages):
        offset=page*page_size
        result=await provider('GET','/v1/payments/search?'+urlencode({'external_reference':order_id,'limit':page_size,'offset':offset}))
        batch=result.get('results'); paging=result.get('paging',{})
        total=paging.get('total')
        if not isinstance(batch,list) or type(total) is not int or total<0 or len(batch)>page_size or (expected_total is not None and total!=expected_total):
            return rows, False
        expected_total=total
        for item in batch:
            if not isinstance(item,dict) or item.get('external_reference')!=order_id or item.get('id') is None or str(item['id']) in seen:
                return rows, False
            seen.add(str(item['id'])); rows.append(item)
        if len(rows)==total: return rows, True
        if len(rows)>total or len(batch)<page_size: return rows, False
    return rows, False


async def plan_with_provider(db, provider, limit=100):
    async def search(order_id):
        return await search_provider_payments(order_id, provider)
    return await plan(db, search, limit)
