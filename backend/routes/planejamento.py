from fastapi import APIRouter, HTTPException
from datetime import datetime, timezone
from typing import Optional, List, Dict
from pydantic import BaseModel
import os
import random
from motor.motor_asyncio import AsyncIOMotorClient
from routes.recipe_advice import contains_embargoed_advice, public_recipe

router = APIRouter(prefix="/planejamento", tags=["planejamento"])

# Conexão com MongoDB
MONGO_URL = os.environ.get('MONGO_URL')
DB_NAME = os.environ.get('DB_NAME', 'menopausa_app')
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# ============== MODELOS ==============

class GerarDiaRequest(BaseModel):
    calorias_meta: int
    proteina_meta: int
    objetivo: str = 'lose'  # lose, maintain, gain

class RefeicaoSugerida(BaseModel):
    tipo: str  # cafe, almoco, lanche, jantar
    receita_id: str
    nome: str
    calorias: int
    proteina: int
    imagem: str

class DiaSugerido(BaseModel):
    refeicoes: List[RefeicaoSugerida]
    total_calorias: int
    total_proteina: int
    percentual_calorias: float
    percentual_proteina: float

# ============== ENDPOINTS ==============

@router.post("/gerar-dia/{user_id}")
async def gerar_dia_estrategico(user_id: str, dados: GerarDiaRequest):
    """Gera um dia completo de refeições baseado nas metas do perfil"""
    
    # Metas
    calorias_meta = dados.calorias_meta
    proteina_meta = dados.proteina_meta
    objetivo = dados.objetivo
    
    # Distribuição por refeição (% do total)
    distribuicao = {
        'cafe': {'cal': 0.25, 'prot': 0.25},
        'almoco': {'cal': 0.35, 'prot': 0.35},
        'lanche': {'cal': 0.15, 'prot': 0.15},
        'jantar': {'cal': 0.25, 'prot': 0.25}
    }
    
    refeicoes_sugeridas = []
    total_calorias = 0
    total_proteina = 0
    
    # Mapear objetivo para goals das receitas
    goal_map = {
        'lose': ['emagrecer', 'controle_glicemia', 'desinflamar'],
        'lose_slow': ['emagrecer', 'controle_glicemia'],
        'lose_moderate': ['emagrecer', 'desinflamar'],
        'maintain': ['manutenção', 'equilibrio', 'reequilibrar'],
        'gain': ['energia', 'performance', 'massa_magra']
    }
    goals_filtro = goal_map.get(objetivo, ['emagrecer'])
    
    for tipo_refeicao, distribuicao_refeicao in distribuicao.items():
        # Calcular metas para esta refeição
        cal_alvo = int(calorias_meta * distribuicao_refeicao['cal'])
        # prot_alvo usado implicitamente no filtro de calorias
        
        # Buscar receitas adequadas
        query = {
            "$or": [
                {"tipo_refeicao": tipo_refeicao},
                {"categories": {"$in": get_categorias_por_tipo(tipo_refeicao)}}
            ]
        }
        
        # Priorizar receitas com objetivos compatíveis
        receitas = await db.receitas.find(query, {"_id": 0}).to_list(50)
        
        if not receitas:
            # Fallback: buscar qualquer receita
            receitas = await db.receitas.find({}, {"_id": 0}).limit(20).to_list(20)
        
        # Filtrar por calorias próximas ao alvo
        receitas_validas = []
        for r in receitas:
            cal = r.get('nutrition', {}).get('calories', 0) or r.get('calorias', 0)
            if cal > 0:
                # Aceitar receitas com até 40% de variação do alvo
                if cal <= cal_alvo * 1.4 and cal >= cal_alvo * 0.3:
                    receitas_validas.append(r)
        
        if not receitas_validas:
            receitas_validas = receitas[:10]
        
        # Priorizar por goal compatível
        receitas_ordenadas = sorted(
            receitas_validas,
            key=lambda r: (
                any(g in r.get('goals', []) for g in goals_filtro),
                abs((r.get('nutrition', {}).get('calories', 0) or 0) - cal_alvo)
            ),
            reverse=True
        )
        
        # Selecionar receita
        if receitas_ordenadas:
            # Adicionar variação
            top_receitas = receitas_ordenadas[:5]
            receita_escolhida = public_recipe(random.choice(top_receitas) if top_receitas else receitas_ordenadas[0])
            
            cal_receita = receita_escolhida.get('nutrition', {}).get('calories', 0) or receita_escolhida.get('calorias', 200)
            prot_receita = receita_escolhida.get('nutrition', {}).get('protein', 0) or receita_escolhida.get('proteina', 15)
            
            refeicoes_sugeridas.append({
                'tipo': tipo_refeicao,
                'receita_id': receita_escolhida.get('id', ''),
                'nome': receita_escolhida.get('name', receita_escolhida.get('nome', '')),
                'calorias': cal_receita,
                'proteina': prot_receita,
                'imagem': receita_escolhida.get('image', receita_escolhida.get('imagem', '')),
                'descricao': receita_escolhida.get('description', '')[:100] if receita_escolhida.get('description') else ''
            })
            
            total_calorias += cal_receita
            total_proteina += prot_receita
    
    # Calcular percentuais
    percentual_calorias = round((total_calorias / calorias_meta) * 100, 1) if calorias_meta > 0 else 0
    percentual_proteina = round((total_proteina / proteina_meta) * 100, 1) if proteina_meta > 0 else 0
    
    resultado = {
        'user_id': user_id,
        'data_geracao': datetime.now(timezone.utc).isoformat(),
        'metas': {
            'calorias': calorias_meta,
            'proteina': proteina_meta,
            'objetivo': objetivo
        },
        'refeicoes': refeicoes_sugeridas,
        'totais': {
            'calorias': total_calorias,
            'proteina': total_proteina
        },
        'percentuais': {
            'calorias': percentual_calorias,
            'proteina': percentual_proteina
        },
        'status': 'abaixo' if percentual_calorias < 90 else ('acima' if percentual_calorias > 110 else 'ideal')
    }
    
    # Salvar no histórico
    await db.dias_gerados.insert_one({
        **resultado,
        'created_at': datetime.now(timezone.utc).isoformat()
    })
    
    return resultado


@router.post("/gerar-semana/{user_id}")
async def gerar_semana_estrategica(user_id: str, dados: GerarDiaRequest):
    """Gera uma semana completa de refeições (7 dias)"""
    
    calorias_meta = dados.calorias_meta
    proteina_meta = dados.proteina_meta
    objetivo = dados.objetivo
    
    dias_semana = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom']
    
    distribuicao = {
        'cafe': {'cal': 0.25, 'prot': 0.25},
        'almoco': {'cal': 0.35, 'prot': 0.35},
        'lanche': {'cal': 0.15, 'prot': 0.15},
        'jantar': {'cal': 0.25, 'prot': 0.25}
    }
    
    goal_map = {
        'lose': ['emagrecer', 'controle_glicemia', 'desinflamar'],
        'lose_slow': ['emagrecer', 'controle_glicemia'],
        'lose_moderate': ['emagrecer', 'desinflamar'],
        'maintain': ['manutenção', 'equilibrio', 'reequilibrar'],
        'gain': ['energia', 'performance', 'massa_magra']
    }
    goals_filtro = goal_map.get(objetivo, ['emagrecer'])
    
    # Buscar todas as receitas uma vez
    todas_receitas = await db.receitas.find({}, {"_id": 0}).to_list(100)
    
    # Organizar por tipo de refeição
    receitas_por_tipo = {
        'cafe': [],
        'almoco': [],
        'lanche': [],
        'jantar': []
    }
    
    for r in todas_receitas:
        tipos = r.get('tipo_refeicao', [])
        cats = r.get('categories', [])
        
        if 'cafe' in tipos or any(c in cats for c in ['café da manhã', 'café']):
            receitas_por_tipo['cafe'].append(r)
        if 'almoco' in tipos or any(c in cats for c in ['refeições', 'almoço', 'principal']):
            receitas_por_tipo['almoco'].append(r)
        if 'lanche' in tipos or any(c in cats for c in ['lanches', 'snacks', 'bebidas']):
            receitas_por_tipo['lanche'].append(r)
        if 'jantar' in tipos or any(c in cats for c in ['jantar', 'sopas', 'leve']):
            receitas_por_tipo['jantar'].append(r)
    
    # Fallback: usar todas para tipos vazios
    for tipo in receitas_por_tipo:
        if not receitas_por_tipo[tipo]:
            receitas_por_tipo[tipo] = todas_receitas
    
    dias_resultado = []
    receitas_usadas = set()  # Evitar repetir muito
    
    for dia in dias_semana:
        refeicoes_dia = []
        total_cal = 0
        total_prot = 0
        
        for tipo_refeicao, dist in distribuicao.items():
            # Calcular alvo de calorias para essa refeição (usado no comentário para debug)
            _ = int(calorias_meta * dist['cal'])
            
            # Filtrar receitas disponíveis (não repetir no mesmo dia)
            disponiveis = [r for r in receitas_por_tipo[tipo_refeicao] 
                          if r.get('id') not in receitas_usadas or len(receitas_usadas) > len(todas_receitas) * 0.7]
            
            if not disponiveis:
                disponiveis = receitas_por_tipo[tipo_refeicao]
            
            # Escolher aleatoriamente com peso para goals
            if disponiveis:
                # Ordenar por compatibilidade com objetivo
                disponiveis_ordenados = sorted(
                    disponiveis,
                    key=lambda r: any(g in r.get('goals', []) for g in goals_filtro),
                    reverse=True
                )
                
                # Pegar dos top 5
                top = disponiveis_ordenados[:min(5, len(disponiveis_ordenados))]
                receita = random.choice(top)
                
                cal = receita.get('nutrition', {}).get('calories', 0) or 250
                prot = receita.get('nutrition', {}).get('protein', 0) or 15
                
                refeicoes_dia.append({
                    'tipo': tipo_refeicao,
                    'receita_id': receita.get('id', ''),
                    'nome': receita.get('name', receita.get('nome', 'Receita')),
                    'calorias': cal,
                    'proteina': prot,
                    'imagem': receita.get('image', receita.get('imagem', ''))
                })
                
                total_cal += cal
                total_prot += prot
                receitas_usadas.add(receita.get('id'))
        
        dias_resultado.append({
            'dia': dia,
            'refeicoes': refeicoes_dia,
            'totais': {
                'calorias': total_cal,
                'proteina': total_prot
            }
        })
    
    resultado = {
        'user_id': user_id,
        'data_geracao': datetime.now(timezone.utc).isoformat(),
        'metas': {
            'calorias': calorias_meta,
            'proteina': proteina_meta,
            'objetivo': objetivo
        },
        'dias': dias_resultado
    }
    
    # Salvar
    await db.semanas_geradas.insert_one({
        **resultado,
        'created_at': datetime.now(timezone.utc).isoformat()
    })
    
    return resultado


class SubstituicaoRequest(BaseModel):
    tipo_refeicao: str
    receita_atual_id: str
    calorias_alvo: int = 300
    objetivo: str = 'lose'


@router.post("/substituicoes/{user_id}")
async def buscar_substituicoes(user_id: str, dados: SubstituicaoRequest):
    """Busca 2 opções de substituição para uma receita"""
    
    tipo = dados.tipo_refeicao
    receita_atual = dados.receita_atual_id
    cal_alvo = dados.calorias_alvo
    objetivo = dados.objetivo
    
    goal_map = {
        'lose': ['emagrecer', 'controle_glicemia', 'desinflamar'],
        'maintain': ['manutenção', 'equilibrio'],
        'gain': ['energia', 'massa_magra']
    }
    goals = goal_map.get(objetivo, ['emagrecer'])
    
    # Buscar receitas do mesmo tipo, excluindo a atual
    query = {
        "id": {"$ne": receita_atual},
        "$or": [
            {"tipo_refeicao": tipo},
            {"categories": {"$in": get_categorias_por_tipo(tipo)}}
        ]
    }
    
    receitas = await db.receitas.find(query, {"_id": 0}).to_list(20)
    
    # Ordenar por compatibilidade
    receitas_ordenadas = sorted(
        receitas,
        key=lambda r: (
            any(g in r.get('goals', []) for g in goals),
            -abs((r.get('nutrition', {}).get('calories', 0) or 0) - cal_alvo)
        ),
        reverse=True
    )
    
    # Pegar as 2 melhores
    substituicoes = []
    for r in receitas_ordenadas[:2]:
        substituicoes.append({
            'receita_id': r.get('id', ''),
            'nome': r.get('name', r.get('nome', '')),
            'calorias': r.get('nutrition', {}).get('calories', 0) or 0,
            'proteina': r.get('nutrition', {}).get('protein', 0) or 0,
            'imagem': r.get('image', r.get('imagem', ''))
        })
    
    return {'substituicoes': substituicoes}

def get_categorias_por_tipo(tipo: str) -> List[str]:
    """Mapear tipo de refeição para categorias de receitas"""
    mapa = {
        'cafe': ['café da manhã', 'lanches', 'bebidas', 'smoothie', 'energético'],
        'almoco': ['refeições', 'saladas', 'sopas', 'principal', 'almoço'],
        'lanche': ['lanches', 'snacks', 'bebidas', 'funcional', 'smoothie'],
        'jantar': ['refeições', 'sopas', 'saladas', 'leve', 'jantar', 'sopa']
    }
    return mapa.get(tipo, ['refeições'])

@router.get("/ultimo-dia/{user_id}")
async def get_ultimo_dia_gerado(user_id: str):
    """Retorna o último dia gerado para o usuário"""
    dia = await db.dias_gerados.find_one(
        {"user_id": user_id},
        {"_id": 0},
        sort=[("data_geracao", -1)]
    )
    
    if not dia:
        return {"exists": False}
    
    dia['exists'] = True
    dia['refeicoes'] = [
        {**refeicao, 'descricao': ''}
        if contains_embargoed_advice(refeicao.get('descricao'), refeicao.get('receita_id')) else refeicao
        for refeicao in dia.get('refeicoes', [])
    ]
    return dia

@router.post("/aplicar-ao-plano/{user_id}")
async def aplicar_dia_ao_plano(user_id: str, dia_semana: str = 'seg'):
    """Aplica o dia gerado ao plano semanal"""
    
    # Buscar último dia gerado
    dia = await db.dias_gerados.find_one(
        {"user_id": user_id},
        {"_id": 0},
        sort=[("data_geracao", -1)]
    )
    
    if not dia:
        raise HTTPException(status_code=404, detail="Nenhum dia gerado encontrado")
    
    # Converter para formato do plano semanal
    plano_dia = {}
    for refeicao in dia.get('refeicoes', []):
        plano_dia[refeicao['tipo']] = refeicao['receita_id']
    
    # Atualizar plano semanal
    await db.planos_semanais.update_one(
        {"user_id": user_id},
        {"$set": {
            f"plano.{dia_semana}": plano_dia,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }},
        upsert=True
    )
    
    return {"success": True, "dia_aplicado": dia_semana}

@router.get("/sugestao-foco/{user_id}")
async def get_sugestao_foco(user_id: str):
    """Retorna sugestões de foco dinâmicas baseadas no perfil"""
    
    # Buscar perfil
    perfil = await db.perfil_nutricional.find_one({"user_id": user_id}, {"_id": 0})
    
    if not perfil:
        return {
            "has_profile": False,
            "message": "Configure seu perfil para receber sugestões personalizadas"
        }
    
    objetivo = perfil.get('objetivo_metabolico', 'maintain')
    imc = perfil.get('imc', {})
    previsao = perfil.get('previsao_meta', {})
    
    # Gerar sugestões dinâmicas
    sugestoes = get_sugestoes_por_objetivo(objetivo, imc, previsao)
    
    return {
        "has_profile": True,
        "objetivo": objetivo,
        "foco_principal": sugestoes['foco'],
        "beneficios": sugestoes['beneficios'],
        "dicas_praticas": sugestoes['dicas'],
        "alimentos_priorizar": sugestoes['alimentos'],
        "alimentos_evitar": sugestoes['evitar']
    }

def get_sugestoes_por_objetivo(objetivo: str, imc: dict, previsao: dict) -> dict:
    """Gera sugestões personalizadas por objetivo"""
    
    sugestoes_base = {
        'lose': {
            'foco': 'Déficit calórico sustentável com alta proteína',
            'beneficios': [
                'Preservação de massa muscular durante a perda',
                'Controle de fome através de saciedade proteica',
                'Redução de inflamação metabólica'
            ],
            'dicas': [
                'Proteína em TODAS as refeições (mínimo 25g cada)',
                'Jantar leve e proteico até 3h antes de dormir',
                'Priorizar alimentos de baixo índice glicêmico',
                'Evitar jejuns longos (máximo 12-14h)'
            ],
            'alimentos': ['Frango', 'Peixe', 'Ovos', 'Vegetais verdes', 'Abacate', 'Oleaginosas'],
            'evitar': ['Ultraprocessados', 'Açúcar refinado', 'Bebidas açucaradas', 'Farinha branca']
        },
        'lose_slow': {
            'foco': 'Perda gradual com foco em hábitos duradouros',
            'beneficios': [
                'Menor risco de efeito rebote',
                'Adaptação metabólica gradual',
                'Manutenção da energia diária'
            ],
            'dicas': [
                'Redução de 250-300 kcal do TDEE',
                'Comer devagar e com atenção plena',
                'Aumentar movimento diário (não só exercício)',
                'Sono de qualidade é fundamental'
            ],
            'alimentos': ['Proteínas magras', 'Grãos integrais', 'Legumes', 'Frutas vermelhas'],
            'evitar': ['Fast food', 'Refrigerantes', 'Salgadinhos', 'Doces industrializados']
        },
        'lose_moderate': {
            'foco': 'Déficit moderado com máxima preservação muscular',
            'beneficios': [
                'Perda de ~0.5kg por semana',
                'Resultados visíveis em 4-6 semanas',
                'Melhora da composição corporal'
            ],
            'dicas': [
                '2g de proteína por kg de peso corporal',
                'Treino de força 3x por semana',
                'Carboidratos ao redor do treino',
                'Hidratação adequada (35ml/kg)'
            ],
            'alimentos': ['Whey protein', 'Peito de frango', 'Batata doce', 'Arroz integral', 'Vegetais'],
            'evitar': ['Álcool', 'Frituras', 'Carboidratos simples à noite']
        },
        'maintain': {
            'foco': 'Reequilíbrio hormonal e estabilidade metabólica',
            'beneficios': [
                'Manutenção do peso conquistado',
                'Equilíbrio de hormônios da saciedade',
                'Energia estável ao longo do dia'
            ],
            'dicas': [
                'Comer nas mesmas faixas de horário',
                'Balancear macros em cada refeição',
                'Atenção à qualidade do sono',
                'Gerenciar estresse com técnicas práticas'
            ],
            'alimentos': ['Alimentos integrais', 'Proteínas variadas', 'Gorduras boas', 'Vegetais coloridos'],
            'evitar': ['Restrições extremas', 'Pular refeições', 'Comer emocional']
        },
        'gain': {
            'foco': 'Ganho de massa magra com mínimo de gordura',
            'beneficios': [
                'Aumento da taxa metabólica basal',
                'Melhora da força e resistência',
                'Definição muscular progressiva'
            ],
            'dicas': [
                'Superávit de 200-300 kcal do TDEE',
                '2.2g de proteína por kg de peso',
                'Carboidratos complexos pré e pós-treino',
                'Treino progressivo com cargas crescentes'
            ],
            'alimentos': ['Carne vermelha magra', 'Ovos inteiros', 'Arroz', 'Aveia', 'Banana', 'Pasta de amendoim'],
            'evitar': ['Exagero calórico', 'Junk food', 'Bebidas alcoólicas']
        }
    }
    
    base = sugestoes_base.get(objetivo, sugestoes_base['maintain'])
    
    # Ajustar baseado no IMC
    if imc:
        imc_valor = imc.get('valor', 0)
        if imc_valor > 30:
            base['dicas'].insert(0, 'Priorize redução gradual - seu corpo agradece!')
        elif imc_valor < 18.5:
            base['dicas'].insert(0, 'Foque em nutrição densa e frequente')
    
    # Ajustar baseado na previsão de meta
    if previsao and not previsao.get('viavel_no_prazo', True):
        base['dicas'].append('Considere ajustar o prazo para uma meta mais realista')
    
    return base
