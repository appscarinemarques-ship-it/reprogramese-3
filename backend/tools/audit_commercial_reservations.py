"""Read-only inventory; call audit(db) with an authorized database connection."""
from datetime import datetime, timezone

async def audit(db):
    at = datetime.now(timezone.utc)
    return {
        "expired_links_pending": await db.commercial_orders.count_documents({"state":"pending","expires_at":{"$lte":at}}),
        "pending_without_link": await db.commercial_orders.count_documents({"state":"pending","checkout_url":{"$exists":False}}),
        "claims_total": await db.commercial_checkout_claims.count_documents({}),
        "slots_total": await db.founder_slots.count_documents({}),
        "legacy_slots": await db.founder_slots.count_documents({"state": {"$exists": False}}),
        "founder_pending": await db.commercial_orders.count_documents({"plan":"founder","state":"pending"}),
        "half_pending": await db.commercial_orders.count_documents({"promo":"half","state":"pending"}),
        "founder_approved": await db.commercial_orders.count_documents({"plan":"founder","state":"approved"}),
        "half_approved": await db.commercial_orders.count_documents({"promo":"half","state":"approved"}),
    }
