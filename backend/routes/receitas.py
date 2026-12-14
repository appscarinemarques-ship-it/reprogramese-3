from fastapi import APIRouter, HTTPException, Query
from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import List, Optional, Dict
from pydantic import BaseModel, Field
from datetime import datetime, timezone
import uuid

from routes.recipe_advice import public_recipe

router = APIRouter()
db: AsyncIOMotorDatabase = None

def set_db(database: AsyncIOMotorDatabase):
    global db
    db = database

# Constantes das Fases do Método 4R
FASES_4R = [
    "reorganizar",      # Semana 1 - Desinflamar
    "reduzir",          # Semana 2 - Acelerar
    "restaurar",        # Semana 3 - Reequilibrar
    "reequilibrar"      # Semana 4 - Sustentar
]

# Models
class NutritionInfo(BaseModel):
    calories: int = 0
    protein: int = 0
    carbs: int = 0
    fat: int = 0

class Receita(BaseModel):
    id: str
    name: str
    description: str
    image: str
    prepTime: int
    difficulty: str
    categories: List[str]
    goals: List[str]
    symptoms: List[str]
    nutrition: NutritionInfo
    benefit: str
    ingredients: List[str]
    instructions: List[str]
    tips: List[str]
    fase_4R: Optional[List[str]] = []  # Campo para integração com Método 4R
    tipo_refeicao: Optional[List[str]] = []  # cafe, almoco, lanche, jantar

class ReceitaCreate(BaseModel):
    name: str
    description: str
    image: str
    prepTime: int
    difficulty: str
    categories: List[str]
    goals: List[str]
    symptoms: List[str]
    nutrition: NutritionInfo
    benefit: str
    ingredients: List[str]
    instructions: List[str]
    tips: List[str]
    fase_4R: Optional[List[str]] = []
    tipo_refeicao: Optional[List[str]] = []

class PlanoSemanal(BaseModel):
    user_id: str
    plano: Dict  # {dia: {refeicao: receita_id}}
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PlanoSemanalCreate(BaseModel):
    plano: Dict

class ListaCompras(BaseModel):
    user_id: str
    itens: List[Dict]  # [{nome, count, comprado}]
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ==================== RECEITAS ====================

@router.get("/", response_model=List[Receita])
async def get_receitas(
    categoria: Optional[str] = None,
    objetivo: Optional[str] = None,
    fase_4R: Optional[str] = None,
    tipo_refeicao: Optional[str] = None,
    busca: Optional[str] = None,
    limit: int = Query(default=100, le=200),
    skip: int = 0
):
    """Buscar receitas com filtros opcionais, incluindo fase do Método 4R"""
    query = {}
    
    if categoria and categoria != 'all':
        query["categories"] = categoria
    
    if objetivo and objetivo != 'all':
        query["goals"] = objetivo
    
    if fase_4R and fase_4R != 'all':
        query["fase_4R"] = fase_4R.lower()
    
    if tipo_refeicao and tipo_refeicao != 'all':
        query["tipo_refeicao"] = tipo_refeicao.lower()
    
    if busca:
        query["$or"] = [
            {"name": {"$regex": busca, "$options": "i"}},
            {"description": {"$regex": busca, "$options": "i"}}
        ]
    
    cursor = db.receitas.find(query, {"_id": 0}).skip(skip).limit(limit)
    receitas = await cursor.to_list(length=limit)
    return [public_recipe(receita) for receita in receitas]

@router.get("/por-fase/{fase}")
async def get_receitas_por_fase(
    fase: str,
    tipo_refeicao: Optional[str] = None,
    limit: int = Query(default=50, le=100)
):
    """Buscar receitas filtradas por fase do Método 4R"""
    fase_lower = fase.lower()
    if fase_lower not in FASES_4R:
        raise HTTPException(status_code=400, detail=f"Fase inválida. Use: {', '.join(FASES_4R)}")
    
    query = {"fase_4R": fase_lower}
    
    if tipo_refeicao and tipo_refeicao != 'all':
        query["tipo_refeicao"] = tipo_refeicao.lower()
    
    cursor = db.receitas.find(query, {"_id": 0}).limit(limit)
    receitas = await cursor.to_list(length=limit)
    return [public_recipe(receita) for receita in receitas]

@router.get("/cardapio-fase/{fase}")
async def get_cardapio_por_fase(fase: str):
    """Retorna cardápio organizado por tipo de refeição para uma fase específica"""
    fase_lower = fase.lower()
    if fase_lower not in FASES_4R:
        raise HTTPException(status_code=400, detail=f"Fase inválida. Use: {', '.join(FASES_4R)}")
    
    tipos_refeicao = ["cafe", "almoco", "lanche", "jantar"]
    cardapio = {}
    
    for tipo in tipos_refeicao:
        cursor = db.receitas.find(
            {"fase_4R": fase_lower, "tipo_refeicao": tipo},
            {"_id": 0}
        ).limit(10)
        receitas = await cursor.to_list(length=10)
        cardapio[tipo] = [public_recipe(receita) for receita in receitas]
    
    return {
        "fase": fase_lower,
        "cardapio": cardapio,
        "total": sum(len(r) for r in cardapio.values())
    }

@router.get("/count")
async def get_receitas_count():
    """Retorna o total de receitas"""
    count = await db.receitas.count_documents({})
    return {"total": count}

@router.get("/fases-4r/list")
async def get_fases_4r():
    """Listar todas as fases do Método 4R disponíveis"""
    return {"fases": FASES_4R}

@router.get("/{receita_id}", response_model=Receita)
async def get_receita(receita_id: str):
    """Buscar uma receita específica"""
    receita = await db.receitas.find_one({"id": receita_id}, {"_id": 0})
    if not receita:
        raise HTTPException(status_code=404, detail="Receita não encontrada")
    return public_recipe(receita)

@router.get("/categorias/list")
async def get_categorias():
    """Listar todas as categorias disponíveis"""
    categorias = await db.receitas.distinct("categories")
    return {"categorias": sorted(categorias)}

@router.get("/objetivos/list")
async def get_objetivos():
    """Listar todos os objetivos disponíveis"""
    objetivos = await db.receitas.distinct("goals")
    return {"objetivos": objetivos}

# ==================== PLANO SEMANAL ====================

@router.get("/plano-semanal/{user_id}")
async def get_plano_semanal(user_id: str):
    """Buscar plano semanal do usuário"""
    plano = await db.planos_semanais.find_one({"user_id": user_id}, {"_id": 0})
    if not plano:
        return {"user_id": user_id, "plano": {}}
    return plano

@router.post("/plano-semanal/{user_id}")
async def save_plano_semanal(user_id: str, data: PlanoSemanalCreate):
    """Salvar/atualizar plano semanal do usuário"""
    plano_data = {
        "user_id": user_id,
        "plano": data.plano,
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.planos_semanais.update_one(
        {"user_id": user_id},
        {"$set": plano_data},
        upsert=True
    )
    
    return {"success": True, "message": "Plano salvo com sucesso"}

# ==================== LISTA DE COMPRAS ====================

@router.get("/lista-compras/{user_id}")
async def get_lista_compras(user_id: str):
    """Buscar lista de compras do usuário"""
    lista = await db.listas_compras.find_one({"user_id": user_id}, {"_id": 0})
    if not lista:
        return {"user_id": user_id, "itens": []}
    return lista

@router.post("/lista-compras/{user_id}")
async def save_lista_compras(user_id: str, itens: List[Dict]):
    """Salvar lista de compras"""
    lista_data = {
        "user_id": user_id,
        "itens": itens,
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.listas_compras.update_one(
        {"user_id": user_id},
        {"$set": lista_data},
        upsert=True
    )
    
    return {"success": True, "message": "Lista salva com sucesso"}

@router.post("/lista-compras/{user_id}/gerar")
async def gerar_lista_compras(user_id: str):
    """Gerar lista de compras automaticamente baseada no plano semanal"""
    # Buscar plano do usuário
    plano = await db.planos_semanais.find_one({"user_id": user_id})
    if not plano or not plano.get("plano"):
        return {"itens": [], "message": "Nenhum plano encontrado"}
    
    # Coletar todos os IDs de receitas (otimização N+1)
    receita_ids = []
    for dia, refeicoes in plano["plano"].items():
        for refeicao, receita_id in refeicoes.items():
            if receita_id and receita_id not in receita_ids:
                receita_ids.append(receita_id)
    
    # Buscar todas as receitas em uma única query
    receitas_cursor = db.receitas.find({"id": {"$in": receita_ids}}, {"_id": 0})
    receitas_list = await receitas_cursor.to_list(length=100)
    receitas_map = {r["id"]: r for r in receitas_list}
    
    ingredientes_map = {}
    
    # Iterar por todos os dias e refeições
    for dia, refeicoes in plano["plano"].items():
        for refeicao, receita_id in refeicoes.items():
            if receita_id:
                receita = receitas_map.get(receita_id)
                if receita and receita.get("ingredients"):
                    for ing in receita["ingredients"]:
                        ing_normalizado = ing.lower().strip()
                        if ing_normalizado in ingredientes_map:
                            ingredientes_map[ing_normalizado]["count"] += 1
                        else:
                            ingredientes_map[ing_normalizado] = {
                                "nome": ing,
                                "count": 1,
                                "comprado": False
                            }
    
    itens = sorted(ingredientes_map.values(), key=lambda x: x["nome"])
    
    # Salvar lista gerada
    await db.listas_compras.update_one(
        {"user_id": user_id},
        {"$set": {
            "user_id": user_id,
            "itens": itens,
            "updated_at": datetime.now(timezone.utc)
        }},
        upsert=True
    )
    
    return {"itens": itens, "total": len(itens)}

# ==================== FAVORITOS ====================

@router.get("/favoritos/{user_id}")
async def get_favoritos(user_id: str):
    """Buscar receitas favoritas do usuário"""
    favoritos = await db.favoritos.find_one({"user_id": user_id}, {"_id": 0})
    if not favoritos:
        return {"user_id": user_id, "receitas": []}
    return favoritos

@router.post("/favoritos/{user_id}/toggle/{receita_id}")
async def toggle_favorito(user_id: str, receita_id: str):
    """Adicionar/remover receita dos favoritos"""
    favoritos = await db.favoritos.find_one({"user_id": user_id})
    
    if not favoritos:
        # Criar novo documento de favoritos
        await db.favoritos.insert_one({
            "user_id": user_id,
            "receitas": [receita_id],
            "updated_at": datetime.now(timezone.utc)
        })
        return {"action": "added", "receita_id": receita_id}
    
    receitas = favoritos.get("receitas", [])
    
    if receita_id in receitas:
        receitas.remove(receita_id)
        action = "removed"
    else:
        receitas.append(receita_id)
        action = "added"
    
    await db.favoritos.update_one(
        {"user_id": user_id},
        {"$set": {"receitas": receitas, "updated_at": datetime.now(timezone.utc)}}
    )
    
    return {"action": action, "receita_id": receita_id}
