from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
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
                        **({"peso_inicial": anterior["peso_inicial"]} if anterior.get("peso_inicial") else {})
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
