# Etapa 6.2 — Semana 2: Intestino e variedade

Base: ReprogrAme-se_Etapa6_Semana01.zip (checkpoint intacto). Nova visão diária implementada somente para a Semana 2, com alterações mínimas em rotas, projeção de Meu Progresso e versão PWA. Não reconstruir o projeto. Não publicar antes da homologação integrada.

## Matriz pedagógica (fonte: HTML original)
| Dia | Aprendizado (D) | Microtarefa original | Conteúdos e ferramentas |
|---|---|---|---|
| 1 | Diversidade vegetal e microbiota | Registrar os alimentos vegetais consumidos, sem meta obrigatória | MEC 1, quiz sobre probióticos, contador original, check-in |
| 2 | Fibras e butirato | Experimentar pequena porção de fonte de fibra, respeitando tolerância | MEC 2, quizzes sobre gases e adaptação gradual, contador e check-in |
| 3 | Cores e polifenóis | Observar uma cor pouco presente na alimentação | Complemento sobre bactérias e alimentos, nota original do prato, contador e check-in |
| 4 | Iogurte e kefir | Observar rótulo e tolerância a fermentados já consumidos | Quiz sobre iogurte, atalho alimentação guiada, contador e check-in |
| 5 | Ultraprocessados e microbiota | Experimentar uma troca simples | MEC 3, complemento barreira intestinal e inflamação, atalho alimentação guiada, contador e check-in |
| 6 | Intestino e cérebro | Fazer uma refeição com menos pressa | Complemento intestino e cérebro, respiração opcional, contador e check-in |
| 7 | Evolução e continuidade | Rever observações e escolher experiências que deseja continuar | MEC 4, contador, gráfico, resumo para consulta e fechamento |

Não há questionário inicial de recomendação na Semana 2 original. A ordem canônica dos sete dias foi mantida; não inventar questionários nem regras de personalização. O check-in, o contador e os quatro quizzes existentes são os mesmos elementos DOM, armazenados na mesma chave `rp:v2:<conta>:rpa_s2`. Cada alimento pode ser registrado novamente em outro dia, mas conta uma única vez na diversidade semanal. A referência de 30 alimentos não é obrigação nem meta clínica. Todos os avisos originais, inclusive GLP-1 e sinais de alerta, foram mantidos. A visão diária exibe progresso de 7 dias nesta semana (não confundir com total acumulado de 84 dias, disponível em Meu Progresso). Não há novo menu global.

## Design e fluxo
- A mesma folha de estilos da Semana 1 é reutilizada sem alterações. A folha adicional da Semana 2 é restrita a essa visão. Cabeçalho ameixa, cartões, microtarefa sálvia, acervo de imagens original; entradas e seletor do contador em largura integral no celular.
- `/semana-2?conteudos=1` abre a visão diária; `&visao=semana` abre a visão semanal original; âncoras explícitas de dias e registro digestivo continuam abrindo a consulta semanal. Links de receitas/substituições que apontavam para IDs inexistentes agora apontam para a rota existente de alimentação guiada; não se afirma que a rota abre uma receita ou substituição específica. A nota do prato usa o campo original; nenhuma cópia do controle.
- O sistema mantém a ordem cronológica original, permite retomar após ausência e bloqueia segunda conclusão no mesmo dia. Se o armazenamento falhar na conclusão, não avança; oferece nova tentativa. O fechamento diário e a navegação para a próxima semana só aparecem após sete conclusões. Consulta semanal permanece disponível.
- O gráfico `Conforto digestivo` em Meu Progresso lê `g` com valores 1–5 de `rpa_s2`, usando `checkDates` ou `completedOn` existentes; sem data, não fabrica ponto histórico. Não há novos formulários de registro. Evacuação, nota e contador permanecem na Semana 2. Não confundir armazenamento local com sincronização entre dispositivos.

## Testes e evidências
- Chromium isolado, HTML/CSS reais e armazenamento simulado: sete dias, conclusão e bloqueio, falha de gravação, retorno após ausência, contador sem duplicação semanal, quiz, GLP-1, registro, nota do prato, atalho para alimentação, fechamento, consulta semanal e isolamento simulado de contas. Sem exceções JavaScript. Captura `etapa6-referencias/SEMANA-2-CHROMIUM.png`. A captura não contém o menu React real; fontes externas usam fallback se indisponíveis.
- Reexecução do teste de navegador da Semana 1: passou.
- Cinco conjuntos de regressão auxiliares existentes (checkout, jejum, Meu Momento, motor Semana 1 e compras): passaram.
- `tests/semana2-progress.mjs`: projeção dos módulos reais de conta, progresso e histórico editorial; histórico NutriScan simulado; preservação dos dados da Semana 1, registro digestivo isolado, exclusão de registros sem data, isolamento de contas: passou. Teste Jest adicionado, não executado.
- Comparação byte a byte dos nove arrays `D`, `MEC`, `CH`, `CATS`, `QP`, `EV`, `MENUS`, `MEALS`, `quizData`: idênticos à base. Nenhum conteúdo científico reescrito; esta é revisão funcional/pedagógica, não revisão clínica independente.
- 1.063 arquivos originais inalterados, oito alterados, nenhum removido. HTMLs e CSS/JS da Semana 1, todos os HTMLs das semanas 3–12 e acervo de mídias intactos. Novos arquivos restritos à Semana 2 e suas evidências/testes.

## Limitações e critérios antes da publicação
Não executado: build completo React, Jest, navegação autenticada real, backend/MongoDB, entrega de mensagens entre iframe e roteador em ambiente real, modo escuro integral, sincronização, pagamento e proteção de HTMLs premium. A captura comprova a renderização isolada, não fidelidade absoluta de todos os dispositivos. Não declarar homologado para produção. No Emergent, instalar as dependências, executar build e regressão, abrir as duas visões em conta de teste e validar as rotas reais e o gráfico. Não reconstruir o design, não duplicar controles e não modificar as demais semanas nesta entrega.
