"""
Text-to-Speech API using ElevenLabs
Configurado para voz natural e empática em português brasileiro
"""
import os
import base64
import logging
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from typing import Optional

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/tts", tags=["TTS"])

class TTSRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1000)
    voice_id: Optional[str] = "21m00Tcm4TlvDq8ikWAM"  # Rachel - voz mais natural e clara
    
class TTSResponse(BaseModel):
    audio_url: str
    text: str
    voice_id: str

# Vozes recomendadas para português brasileiro (femininas)
# Rachel é mais natural e menos robótica que Sarah
VOICES = {
    "rachel": "21m00Tcm4TlvDq8ikWAM",     # Rachel - clara, natural, empática
    "sarah": "EXAVITQu4vr4xnSDxMaL",      # Sarah - suave, mais formal
}

@router.get("/voices")
async def list_voices():
    """Lista vozes disponíveis para TTS"""
    return {
        "voices": [
            {"id": "21m00Tcm4TlvDq8ikWAM", "name": "Rachel", "description": "Voz feminina natural e empática"},
            {"id": "EXAVITQu4vr4xnSDxMaL", "name": "Sarah", "description": "Voz feminina suave e calma"},
        ],
        "default": "21m00Tcm4TlvDq8ikWAM"
    }

@router.post("/generate", response_model=TTSResponse)
async def generate_tts(data: TTSRequest, request: Request):
    """Gera áudio a partir de texto usando ElevenLabs com voz natural"""
    
    from routes.authz import authenticated_user_id
    from routes.ai_usage import reserve_tts_call
    owner = authenticated_user_id(request)
    if data.voice_id not in VOICES.values() or not data.text.strip():
        raise HTTPException(422, "Texto ou voz inválidos")
    api_key = os.environ.get("ELEVENLABS_API_KEY")
    
    if not api_key:
        raise HTTPException(
            status_code=503, 
            detail="Serviço de áudio não configurado. Entre em contato com o suporte."
        )
    
    await reserve_tts_call(request.app.state.db, owner)
    try:
        from elevenlabs import ElevenLabs
        
        client = ElevenLabs(api_key=api_key)
        
        # Configurações otimizadas para voz mais natural e humana
        # - stability menor = mais variação natural na fala
        # - similarity_boost maior = mais fiel à voz original
        # - style maior = mais expressividade emocional
        audio_generator = client.text_to_speech.convert(
            text=data.text,
            voice_id=data.voice_id,
            model_id="eleven_multilingual_v2",  # Melhor para português
            voice_settings={
                "stability": 0.4,           # Menor = mais natural/humano
                "similarity_boost": 0.75,   # Mantém características da voz
                "style": 0.8,               # Maior = mais expressivo/empático
                "use_speaker_boost": True   # Melhora clareza
            }
        )
        
        # Coletar chunks de áudio
        audio_data = b""
        for chunk in audio_generator:
            audio_data += chunk
        
        # Converter para base64
        audio_b64 = base64.b64encode(audio_data).decode()
        
        return TTSResponse(
            audio_url=f"data:audio/mpeg;base64,{audio_b64}",
            text=data.text,
            voice_id=data.voice_id
        )
        
    except Exception as e:
        logger.error("Falha no TTS: %s", type(e).__name__)
        raise HTTPException(
            status_code=500, 
            detail="Não foi possível gerar áudio agora."
        )

@router.get("/health")
async def tts_health():
    """Verifica se o serviço de TTS está configurado"""
    api_key = os.environ.get("ELEVENLABS_API_KEY")
    return {
        "configured": bool(api_key),
        "service": "ElevenLabs"
    }
