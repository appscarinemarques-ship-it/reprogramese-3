"""Deterministic context budgeting; no model calls or persisted conversation data."""
import json
import re

# Keep the former budget for short, ambiguous, referential or sensitive messages.
_REFERENCE = re.compile(r'\b(?:isso|isto|aquilo|aquel[ae]s?|ess[ae]s?|anterior|antes|falamos|disse|falei|lembra|lembre|continu|novamente|mesm[oa]s?|também|tambem|ainda|como assim|e se|e agora|o que você|o que voce|mais detalhes|aprofund|explic|de novo|meu caso|minha situação|minha situacao|não funcion|nao funcion)\w*\b', re.I)
_SENSITIVE = re.compile(r'\b(?:dor|sintoma|medic|dose|caneta|glp|suic|morrer|morte|desmai|vômit|vomit|compuls|purga|bulimi|anorex|restri|hipoglic|alerg|intoler|diabet|gravidez|sangra|ansied|depress|crise|falta de ar|jejum)\w*\b', re.I)


def history_for_message(message, history):
    """Return recent full turns with the original per-item cap. No paid summarizer.

    Conservative: only longer, apparently standalone requests receive the smaller
    window. Preserve older context on ambiguous/sensitive requests. A heuristic
    cannot guarantee continuity; validate quality in real staging conversations.
    """
    extended = len(message.split()) < 12 or bool(_REFERENCE.search(message) or _SENSITIVE.search(message))
    limit, budget = (16, 11500) if extended else (8, 6500)
    chosen = []
    for item in reversed(history[-limit:]):
        content = item.content[:2400]
        if len(content) > budget:
            break
        budget -= len(content)
        chosen.insert(0, (item.role, content))
    return chosen


def compact_json(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


def compact_knowledge(*, guidance, modules, editorial, notes, candidate_link, recipes):
    # Keep every retrieved source, specialist rule and nonempty authorized memory.
    values = {
        'diretriz_editorial_adicional_subordinada_a_seguranca': guidance,
        'orientacoes_especializadas': [m[2] for m in modules],
        'fontes_editoriais': editorial,
        'memoria_autorizada': {k:v for k,v in notes.items() if v},
        'leitura_disponivel': candidate_link['label'] if candidate_link else None,
        'receitas_reais': [{'id':r['id'],'nome':r['name'],'tempo_min':r['minutes'],'ingredientes':r['ingredients']} for r in recipes],
    }
    return compact_json({k:v for k,v in values.items() if v})
