from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone, timedelta
import uuid

router = APIRouter()

# Database will be set from server.py
db = None

def set_db(database):
    global db
    db = database

# ============== MODELS ==============

class OnboardingProgress(BaseModel):
    dia: int
    concluido: bool
    data_conclusao: Optional[str] = None

class MarcoConquista(BaseModel):
    tipo: str  # '7dias', '15dias', '30dias', '60dias', '90dias'
    data_desbloqueio: str
    visualizado: bool = False

class CheckInSemanal(BaseModel):
    semana: int
    data: str
    fase_atualizada: Optional[str] = None
    desafio_concluido: bool = False
    notas: Optional[str] = None

# ============== ONBOARDING 7 DIAS ==============

@router.get("/onboarding/status/{user_id}")
async def get_onboarding_status(user_id: str):
    """Retorna status do onboarding de 7 dias"""
    try:
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not user:
            return {
                "iniciado": False,
                "dias_concluidos": 0,
                "progresso": []
            }
        
        onboarding = user.get("onboarding_7dias", {})
        data_inicio = onboarding.get("data_inicio")
        progresso = onboarding.get("progresso", [])
        
        # Calcular dias desde início
        dias_desde_inicio = 0
        if data_inicio:
            inicio = datetime.fromisoformat(data_inicio)
            dias_desde_inicio = (datetime.now(timezone.utc) - inicio).days
        
        # Calcular completude
        dias_concluidos = len([p for p in progresso if p.get("concluido", False)])
        
        return {
            "iniciado": bool(data_inicio),
            "data_inicio": data_inicio,
            "dias_desde_inicio": dias_desde_inicio,
            "dias_concluidos": dias_concluidos,
            "progresso": progresso,
            "concluido": dias_concluidos >= 7
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar status: {str(e)}")

@router.post("/onboarding/iniciar/{user_id}")
async def iniciar_onboarding(user_id: str):
    """Inicia onboarding de 7 dias"""
    try:
        # Criar estrutura de 7 dias
        progresso = [
            {
                "dia": i,
                "titulo": get_titulo_dia(i),
                "concluido": False,
                "data_conclusao": None
            }
            for i in range(1, 8)
        ]
        
        result = await db.users.update_one(
            {"user_id": user_id},
            {
                "$set": {
                    "onboarding_7dias": {
                        "data_inicio": datetime.now(timezone.utc).isoformat(),
                        "progresso": progresso,
                        "concluido": False
                    },
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            },
            upsert=True
        )
        
        return {"success": True, "message": "Onboarding iniciado"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao iniciar: {str(e)}")

@router.post("/onboarding/concluir-dia/{user_id}/{dia}")
async def concluir_dia_onboarding(user_id: str, dia: int):
    """Marca um dia do onboarding como concluído"""
    try:
        user = await db.users.find_one({"user_id": user_id})
        if not user:
            raise HTTPException(status_code=404, detail="Usuário não encontrado")
        
        onboarding = user.get("onboarding_7dias", {})
        progresso = onboarding.get("progresso", [])
        
        # Atualizar dia específico
        for p in progresso:
            if p["dia"] == dia:
                p["concluido"] = True
                p["data_conclusao"] = datetime.now(timezone.utc).isoformat()
                break
        
        # Verificar se completou 7 dias
        dias_concluidos = len([p for p in progresso if p.get("concluido", False)])
        concluido = dias_concluidos >= 7
        
        # Atualizar
        await db.users.update_one(
            {"user_id": user_id},
            {
                "$set": {
                    "onboarding_7dias.progresso": progresso,
                    "onboarding_7dias.concluido": concluido,
                    "onboarding_7dias.data_conclusao": datetime.now(timezone.utc).isoformat() if concluido else None,
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        # Se completou, dar pontos bonus
        if concluido and dias_concluidos == 7:
            await adicionar_pontos(user_id, 100, "Completou onboarding de 7 dias")
            await desbloquear_marco(user_id, "onboarding_completo")
        
        return {
            "success": True,
            "dia_concluido": dia,
            "dias_total": dias_concluidos,
            "onboarding_completo": concluido
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao concluir dia: {str(e)}")

def get_titulo_dia(dia: int) -> str:
    """Retorna título do dia do onboarding"""
    titulos = {
        1: "🎯 Defina seu objetivo principal",
        2: "📊 Complete seu diagnóstico",
        3: "🍽️ Explore 3 receitas da sua fase",
        4: "💧 Registre seu radar diário",
        5: "📖 Leia seu plano semanal",
        6: "✅ Complete 1 desafio",
        7: "🎉 Revise sua primeira semana"
    }
    return titulos.get(dia, f"Dia {dia}")

# ============== SISTEMA DE STREAK (DIAS SEGUIDOS) ==============

@router.get("/streak/{user_id}")
async def get_streak(user_id: str):
    """Retorna streak atual do usuário"""
    try:
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not user:
            return {"streak_atual": 0, "streak_maximo": 0, "ultima_atividade": None}
        
        return {
            "streak_atual": user.get("streak_atual", 0),
            "streak_maximo": user.get("streak_maximo", 0),
            "ultima_atividade": user.get("ultima_atividade"),
            "dias_ativos_total": user.get("dias_ativos_total", 0)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar streak: {str(e)}")

@router.post("/streak/registrar/{user_id}")
async def registrar_atividade_diaria(user_id: str):
    """Registra atividade diária e atualiza streak"""
    try:
        user = await db.users.find_one({"user_id": user_id})
        if not user:
            raise HTTPException(status_code=404, detail="Usuário não encontrado")
        
        hoje = datetime.now(timezone.utc).date()
        ultima_atividade = user.get("ultima_atividade")
        
        # Se não tem atividade anterior, iniciar streak
        if not ultima_atividade:
            await db.users.update_one(
                {"user_id": user_id},
                {
                    "$set": {
                        "streak_atual": 1,
                        "streak_maximo": 1,
                        "ultima_atividade": hoje.isoformat(),
                        "dias_ativos_total": 1,
                        "updated_at": datetime.now(timezone.utc).isoformat()
                    }
                }
            )
            return {"streak": 1, "novo_recorde": True}
        
        # Parsear última atividade
        ultima_data = datetime.fromisoformat(ultima_atividade).date()
        
        # Se já registrou hoje, não fazer nada
        if ultima_data == hoje:
            return {"streak": user.get("streak_atual", 1), "ja_registrado": True}
        
        # Calcular diferença de dias
        diff_dias = (hoje - ultima_data).days
        
        # Se foi ontem, aumentar streak
        if diff_dias == 1:
            novo_streak = user.get("streak_atual", 0) + 1
            streak_maximo = max(novo_streak, user.get("streak_maximo", 0))
            
            await db.users.update_one(
                {"user_id": user_id},
                {
                    "$set": {
                        "streak_atual": novo_streak,
                        "streak_maximo": streak_maximo,
                        "ultima_atividade": hoje.isoformat(),
                        "updated_at": datetime.now(timezone.utc).isoformat()
                    },
                    "$inc": {"dias_ativos_total": 1}
                }
            )
            
            # Verificar marcos de streak
            await verificar_marcos_streak(user_id, novo_streak)
            
            return {
                "streak": novo_streak,
                "novo_recorde": novo_streak == streak_maximo,
                "marco_desbloqueado": novo_streak in [7, 15, 30, 60, 90]
            }
        
        # Se pulou dias, resetar streak
        else:
            await db.users.update_one(
                {"user_id": user_id},
                {
                    "$set": {
                        "streak_atual": 1,
                        "ultima_atividade": hoje.isoformat(),
                        "updated_at": datetime.now(timezone.utc).isoformat()
                    },
                    "$inc": {"dias_ativos_total": 1}
                }
            )
            
            return {"streak": 1, "streak_perdido": True, "dias_pulados": diff_dias}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao registrar atividade: {str(e)}")

# ============== SISTEMA DE PONTOS ==============

@router.get("/pontos/{user_id}")
async def get_pontos(user_id: str):
    """Retorna pontuação do usuário"""
    try:
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not user:
            return {"pontos_total": 0, "pontos_mes": 0, "historico": []}
        
        return {
            "pontos_total": user.get("pontos_total", 0),
            "pontos_mes": user.get("pontos_mes", 0),
            "nivel": calcular_nivel(user.get("pontos_total", 0)),
            "historico": user.get("historico_pontos", [])[-10:]  # Últimos 10
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar pontos: {str(e)}")

async def adicionar_pontos(user_id: str, pontos: int, motivo: str):
    """Adiciona pontos ao usuário"""
    try:
        registro = {
            "pontos": pontos,
            "motivo": motivo,
            "data": datetime.now(timezone.utc).isoformat()
        }
        
        await db.users.update_one(
            {"user_id": user_id},
            {
                "$inc": {
                    "pontos_total": pontos,
                    "pontos_mes": pontos
                },
                "$push": {
                    "historico_pontos": {
                        "$each": [registro],
                        "$slice": -50  # Manter últimos 50
                    }
                },
                "$set": {
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            },
            upsert=True
        )
        
        return True
    except Exception as e:
        print(f"Erro ao adicionar pontos: {e}")
        return False

def calcular_nivel(pontos: int) -> int:
    """Calcula nível baseado em pontos"""
    if pontos < 100:
        return 1
    elif pontos < 500:
        return 2
    elif pontos < 1000:
        return 3
    elif pontos < 2500:
        return 4
    elif pontos < 5000:
        return 5
    else:
        return 6

# ============== MARCOS E CONQUISTAS ==============

@router.get("/marcos/{user_id}")
async def get_marcos(user_id: str):
    """Retorna marcos desbloqueados"""
    try:
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not user:
            return {"marcos": [], "total_desbloqueados": 0}
        
        marcos = user.get("marcos_desbloqueados", [])
        
        return {
            "marcos": marcos,
            "total_desbloqueados": len(marcos),
            "marcos_disponiveis": get_todos_marcos()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar marcos: {str(e)}")

async def desbloquear_marco(user_id: str, tipo_marco: str):
    """Desbloqueia um marco/conquista"""
    try:
        marco = {
            "tipo": tipo_marco,
            "titulo": get_titulo_marco(tipo_marco),
            "data_desbloqueio": datetime.now(timezone.utc).isoformat(),
            "visualizado": False
        }
        
        # Verificar se já existe
        user = await db.users.find_one({"user_id": user_id})
        if user:
            marcos_existentes = user.get("marcos_desbloqueados", [])
            if any(m.get("tipo") == tipo_marco for m in marcos_existentes):
                return False  # Já desbloqueado
        
        await db.users.update_one(
            {"user_id": user_id},
            {
                "$push": {"marcos_desbloqueados": marco},
                "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
            },
            upsert=True
        )
        
        return True
    except Exception as e:
        print(f"Erro ao desbloquear marco: {e}")
        return False

async def verificar_marcos_streak(user_id: str, streak: int):
    """Verifica e desbloqueia marcos de streak"""
    marcos_streak = {
        7: "7dias_seguidos",
        15: "15dias_seguidos",
        30: "30dias_seguidos",
        60: "60dias_seguidos",
        90: "90dias_seguidos"
    }
    
    if streak in marcos_streak:
        await desbloquear_marco(user_id, marcos_streak[streak])
        
        # Dar pontos bonus
        pontos_bonus = {
            7: 50,
            15: 100,
            30: 200,
            60: 500,
            90: 1000
        }
        await adicionar_pontos(user_id, pontos_bonus[streak], f"Marco: {streak} dias seguidos")

def get_titulo_marco(tipo: str) -> str:
    """Retorna título do marco"""
    titulos = {
        "onboarding_completo": "🎓 Primeiros 7 Dias",
        "7dias_seguidos": "🔥 Sequência de 7 Dias",
        "15dias_seguidos": "⭐ Sequência de 15 Dias",
        "30dias_seguidos": "💪 Sequência de 30 Dias",
        "60dias_seguidos": "🏆 Sequência de 60 Dias",
        "90dias_seguidos": "👑 Sequência de 90 Dias",
        "primeira_receita": "🍽️ Primeira Receita",
        "10_receitas": "👨‍🍳 10 Receitas Exploradas",
        "radar_completo": "📊 Primeiro Radar Diário",
        "semana_completa": "✅ Primeira Semana Completa"
    }
    return titulos.get(tipo, tipo)

def get_todos_marcos():
    """Retorna lista de todos os marcos disponíveis"""
    return [
        {"tipo": "onboarding_completo", "titulo": "🎓 Primeiros 7 Dias", "descricao": "Complete o onboarding"},
        {"tipo": "7dias_seguidos", "titulo": "🔥 7 Dias Seguidos", "descricao": "Mantenha 7 dias de sequência"},
        {"tipo": "15dias_seguidos", "titulo": "⭐ 15 Dias Seguidos", "descricao": "Mantenha 15 dias de sequência"},
        {"tipo": "30dias_seguidos", "titulo": "💪 30 Dias Seguidos", "descricao": "Mantenha 30 dias de sequência"},
        {"tipo": "60dias_seguidos", "titulo": "🏆 60 Dias Seguidos", "descricao": "Mantenha 60 dias de sequência"},
        {"tipo": "90dias_seguidos", "titulo": "👑 90 Dias Seguidos", "descricao": "Mantenha 90 dias de sequência"}
    ]

# ============== RITUAL SEMANAL ==============

@router.get("/ritual-semanal/{user_id}")
async def get_ritual_semanal(user_id: str):
    """Retorna status do ritual semanal"""
    try:
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not user:
            return {"proximo_ritual": None, "historico": []}
        
        ritual = user.get("ritual_semanal", {})
        
        return {
            "proximo_ritual": ritual.get("proximo_ritual"),
            "ultimo_checkin": ritual.get("ultimo_checkin"),
            "historico": ritual.get("historico", [])[-4:]  # Últimos 4
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar ritual: {str(e)}")

@router.post("/ritual-semanal/completar/{user_id}")
async def completar_ritual_semanal(user_id: str, checkin: CheckInSemanal):
    """Registra conclusão do ritual semanal"""
    try:
        await db.users.update_one(
            {"user_id": user_id},
            {
                "$set": {
                    "ritual_semanal.ultimo_checkin": datetime.now(timezone.utc).isoformat(),
                    "updated_at": datetime.now(timezone.utc).isoformat()
                },
                "$push": {
                    "ritual_semanal.historico": {
                        "$each": [checkin.dict()],
                        "$slice": -12  # Manter últimas 12 semanas
                    }
                }
            },
            upsert=True
        )
        
        # Dar pontos
        await adicionar_pontos(user_id, 30, "Completou ritual semanal")
        
        return {"success": True, "message": "Ritual semanal completado"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao completar ritual: {str(e)}")

# ============== RELATÓRIO MENSAL ==============

@router.get("/relatorio-mensal/{user_id}")
async def gerar_relatorio_mensal(user_id: str):
    """Gera relatório mensal de progresso"""
    try:
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=404, detail="Usuário não encontrado")
        
        # Dados do último mês
        hoje = datetime.now(timezone.utc)
        um_mes_atras = hoje - timedelta(days=30)
        
        # Buscar dados de sintomas
        sintomas_inicio = await db.daily_symptoms.find_one(
            {
                "user_id": user_id,
                "data": {"$gte": um_mes_atras.isoformat(), "$lte": (um_mes_atras + timedelta(days=7)).isoformat()}
            },
            sort=[("data", 1)]
        )
        
        sintomas_atual = await db.daily_symptoms.find_one(
            {"user_id": user_id},
            sort=[("data", -1)]
        )
        
        # Montar relatório
        relatorio = {
            "periodo": f"{um_mes_atras.strftime('%d/%m')} - {hoje.strftime('%d/%m/%Y')}",
            "streak_atual": user.get("streak_atual", 0),
            "dias_ativos": user.get("dias_ativos_total", 0),
            "pontos_mes": user.get("pontos_mes", 0),
            "pontos_total": user.get("pontos_total", 0),
            "nivel": calcular_nivel(user.get("pontos_total", 0)),
            "fase_atual": user.get("fase_metodo_4r", "Não definida"),
            "objetivo": user.get("objetivo_principal", "Não definido"),
            "sintomas_comparativo": comparar_sintomas(sintomas_inicio, sintomas_atual),
            "marcos_desbloqueados": len(user.get("marcos_desbloqueados", [])),
            "data_geracao": hoje.isoformat()
        }
        
        # Salvar histórico
        await db.users.update_one(
            {"user_id": user_id},
            {
                "$push": {
                    "relatorios_mensais": {
                        "$each": [relatorio],
                        "$slice": -12  # Manter últimos 12 meses
                    }
                },
                "$set": {
                    "pontos_mes": 0,  # Resetar pontos do mês
                    "ultimo_relatorio": hoje.isoformat(),
                    "updated_at": hoje.isoformat()
                }
            }
        )
        
        return relatorio
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao gerar relatório: {str(e)}")

def comparar_sintomas(sintomas_inicio, sintomas_atual):
    """Compara sintomas do início vs atual"""
    if not sintomas_inicio or not sintomas_atual:
        return {"disponivel": False}
    
    # Extrair scores médios
    score_inicio = sintomas_inicio.get("score_geral", 0)
    score_atual = sintomas_atual.get("score_geral", 0)
    
    melhora = score_inicio - score_atual
    percentual = (melhora / score_inicio * 100) if score_inicio > 0 else 0
    
    return {
        "disponivel": True,
        "score_inicio": score_inicio,
        "score_atual": score_atual,
        "melhora": melhora,
        "percentual_melhora": round(percentual, 1)
    }


# ============== SISTEMA DE AVALIAÇÃO APP ==============

@router.get("/avaliacao/status/{user_id}")
async def get_status_avaliacao(user_id: str):
    """Retorna se usuária já avaliou o app"""
    try:
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not user:
            return {"avaliou": False, "pontos_disponiveis": 500}
        
        avaliou = user.get("app_avaliado", False)
        data_avaliacao = user.get("data_avaliacao")
        
        return {
            "avaliou": avaliou,
            "data_avaliacao": data_avaliacao,
            "pontos_disponiveis": 0 if avaliou else 500
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro: {str(e)}")

@router.post("/avaliacao/confirmar/{user_id}")
async def confirmar_avaliacao(user_id: str):
    """Confirma que usuária avaliou e credita pontos"""
    try:
        user = await db.users.find_one({"user_id": user_id})
        if not user:
            raise HTTPException(status_code=404, detail="Usuário não encontrado")
        
        # Verificar se já avaliou
        if user.get("app_avaliado", False):
            raise HTTPException(status_code=400, detail="Você já avaliou o app")
        
        # Marcar como avaliado
        await db.users.update_one(
            {"user_id": user_id},
            {
                "$set": {
                    "app_avaliado": True,
                    "data_avaliacao": datetime.now(timezone.utc).isoformat(),
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        # Creditar 500 pontos
        await adicionar_pontos(user_id, 500, "Avaliou o app na loja")
        
        return {
            "success": True,
            "pontos_creditados": 500,
            "mensagem": "🎉 +500 pontos! Obrigada pela avaliação!"
        }
        
    except HTTPException as he:
        raise he
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro: {str(e)}")

# ============== SISTEMA DE INDICAÇÃO ==============

@router.post("/indicacao/gerar-link/{user_id}")
async def gerar_link_indicacao(user_id: str):
    """Gera link único de indicação"""
    try:
        user = await db.users.find_one({"user_id": user_id})
        if not user:
            raise HTTPException(status_code=404, detail="Usuário não encontrado")
        
        # Gerar código único
        codigo_indicacao = user.get("codigo_indicacao")
        if not codigo_indicacao:
            codigo_indicacao = f"{user_id[:8]}{uuid.uuid4().hex[:6]}"
            await db.users.update_one(
                {"user_id": user_id},
                {
                    "$set": {
                        "codigo_indicacao": codigo_indicacao,
                        "updated_at": datetime.now(timezone.utc).isoformat()
                    }
                }
            )
        
        link = f"https://menopausasempeso.com.br?ref={codigo_indicacao}"
        
        return {
            "codigo": codigo_indicacao,
            "link": link,
            "pontos_por_indicacao": 300,
            "total_indicacoes": user.get("total_indicacoes_ativas", 0)
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro: {str(e)}")

@router.get("/indicacao/minhas/{user_id}")
async def get_minhas_indicacoes(user_id: str):
    """Retorna indicações da usuária"""
    try:
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not user:
            return {
                "total_indicacoes": 0,
                "indicacoes_ativas": 0,
                "indicacoes_pendentes": 0,
                "pontos_ganhos": 0,
                "historico": []
            }
        
        indicacoes = user.get("indicacoes", [])
        
        ativas = len([i for i in indicacoes if i.get("status") == "ativa"])
        pendentes = len([i for i in indicacoes if i.get("status") == "pendente"])
        pontos = sum([i.get("pontos_creditados", 0) for i in indicacoes])
        
        return {
            "total_indicacoes": len(indicacoes),
            "indicacoes_ativas": ativas,
            "indicacoes_pendentes": pendentes,
            "pontos_ganhos": pontos,
            "historico": indicacoes[-10:]  # Últimas 10
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro: {str(e)}")

@router.post("/indicacao/registrar-cadastro")
async def registrar_cadastro_indicacao(
    novo_user_id: str, 
    codigo_indicacao: str,
    cpf: str = None
):
    """Registra novo cadastro via indicação"""
    try:
        # Buscar quem indicou
        indicador = await db.users.find_one({"codigo_indicacao": codigo_indicacao})
        if not indicador:
            return {"success": False, "message": "Código de indicação inválido"}
        
        # Anti-fraude: verificar se não é autoindicação
        if indicador["user_id"] == novo_user_id:
            return {"success": False, "message": "Não é permitido se autoindicar"}
        
        # Registrar indicação como pendente
        indicacao = {
            "user_id": novo_user_id,
            "data_cadastro": datetime.now(timezone.utc).isoformat(),
            "status": "pendente",  # Mudará para 'ativa' após 30 dias + assinatura
            "pontos_creditados": 0,
            "cpf": cpf  # Para validação anti-fraude
        }
        
        await db.users.update_one(
            {"user_id": indicador["user_id"]},
            {
                "$push": {"indicacoes": indicacao},
                "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
            }
        )
        
        # Marcar novo usuário como indicado
        await db.users.update_one(
            {"user_id": novo_user_id},
            {
                "$set": {
                    "indicado_por": indicador["user_id"],
                    "codigo_indicador": codigo_indicacao,
                    "data_cadastro_indicacao": datetime.now(timezone.utc).isoformat()
                }
            },
            upsert=True
        )
        
        return {
            "success": True,
            "message": "Indicação registrada! Pontos serão creditados após 30 dias de assinatura ativa."
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro: {str(e)}")

@router.post("/indicacao/validar-conversao/{novo_user_id}")
async def validar_conversao_indicacao(novo_user_id: str):
    """Valida conversão após 30 dias de assinatura ativa"""
    try:
        novo_user = await db.users.find_one({"user_id": novo_user_id})
        if not novo_user:
            raise HTTPException(status_code=404, detail="Usuário não encontrado")
        
        indicado_por = novo_user.get("indicado_por")
        if not indicado_por:
            return {"success": False, "message": "Usuário não foi indicado"}
        
        # Verificar se tem assinatura ativa
        if novo_user.get("plano_status") != "active":
            return {"success": False, "message": "Assinatura não está ativa"}
        
        # Verificar 30 dias
        data_cadastro = datetime.fromisoformat(novo_user.get("data_cadastro_indicacao"))
        dias_ativo = (datetime.now(timezone.utc) - data_cadastro).days
        
        if dias_ativo < 30:
            return {"success": False, "message": f"Faltam {30 - dias_ativo} dias para liberar pontos"}
        
        # Verificar se já foi creditado
        if novo_user.get("indicacao_validada", False):
            return {"success": False, "message": "Indicação já foi creditada"}
        
        # Atualizar indicação no indicador
        indicador = await db.users.find_one({"user_id": indicado_por})
        indicacoes = indicador.get("indicacoes", [])
        
        for ind in indicacoes:
            if ind["user_id"] == novo_user_id and ind["status"] == "pendente":
                ind["status"] = "ativa"
                ind["data_conversao"] = datetime.now(timezone.utc).isoformat()
                ind["pontos_creditados"] = 300
                break
        
        # Atualizar indicador
        await db.users.update_one(
            {"user_id": indicado_por},
            {
                "$set": {
                    "indicacoes": indicacoes,
                    "updated_at": datetime.now(timezone.utc).isoformat()
                },
                "$inc": {"total_indicacoes_ativas": 1}
            }
        )
        
        # Marcar indicado como validado
        await db.users.update_one(
            {"user_id": novo_user_id},
            {
                "$set": {
                    "indicacao_validada": True,
                    "data_validacao_indicacao": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        # Creditar 300 pontos ao indicador
        await adicionar_pontos(indicado_por, 300, f"Indicação ativa: {novo_user.get('nome_completo', 'Amiga')}")
        
        return {
            "success": True,
            "pontos_creditados": 300,
            "indicador_id": indicado_por
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro: {str(e)}")

# ============== CONVERSÃO DE PONTOS EM CRÉDITOS ==============

class ConversaoPontos(BaseModel):
    pontos: int
    tipo: str  # 'mensalidade', 'mentoria', 'consulta', 'material'

@router.get("/pontos/conversao/{user_id}")
async def get_opcoes_conversao(user_id: str):
    """Retorna opções de conversão de pontos"""
    try:
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        pontos_disponiveis = user.get("pontos_total", 0) if user else 0
        
        # 1 ponto = R$ 0,05
        credito_total = pontos_disponiveis * 0.05
        
        # Máximo 30% de desconto na mensalidade (R$ 97)
        desconto_maximo_mensalidade = 97 * 0.30  # R$ 29,10
        pontos_maximo_mensalidade = int(desconto_maximo_mensalidade / 0.05)  # 582 pontos
        
        return {
            "pontos_disponiveis": pontos_disponiveis,
            "credito_total_reais": round(credito_total, 2),
            "conversao": {
                "taxa": 0.05,
                "descricao": "1 ponto = R$ 0,05"
            },
            "opcoes": {
                "mensalidade": {
                    "desconto_maximo_reais": desconto_maximo_mensalidade,
                    "desconto_maximo_percentual": 30,
                    "pontos_maximo": pontos_maximo_mensalidade,
                    "pode_usar": pontos_disponiveis >= 100,
                    "pontos_minimo": 100
                },
                "mentoria": {
                    "desconto_maximo_reais": 150,
                    "desconto_maximo_percentual": 50,
                    "pode_usar": pontos_disponiveis >= 200
                },
                "consulta": {
                    "desconto_maximo_reais": 100,
                    "desconto_maximo_percentual": 40,
                    "pode_usar": pontos_disponiveis >= 200
                },
                "material_premium": {
                    "desconto_maximo_reais": 50,
                    "desconto_maximo_percentual": 100,
                    "pode_usar": pontos_disponiveis >= 100
                }
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro: {str(e)}")

@router.post("/pontos/converter/{user_id}")
async def converter_pontos(user_id: str, conversao: ConversaoPontos):
    """Converte pontos em crédito para uso"""
    try:
        user = await db.users.find_one({"user_id": user_id})
        if not user:
            raise HTTPException(status_code=404, detail="Usuário não encontrado")
        
        pontos_disponiveis = user.get("pontos_total", 0)
        
        # Validar pontos suficientes
        if pontos_disponiveis < conversao.pontos:
            raise HTTPException(status_code=400, detail="Pontos insuficientes")
        
        # Calcular crédito
        credito_reais = conversao.pontos * 0.05
        
        # Validar limites por tipo
        if conversao.tipo == "mensalidade":
            if credito_reais > 29.10:
                raise HTTPException(status_code=400, detail="Desconto máximo: R$ 29,10 (30%)")
        
        # Debitar pontos
        await db.users.update_one(
            {"user_id": user_id},
            {
                "$inc": {"pontos_total": -conversao.pontos},
                "$push": {
                    "historico_pontos": {
                        "$each": [{
                            "pontos": -conversao.pontos,
                            "motivo": f"Convertido em crédito ({conversao.tipo})",
                            "credito_reais": credito_reais,
                            "data": datetime.now(timezone.utc).isoformat()
                        }],
                        "$slice": -50
                    }
                },
                "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
            }
        )
        
        # Registrar crédito disponível
        await db.users.update_one(
            {"user_id": user_id},
            {
                "$inc": {f"credito_{conversao.tipo}": credito_reais}
            }
        )
        
        return {
            "success": True,
            "pontos_convertidos": conversao.pontos,
            "credito_gerado": round(credito_reais, 2),
            "tipo": conversao.tipo,
            "pontos_restantes": pontos_disponiveis - conversao.pontos
        }
        
    except HTTPException as he:
        raise he
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro: {str(e)}")

# ============== SISTEMA DE NÍVEIS ==============

@router.get("/nivel/{user_id}")
async def get_nivel_usuario(user_id: str):
    """Retorna nível atual e progresso"""
    try:
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        pontos = user.get("pontos_total", 0) if user else 0
        
        # Calcular nível
        if pontos < 1000:
            nivel_atual = "Bronze"
            proximo_nivel = "Prata"
            pontos_proximo = 1000
            progresso = (pontos / 1000) * 100
        elif pontos < 3000:
            nivel_atual = "Prata"
            proximo_nivel = "Ouro"
            pontos_proximo = 3000
            progresso = ((pontos - 1000) / 2000) * 100
        elif pontos < 6000:
            nivel_atual = "Ouro"
            proximo_nivel = "Platina"
            pontos_proximo = 6000
            progresso = ((pontos - 3000) / 3000) * 100
        else:
            nivel_atual = "Platina"
            proximo_nivel = "Máximo"
            pontos_proximo = pontos
            progresso = 100
        
        return {
            "nivel_atual": nivel_atual,
            "proximo_nivel": proximo_nivel,
            "pontos_atual": pontos,
            "pontos_proximo_nivel": pontos_proximo,
            "pontos_faltando": max(0, pontos_proximo - pontos),
            "progresso_percentual": round(progresso, 1),
            "beneficios": get_beneficios_nivel(nivel_atual)
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro: {str(e)}")

def get_beneficios_nivel(nivel: str):
    """Retorna benefícios do nível"""
    beneficios = {
        "Bronze": [
            "🎖️ Badge Bronze no perfil",
            "📊 Acesso ao histórico básico"
        ],
        "Prata": [
            "🥈 Badge Prata no perfil",
            "⭐ Destaque na comunidade",
            "📧 Newsletter exclusiva"
        ],
        "Ouro": [
            "🥇 Badge Ouro no perfil",
            "👑 Destaque premium na comunidade",
            "🎁 Acesso antecipado a novidades",
            "📱 Grupo VIP no WhatsApp"
        ],
        "Platina": [
            "💎 Badge Platina no perfil",
            "🌟 Máximo destaque na comunidade",
            "🎯 Acesso antecipado a tudo",
            "🎰 Sorteios exclusivos mensais",
            "👥 Sessão de mentoria trimestral"
        ]
    }
    return beneficios.get(nivel, [])

# ============== ANTI-FRAUDE ==============

@router.post("/antifraude/bloquear-pontos/{user_id}")
async def bloquear_pontos_fraude(user_id: str, motivo: str):
    """Bloqueia geração de pontos por fraude"""
    try:
        await db.users.update_one(
            {"user_id": user_id},
            {
                "$set": {
                    "pontos_bloqueados": True,
                    "motivo_bloqueio": motivo,
                    "data_bloqueio": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        return {"success": True, "message": "Pontos bloqueados"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro: {str(e)}")

@router.post("/antifraude/validar-cancelamento/{user_id}")
async def validar_cancelamento_antes_30dias(user_id: str):
    """Reverte pontos de indicações se cancelar antes de 30 dias"""
    try:
        user = await db.users.find_one({"user_id": user_id})
        if not user:
            return {"success": False}
        
        # Verificar se foi indicado
        indicado_por = user.get("indicado_por")
        if not indicado_por:
            return {"success": True, "message": "Não afeta indicações"}
        
        # Verificar se está dentro de 30 dias
        data_cadastro = datetime.fromisoformat(user.get("data_cadastro_indicacao", datetime.now(timezone.utc).isoformat()))
        dias_ativo = (datetime.now(timezone.utc) - data_cadastro).days
        
        if dias_ativo < 30:
            # Reverter pontos se já foram creditados
            if user.get("indicacao_validada", False):
                indicador = await db.users.find_one({"user_id": indicado_por})
                indicacoes = indicador.get("indicacoes", [])
                
                for ind in indicacoes:
                    if ind["user_id"] == user_id:
                        ind["status"] = "cancelada"
                        ind["data_cancelamento"] = datetime.now(timezone.utc).isoformat()
                        break
                
                # Atualizar indicador
                await db.users.update_one(
                    {"user_id": indicado_por},
                    {
                        "$set": {"indicacoes": indicacoes},
                        "$inc": {"total_indicacoes_ativas": -1}
                    }
                )
                
                # Debitar 300 pontos do indicador
                await adicionar_pontos(indicado_por, -300, "Indicação cancelada antes de 30 dias")
                
                return {
                    "success": True,
                    "pontos_revertidos": 300,
                    "message": "Pontos da indicação foram revertidos"
                }
        
        return {"success": True, "message": "Cancelamento após 30 dias, pontos mantidos"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro: {str(e)}")


def _comparar_sintomas_legado(sintomas_inicio, sintomas_atual):
    """Compara sintomas do início vs atual"""
    if not sintomas_inicio or not sintomas_atual:
        return {"disponivel": False}
    
    # Extrair scores médios
    score_inicio = sintomas_inicio.get("score_geral", 0)
    score_atual = sintomas_atual.get("score_geral", 0)
    
    melhora = score_inicio - score_atual
    percentual = (melhora / score_inicio * 100) if score_inicio > 0 else 0
    
    return {
        "disponivel": True,
        "score_inicio": score_inicio,
        "score_atual": score_atual,
        "melhora": melhora,
        "percentual_melhora": round(percentual, 1)
    }
