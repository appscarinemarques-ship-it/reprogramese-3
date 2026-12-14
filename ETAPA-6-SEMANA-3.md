# Etapa 6.3 — Semana 3: Estresse e regulação

Base: ReprogrAme-se_Etapa6_Semana02.zip. Checkpoint cumulativo, não reconstruir. Semana 3 recebe a visão diária com o mesmo CSS base da Semana 1; as demais semanas permanecem intactas. Checkout permanece desativado por padrão.

## Matriz pedagógica canônica (conteúdo original)
| Dia | Aprendizado | Microtarefa | Recursos originais |
|---|---|---|---|
| 1 | Termômetro de estresse | Observar estresse e vontade de comer por emoção | Questionário inicial, mecanismo estresse/fome/sono, quizzes cortisol e fadiga adrenal |
| 2 | Respiração lenta | Quatro ciclos, respeitando tolerância | Respiração guiada, quiz sobre respiração, vídeos opcionais |
| 3 | Movimento e tensão | Caminhar ou alongar 5–10 min | Mecanismo ambiente e escolhas |
| 4 | Lista de amanhã | Anotar tarefas antes de dormir | Campo original de lista |
| 5 | Autocompaixão | Escrever frase que diria a uma amiga | Campo original e quiz sobre pensamento positivo |
| 6 | Escolhas flexíveis | Reescrever uma regra rígida | Campo original e mecanismo direção/proibição |
| 7 | Balanço e versão mínima | Rever gráficos e escolher prática possível | Campo original, quizzes sobre hábito e retomada, fechamento |

## Personalização e dados
O termômetro original de cinco perguntas mantém as faixas de pontuação. Baixa pontuação (0–5): prioridade à pausa em movimento; moderada (6–10) ou alta (11–15): respiração lenta. Essa decisão deriva das primeiras recomendações originais de RT. O motor validado da Semana 1 é reutilizado, com permuta apenas de atividades pendentes, sem alterar as concluídas, preservando Dia 7. As referências aos dias no resultado do questionário são convertidas para a ordem real. Não libera uma segunda conclusão no mesmo dia. Em dia já concluído, a nova ordem será acessível quando o próximo dia abrir. Se a observação de base for deslocada, o check-in do primeiro dia continua sendo a referência; a visão diária explicita isso. As atividades são experiências educativas, não diagnóstico nem tratamento de estresse. Os alertas, orientações GLP-1 e avisos de segurança originais permanecem acessíveis.

A visão diária move os controles originais do DOM, sem criar formulários redundantes. Questionário, quizzes, respiração, anotações, check-in, gráfico e resumo para consulta mantêm a chave `rp:v2:<conta>:rpa_s3_stress`. O armazenamento legado `rpa_s6` com formato de estresse é lido quando necessário. O check-in grava a data real; em edição de um dia concluído, preserva a data de conclusão. Meu Progresso projeta estresse e vontade de comer por emoção a partir de registros datados; não inventa pontos históricos. Escala fixa 1–5 nos gráficos de avaliação. A conclusão reverte estado se a gravação falhar. Nenhum novo menu global.

## Navegação e identidade
`/semana-3?conteudos=1` abre a nova visão diária; `&visao=semana` abre o conteúdo semanal completo. Âncoras específicas continuam consultando a semana. A navegação usa o handler compartilhado; removido handler antigo redundante de alimentação. A consulta semanal original mantém todos os controles. Os vídeos originais estão em URLs externas, preservadas sem testar reprodução. Captura real em `etapa6-referencias/SEMANA-3-CHROMIUM.png` em viewport de 390 px, armazenamento simulado, sem menu React. A imagem usa o acervo original e o CSS comum; a captura não equivale à homologação integral.

## Testes executados
- `tests/semana3-browser.py`: HTML real em Chromium isolado, sete dias, recomendação moderada e baixa, conclusão habilitada no primeiro dia, respiração iniciar/parar, quiz, GLP-1, check-ins, notas, rollback de gravação, limite diário, retomada, visão semanal compartilhada, fechamento e isolamento simulado de contas. Passou. Pontuação alta usa o mesmo ramo de recomendação da moderada, mas não foi simulada separadamente no navegador.
- `tests/semana3-progress.mjs`: projeção real de progresso, dados das semanas anteriores, legado, exclusão de pontos sem data, isolamento de contas; NutriScan simulado. Passou.
- Testes de navegador Semanas 1 e 2 reexecutados: passaram. Sete conjuntos auxiliares .mjs (checkout, jejum, Meu Momento, compras, motor Semana 1, projeções Semanas 2 e 3): passaram.
- Comparação byte a byte: 1.069 arquivos anteriores intactos, 8 alterados antes de atualizar documentação, nenhum removido. Todos os 11 demais HTMLs semanais intactos, 700 ativos de mídia/fontes/PDF preservados. Declarações originais D, MEC, M, QZ/QO, RT, PAT e weekMetrics preservadas. Os conteúdos não passaram por revisão clínica independente.

## Limites da entrega
Não executado: build React, testes Jest, autenticação real, sincronização entre aparelhos, MongoDB, modo escuro integral, reprodução de vídeos externos, roteamento real iframe/React, pagamentos e proteção premium. O código está preparado para homologação privada, não para lançamento. Não reconstruir nem reinterpretar visual e fluxo; validar com os testes e capturas incluídos. Próxima semana: Semana 4 — Glicemia e energia, sobre este checkpoint após aceite técnico.
