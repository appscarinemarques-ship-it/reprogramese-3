from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone
import uuid

router = APIRouter()

# Modelos
class ItemAcessoRapidoCreate(BaseModel):
    user_id: str
    tipo_item: str  # receita, modulo, ferramenta, protocolo
    id_item: str
    titulo: str
    subtitulo: Optional[str] = None
    icone: Optional[str] = None  # emoji ou nome do ícone
    cor: Optional[str] = "#6B6B6B"
    secao: str  # para navegação (ex: 'plenapausa', 'reprograme')

class ItemAcessoRapido(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    tipo_item: str
    id_item: str
    titulo: str
    subtitulo: Optional[str] = None
    icone: Optional[str] = None
    cor: Optional[str] = "#6B6B6B"
    secao: str
    ordem: int = 0
    criado_em: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class ReordenarRequest(BaseModel):
    user_id: str
    itens_ordenados: List[str]  # Lista de IDs na ordem desejada

@router.post("/fixar")
async def fixar_item(item: ItemAcessoRapidoCreate, request: Request):
    """Fixa um item no Acesso Rápido da Semana"""
    db = request.app.state.db if hasattr(request.app.state, 'db') else None
    if db is None:
        raise HTTPException(status_code=500, detail="Database not connected")
    
    # Verificar se já existe
    existing = await db.painel_acesso_rapido.find_one({
        "user_id": item.user_id,
        "id_item": item.id_item,
        "tipo_item": item.tipo_item
    })
    
    if existing:
        return {"success": True, "message": "Item já está no Acesso Rápido", "already_exists": True}
    
    # Verificar limite de 7 itens
    count = await db.painel_acesso_rapido.count_documents({"user_id": item.user_id})
    if count >= 7:
        raise HTTPException(status_code=400, detail="Limite de 7 itens atingido. Remova um item antes de adicionar outro.")
    
    # Pegar próxima ordem
    last_item = await db.painel_acesso_rapido.find_one(
        {"user_id": item.user_id},
        sort=[("ordem", -1)]
    )
    proxima_ordem = (last_item.get('ordem', -1) + 1) if last_item else 0
    
    # Criar item
    novo_item = ItemAcessoRapido(**item.model_dump(), ordem=proxima_ordem)
    doc = novo_item.model_dump()
    
    await db.painel_acesso_rapido.insert_one(doc)
    
    return {
        "success": True, 
        "message": "Adicionado ao seu Acesso Rápido da Semana",
        "id": novo_item.id
    }

@router.delete("/remover/{item_id}")
async def remover_item(item_id: str, user_id: str, request: Request):
    """Remove um item do Acesso Rápido"""
    db = request.app.state.db if hasattr(request.app.state, 'db') else None
    if db is None:
        raise HTTPException(status_code=500, detail="Database not connected")
    
    result = await db.painel_acesso_rapido.delete_one({
        "id": item_id,
        "user_id": user_id
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item não encontrado")
    
    return {"success": True, "message": "Item removido"}

@router.get("/acessos-rapidos/{user_id}")
async def buscar_acessos_rapidos(user_id: str, request: Request):
    """Busca todos os itens fixados do usuário"""
    db = request.app.state.db if hasattr(request.app.state, 'db') else None
    if db is None:
        raise HTTPException(status_code=500, detail="Database not connected")
    
    itens = await db.painel_acesso_rapido.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("ordem", 1).to_list(7)
    
    return {"itens": itens, "total": len(itens)}

@router.put("/reordenar")
async def reordenar_itens(dados: ReordenarRequest, request: Request):
    """Reordena os itens do Acesso Rápido"""
    db = request.app.state.db if hasattr(request.app.state, 'db') else None
    if db is None:
        raise HTTPException(status_code=500, detail="Database not connected")
    
    # Atualizar ordem de cada item
    for idx, item_id in enumerate(dados.itens_ordenados):
        await db.painel_acesso_rapido.update_one(
            {"id": item_id, "user_id": dados.user_id},
            {"$set": {"ordem": idx}}
        )
    
    return {"success": True, "message": "Ordem atualizada"}
