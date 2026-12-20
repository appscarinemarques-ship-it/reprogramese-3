"""Minimal, opt-in journey context; only canonical editorial text reaches the model."""
import json
from pathlib import Path
from typing import Literal, Optional
from pydantic import BaseModel, Field, StrictBool, StrictInt, model_validator

CATALOG = json.loads((Path(__file__).resolve().parents[1] / 'data/daily_preview.generated.json').read_text(encoding='utf-8'))
PHASES = ('Desinflamar', 'Reequilibrar', 'Fortalecer', 'Sustentar')
PAGES = {'home', 'inicio', 'jornada', 'receitas', 'nutriscan', 'alimentacao-funcional', 'biblioteca', 'progresso', 'meu-ritmo', 'meu-momento', 'jejum', 'glp1', 'glp1-seguranca'}

class Journey(BaseModel):
    week: StrictInt = Field(ge=1, le=12)
    day: StrictInt = Field(ge=1, le=7)
    state: Literal['active', 'waiting', 'review', 'complete']
    activity_index: Optional[StrictInt] = Field(default=None, ge=0, le=6)

    @model_validator(mode='after')
    def check_activity(self):
        if self.state == 'active':
            if self.activity_index is None:
                raise ValueError('Atividade não informada')
            if (self.week not in (1, 3) or self.day == 7) and self.activity_index != self.day - 1:
                raise ValueError('Atividade incompatível com o dia')
            if self.day < 7 and self.activity_index == 6:
                raise ValueError('Encerramento reservado ao último dia')
        elif self.activity_index is not None:
            raise ValueError('Sem atividade disponível')
        if self.state == 'complete' and (self.week != 12 or self.day != 7):
            raise ValueError('Conclusão incompatível')
        return self

class Context(BaseModel):
    page_context: str = Field(default='home', max_length=40)
    time_of_day: str = Field(default='afternoon', max_length=20)
    share_journey: StrictBool = False
    journey: Optional[Journey] = None
    # Legacy context keys are ignored; health data and arbitrary strings are never forwarded.


def model_context(context: Context):
    safe = {'page': context.page_context if context.page_context in PAGES else 'home'}
    # Page names linked to health should not disclose medication usage to the external model.
    if safe['page'] in {'glp1', 'glp1-seguranca', 'jejum', 'meu-ritmo'}:
        safe['page'] = 'home'
    if not context.share_journey or context.journey is None:
        return safe
    j = context.journey
    safe['journey'] = {'week': j.week, 'day': j.day, 'phase': PHASES[(j.week - 1)//3], 'state': j.state,
                       'source': 'estado informado pelo aplicativo; não é prova de acesso nem diagnóstico'}
    if j.state == 'active':
        safe['journey'].update(CATALOG[j.week-1][j.activity_index])
    elif j.state == 'complete':
        safe['journey']['next_step'] = 'Consultar o plano de continuidade e a revisão de 30 dias.'
    elif j.state == 'waiting':
        safe['journey']['next_step'] = 'Rever o aprendizado; não antecipar a próxima microtarefa.'
    else:
        safe['journey']['next_step'] = 'Rever aprendizados, sem declarar uma nova atividade disponível.'
    return safe
