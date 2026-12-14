from fastapi import APIRouter, HTTPException, Request, Depends
from datetime import datetime, timezone, timedelta
from typing import Optional
from pydantic import BaseModel
import os
from motor.motor_asyncio import AsyncIOMotorClient
from routes.auth import atualizar_senha_usuario

def _authorize_profile_owner(request: Request):
    from routes.authz import require_owner
    target = request.path_params.get("user_id")
    if target is not None:
        require_owner(request, str(target))

router = APIRouter(prefix="/perfil", tags=["perfil"], dependencies=[Depends(_authorize_profile_owner)])

# Conexão com MongoDB
MONGO_URL = os.environ.get('MONGO_URL')
DB_NAME = os.environ.get('DB_NAME', 'menopausa_app')
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# ============== MODELOS ==============

class PerfilNutricional(BaseModel):
    peso_atual: float
    peso_desejado: Optional[float] = None
    altura: float
    idade: int
    nivel_atividade: str = 'leve'  # sedentario, leve, moderado, ativo
    objetivo_metabolico: str = 'maintain'  # lose, maintain, gain
    prazo_dias: Optional[int] = 90
    sexo: str = 'feminino'

class AtualizarPeso(BaseModel):
    peso: float

class AtualizarMeta(BaseModel):
    peso_desejado: float
    prazo_dias: int

# ============== FUNÇÕES DE CÁLCULO ==============

MULTIPLICADORES_ATIVIDADE = {
    'sedentario': 1.2,
    'leve': 1.375,
    'moderado': 1.55,
    'ativo': 1.725,
    'muito_ativo': 1.9
}

def calcular_tmb(peso: float, altura: float, idade: int, sexo: str = 'feminino') -> float:
    """Calcula Taxa Metabólica Basal - Fórmula Mifflin-St Jeor"""
    if sexo == 'masculino':
        return round(10 * peso + 6.25 * altura - 5 * idade + 5, 0)
    return round(10 * peso + 6.25 * altura - 5 * idade - 161, 0)

def calcular_imc(peso: float, altura: float) -> dict:
    """Calcula IMC e classificação"""
    altura_m = altura / 100
    imc = round(peso / (altura_m ** 2), 1)
    
    if imc < 18.5:
        classificacao = 'Abaixo do peso'
    elif imc < 25:
        classificacao = 'Peso normal'
    elif imc < 30:
        classificacao = 'Sobrepeso'
    elif imc < 35:
        classificacao = 'Obesidade grau I'
    elif imc < 40:
        classificacao = 'Obesidade grau II'
    else:
        classificacao = 'Obesidade grau III'
    
    return {'valor': imc, 'classificacao': classificacao}

def calcular_calorias_diarias(tmb: float, nivel_atividade: str, objetivo: str) -> int:
    """Calcula calorias diárias baseado no objetivo"""
    multiplicador = MULTIPLICADORES_ATIVIDADE.get(nivel_atividade, 1.375)
    tdee = tmb * multiplicador
    
    if objetivo == 'lose':
        return max(int(tdee * 0.82), 1200)  # Déficit de 18%
    elif objetivo == 'gain':
        return int(tdee * 1.12)  # Superávit de 12%
    return int(tdee)

def calcular_proteina_diaria(peso: float, objetivo: str) -> int:
    """Calcula proteína diária (g) baseado no objetivo"""
    if objetivo == 'lose':
        return int(peso * 2.0)  # Preservar massa magra
    elif objetivo == 'gain':
        return int(peso * 2.2)  # Construir massa
    return int(peso * 1.6)  # Manutenção

def calcular_agua_diaria(peso: float) -> float:
    """Calcula água diária (L) - 35ml/kg"""
    return round(peso * 0.035, 1)

def calcular_macros(calorias: int, proteina: int) -> dict:
    """Calcula distribuição de macros"""
    calorias_proteina = proteina * 4
    calorias_gordura = int(calorias * 0.28)
    gordura = int(calorias_gordura / 9)
    carboidratos = int((calorias - calorias_proteina - calorias_gordura) / 4)
    
    return {
        'proteina': proteina,
        'carboidratos': max(carboidratos, 50),
        'gordura': max(gordura, 30)
    }

def calcular_previsao_meta(peso_atual: float, peso_desejado: float, prazo_dias: int) -> dict:
    """Calcula previsão de alcance da meta"""
    diferenca = peso_atual - peso_desejado
    perda_semanal_segura = 0.5  # kg/semana
    semanas_necessarias = abs(diferenca) / perda_semanal_segura
    dias_necessarios = int(semanas_necessarias * 7)
    
    viavel = dias_necessarios <= prazo_dias
    
    return {
        'diferenca_kg': round(diferenca, 1),
        'dias_necessarios': dias_necessarios,
        'viavel_no_prazo': viavel,
        'perda_semanal_esperada': perda_semanal_segura if diferenca > 0 else -perda_semanal_segura
    }

# ============== ENDPOINTS ==============

@router.post("/criar/{user_id}")
async def criar_perfil(user_id: str, perfil: PerfilNutricional):
    """Cria ou atualiza perfil nutricional completo"""
    
    # Calcular todos os valores
    tmb = calcular_tmb(perfil.peso_atual, perfil.altura, perfil.idade, perfil.sexo)
    imc = calcular_imc(perfil.peso_atual, perfil.altura)
    calorias = calcular_calorias_diarias(tmb, perfil.nivel_atividade, perfil.objetivo_metabolico)
    proteina = calcular_proteina_diaria(perfil.peso_atual, perfil.objetivo_metabolico)
    agua = calcular_agua_diaria(perfil.peso_atual)
    macros = calcular_macros(calorias, proteina)
    
    previsao = None
    if perfil.peso_desejado:
        previsao = calcular_previsao_meta(perfil.peso_atual, perfil.peso_desejado, perfil.prazo_dias or 90)
    
    # Documento do perfil
    doc = {
        "user_id": user_id,
        "peso_atual": perfil.peso_atual,
        "peso_desejado": perfil.peso_desejado,
        "peso_inicial": perfil.peso_atual,  # Salva peso inicial
        "altura": perfil.altura,
        "idade": perfil.idade,
        "sexo": perfil.sexo,
        "nivel_atividade": perfil.nivel_atividade,
        "objetivo_metabolico": perfil.objetivo_metabolico,
        "prazo_dias": perfil.prazo_dias,
        "data_inicio": datetime.now(timezone.utc).isoformat(),
        
        # Valores calculados
        "tmb": tmb,
        "imc": imc,
        "calorias_diarias_meta": calorias,
        "proteina_diaria_meta": proteina,
        "agua_diaria_meta": agua,
        "macros": macros,
        "previsao_meta": previsao,
        
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Upsert (criar ou atualizar)
    await db.perfil_nutricional.update_one(
        {"user_id": user_id},
        {"$set": doc},
        upsert=True
    )
    
    return {
        "message": "Perfil salvo com sucesso!",
        "perfil": doc
    }

@router.get("/{user_id}")
async def get_perfil(user_id: str):
    """Busca perfil completo do usuário"""
    perfil = await db.perfil_nutricional.find_one({"user_id": user_id}, {"_id": 0})
    
    if not perfil:
        return {"exists": False, "message": "Perfil não encontrado"}
    
    # Calcular progresso se tiver meta
    if perfil.get('peso_desejado') and perfil.get('peso_inicial'):
        peso_inicial = perfil['peso_inicial']
        peso_atual = perfil['peso_atual']
        peso_meta = perfil['peso_desejado']
        
        perda_total = peso_inicial - peso_atual
        meta_perda = peso_inicial - peso_meta
        
        if meta_perda > 0:
            progresso_percentual = round((perda_total / meta_perda) * 100, 1)
        else:
            progresso_percentual = 100 if peso_atual <= peso_meta else 0
        
        perfil['progresso_percentual'] = min(progresso_percentual, 100)
        
        # Calcular dias restantes
        if perfil.get('data_inicio') and perfil.get('prazo_dias'):
            data_inicio = datetime.fromisoformat(perfil['data_inicio'].replace('Z', '+00:00'))
            dias_passados = (datetime.now(timezone.utc) - data_inicio).days
            perfil['dias_restantes'] = max(perfil['prazo_dias'] - dias_passados, 0)
            perfil['dias_passados'] = dias_passados
    
    perfil['exists'] = True
    return perfil

@router.put("/peso/{user_id}")
async def atualizar_peso(user_id: str, dados: AtualizarPeso):
    """Atualiza peso atual e recalcula metas automaticamente"""
    
    # Buscar perfil atual
    perfil = await db.perfil_nutricional.find_one({"user_id": user_id})
    if not perfil:
        raise HTTPException(status_code=404, detail="Perfil não encontrado")
    
    # Recalcular com novo peso
    tmb = calcular_tmb(dados.peso, perfil['altura'], perfil['idade'], perfil.get('sexo', 'feminino'))
    calorias = calcular_calorias_diarias(tmb, perfil['nivel_atividade'], perfil['objetivo_metabolico'])
    proteina = calcular_proteina_diaria(dados.peso, perfil['objetivo_metabolico'])
    agua = calcular_agua_diaria(dados.peso)
    macros = calcular_macros(calorias, proteina)
    imc = calcular_imc(dados.peso, perfil['altura'])
    
    previsao = None
    if perfil.get('peso_desejado'):
        previsao = calcular_previsao_meta(dados.peso, perfil['peso_desejado'], perfil.get('prazo_dias', 90))
    
    # Atualizar perfil
    await db.perfil_nutricional.update_one(
        {"user_id": user_id},
        {"$set": {
            "peso_atual": dados.peso,
            "tmb": tmb,
            "imc": imc,
            "calorias_diarias_meta": calorias,
            "proteina_diaria_meta": proteina,
            "agua_diaria_meta": agua,
            "macros": macros,
            "previsao_meta": previsao,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Registrar no histórico de peso
    await db.historico_peso.insert_one({
        "user_id": user_id,
        "peso": dados.peso,
        "data": datetime.now(timezone.utc).isoformat()
    })
    
    return {
        "message": "Peso atualizado! Metas recalculadas automaticamente.",
        "peso_atual": dados.peso,
        "calorias_diarias_meta": calorias,
        "proteina_diaria_meta": proteina,
        "agua_diaria_meta": agua,
        "imc": imc
    }

@router.put("/meta/{user_id}")
async def atualizar_meta(user_id: str, dados: AtualizarMeta):
    """Atualiza meta de peso e prazo, recalcula tudo"""
    
    perfil = await db.perfil_nutricional.find_one({"user_id": user_id})
    if not perfil:
        raise HTTPException(status_code=404, detail="Perfil não encontrado")
    
    previsao = calcular_previsao_meta(perfil['peso_atual'], dados.peso_desejado, dados.prazo_dias)
    
    await db.perfil_nutricional.update_one(
        {"user_id": user_id},
        {"$set": {
            "peso_desejado": dados.peso_desejado,
            "prazo_dias": dados.prazo_dias,
            "previsao_meta": previsao,
            "data_inicio": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {
        "message": "Meta atualizada!",
        "peso_desejado": dados.peso_desejado,
        "prazo_dias": dados.prazo_dias,
        "previsao": previsao
    }

@router.get("/progresso/{user_id}")
async def get_progresso(user_id: str):
    """Retorna progresso detalhado para a Jornada"""
    
    perfil = await db.perfil_nutricional.find_one({"user_id": user_id}, {"_id": 0})
    if not perfil:
        return {"exists": False}
    
    # Buscar histórico de peso dos últimos 30 dias
    data_inicio = datetime.now(timezone.utc) - timedelta(days=30)
    historico = await db.historico_peso.find(
        {"user_id": user_id, "data": {"$gte": data_inicio.isoformat()}},
        {"_id": 0}
    ).sort("data", -1).to_list(length=100)
    
    # Buscar dados da jornada
    jornada_perfil = await db.jornada_perfil.find_one({"user_id": user_id}, {"_id": 0})
    
    # Calcular índice estratégico
    indice_estrategico = calcular_indice_estrategico(perfil, jornada_perfil, historico)
    
    # Verificar estagnação
    estagnacao = verificar_estagnacao(historico)
    
    response = {
        "exists": True,
        "peso_inicial": perfil.get('peso_inicial'),
        "peso_atual": perfil.get('peso_atual'),
        "peso_desejado": perfil.get('peso_desejado'),
        "progresso_percentual": perfil.get('progresso_percentual', 0),
        "dias_restantes": perfil.get('dias_restantes'),
        "dias_passados": perfil.get('dias_passados', 0),
        "historico_peso": historico[:10],  # Últimos 10 registros
        "indice_estrategico": indice_estrategico,
        "estagnacao": estagnacao,
        "calorias_meta": perfil.get('calorias_diarias_meta'),
        "proteina_meta": perfil.get('proteina_diaria_meta')
    }
    
    # Mensagem de progresso
    if perfil.get('progresso_percentual'):
        prog = perfil['progresso_percentual']
        if prog >= 100:
            response['mensagem'] = "🎉 Parabéns! Você alcançou sua meta!"
        elif prog >= 75:
            response['mensagem'] = f"Você está na reta final! {round(prog)}% concluído."
        elif prog >= 50:
            response['mensagem'] = f"Metade do caminho! {round(prog)}% do objetivo alcançado."
        elif prog >= 25:
            response['mensagem'] = f"Ótimo progresso! {round(prog)}% já conquistado."
        else:
            response['mensagem'] = f"Continue firme! {round(prog)}% do caminho percorrido."
    
    if perfil.get('dias_restantes') is not None:
        response['mensagem_dias'] = f"Faltam {perfil['dias_restantes']} dias para sua meta."
    
    return response

def calcular_indice_estrategico(perfil: dict, jornada: dict, historico: list) -> dict:
    """Calcula Índice Estratégico Elevare"""
    
    # Componente Peso (0-100)
    score_peso = 50  # Base
    if perfil.get('progresso_percentual'):
        score_peso = min(perfil['progresso_percentual'], 100)
    
    # Componente Sintomas (0-100) - média dos indicadores
    score_sintomas = 60  # Base
    if jornada:
        # Buscar último registro de sintomas
        # Por agora usar pontos como proxy
        pontos = jornada.get('pontos', 0)
        score_sintomas = min(50 + (pontos / 10), 100)
    
    # Componente Consistência (0-100) - baseado no streak
    score_consistencia = 30  # Base
    if jornada:
        streak = jornada.get('streak_atual', 0)
        score_consistencia = min(30 + (streak * 10), 100)
    
    # Índice composto (média ponderada)
    indice = round((score_peso * 0.4) + (score_sintomas * 0.3) + (score_consistencia * 0.3), 1)
    
    # Classificação
    if indice >= 80:
        classificacao = "Excelente"
        cor = "#10B981"
    elif indice >= 60:
        classificacao = "Bom"
        cor = "#8B5CF6"
    elif indice >= 40:
        classificacao = "Regular"
        cor = "#F59E0B"
    else:
        classificacao = "Precisa atenção"
        cor = "#EF4444"
    
    return {
        "valor": indice,
        "classificacao": classificacao,
        "cor": cor,
        "componentes": {
            "peso": round(score_peso, 1),
            "sintomas": round(score_sintomas, 1),
            "consistencia": round(score_consistencia, 1)
        }
    }

def verificar_estagnacao(historico: list) -> dict:
    """Verifica se há estagnação de peso"""
    if len(historico) < 3:
        return {"estagnado": False, "dias": 0}
    
    # Pegar pesos dos últimos 14 dias
    pesos = [h['peso'] for h in historico[:14]]
    
    if len(pesos) < 3:
        return {"estagnado": False, "dias": 0}
    
    # Verificar variação
    variacao = max(pesos) - min(pesos)
    
    if variacao < 0.5:  # Menos de 500g de variação
        return {
            "estagnado": True,
            "dias": len(pesos),
            "alerta": "Seu peso está estável há alguns dias. Considere ajustar sua estratégia.",
            "sugestoes": [
                "Revise seu consumo calórico",
                "Aumente a atividade física",
                "Verifique qualidade do sono",
                "Considere variar os alimentos"
            ]
        }
    
    return {"estagnado": False, "dias": 0}

@router.post("/calculadora/{user_id}/{tipo}")
async def salvar_calculadora(user_id: str, tipo: str, valor: float):
    """Salva resultado de calculadora no perfil"""
    
    campo_map = {
        "tmb": "tmb",
        "imc": "imc_valor",
        "proteina": "proteina_diaria_meta",
        "agua": "agua_diaria_meta"
    }
    
    if tipo not in campo_map:
        raise HTTPException(status_code=400, detail="Tipo de calculadora inválido")
    
    campo = campo_map[tipo]
    
    await db.perfil_nutricional.update_one(
        {"user_id": user_id},
        {
            "$set": {
                campo: valor,
                f"{campo}_calculado_em": datetime.now(timezone.utc).isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
        },
        upsert=True
    )
    
    return {"message": f"{tipo.upper()} salvo no perfil!", "valor": valor}


class SalvarCalculoRequest(BaseModel):
    tipo: str  # tmb, imc, proteina, agua
    valor: dict  # Dados do cálculo


@router.post("/salvar-calculo/{user_id}")
async def salvar_calculo_completo(user_id: str, request: SalvarCalculoRequest):
    """Salva resultado de calculadora com dados completos e recalcula metas automaticamente"""
    
    tipo = request.tipo
    valor = request.valor
    
    update_fields = {
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    if tipo == "tmb":
        # TMB atualiza também calorias_meta
        update_fields["tmb"] = valor.get("tmb", 0)
        update_fields["tdee"] = valor.get("calorias", 0)
        update_fields["calorias_diarias_meta"] = valor.get("calorias", 0)
        update_fields["tmb_calculado_em"] = datetime.now(timezone.utc).isoformat()
        
    elif tipo == "imc":
        # IMC atualiza dados completos
        update_fields["imc"] = valor
        update_fields["imc_calculado_em"] = datetime.now(timezone.utc).isoformat()
        
    elif tipo == "proteina":
        # Proteína atualiza meta de proteína
        proteina_valor = valor if isinstance(valor, (int, float)) else valor.get("proteina", 0)
        update_fields["proteina_diaria_meta"] = proteina_valor
        update_fields["macros"] = {"protein": proteina_valor}
        update_fields["proteina_calculado_em"] = datetime.now(timezone.utc).isoformat()
        
    elif tipo == "agua":
        # Água atualiza meta de água
        agua_valor = valor if isinstance(valor, (int, float)) else valor.get("aguaL", valor)
        update_fields["agua_diaria_meta"] = float(agua_valor) if isinstance(agua_valor, (int, float, str)) else 2.5
        update_fields["agua_calculado_em"] = datetime.now(timezone.utc).isoformat()
    else:
        raise HTTPException(status_code=400, detail="Tipo de cálculo inválido. Use: tmb, imc, proteina, agua")
    
    await db.perfil_nutricional.update_one(
        {"user_id": user_id},
        {"$set": update_fields},
        upsert=True
    )
    
    # Buscar perfil atualizado
    perfil = await db.perfil_nutricional.find_one({"user_id": user_id}, {"_id": 0})
    
    return {
        "message": f"{tipo.upper()} salvo no perfil!",
        "valor": valor,
        "perfil_atualizado": {
            "calorias_diarias_meta": perfil.get("calorias_diarias_meta"),
            "proteina_diaria_meta": perfil.get("proteina_diaria_meta"),
            "agua_diaria_meta": perfil.get("agua_diaria_meta")
        }
    }


# ============== NOVAS ROTAS CONFIGURAÇÕES COMPLETAS ==============

class DadosPessoais(BaseModel):
    nome_completo: Optional[str] = None
    email: Optional[str] = None
    whatsapp: Optional[str] = None
    data_nascimento: Optional[str] = None
    cidade: Optional[str] = None
    estado: Optional[str] = None

class DadosSaude(BaseModel):
    peso_atual: Optional[str] = None
    altura: Optional[str] = None
    terapia_hormonal: Optional[bool] = False
    medicacao_continua: Optional[str] = None
    sintomas_principais: Optional[list] = []

class ObjetivoPrincipal(BaseModel):
    objetivo_principal: str

class PreferenciasComunicacao(BaseModel):
    whatsapp_ativo: Optional[bool] = False
    notificacoes_app: Optional[bool] = True
    horario_preferido: Optional[str] = 'manha'
    frequencia: Optional[str] = 'diario'

class AreaPessoal(BaseModel):
    meta_principal: Optional[str] = None
    metas_principais: Optional[list] = []  # Múltiplas seleções
    frase_intencao: Optional[str] = None
    humor_semanal: Optional[int] = 3

class AlterarSenha(BaseModel):
    senha_atual: str
    nova_senha: str

@router.get("/completo/{user_id}")
async def obter_perfil_completo(user_id: str):
    """Retorna todos os dados de configuração do usuário"""
    try:
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not user:
            return {}
        
        return {
            # Dados pessoais
            "nome_completo": user.get("nome_completo", ""),
            "email": user.get("email", ""),
            "whatsapp": user.get("whatsapp", ""),
            "data_nascimento": user.get("data_nascimento", ""),
            "cidade": user.get("cidade", ""),
            "estado": user.get("estado", ""),
            
            # Dados de saúde
            "peso_atual": user.get("peso_atual", ""),
            "altura": user.get("altura", ""),
            "terapia_hormonal": user.get("terapia_hormonal", False),
            "medicacao_continua": user.get("medicacao_continua", ""),
            "sintomas_principais": user.get("sintomas_principais", []),
            
            # Jornada
            "objetivo_principal": user.get("objetivo_principal", ""),
            
            # Preferências
            "whatsapp_ativo": user.get("whatsapp_ativo", False),
            "notificacoes_app": user.get("notificacoes_app", True),
            "horario_preferido": user.get("horario_preferido", "manha"),
            "frequencia": user.get("frequencia", "diario"),
            
            # Área pessoal
            "meta_principal": user.get("meta_principal", ""),
            "metas_principais": user.get("metas_principais", []),
            "frase_intencao": user.get("frase_intencao", ""),
            "humor_semanal": user.get("humor_semanal", 3)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar perfil: {str(e)}")

@router.put("/dados-pessoais/{user_id}")
async def atualizar_dados_pessoais(user_id: str, dados: DadosPessoais):
    """Atualiza dados pessoais do usuário"""
    try:
        update_data = {k: v for k, v in dados.dict().items() if v is not None}
        update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
        
        result = await db.users.update_one(
            {"user_id": user_id},
            {"$set": update_data},
            upsert=True
        )
        
        return {"success": True, "message": "Dados pessoais atualizados"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao atualizar: {str(e)}")

@router.put("/dados-saude/{user_id}")
async def atualizar_dados_saude(user_id: str, dados: DadosSaude):
    """Atualiza dados de saúde (criptografados)"""
    try:
        update_data = {k: v for k, v in dados.dict().items() if v is not None}
        update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
        # TODO: Implementar criptografia aqui
        
        result = await db.users.update_one(
            {"user_id": user_id},
            {"$set": update_data},
            upsert=True
        )
        
        return {"success": True, "message": "Dados de saúde atualizados"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao atualizar: {str(e)}")

@router.put("/objetivo/{user_id}")
async def atualizar_objetivo(user_id: str, objetivo: ObjetivoPrincipal):
    """Atualiza objetivo principal da jornada"""
    try:
        result = await db.users.update_one(
            {"user_id": user_id},
            {"$set": {
                "objetivo_principal": objetivo.objetivo_principal,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }},
            upsert=True
        )
        
        return {"success": True, "message": "Objetivo salvo"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao salvar: {str(e)}")

@router.put("/preferencias/{user_id}")
async def atualizar_preferencias(user_id: str, prefs: PreferenciasComunicacao):
    """Atualiza preferências de comunicação"""
    try:
        update_data = prefs.dict()
        update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
        
        result = await db.users.update_one(
            {"user_id": user_id},
            {"$set": update_data},
            upsert=True
        )
        
        return {"success": True, "message": "Preferências atualizadas"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao atualizar: {str(e)}")

@router.put("/area-pessoal/{user_id}")
async def atualizar_area_pessoal(user_id: str, area: AreaPessoal):
    """Atualiza área pessoal"""
    try:
        update_data = {k: v for k, v in area.dict().items() if v is not None}
        update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
        
        result = await db.users.update_one(
            {"user_id": user_id},
            {"$set": update_data},
            upsert=True
        )
        
        return {"success": True, "message": "Área pessoal atualizada"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao atualizar: {str(e)}")

@router.put("/alterar-senha/{user_id}")
async def alterar_senha(user_id: str, senha_data: AlterarSenha):
    """Alias temporário do fluxo canônico de alteração de senha."""
    try:
        return await atualizar_senha_usuario(
            user_id, senha_data.senha_atual, senha_data.nova_senha,
            mensagem="Senha alterada",
        )
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=500, detail="Não foi possível alterar a senha")

@router.delete("/excluir/{user_id}")
async def excluir_conta(user_id: str):
    """Exclui permanentemente a conta do usuário"""
    try:
        # Excluir de todas as collections
        await db.users.delete_one({"user_id": user_id})
        await db.perfil_nutricional.delete_one({"user_id": user_id})
        await db.daily_symptoms.delete_many({"user_id": user_id})
        await db.questionnaire_results.delete_many({"user_id": user_id})
        await db.notification_preferences.delete_one({"user_id": user_id})
        await db.push_subscriptions.delete_many({"user_id": user_id})
        
        return {"success": True, "message": "Conta excluída permanentemente"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao excluir conta: {str(e)}")


@router.get("/plano/{user_id}")
async def obter_plano_usuario(user_id: str):
    """Retorna o plano atual do usuário"""
    try:
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not user:
            return {"plano": "free"}
        
        return {
            "plano": user.get("plano_atual", "free"),
            "status": user.get("plano_status", "inactive"),
            "proxima_cobranca": user.get("proxima_cobranca"),
            "valor": user.get("valor_plano")
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar plano: {str(e)}")

@router.post("/cancelar-plano/{user_id}")
async def cancelar_plano(user_id: str):
    """Cancela o plano do usuário"""
    try:
        result = await db.users.update_one(
            {"user_id": user_id},
            {"$set": {
                "plano_status": "cancelled",
                "data_cancelamento": datetime.now(timezone.utc).isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        
        if result.modified_count == 0:
            raise HTTPException(status_code=404, detail="Usuário não encontrado")
        
        return {"success": True, "message": "Plano cancelado"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao cancelar plano: {str(e)}")
