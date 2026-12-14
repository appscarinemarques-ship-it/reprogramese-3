from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from datetime import datetime, timezone
from typing import Optional

router = APIRouter()

class DiagnosticoInput(BaseModel):
    user_id: str
    perfil_dominante: str
    pontuacoes: dict  # {"emocional": 17, "metabolico": 12, "hormonal": 12, "inflamatorio": 11}
    total_pontos: int

class FaseResponse(BaseModel):
    numero: int
    nome: str
    semanas: list[int]
    primeira_semana: int
    alimentacao_guiada_obrigatoria: bool
    autonomia_alimentar: bool
    descricao: str
    razao: str
    focos: list[str]

# Database reference (será definido pelo server.py)
db = None

def set_db(database):
    global db
    db = database

def classificar_fase(perfil_dominante: str, pontuacoes: dict, total_pontos: int) -> dict:
    """
    Classifica automaticamente a fase do Método 4R® baseado no diagnóstico.
    
    Lógica de Classificação:
    - Fase 1 (DESINFLAMAR): Alta inflamação
    - Fase 2 (REEQUILIBRAR): Instabilidade hormonal/emocional
    - Fase 3 (FORTALECER): Corpo, comportamento e confiança
    - Fase 4 (SUSTENTAR): Perfil já estruturado e autonomia alimentar
    """
    
    # Fase 4 - SUSTENTAR: Pontuação baixa indica bom estado geral
    if total_pontos < 20:  # Menos de 25% dos 80 pontos
        return {
            "numero": 4,
            "nome": "Sustentar",
            "semanas": [10, 11, 12],
            "primeira_semana": 10,
            "alimentacao_guiada_obrigatoria": False,
            "autonomia_alimentar": True,
            "descricao": "Cria autonomia e manutenção sustentável",
            "razao": f"Seu diagnóstico mostra sinais leves ({total_pontos} de 80 pontos), indicando que você já possui uma base estruturada. Esta fase foca em autonomia, consistência e manutenção sustentável dos resultados conquistados.",
            "focos": [
                "Autonomia nas escolhas alimentares",
                "Manutenção do peso e energia",
                "Prevenção de recaídas",
                "Estilo de vida sustentável"
            ]
        }
    
    # Fase 1 - DESINFLAMAR: Perfil inflamatório ou misto com alta inflamação
    if perfil_dominante == "inflamatorio":
        inflamacao_pontos = pontuacoes.get("inflamatorio", 0)
        return {
            "numero": 1,
            "nome": "Desinflamar",
            "semanas": [1, 2, 3],
            "primeira_semana": 1,
            "alimentacao_guiada_obrigatoria": True,
            "autonomia_alimentar": False,
            "descricao": "Reduz retenção e inflamação silenciosa",
            "razao": f"Seu diagnóstico apontou sinais elevados de inflamação ({inflamacao_pontos} de 20 pontos em sinais inflamatórios). A inflamação crônica bloqueia a perda de peso, piora sintomas da menopausa e impede que outras estratégias funcionem. Precisamos desinflamar primeiro.",
            "focos": [
                "Redução de alimentos inflamatórios",
                "Controle de retenção de líquidos",
                "Melhora da resposta imunológica",
                "Preparação do terreno metabólico"
            ]
        }
    
    # Fase 1 - DESINFLAMAR: Perfil misto com alta inflamação
    if perfil_dominante == "misto":
        inflamacao_pontos = pontuacoes.get("inflamatorio", 0)
        if inflamacao_pontos >= 15:  # Alta inflamação
            return {
                "numero": 1,
                "nome": "Desinflamar",
                "semanas": [1, 2, 3],
                "primeira_semana": 1,
                "alimentacao_guiada_obrigatoria": True,
                "autonomia_alimentar": False,
                "descricao": "Reduz retenção e inflamação silenciosa",
                "razao": f"Seu perfil misto mostra múltiplas áreas afetadas, mas a inflamação ({inflamacao_pontos} de 20 pontos) é a base comum que piora TODAS as outras áreas. Ao desinflamar, você resolve vários problemas simultaneamente e cria terreno fértil para as próximas fases.",
                "focos": [
                    "Redução de alimentos inflamatórios",
                    "Controle de retenção de líquidos",
                    "Equilíbrio de múltiplos sistemas",
                    "Preparação para reequilíbrio hormonal"
                ]
            }
    
    # Fase 2 - REEQUILIBRAR: Perfil hormonal ou emocional
    if perfil_dominante in ["hormonal", "emocional"]:
        tipo_desequilibrio = "hormonal" if perfil_dominante == "hormonal" else "emocional"
        pontos_area = pontuacoes.get(tipo_desequilibrio, 0)
        
        if perfil_dominante == "hormonal":
            razao = f"Seu diagnóstico mostra sinais significativos de desequilíbrio hormonal ({pontos_area} de 20 pontos). Sono irregular, oscilações de humor e energia instável indicam que seu sistema nervoso e hormonal estão desregulados. Sem isso equilibrado, o metabolismo não responde a NENHUMA estratégia."
        else:
            razao = f"Seu padrão alimentar é fortemente influenciado por emoções ({pontos_area} de 20 pontos em comportamento alimentar emocional). Estresse, ansiedade e uso de comida como recompensa dominam suas escolhas. Antes de qualquer estratégia metabólica funcionar, você precisa estabilizar o sistema nervoso e criar novos padrões emocionais."
        
        return {
            "numero": 2,
            "nome": "Reequilibrar",
            "semanas": [4, 5, 6],
            "primeira_semana": 4,
            "alimentacao_guiada_obrigatoria": True,
            "autonomia_alimentar": False,
            "descricao": "Estabiliza sono, humor e energia",
            "razao": razao,
            "focos": [
                "Regulação do ritmo circadiano (sono)",
                "Estabilização de humor e energia",
                "Equilíbrio hormonal natural",
                "Gestão de gatilhos emocionais"
            ]
        }
    
    # Fase 3 - FORTALECER: Perfil metabólico
    if perfil_dominante == "metabolico":
        metabolico_pontos = pontuacoes.get("metabolico", 0)
        return {
            "numero": 3,
            "nome": "Fortalecer",
            "semanas": [7, 8, 9],
            "primeira_semana": 7,
            "alimentacao_guiada_obrigatoria": True,
            "autonomia_alimentar": False,
            "descricao": "Fortalece o corpo e a confiança nas suas escolhas",
            "razao": f"Suas respostas mostram sinais metabólicos relevantes ({metabolico_pontos} de 20 pontos): energia oscilante, dificuldade para manter uma rotina e necessidade de construir recursos para continuar. Esta fase amplia o cuidado para força, movimento, hábitos, gatilhos e imagem corporal.",
            "focos": [
                "Massa muscular e movimento possível",
                "Gatilhos, hábitos e retomada sem culpa",
                "Imagem corporal, redes e apoio",
                "Confiança para continuar"
            ]
        }
    
    # Fallback: Se não se encaixou em nenhuma, vai para Fase 1
    return {
        "numero": 1,
        "nome": "Desinflamar",
        "semanas": [1, 2, 3],
        "primeira_semana": 1,
        "alimentacao_guiada_obrigatoria": True,
        "autonomia_alimentar": False,
        "descricao": "Reduz retenção e inflamação silenciosa",
        "razao": "Seu diagnóstico indica que precisamos começar pela base: reduzir inflamação e preparar o organismo para responder às próximas estratégias.",
        "focos": [
            "Redução de alimentos inflamatórios",
            "Controle de retenção de líquidos",
            "Melhora da resposta imunológica",
            "Preparação do terreno metabólico"
        ]
    }

@router.post("/metodo-4r/classificar")
async def classificar_fase_usuario(input_data: DiagnosticoInput):
    """
    Classifica automaticamente a fase do Método 4R® baseado no diagnóstico.
    Salva no banco de dados.
    """
    try:
        # Classificar fase
        fase_info = classificar_fase(
            input_data.perfil_dominante,
            input_data.pontuacoes,
            input_data.total_pontos
        )
        
        # Salvar no banco de dados (upsert para criar se não existir)
        await db.users.update_one(
            {"user_id": input_data.user_id},
            {
                "$set": {
                    "user_id": input_data.user_id,
                    "fase_metodo_4r": fase_info["numero"],
                    "fase_nome": fase_info["nome"],
                    "data_inicio_fase": datetime.now(timezone.utc).isoformat(),
                    "perfil_diagnostico": input_data.perfil_dominante,
                    "pontuacoes_diagnostico": input_data.pontuacoes,
                    "total_pontos_diagnostico": input_data.total_pontos
                }
            },
            upsert=True
        )
        
        return {
            "success": True,
            # Alias histórico preservado para consumidores existentes.
            "fase": {**fase_info, "fase_nome": fase_info["nome"]}
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao classificar fase: {str(e)}")

@router.get("/metodo-4r/fase/{user_id}")
async def obter_fase_usuario(user_id: str):
    """
    Retorna a fase atual do usuário.
    """
    try:
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        
        if not user:
            # A ausência de registro é o estado esperado antes do diagnóstico.
            # Retornar 200 evita usar uma resposta de erro para representar a
            # ausência de fase ativa no fluxo inicial do aplicativo.
            return {
                "has_fase": False,
                "message": "Usuário ainda não completou o diagnóstico"
            }
        
        fase_numero = user.get("fase_metodo_4r")
        
        if not fase_numero:
            return {
                "has_fase": False,
                "message": "Usuário ainda não completou o diagnóstico"
            }
        
        # Recriar informações da fase baseado no que foi salvo
        fase_info = classificar_fase(
            user.get("perfil_diagnostico", "misto"),
            user.get("pontuacoes_diagnostico", {}),
            user.get("total_pontos_diagnostico", 0)
        )
        
        return {
            "has_fase": True,
            "fase": fase_info,
            "data_inicio": user.get("data_inicio_fase")
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao obter fase: {str(e)}")

@router.post("/metodo-4r/resetar/{user_id}")
async def resetar_fase(user_id: str):
    """
    Reseta a fase do usuário (permite refazer diagnóstico).
    """
    try:
        await db.users.update_one(
            {"user_id": user_id},
            {
                "$unset": {
                    "fase_metodo_4r": "",
                    "fase_nome": "",
                    "data_inicio_fase": ""
                }
            }
        )
        
        return {"success": True, "message": "Fase resetada com sucesso"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao resetar fase: {str(e)}")

@router.post("/metodo-4r/concluir-fase")
async def concluir_fase(request_data: dict):
    """
    Marca a fase como concluída e adiciona ao histórico.
    Permite usuário avançar para próxima fase.
    """
    try:
        user_id = request_data.get("user_id")
        fase_concluida = request_data.get("fase_concluida")
        
        if not user_id:
            raise HTTPException(status_code=400, detail="user_id é obrigatório")

        if (
            not isinstance(fase_concluida, int)
            or isinstance(fase_concluida, bool)
            or fase_concluida not in range(1, 5)
        ):
            raise HTTPException(
                status_code=400,
                detail="fase_concluida deve ser um número inteiro entre 1 e 4",
            )
        
        # Buscar dados atuais do usuário
        user = await db.users.find_one({"user_id": user_id})
        if not user:
            raise HTTPException(status_code=404, detail="Usuário não encontrado")
        
        # Adicionar ao histórico de fases completadas
        historico = user.get("historico_fases", [])
        historico.append({
            "fase_numero": fase_concluida,
            "fase_nome": user.get("fase_nome", ""),
            "data_inicio": user.get("data_inicio_fase"),
            "data_conclusao": datetime.now(timezone.utc).isoformat(),
            "dias_na_fase": 0  # Pode calcular baseado nas datas
        })
        
        # Resetar fase atual para permitir novo diagnóstico
        await db.users.update_one(
            {"user_id": user_id},
            {
                "$set": {
                    "historico_fases": historico,
                    "ultima_fase_concluida": fase_concluida,
                    "data_conclusao_ultima_fase": datetime.now(timezone.utc).isoformat()
                },
                "$unset": {
                    "fase_metodo_4r": "",
                    "fase_nome": "",
                    "data_inicio_fase": ""
                }
            }
        )
        
        return {
            "success": True,
            "message": f"Fase {fase_concluida} concluída com sucesso!",
            "pode_avancar": True
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao concluir fase: {str(e)}")

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao resetar fase: {str(e)}")
