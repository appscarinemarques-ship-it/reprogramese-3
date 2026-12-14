from fastapi import APIRouter, HTTPException
from datetime import datetime, timezone, timedelta
from typing import Optional, List
from pydantic import BaseModel
import os
from motor.motor_asyncio import AsyncIOMotorClient

router = APIRouter(prefix="/jornada", tags=["jornada"])

# Conexão com MongoDB
MONGO_URL = os.environ.get('MONGO_URL')
DB_NAME = os.environ.get('DB_NAME', 'menopausa_app')
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# ============== MODELOS ==============

class RegistroJornada(BaseModel):
    inchaco: int  # 1-5
    sono: int  # 1-5
    energia: int  # 1-5
    clareza_mental: int  # 1-5
    humor: int  # 1-5
    peso: Optional[float] = None
    notas: Optional[str] = None

class RegistroResponse(BaseModel):
    id: str
    user_id: str
    data: str
    inchaco: int
    sono: int
    energia: int
    clareza_mental: int
    humor: int
    score_geral: float
    peso: Optional[float] = None
    notas: Optional[str] = None

# ============== BADGES ==============

BADGES = {
    "rainha_constancia": {
        "id": "rainha_constancia",
        "nome": "Rainha da Constância",
        "descricao": "7 dias consecutivos de registro",
        "icone": "👑",
        "requisito": {"tipo": "streak", "valor": 7}
    },
    "mestre_autoconhecimento": {
        "id": "mestre_autoconhecimento",
        "nome": "Mestre do Autoconhecimento",
        "descricao": "30 registros realizados",
        "icone": "🧠",
        "requisito": {"tipo": "registros", "valor": 30}
    },
    "exploradora": {
        "id": "exploradora",
        "nome": "Exploradora",
        "descricao": "100 pontos acumulados",
        "icone": "🔍",
        "requisito": {"tipo": "pontos", "valor": 100}
    },
    "transformacao": {
        "id": "transformacao",
        "nome": "Transformação",
        "descricao": "500 pontos acumulados",
        "icone": "🦋",
        "requisito": {"tipo": "pontos", "valor": 500}
    },
    "mes_perfeito": {
        "id": "mes_perfeito",
        "nome": "Mês Perfeito",
        "descricao": "30 dias consecutivos",
        "icone": "🏆",
        "requisito": {"tipo": "streak", "valor": 30}
    },
    "meta_alcancada": {
        "id": "meta_alcancada",
        "nome": "Meta Alcançada",
        "descricao": "Atingiu sua meta de peso",
        "icone": "⭐",
        "requisito": {"tipo": "meta", "valor": 1}
    }
}

# ============== FUNÇÕES AUXILIARES ==============

def calcular_score_geral(registro: dict) -> float:
    """Calcula média dos 5 indicadores"""
    indicadores = [
        registro.get('inchaco', 3),
        registro.get('sono', 3),
        registro.get('energia', 3),
        registro.get('clareza_mental', 3),
        registro.get('humor', 3)
    ]
    return round(sum(indicadores) / len(indicadores), 2)

async def calcular_streak(user_id: str) -> int:
    """Calcula dias consecutivos de registro"""
    registros = await db.jornada_registros.find(
        {"user_id": user_id}
    ).sort("data", -1).to_list(length=100)
    
    if not registros:
        return 0
    
    streak = 1
    data_anterior = datetime.fromisoformat(registros[0]['data'].replace('Z', '+00:00')).date()
    hoje = datetime.now(timezone.utc).date()
    
    # Se último registro não é de hoje ou ontem, streak = 0
    if (hoje - data_anterior).days > 1:
        return 0
    
    for i in range(1, len(registros)):
        data_atual = datetime.fromisoformat(registros[i]['data'].replace('Z', '+00:00')).date()
        diferenca = (data_anterior - data_atual).days
        
        if diferenca == 1:
            streak += 1
            data_anterior = data_atual
        elif diferenca == 0:
            # Mesmo dia, continua
            continue
        else:
            # Quebrou a sequência
            break
    
    return streak

async def verificar_badges(user_id: str) -> List[str]:
    """Verifica e desbloqueia badges automaticamente"""
    perfil = await db.jornada_perfil.find_one({"user_id": user_id})
    if not perfil:
        perfil = {
            "user_id": user_id,
            "pontos": 0,
            "badges": [],
            "streak_maximo": 0
        }
        await db.jornada_perfil.insert_one(perfil)
    
    badges_atuais = perfil.get('badges', [])
    novas_badges = []
    
    # Contar registros totais
    total_registros = await db.jornada_registros.count_documents({"user_id": user_id})
    
    # Calcular streak atual
    streak_atual = await calcular_streak(user_id)
    
    # Pontos
    pontos = perfil.get('pontos', 0)
    
    # Verificar cada badge
    for badge_id, badge_info in BADGES.items():
        if badge_id in badges_atuais:
            continue
            
        requisito = badge_info['requisito']
        desbloqueou = False
        
        if requisito['tipo'] == 'streak' and streak_atual >= requisito['valor']:
            desbloqueou = True
        elif requisito['tipo'] == 'registros' and total_registros >= requisito['valor']:
            desbloqueou = True
        elif requisito['tipo'] == 'pontos' and pontos >= requisito['valor']:
            desbloqueou = True
        
        if desbloqueou:
            novas_badges.append(badge_id)
    
    # Atualizar badges no perfil
    if novas_badges:
        await db.jornada_perfil.update_one(
            {"user_id": user_id},
            {
                "$addToSet": {"badges": {"$each": novas_badges}},
                "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
            }
        )
    
    return novas_badges

async def analisar_tendencias(user_id: str, dias: int = 7) -> dict:
    """Analisa tendências dos últimos N dias para recomendações"""
    data_inicio = datetime.now(timezone.utc) - timedelta(days=dias)
    
    registros = await db.jornada_registros.find({
        "user_id": user_id,
        "data": {"$gte": data_inicio.isoformat()}
    }).to_list(length=dias * 2)
    
    if not registros:
        return {"recomendacoes": []}
    
    # Calcular médias
    medias = {
        "inchaco": sum(r.get('inchaco', 3) for r in registros) / len(registros),
        "sono": sum(r.get('sono', 3) for r in registros) / len(registros),
        "energia": sum(r.get('energia', 3) for r in registros) / len(registros),
        "clareza_mental": sum(r.get('clareza_mental', 3) for r in registros) / len(registros),
        "humor": sum(r.get('humor', 3) for r in registros) / len(registros)
    }
    
    # Gerar recomendações baseadas nas tendências
    recomendacoes = []
    goals_prioritarios = []
    
    if medias['sono'] <= 2.5:
        recomendacoes.append({
            "tipo": "sono",
            "mensagem": "Seu sono precisa de atenção. Priorize receitas com magnésio e triptofano.",
            "goals": ["sono"]
        })
        goals_prioritarios.append("sono")
    
    if medias['inchaco'] <= 2.5:
        recomendacoes.append({
            "tipo": "inchaco",
            "mensagem": "Percebemos inchaço frequente. Receitas anti-inflamatórias e baixo sódio podem ajudar.",
            "goals": ["inflamação"]
        })
        goals_prioritarios.append("inflamação")
    
    if medias['energia'] <= 2.5:
        recomendacoes.append({
            "tipo": "energia",
            "mensagem": "Sua energia está baixa. Aumente proteína e equilibre carboidratos.",
            "goals": ["energia"]
        })
        goals_prioritarios.append("energia")
    
    if medias['humor'] <= 2.5:
        recomendacoes.append({
            "tipo": "humor",
            "mensagem": "Cuide do seu humor com alimentos que regulam serotonina.",
            "goals": ["energia", "sono"]
        })
        if "energia" not in goals_prioritarios:
            goals_prioritarios.append("energia")
    
    return {
        "medias": medias,
        "recomendacoes": recomendacoes,
        "goals_prioritarios": goals_prioritarios
    }

# ============== ENDPOINTS ==============

@router.post("/registrar/{user_id}")
async def registrar_jornada(user_id: str, registro: RegistroJornada):
    """Salva um novo registro de jornada"""
    
    # Calcular score
    registro_dict = registro.dict()
    score_geral = calcular_score_geral(registro_dict)
    
    # Criar documento
    doc = {
        "user_id": user_id,
        "data": datetime.now(timezone.utc).isoformat(),
        **registro_dict,
        "score_geral": score_geral
    }
    
    result = await db.jornada_registros.insert_one(doc)
    
    # Atualizar pontos do usuário (+10 por registro)
    await db.jornada_perfil.update_one(
        {"user_id": user_id},
        {
            "$inc": {"pontos": 10},
            "$set": {"ultimo_registro": datetime.now(timezone.utc).isoformat()}
        },
        upsert=True
    )
    
    # Verificar novas badges
    novas_badges = await verificar_badges(user_id)
    
    # Calcular streak atual
    streak = await calcular_streak(user_id)
    
    # Atualizar streak máximo se necessário
    await db.jornada_perfil.update_one(
        {"user_id": user_id},
        {"$max": {"streak_maximo": streak}}
    )
    
    return {
        "id": str(result.inserted_id),
        "score_geral": score_geral,
        "streak": streak,
        "pontos_ganhos": 10,
        "novas_badges": novas_badges,
        "message": "Registro salvo com sucesso!"
    }

@router.get("/historico/{user_id}")
async def get_historico(user_id: str, dias: int = 30):
    """Busca histórico de registros"""
    data_inicio = datetime.now(timezone.utc) - timedelta(days=dias)
    
    registros = await db.jornada_registros.find(
        {
            "user_id": user_id,
            "data": {"$gte": data_inicio.isoformat()}
        },
        {"_id": 0}
    ).sort("data", -1).to_list(length=100)
    
    return {"registros": registros, "total": len(registros)}

@router.get("/perfil/{user_id}")
async def get_perfil_jornada(user_id: str):
    """Busca perfil da jornada (pontos, badges, streak)"""
    perfil = await db.jornada_perfil.find_one({"user_id": user_id}, {"_id": 0})
    
    if not perfil:
        perfil = {
            "user_id": user_id,
            "pontos": 0,
            "badges": [],
            "streak_maximo": 0
        }
    
    # Calcular streak atual
    streak_atual = await calcular_streak(user_id)
    perfil['streak_atual'] = streak_atual
    
    # Contar total de registros
    total_registros = await db.jornada_registros.count_documents({"user_id": user_id})
    perfil['total_registros'] = total_registros
    
    # Adicionar info das badges
    badges_info = []
    for badge_id in perfil.get('badges', []):
        if badge_id in BADGES:
            badges_info.append(BADGES[badge_id])
    perfil['badges_info'] = badges_info
    
    return perfil

@router.get("/estatisticas/{user_id}")
async def get_estatisticas(user_id: str):
    """Estatísticas completas para gráficos"""
    # Última semana
    semana_atual_inicio = datetime.now(timezone.utc) - timedelta(days=7)
    semana_anterior_inicio = datetime.now(timezone.utc) - timedelta(days=14)
    
    registros_semana_atual = await db.jornada_registros.find({
        "user_id": user_id,
        "data": {"$gte": semana_atual_inicio.isoformat()}
    }, {"_id": 0}).to_list(length=50)
    
    registros_semana_anterior = await db.jornada_registros.find({
        "user_id": user_id,
        "data": {
            "$gte": semana_anterior_inicio.isoformat(),
            "$lt": semana_atual_inicio.isoformat()
        }
    }, {"_id": 0}).to_list(length=50)
    
    # Calcular médias
    def calcular_medias(registros):
        if not registros:
            return None
        return {
            "inchaco": round(sum(r.get('inchaco', 3) for r in registros) / len(registros), 2),
            "sono": round(sum(r.get('sono', 3) for r in registros) / len(registros), 2),
            "energia": round(sum(r.get('energia', 3) for r in registros) / len(registros), 2),
            "clareza_mental": round(sum(r.get('clareza_mental', 3) for r in registros) / len(registros), 2),
            "humor": round(sum(r.get('humor', 3) for r in registros) / len(registros), 2),
            "score_geral": round(sum(r.get('score_geral', 3) for r in registros) / len(registros), 2)
        }
    
    media_atual = calcular_medias(registros_semana_atual)
    media_anterior = calcular_medias(registros_semana_anterior)
    
    # Calcular evolução percentual
    evolucao = None
    if media_atual and media_anterior:
        if media_anterior['score_geral'] > 0:
            evolucao = round(
                ((media_atual['score_geral'] - media_anterior['score_geral']) / media_anterior['score_geral']) * 100, 
                1
            )
    
    return {
        "semana_atual": {
            "registros": registros_semana_atual,
            "medias": media_atual,
            "total": len(registros_semana_atual)
        },
        "semana_anterior": {
            "medias": media_anterior,
            "total": len(registros_semana_anterior)
        },
        "evolucao_percentual": evolucao,
        "mensagem_evolucao": f"Seu bem-estar {'melhorou' if evolucao and evolucao > 0 else 'variou'} {abs(evolucao) if evolucao else 0}% em relação à semana passada." if evolucao else None
    }

@router.get("/recomendacoes/{user_id}")
async def get_recomendacoes(user_id: str):
    """Retorna recomendações baseadas nas tendências"""
    tendencias = await analisar_tendencias(user_id, dias=7)
    return tendencias

@router.get("/badges/disponiveis")
async def get_badges_disponiveis():
    """Lista todas as badges disponíveis"""
    return {"badges": list(BADGES.values())}

@router.post("/verificar-meta/{user_id}")
async def verificar_meta_peso(user_id: str, peso_atual: float, peso_meta: float):
    """Verifica se a meta de peso foi atingida"""
    if peso_atual <= peso_meta:
        # Desbloquear badge de meta alcançada
        await db.jornada_perfil.update_one(
            {"user_id": user_id},
            {
                "$addToSet": {"badges": "meta_alcancada"},
                "$set": {
                    "meta_alcancada": True,
                    "data_meta_alcancada": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        return {
            "meta_alcancada": True,
            "mensagem": "🎉 Parabéns! Você alcançou sua meta de peso!",
            "badge_desbloqueada": BADGES["meta_alcancada"]
        }
    
    diferenca = peso_atual - peso_meta
    return {
        "meta_alcancada": False,
        "diferenca": round(diferenca, 1),
        "mensagem": f"Faltam {round(diferenca, 1)}kg para sua meta. Continue firme!"
    }



# ============== NOVOS ENDPOINTS - PAINEL DO DIA ==============

class FaseAtual(BaseModel):
    nome: str
    status: str  # 'ativa', 'concluida', 'bloqueada'
    etapa: int
    total_etapas: int
    progresso: int  # percentual 0-100
    dias_restantes: Optional[int] = None
    descricao: Optional[str] = None

class StatusTestes(BaseModel):
    questionario_metabolico: bool
    teste_jejum: bool
    teste_nutricao: bool
    teste_menopausa: bool
    todos_concluidos: bool


@router.get("/fase-atual")
async def get_fase_atual(user_id: str):
    """
    Retorna a fase ativa atual do usuário
    
    Fases possíveis:
    - Desinflamar
    - Reprogramação Metabólica
    - Nutrição Estratégica
    - Protocolo de Jejum
    - Consolidação
    
    Status: ativa, concluída, bloqueada
    """
    
    if not user_id:
        raise HTTPException(status_code=400, detail="user_id é obrigatório")
    
    # TODO: Buscar fase real do banco de dados
    # Verificar em collection 'jornada_fases' ou similar
    
    # Mock para desenvolvimento
    fase_mock = FaseAtual(
        nome="Desinflamar",
        status="ativa",
        etapa=2,
        total_etapas=7,
        progresso=28,
        dias_restantes=5,
        descricao="Fase 1: Reduzir inflamação sistêmica e preparar o corpo para mudanças"
    )
    
    return fase_mock


@router.get("/status-testes")
async def get_status_testes(user_id: str):
    """
    Verifica quais testes preliminares o usuário já completou
    
    Nenhuma fase inicia sem o teste correspondente concluído
    """
    
    if not user_id:
        raise HTTPException(status_code=400, detail="user_id é obrigatório")
    
    # TODO: Buscar do banco de dados
    # Verificar:
    # - questionnaire_results (questionario_metabolico)
    # - testes específicos por módulo
    
    # Mock para desenvolvimento
    status_mock = StatusTestes(
        questionario_metabolico=True,  # Já existe no sistema
        teste_jejum=False,
        teste_nutricao=True,
        teste_menopausa=True,
        todos_concluidos=False
    )
    
    return status_mock


@router.post("/iniciar-fase")
async def iniciar_fase(user_id: str, nome_fase: str):
    """
    Inicia uma nova fase da jornada
    
    REGRA: Só permite iniciar se os testes estiverem concluídos
    """
    
    if not user_id or not nome_fase:
        raise HTTPException(status_code=400, detail="user_id e nome_fase são obrigatórios")
    
    # Verificar status dos testes
    status_testes = await get_status_testes(user_id)
    
    # Validar conforme a fase
    fases_validas = ["Desinflamar", "Reprogramação Metabólica", "Nutrição Estratégica", "Protocolo de Jejum", "Consolidação"]
    
    if nome_fase not in fases_validas:
        raise HTTPException(status_code=400, detail=f"Fase inválida. Fases disponíveis: {fases_validas}")
    
    # Regras de bloqueio por fase
    if nome_fase == "Protocolo de Jejum" and not status_testes.teste_jejum:
        raise HTTPException(
            status_code=403,
            detail="Você precisa completar o Teste de Jejum antes de iniciar esta fase"
        )
    
    if not status_testes.questionario_metabolico:
        raise HTTPException(
            status_code=403,
            detail="Você precisa completar o Questionário Metabólico antes de iniciar qualquer fase"
        )
    
    # TODO: Salvar fase iniciada no banco
    # Registrar data de início, etapas, etc
    
    return {
        "success": True,
        "fase_iniciada": nome_fase,
        "data_inicio": datetime.now(timezone.utc).isoformat(),
        "mensagem": f"Fase {nome_fase} iniciada com sucesso!"
    }


@router.post("/fase/avancar-etapa")
async def avancar_etapa(user_id: str):
    """
    Avança para próxima etapa da fase atual
    """
    
    if not user_id:
        raise HTTPException(status_code=400, detail="user_id é obrigatório")
    
    # TODO: Buscar fase atual e atualizar etapa
    
    return {
        "success": True,
        "etapa_atual": 3,
        "progresso": 42,
        "mensagem": "Etapa avançada com sucesso!"
    }
