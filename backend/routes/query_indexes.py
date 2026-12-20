"""Additive indexes for observed hot paths; no changes to account or clinical records."""
import logging

INDEXES = (
    ('users', [('user_id', 1)]),
    ('users', [('email', 1)]),
    ('users', [('reset_digest', 1)]),
    ('nutrition_meals', [('user_id', 1), ('timestamp', -1)]),
    ('reprograme_nutrition_meals', [('user_id', 1), ('created_at', -1)]),
    ('reprograme_daily', [('user_id', 1), ('date', -1)]),
    ('nutrition_goals', [('user_id', 1), ('date', 1)]),
    ('promo_attempts', [('user_id', 1), ('at', -1)]),
)

async def ensure_query_indexes(db):
    results = []
    for collection, keys in INDEXES:
        try:
            await db[collection].create_index(keys)
            results.append((collection, True))
        except Exception as exc:
            # An existing differently configured index or lack of privilege must not
            # stop the rest. Never drop or modify an existing index automatically.
            logging.getLogger(__name__).warning('Índice auxiliar não confirmado: %s (%s)', collection, type(exc).__name__)
            results.append((collection, False))
    return results
