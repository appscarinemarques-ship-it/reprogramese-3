"""Filtra orientações embargadas antes de serializar respostas de receitas."""

import json
import re
import unicodedata
from pathlib import Path

_EMBARGOES = json.loads(Path(__file__).with_name("recipe_advice_embargoes.json").read_text(encoding="utf-8"))
_ALL_EMBARGOES = {tuple(entry) for entries in _EMBARGOES.values() for entry in entries}
_TOKENS = re.compile(r"[a-z0-9]+")
_MASK = 0xFFFFFFFF


def _fingerprint(words):
    first = 2166136261
    second = 5381
    for char in " ".join(words):
        code = ord(char)
        first = ((first ^ code) * 16777619) & _MASK
        second = ((second * 33) ^ code) & _MASK
    return f"{first:x}-{second:x}"


def contains_embargoed_advice(value, recipe_id=None):
    """Compara assinaturas com a mesma tokenização usada no catálogo web."""
    if not isinstance(value, str) or not value:
        return False
    entries = _ALL_EMBARGOES if recipe_id is None else _EMBARGOES.get(str(recipe_id), ())
    if not entries:
        return False
    normalized = unicodedata.normalize("NFD", value)
    words = _TOKENS.findall("".join(char for char in normalized if not unicodedata.category(char).startswith("M")).lower())
    # Sem ID, frases curtas coincidentes só contam se forem a resposta inteira.
    for size, signature in entries:
        if recipe_id is None and size < 5 and size != len(words):
            continue
        if any(_fingerprint(words[index:index + size]) == signature for index in range(len(words) - size + 1)):
            return True
    return False


def public_recipe(recipe):
    """Filtra uma cópia pública. O documento armazenado nunca é modificado."""
    recipe_id = recipe.get("id")
    if recipe_id is None or str(recipe_id) not in _EMBARGOES:
        return recipe
    result = dict(recipe)
    for field in ("tips", "substitutions"):
        items = recipe.get(field)
        if isinstance(items, list):
            result[field] = [item for item in items if not contains_embargoed_advice(item, recipe_id)]
        elif contains_embargoed_advice(items, recipe_id):
            result[field] = []
    for field in ("description", "benefit"):
        if contains_embargoed_advice(recipe.get(field), recipe_id):
            result[field] = ""
    if isinstance(recipe.get("faq"), list):
        result["faq"] = [
            item for item in recipe["faq"]
            if not (isinstance(item, dict) and any(
                contains_embargoed_advice(item.get(field), recipe_id) for field in ("question", "answer")
            ))
        ]
    for field in ("weekRationales", "metodo4Rationales"):
        if isinstance(recipe.get(field), dict):
            result[field] = {
                week: text for week, text in recipe[field].items()
                if not contains_embargoed_advice(text, recipe_id)
            }
    return result
