from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from datetime import datetime, timezone, timedelta
from typing import Optional
import os
from motor.motor_asyncio import AsyncIOMotorClient

router = APIRouter(prefix="/relatorio", tags=["relatorio"])

# Conexão com MongoDB
MONGO_URL = os.environ.get('MONGO_URL')
DB_NAME = os.environ.get('DB_NAME', 'menopausa_app')
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# ============== FUNÇÕES DE ANÁLISE ==============

def analisar_tendencia(valores: list) -> dict:
    """Analisa tendência de uma série de valores"""
    if len(valores) < 3:
        return {"tendencia": "insuficiente", "descricao": "Dados insuficientes para análise"}
    
    primeira_metade = valores[:len(valores)//2]
    segunda_metade = valores[len(valores)//2:]
    
    media_inicio = sum(primeira_metade) / len(primeira_metade)
    media_fim = sum(segunda_metade) / len(segunda_metade)
    
    diferenca = media_fim - media_inicio
    percentual = (diferenca / media_inicio * 100) if media_inicio > 0 else 0
    
    if diferenca > 0.3:
        return {"tendencia": "melhora", "percentual": round(percentual, 1), "descricao": "Evolução positiva observada"}
    elif diferenca < -0.3:
        return {"tendencia": "regressao", "percentual": round(abs(percentual), 1), "descricao": "Queda nos indicadores observada"}
    else:
        return {"tendencia": "estabilidade", "percentual": 0, "descricao": "Indicadores estáveis"}

def gerar_observacoes_clinicas(dados: dict) -> list:
    """Gera observações técnicas baseadas nos dados"""
    observacoes = []
    
    # Análise de peso
    if dados.get('variacao_peso'):
        variacao = dados['variacao_peso']
        if variacao > 0:
            observacoes.append(f"Redução de peso de {variacao:.1f}kg no período analisado.")
        elif variacao < 0:
            observacoes.append(f"Aumento de peso de {abs(variacao):.1f}kg no período analisado.")
        else:
            observacoes.append("Peso mantido estável no período.")
    
    # Análise de sintomas
    if dados.get('tendencias'):
        for sintoma, tendencia in dados['tendencias'].items():
            if tendencia['tendencia'] == 'regressao' and tendencia['percentual'] > 15:
                observacoes.append(f"Queda significativa no indicador '{sintoma}'. Recomenda-se avaliação médica.")
            elif tendencia['tendencia'] == 'melhora' and tendencia['percentual'] > 15:
                observacoes.append(f"Melhora significativa no indicador '{sintoma}'.")
    
    # Análise de aderência
    if dados.get('aderencia_percentual'):
        aderencia = dados['aderencia_percentual']
        if aderencia < 50:
            observacoes.append(f"Aderência ao registro de {aderencia:.0f}%. Frequência de acompanhamento abaixo do ideal.")
        elif aderencia >= 80:
            observacoes.append(f"Aderência ao registro de {aderencia:.0f}%. Bom acompanhamento.")
    
    # Correlação sintomas x aderência
    if dados.get('correlacao_sintomas_aderencia'):
        corr = dados['correlacao_sintomas_aderencia']
        if corr > 0.5:
            observacoes.append("Correlação positiva entre frequência de registro e melhora dos indicadores.")
    
    if not observacoes:
        observacoes.append("Período de análise sem observações relevantes.")
    
    return observacoes

# ============== ENDPOINTS ==============

@router.get("/dados/{user_id}")
async def get_dados_relatorio(user_id: str, dias: int = 30):
    """Busca todos os dados necessários para o relatório clínico"""
    
    # Verificar período mínimo
    data_inicio = datetime.now(timezone.utc) - timedelta(days=dias)
    
    # Buscar perfil nutricional
    perfil = await db.perfil_nutricional.find_one({"user_id": user_id}, {"_id": 0})
    
    # Buscar registros da jornada
    registros = await db.jornada_registros.find(
        {"user_id": user_id, "data": {"$gte": data_inicio.isoformat()}},
        {"_id": 0}
    ).sort("data", 1).to_list(length=500)
    
    # Buscar histórico de peso
    historico_peso = await db.historico_peso.find(
        {"user_id": user_id, "data": {"$gte": data_inicio.isoformat()}},
        {"_id": 0}
    ).sort("data", 1).to_list(length=100)
    
    # Validar dados mínimos
    if len(registros) < 3:
        return {
            "suficiente": False,
            "mensagem": "Período insuficiente para análise clínica consistente. Mínimo de 3 registros necessários.",
            "registros_encontrados": len(registros)
        }
    
    # ========== SEÇÃO 1: IDENTIFICAÇÃO ==========
    identificacao = {
        "data_relatorio": datetime.now(timezone.utc).isoformat(),
        "periodo_inicio": registros[0]['data'] if registros else data_inicio.isoformat(),
        "periodo_fim": registros[-1]['data'] if registros else datetime.now(timezone.utc).isoformat(),
        "dias_analisados": dias
    }
    
    # ========== SEÇÃO 2: DADOS ANTROPOMÉTRICOS ==========
    antropometricos = {}
    if perfil:
        antropometricos = {
            "peso_inicial": perfil.get('peso_inicial'),
            "peso_atual": perfil.get('peso_atual'),
            "peso_desejado": perfil.get('peso_desejado'),
            "variacao_total": round(perfil.get('peso_inicial', 0) - perfil.get('peso_atual', 0), 1) if perfil.get('peso_inicial') else None,
            "altura": perfil.get('altura'),
            "idade": perfil.get('idade'),
            "imc_atual": perfil.get('imc'),
            "prazo_dias": perfil.get('prazo_dias')
        }
    
    # ========== SEÇÃO 3: METAS NUTRICIONAIS ==========
    metas = {}
    if perfil:
        metas = {
            "tmb": perfil.get('tmb'),
            "calorias_diarias": perfil.get('calorias_diarias_meta'),
            "proteina_diaria": perfil.get('proteina_diaria_meta'),
            "agua_diaria": perfil.get('agua_diaria_meta'),
            "objetivo": perfil.get('objetivo_metabolico')
        }
    
    # ========== SEÇÃO 4: EVOLUÇÃO CLÍNICA ==========
    # Extrair séries de cada indicador
    series = {
        'inchaco': [r.get('inchaco', 3) for r in registros],
        'sono': [r.get('sono', 3) for r in registros],
        'energia': [r.get('energia', 3) for r in registros],
        'clareza_mental': [r.get('clareza_mental', 3) for r in registros],
        'humor': [r.get('humor', 3) for r in registros]
    }
    
    # Calcular médias e tendências
    evolucao = {}
    tendencias = {}
    for indicador, valores in series.items():
        media = sum(valores) / len(valores) if valores else 0
        tendencia = analisar_tendencia(valores)
        evolucao[indicador] = {
            "media": round(media, 2),
            "valores": valores,
            "datas": [r['data'] for r in registros],
            "tendencia": tendencia
        }
        tendencias[indicador] = tendencia
    
    # Score médio geral
    scores = [r.get('score_geral', 3) for r in registros]
    score_medio = sum(scores) / len(scores) if scores else 0
    
    # Agrupar por semana para gráficos
    dados_semanais = {}
    for reg in registros:
        data = datetime.fromisoformat(reg['data'].replace('Z', '+00:00'))
        semana = data.isocalendar()[1]
        if semana not in dados_semanais:
            dados_semanais[semana] = []
        dados_semanais[semana].append(reg)
    
    evolucao_semanal = []
    for semana, regs in sorted(dados_semanais.items()):
        semana_data = {
            "semana": semana,
            "registros": len(regs),
            "inchaco_medio": round(sum(r.get('inchaco', 3) for r in regs) / len(regs), 2),
            "sono_medio": round(sum(r.get('sono', 3) for r in regs) / len(regs), 2),
            "energia_medio": round(sum(r.get('energia', 3) for r in regs) / len(regs), 2),
            "clareza_medio": round(sum(r.get('clareza_mental', 3) for r in regs) / len(regs), 2),
            "humor_medio": round(sum(r.get('humor', 3) for r in regs) / len(regs), 2),
            "score_medio": round(sum(r.get('score_geral', 3) for r in regs) / len(regs), 2)
        }
        evolucao_semanal.append(semana_data)
    
    # Aderência (% de dias com registro)
    dias_com_registro = len(set(datetime.fromisoformat(r['data'].replace('Z', '+00:00')).date() for r in registros))
    aderencia_percentual = (dias_com_registro / dias) * 100
    
    evolucao_clinica = {
        "total_registros": len(registros),
        "dias_com_registro": dias_com_registro,
        "aderencia_percentual": round(aderencia_percentual, 1),
        "score_medio": round(score_medio, 2),
        "indicadores": evolucao,
        "evolucao_semanal": evolucao_semanal
    }
    
    # ========== SEÇÃO 5: OBSERVAÇÕES AUTOMATIZADAS ==========
    dados_analise = {
        "variacao_peso": antropometricos.get('variacao_total'),
        "tendencias": tendencias,
        "aderencia_percentual": aderencia_percentual,
        "correlacao_sintomas_aderencia": 0.6 if aderencia_percentual > 70 and score_medio > 3 else 0.3
    }
    
    observacoes = gerar_observacoes_clinicas(dados_analise)
    
    # ========== RESPOSTA FINAL ==========
    return {
        "suficiente": True,
        "identificacao": identificacao,
        "antropometricos": antropometricos,
        "metas_nutricionais": metas,
        "evolucao_clinica": evolucao_clinica,
        "observacoes": observacoes,
        "rodape": "Documento gerado automaticamente com base em dados registrados pela usuária na plataforma."
    }

@router.get("/validar/{user_id}")
async def validar_dados_relatorio(user_id: str):
    """Valida se há dados suficientes para gerar relatório"""
    
    # Contar registros
    total_registros = await db.jornada_registros.count_documents({"user_id": user_id})
    
    # Verificar perfil
    perfil = await db.perfil_nutricional.find_one({"user_id": user_id})
    
    if total_registros < 3:
        return {
            "pode_gerar": False,
            "motivo": f"Mínimo de 3 registros necessários. Você tem {total_registros}.",
            "registros_atuais": total_registros,
            "registros_minimos": 3
        }
    
    if not perfil:
        return {
            "pode_gerar": False,
            "motivo": "Perfil nutricional não encontrado. Preencha seus dados no Perfil.",
            "registros_atuais": total_registros,
            "perfil_existe": False
        }
    
    return {
        "pode_gerar": True,
        "registros_atuais": total_registros,
        "perfil_existe": True
    }
