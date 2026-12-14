"""Favoritos persistentes na collection favoritos, únicos por usuário/tipo/item."""
from datetime import datetime, timezone
from typing import List, Optional
import uuid
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field, ConfigDict
from pymongo.errors import DuplicateKeyError
from routes.authz import require_owner

router = APIRouter()
TIPOS = {"receita", "modulo", "ferramenta", "exercicio", "tecnica"}

class FavoritoCreate(BaseModel):
    tipo: str
    id_item: str = Field(min_length=1, max_length=200)
    nome_item: Optional[str] = Field(default=None, max_length=300)

class Favorito(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    tipo: str
    id_item: str
    nome_item: Optional[str] = None
    criado_em: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

@router.post("/", response_model=Favorito)
async def adicionar_favorito(favorito: FavoritoCreate, request: Request, user_id: str):
    owner = require_owner(request, user_id)
    if favorito.tipo not in TIPOS:
        raise HTTPException(status_code=422, detail="Tipo de favorito inválido")
    db = request.app.state.db
    query = {"user_id": owner, "tipo": favorito.tipo, "id_item": favorito.id_item}
    existente = await db.favoritos.find_one(query, {"_id": 0})
    if existente:
        return Favorito(**existente)
    doc = Favorito(user_id=owner, tipo=favorito.tipo, id_item=favorito.id_item, nome_item=favorito.nome_item).model_dump()
    try:
        await db.favoritos.insert_one(doc)
    except DuplicateKeyError:
        # Duas requisições simultâneas podem passar pela consulta inicial;
        # o índice único transforma a corrida em retorno idempotente.
        existente = await db.favoritos.find_one(query, {"_id": 0})
        if existente:
            return Favorito(**existente)
        raise
    return Favorito(**doc)

@router.get("/", response_model=List[Favorito])
async def listar_favoritos(request: Request, user_id: str, tipo: Optional[str] = None):
    owner = require_owner(request, user_id)
    if tipo and tipo not in TIPOS:
        raise HTTPException(status_code=422, detail="Tipo de favorito inválido")
    query = {"user_id": owner}
    if tipo:
        query["tipo"] = tipo
    docs = await request.app.state.db.favoritos.find(query, {"_id": 0}).sort("criado_em", -1).to_list(1000)
    return [Favorito(**doc) for doc in docs]

@router.delete("/{favorito_id}")
async def remover_favorito(favorito_id: str, request: Request, user_id: str):
    owner = require_owner(request, user_id)
    db = request.app.state.db
    result = await db.favoritos.delete_one({"user_id": owner, "id": favorito_id})
    if result.deleted_count:
        return {"success": True, "favorito_id": favorito_id, "removido": True}
    # Diferencia recurso inexistente de recurso existente pertencente a terceiro.
    if await db.favoritos.find_one({"id": favorito_id}, {"_id": 0, "id": 1}):
        raise HTTPException(status_code=403, detail="Acesso não autorizado")
    raise HTTPException(status_code=404, detail="Favorito não encontrado")

@router.get("/check/{tipo}/{id_item}")
async def verificar_favorito(tipo: str, id_item: str, request: Request, user_id: str):
    owner = require_owner(request, user_id)
    if tipo not in TIPOS:
        raise HTTPException(status_code=422, detail="Tipo de favorito inválido")
    doc = await request.app.state.db.favoritos.find_one({"user_id": owner, "tipo": tipo, "id_item": id_item}, {"_id": 0, "id": 1})
    return {"is_favorito": doc is not None}
