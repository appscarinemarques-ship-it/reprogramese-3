# Etapa 6.4 — Semana 4: Glicemia e energia

Base: ReprogrAme-se_Etapa6_Semana03.zip. Checkpoint cumulativo. Não reconstruir. A primeira semana da fase Reequilibrar recebe a visão diária com o mesmo CSS base das semanas anteriores. Checkout continua desativado por padrão.

## Matriz pedagógica (sequência original)
| Dia | Aprendizado | Microtarefa | Recursos distribuídos |
|---|---|---|---|
| 1 | Referência após o almoço | Almoçar como de costume e observar energia e vontade de doce cerca de duas horas depois | Explicação sobre digestão e glicose; laboratório |
| 2 | Ordem dos alimentos | Começar pelos vegetais se presentes no prato habitual | Fibras, proteínas e movimento; quiz sobre ordem |
| 3 | Combinações alimentares | Combinar carboidrato com proteína ou fibra | Exemplos originais; laboratório |
| 4 | Movimento após a refeição | Experimentar caminhada leve, se adequada | Cronômetro; quiz sobre movimento; referências sobre hipoglicemia e caminhada |
| 5 | Contexto da vontade de doce | Registrar período e, opcionalmente, contexto | Mapa; quiz sobre vontade de doce e glicose |
| 6 | Padrões de horário | Rever os registros do mapa | Variabilidade individual; quiz e referência ao estudo original |
| 7 | Comparação e continuidade | Escolher uma observação ou prática para levar à Semana 5 | Laboratório, reflexão e resumo para consulta |

A semana não possui questionário inicial que recomende antecipar tarefas. A ordem foi mantida porque a referência habitual é necessária para interpretar o próprio experimento. Os quatro quizzes, três explicações, três aprofundamentos, avisos clínicos originais, sete dias, sugestões alimentares, práticas e escalas foram preservados. Não se trata de medida de glicemia, diagnóstico ou tratamento. Nenhuma revisão clínica externa foi realizada.

## Implementação e dados
- Visão diária em `/semana-4?conteudos=1`, consulta semanal via `&visao=semana`. Âncoras e ações de alimentação e fechamento mantidas. A visão diária reutiliza os controles originais movendo nós do DOM, com um único armazenamento `reprograme-se-semana4-glicemia-v1`, no escopo da conta. Não cria formulários concorrentes.
- Mantém registro de energia e vontade de doce, práticas alimentares, mapa de ocorrências e contextos, quatro quizzes, cronômetro, reflexão, gráfico, resumo e área GLP-1. Os registros repetidos do mapa são intencionais (ocorrências diferentes, não deduplicação por alimento).
- `checkDates` grava a data do primeiro registro de cada dia e preserva a data ao corrigi-lo. Legado datado permanece legível; sem datas válidas, não se inventam pontos históricos. Meu Progresso recebe `lunchEnergy` e `sweetUrge` em escala 1–5, separados da energia da manhã e da vontade de comer por emoção. Nenhum registro adicional solicitado.
- Conclusão, escalas, práticas, mapa/contexto, quizzes, reflexão e reset tratados com rollback em caso de falha de gravação. O limite de uma conclusão diária permanece; retomada após ausência continua possível. A comparação e o resumo não alegam causalidade. A página semanal mantém o acesso aos materiais de consulta.
- Layout ameixa/sálvia reutilizado, com imagem original de alimentação e ajustes de largura/escala em celular. Nenhum menu global novo. Captura em `etapa6-referencias/SEMANA-4-CHROMIUM.png` (HTML real isolado, viewport 390 px, armazenamento simulado, sem menu React).

## Testes realizados
- `frontend/tests/semana4-browser.py`: sete dias, ordem, quatro quizzes, check-ins, edição de dia anterior e preservação da data, prática habitual e vegetais, GLP-1, cronômetro iniciar/reset, mapa e contexto, reflexão e resumo, falha de gravação, limite diário, retomada, compartilhamento entre as visões e isolamento simulado. Passou sem exceções de JS.
- `frontend/tests/semana4-progress.mjs`: projeção dos indicadores reais, separação da energia matinal, coexistência com semanas 1–3, exclusão de registros sem data, leitura de legado, isolamento por conta. Passou (NutriScan simulado).
- Testes de navegador semanas 1, 2 e 3 reexecutados e aprovados. Oito conjuntos auxiliares .mjs aprovados. Sintaxe do novo JS e script inline verificada com Node. Declarações `days`, `myths`, `MENUS`, `MEALS`, `practices`, `SCALE` comparadas e idênticas.
- Comparação SHA-256 com o checkpoint anterior: 1.074 arquivos intactos, 9 alterados incluindo a documentação de entrada, zero removidos; os 11 HTMLs das outras semanas permanecem intactos.

## Limites e aceite
Não homologados: build React, Jest, navegação iframe/React com autenticação real, modo escuro integral, MongoDB, sincronização entre dispositivos, proteção de conteúdo premium, pagamentos, instalação PWA e links científicos externos. Não publicar nem ativar cobrança. Os testes locais não comprovam a execução completa do aplicativo em produção. Próxima semana: Semana 5 — Saciedade e fome emocional, sobre este checkpoint.
