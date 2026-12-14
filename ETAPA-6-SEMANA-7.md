# Etapa 6.7 — Semana 7: Músculo e movimento

Base: ReprogrAme-se_Etapa6_Semana06.zip. Checkpoint cumulativo, versão 2026.12.13.11-semana7. Sequência mantida: não há questionário de antecipação e os campos se complementam progressivamente.

## Matriz pedagógica
| Dia | Conteúdo original | Microtarefa original resumida | Complemento |
|---|---|---|---|
| 1 | O que seu corpo já fez hoje? | Observar movimentos comuns da rotina | Registro de cena cotidiana |
| 2 | Para que você quer ganhar força? | Identificar tarefa que deseja facilitar | Conteúdo sobre capacidade funcional; quiz de força |
| 3 | Qual movimento dá vontade de repetir? | Escolher movimento que gostaria de experimentar | Escolha qualitativa de movimento |
| 4 | Em que parte do seu dia isso cabe? | Associar a prática a um momento existente | Conteúdo sobre facilitar a retomada |
| 5 | Quanto esforço cabe no seu dia? | Observar esforço e experiência, inclusive se só observou | Quiz de caminhada e força; sinais de alerta originais |
| 6 | Que movimento você escolheria num dia comum? | Refletir sobre movimento sem compensar refeições | Registro do que imagina repetir |
| 7 | A força que fica | Planejar próxima oportunidade | Quiz sobre adaptar atividade, anotação, resumo e plano pessoal |

Oito declarações originais idênticas: days, quiz, stages, nextSteps, visibleFields, effortFeedback, MENUS e MEALS. As duas seções educativas complementares e os três quizzes são distribuídos pelos dias. Orientações GLP-1 originais preservadas. Sem nova revisão clínica independente.

## Implementação
- Visão diária por padrão na rota de conteúdo, alternância com consulta semanal. Mesmo registro cumulativo `reprograme.fortalecer.s7.movimento.v1`, segregado pela conta via weeklyStorage. Reutilização dos elementos DOM originais, sem duplicação de formulários. Campos anteriores liberados podem ser revistos/editados; campos futuros continuam bloqueados. O fechamento permanece no Dia 7, sem liberar duas conclusões no mesmo dia.
- Correção da conclusão falsa se a gravação falhar: estado restaurado a partir do último snapshot salvo, mensagem visível e conclusão continua habilitada. Campos principais, quizzes e anotação tratados com confirmação de salvamento. Datas originais mantidas ao editar; registros antigos usam data de conclusão quando existente. Sem inventar data na projeção do histórico.
- Meu Progresso recebe duas categorias qualitativas: movimento escolhido (intenção, não comprovação de exercício) e esforço percebido. Não há nota de desempenho nem prescrição de treino. Texto livre permanece no registro semanal; a categoria de mera observação não gera um indicador de esforço. As outras métricas são preservadas.
- Imagem neutra do Método 4R do acervo original usada na tela diária, após revisão da captura inicial. Links originais de alimentação e fechamento preservados, remoção de postMessage legado sem receptor. Nenhuma mudança comercial ou de navegação global.

## Testes e evidências
- `frontend/tests/semana7-browser.py`: sete dias reais em HTML/Chromium isolado com iframe e conta simulada; visibilidade progressiva, registro único, edição anterior com data preservada, quizzes, GLP-1, falha simulada de gravação e rollback, bloqueio no mesmo dia, retomada por avanço simulado de data, fechamento, plano pessoal, isolamento simulado e largura móvel de 390px. Sem exceções JS. Captura `etapa6-referencias/SEMANA-7-CHROMIUM.png` contém dados de teste, não dados de paciente; não é o shell React completo.
- `frontend/tests/semana7-progress.mjs`: projeção real do histórico, datas legadas, exclusão de registros sem data e mera observação, coexistência com semanas anteriores, segregação de conta. NutriScan em stub.
- Sete testes de navegador aprovados (Semanas 1–7); 11 conjuntos `.mjs` aprovados. Sintaxe JS novo e inline verificada. Comparação SHA-256 final: 1093 arquivos intactos, 8 alterados, 0 removidos, 6 novos (incluindo este relatório). Todos os outros 11 HTMLs semanais e ativos originais intactos.

## Limitações
React completo, navegação real dos atalhos, gráficos e histórico no shell, autenticação real, modo escuro integral, sincronização entre aparelhos, proteção premium, MongoDB, pagamentos, instalação PWA e integrações externas ainda exigem homologação. Não publicar nem ativar cobrança. Próximo checkpoint: Semana 8 — Gatilhos, hábitos e autoperdão.
