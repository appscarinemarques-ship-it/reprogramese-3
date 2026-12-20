from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal, Optional, List
from datetime import datetime, timezone
import uuid

router = APIRouter()

# Database será definido do server.py
db = None

def set_db(database):
    global db
    db = database

# ============== MODELS ==============

class Etapa1Perfil(BaseModel):
    nome: str
    data_nascimento: str
    whatsapp: Optional[str] = ''
    objetivo_principal: str

class Etapa2Saude(BaseModel):
    peso: float
    altura: float
    terapia_hormonal: Optional[bool] = None
    uso_glp1: Optional[Literal['uso_atual', 'ja_usei', 'nao_uso']] = None
    medicacao: Optional[str] = None
    sintomas: List[str]
    meta_selecionada: Optional[str] = None  # Opcional - definido na etapa 3

class Etapa3Metas(BaseModel):
    meta_selecionada: str
    frase_intencao: str

# ============== ENDPOINTS ==============

@router.get("/status/{user_id}")
async def verificar_status_configuracao(user_id: str):
    """Verifica se usuário completou configuração inicial"""
    try:
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        
        if not user:
            return {
                "config_complete": False,
                "etapa_atual": 1,
                "etapas_completas": []
            }
        
        config = user.get("configuracao_inicial", {})
        
        return {
            "config_complete": config.get("config_complete", False),
            "etapa_atual": config.get("etapa_atual", 1),
            "etapas_completas": config.get("etapas_completas", []),
            "data_conclusao": config.get("data_conclusao")
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao verificar status: {str(e)}")

@router.post("/etapa1/{user_id}")
async def salvar_etapa1_perfil(user_id: str, dados: Etapa1Perfil):
    """Salva dados da ETAPA 1 - Perfil"""
    try:
        # Validar campos obrigatórios
        if not all([dados.nome, dados.data_nascimento, dados.objetivo_principal]):
            raise HTTPException(status_code=400, detail="Todos os campos são obrigatórios")
        
        # Atualizar no banco
        result = await db.users.update_one(
            {"user_id": user_id},
            {
                "$set": {
                    "name": dados.nome,
                    "data_nascimento": dados.data_nascimento,
                    "whatsapp": dados.whatsapp or "",
                    "objetivo_principal": dados.objetivo_principal,
                    "configuracao_inicial.etapa1_completa": True,
                    "configuracao_inicial.etapa_atual": 2,
                    "configuracao_inicial.etapas_completas": [1],
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            },
            upsert=True
        )
        
        return {
            "success": True,
            "message": "Etapa 1 salva com sucesso",
            "proxima_etapa": 2
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao salvar etapa 1: {str(e)}")

@router.post("/etapa2/{user_id}")
async def salvar_etapa2_saude(user_id: str, dados: Etapa2Saude):
    """Salva dados da ETAPA 2 - Saúde (NÃO finaliza configuração)"""
    try:
        # Verificar se etapa 1 foi concluída
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not user or not user.get("configuracao_inicial", {}).get("etapa1_completa"):
            raise HTTPException(status_code=403, detail="Complete a Etapa 1 primeiro")
        
        # Validar campos obrigatórios (sintomas agora é opcional)
        if not all([dados.peso > 0, dados.altura > 0]):
            raise HTTPException(status_code=400, detail="Peso e altura são obrigatórios")
        
        # Preserva o peso do cadastro (peso_inicial) quando o perfil de saúde é editado depois.
        anterior = ((await db.users.find_one({"user_id": user_id}, {"_id": 0, "perfil_saude.peso_inicial": 1})) or {}).get("perfil_saude") or {}
        # Atualizar dados de saúde (NÃO finaliza - falta etapa 3)
        await db.users.update_one(
            {"user_id": user_id},
            {
                "$set": {
                    "perfil_saude": {
                        "peso": dados.peso,
                        "altura": dados.altura,
                        "terapia_hormonal": dados.terapia_hormonal,
                        "uso_glp1": dados.uso_glp1,
                        "imc": round(dados.peso / ((dados.altura / 100) ** 2), 1),
                        "medicacao": dados.medicacao,
                        "sintomas": dados.sintomas,
                        "peso_inicial": anterior.get("peso_inicial") or dados.peso
                    },
                    "configuracao_inicial.etapa2_completa": True,
                    "configuracao_inicial.etapa_atual": 3,
                    "configuracao_inicial.etapas_completas": [1, 2],
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        return {
            "success": True,
            "message": "Etapa 2 salva com sucesso",
            "proxima_etapa": 3
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao salvar etapa 2: {str(e)}")

@router.post("/etapa3/{user_id}")
async def salvar_etapa3_metas(user_id: str, dados: Etapa3Metas):
    """Salva dados da ETAPA 3 - Metas e FINALIZA configuração"""
    try:
        # Verificar se etapa 1 foi concluída (etapa 2 é opcional agora)
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        config = user.get("configuracao_inicial", {}) if user else {}
        
        # Permitir prosseguir se pelo menos etapa 1 está completa
        if not config.get("etapa1_completa"):
            raise HTTPException(status_code=403, detail="Complete a Etapa 1 primeiro")
        
        # Campos podem ser vazios - usar valores padrão se necessário
        meta = dados.meta_selecionada or "Bem-estar geral"
        frase = dados.frase_intencao or "Iniciando minha jornada"
        
        # Atualizar e FINALIZAR configuração
        await db.users.update_one(
            {"user_id": user_id},
            {
                "$set": {
                    "metas": {
                        "meta_principal": meta,
                        "frase_intencao": frase,
                        "data_definicao": datetime.now(timezone.utc).isoformat()
                    },
                    "configuracao_inicial.etapa3_completa": True,
                    "configuracao_inicial.config_complete": True,
                    "configuracao_inicial.etapa_atual": 4,
                    "configuracao_inicial.etapas_completas": [1, 2, 3],
                    "configuracao_inicial.data_conclusao": datetime.now(timezone.utc).isoformat(),
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        return {
            "success": True,
            "message": "Configuração completa! Bem-vinda ao ReprogrAme-se",
            "config_complete": True
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao salvar etapa 3: {str(e)}")

class EditarSaude(BaseModel):
    peso: Optional[float] = Field(default=None, gt=0, allow_inf_nan=False)
    altura: Optional[float] = Field(default=None, gt=0, allow_inf_nan=False)
    terapia_hormonal: Optional[bool] = None
    uso_glp1: Optional[Literal['uso_atual', 'ja_usei', 'nao_uso']] = None
    medicacao: Optional[str] = None
    sintomas: List[str]
    meta_selecionada: Optional[str] = None


async def atualizar_perfil_concluido(user_id: str, fields: dict):
    # Atomic update: no upsert, no change to onboarding, baseline or unrelated data.
    result = await db.users.update_one(
        {"user_id": user_id, "configuracao_inicial.config_complete": True},
        {"$set": {**fields, "updated_at": datetime.now(timezone.utc).isoformat()}},
    )
    if not result.matched_count:
        raise HTTPException(409, detail="Conclua sua configuração inicial antes de editar o perfil")
    return {"success": True}


@router.put("/perfil/{user_id}")
async def editar_perfil(user_id: str, dados: Etapa1Perfil, request: Request):
    from routes.authz import require_owner
    require_owner(request, user_id)
    if not all(v.strip() for v in [dados.nome, dados.data_nascimento, dados.objetivo_principal]):
        raise HTTPException(400, detail="Preencha os campos obrigatórios")
    return await atualizar_perfil_concluido(user_id, {
        "name": dados.nome, "data_nascimento": dados.data_nascimento,
        "whatsapp": dados.whatsapp or "", "objetivo_principal": dados.objetivo_principal,
    })


@router.put("/saude/{user_id}")
async def editar_saude(user_id: str, dados: EditarSaude, request: Request):
    from routes.authz import require_owner
    require_owner(request, user_id)
    if dados.peso is not None and dados.altura is None:
        raise HTTPException(400, detail="Informe também a altura")
    fields = {"perfil_saude.terapia_hormonal": dados.terapia_hormonal,
              "perfil_saude.uso_glp1": dados.uso_glp1, "perfil_saude.medicacao": dados.medicacao,
              "perfil_saude.sintomas": dados.sintomas}
    if dados.altura is not None and dados.peso is None:
        fields["perfil_saude.altura"] = dados.altura
        current = await db.users.find_one({"user_id": user_id}, {"perfil_saude.peso": 1}) or {}
        weight = (current.get("perfil_saude") or {}).get("peso")
        if isinstance(weight, (int, float)) and weight > 0:
            fields["perfil_saude.imc"] = round(weight / ((dados.altura / 100) ** 2), 1)
    if dados.peso is not None and dados.altura is not None:
        fields.update({"perfil_saude.peso": dados.peso, "perfil_saude.altura": dados.altura,
                       "perfil_saude.imc": round(dados.peso / ((dados.altura / 100) ** 2), 1)})
    if dados.meta_selecionada:
        fields["metas.meta_principal"] = dados.meta_selecionada
    return await atualizar_perfil_concluido(user_id, fields)


@router.get("/dados-completos/{user_id}")
async def obter_dados_configuracao(user_id: str):
    """Retorna todos os dados de configuração do usuário"""
    try:
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        
        if not user:
            raise HTTPException(status_code=404, detail="Usuário não encontrado")
        
        return {
            "perfil": {
                "nome": user.get("name"),
                "email": user.get("email"),
                "data_nascimento": user.get("data_nascimento"),
                "whatsapp": user.get("whatsapp"),
                "objetivo_principal": user.get("objetivo_principal")
            },
            "saude": user.get("perfil_saude", {}),
            "metas": user.get("metas", {}),
            "configuracao_inicial": user.get("configuracao_inicial", {})
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao obter dados: {str(e)}")

# Shared canonical preferences, stored alongside existing GLP-1 and allergen preferences.
FoodRestriction = Literal['lactose','milk','gluten','egg','peanut','nuts','soy','fish','shellfish','sesame','other']
LEGACY_ALLERGENS = {'leite':'milk','ovo':'egg','peixe':'fish','soja':'soy','trigo':'gluten','amendoim':'peanut','castanhas':'nuts','crustaceos':'shellfish','gergelim':'sesame'}
class IntegratedPreferences(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    food_consent: bool
    restrictions: List[FoodRestriction] = Field(max_length=11)
    hide_weight: bool


def integrated_view(prefs):
    value = prefs.get('food_profile') or {}
    consent = value.get('food_consent') is True
    legacy = sorted({LEGACY_ALLERGENS.get(k, 'other') for k in (prefs.get('allergens') or [])})
    return {'food_consent': consent, 'restrictions': list(value.get('restrictions') or []) if consent else [],
            'legacy_restrictions': legacy if not consent else [], 'hide_weight': prefs.get('hide_weight') is True}


@router.get('/preferencias-integradas/{user_id}')
async def get_integrated_preferences(user_id: str, request: Request):
    from routes.authz import require_owner
    from fastapi.responses import JSONResponse
    require_owner(request, user_id)
    user = await db.users.find_one({'user_id': user_id}, {'_id': 0, 'objetivo_principal':1, 'metas.meta_principal':1})
    if user is None:
        raise HTTPException(404, 'Conta não encontrada')
    prefs = await db.reprograme_preferences.find_one({'user_id':user_id}, {'_id':0,'food_profile':1,'allergens':1,'hide_weight':1}) or {}
    result = {**integrated_view(prefs), 'goal':(user.get('metas') or {}).get('meta_principal'), 'objective':user.get('objetivo_principal')}
    return JSONResponse(result, headers={'Cache-Control': 'private, no-store'})


@router.put('/preferencias-integradas/{user_id}')
async def save_integrated_preferences(user_id: str, dados: IntegratedPreferences, request: Request):
    from routes.authz import require_owner
    from fastapi.responses import JSONResponse
    require_owner(request, user_id)
    if dados.restrictions and not dados.food_consent:
        raise HTTPException(422, 'Autorize o uso das restrições para salvá-las.')
    user = await db.users.find_one({'user_id':user_id}, {'_id':1})
    if user is None:
        raise HTTPException(404, 'Conta não encontrada')
    restrictions = sorted(set(dados.restrictions)) if dados.food_consent else []
    stored = {'food_consent': dados.food_consent, 'restrictions': restrictions,
              'consent_version': 'food-filter-v1', 'updated_at': datetime.now(timezone.utc).isoformat()}
    # Atomic update of the compatibility projection and canonical preference. Never touch GLP-1 settings.
    reverse = {v:k for k,v in LEGACY_ALLERGENS.items()}
    allergens = sorted({reverse[k] for k in restrictions if k in reverse} | ({'leite'} if 'lactose' in restrictions else set()))
    result = {'food_profile':stored,'allergens':allergens,'hide_weight':dados.hide_weight}
    await db.reprograme_preferences.update_one({'user_id':user_id}, {'$set':result}, upsert=True)
    return JSONResponse(integrated_view(result), headers={'Cache-Control': 'private, no-store'})


@router.get('/referencia-medidas/{user_id}')
async def measurement_reference(user_id: str, request: Request):
    """Read only on explicit calculator request; does not update nutritional targets."""
    from routes.authz import require_owner
    from routes.progresso import latest_weight_record
    from fastapi.responses import JSONResponse
    require_owner(request,user_id)
    user=await db.users.find_one({'user_id':user_id},{'_id':0,'perfil_saude.peso':1,'perfil_saude.altura':1,'data_nascimento':1})
    if user is None:raise HTTPException(404,'Conta não encontrada')
    health=user.get('perfil_saude') or {}
    latest=await latest_weight_record(db,user_id)
    age=None
    try:
        birth=datetime.fromisoformat(user.get('data_nascimento') or '').date()
        today=datetime.now(timezone.utc).date()
        years=today.year-birth.year-((today.month,today.day)<(birth.month,birth.day))
        if 18<=years<=120:age=years
    except (ValueError,TypeError):pass
    weight=latest.get('weight') if latest else health.get('peso')
    height=health.get('altura')
    return JSONResponse({'weight':weight if isinstance(weight,(int,float)) and 0<weight<=500 else None,'height':height if isinstance(height,(int,float)) and 50<=height<=250 else None,'age':age},headers={'Cache-Control':'private, no-store'})
