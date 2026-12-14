from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone

router = APIRouter()

class RadarDiarioEntry(BaseModel):
    user_id: str
    inchaco: int = Field(ge=1, le=5)  # 1-5
    sono: int = Field(ge=1, le=5)  # 1-5
    energia: int = Field(ge=1, le=5)  # 1-5
    clareza: int = Field(ge=1, le=5)  # 1-5
    humor: int = Field(ge=1, le=5)  # 1-5
    timestamp: str

@router.post("/diario")
async def salvar_radar_diario(entry: RadarDiarioEntry, request: Request):
    """Salva entrada do radar diário"""
    db = request.app.state.db if hasattr(request.app.state, 'db') else None
    if db is None:
        raise HTTPException(status_code=500, detail="Database not connected")
    
    entry_dict = entry.model_dump()
    
    # Salvar no banco
    await db.radar_diario.insert_one(entry_dict)
    
    # Atualizar também no radar completo (agregado)
    hoje = datetime.now(timezone.utc).strftime('%Y-%m-%d')
    
    await db.radar_menopausa.update_one(
        {"user_id": entry.user_id, "data": hoje},
        {
            "$set": {
                "inchaco": entry.inchaco,
                "sono": entry.sono,
                "energia": entry.energia,
                "clareza": entry.clareza,
                "humor": entry.humor,
                "timestamp": entry.timestamp
            }
        },
        upsert=True
    )
    
    return {"success": True, "message": "Radar salvo com sucesso"}

@router.get("/diario/{user_id}")
async def buscar_radar_diario(user_id: str, request: Request):
    """Busca entradas do radar diário do usuário"""
    db = request.app.state.db if hasattr(request.app.state, 'db') else None
    if db is None:
        raise HTTPException(status_code=500, detail="Database not connected")
    
    entradas = await db.radar_diario.find(
        {"user_id": user_id}
    ).sort("timestamp", -1).limit(30).to_list(30)
    
    # Converter ObjectId para string e remover _id
    entradas_formatadas = []
    for entrada in entradas:
        entrada_dict = {
            "user_id": entrada["user_id"],
            "inchaco": entrada["inchaco"],
            "sono": entrada["sono"],
            "energia": entrada["energia"],
            "clareza": entrada["clareza"],
            "humor": entrada["humor"],
            "timestamp": entrada["timestamp"]
        }
        entradas_formatadas.append(entrada_dict)
    
    return {"entradas": entradas_formatadas}

@router.get("/hoje/{user_id}")
async def verificar_radar_hoje(user_id: str, request: Request):
    """Verifica se usuário já respondeu o radar hoje"""
    db = request.app.state.db if hasattr(request.app.state, 'db') else None
    if db is None:
        raise HTTPException(status_code=500, detail="Database not connected")
    
    hoje = datetime.now(timezone.utc).strftime('%Y-%m-%d')
    
    entrada = await db.radar_menopausa.find_one({
        "user_id": user_id,
        "data": hoje
    }, {"_id": 0})
    
    return {"respondeu": entrada is not None, "data": entrada}
