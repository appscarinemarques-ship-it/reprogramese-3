# Etapa 6.6 — Semana 6: Água, bebidas e doces

Base: ReprogrAme-se_Etapa6_Semana05.zip. Checkpoint cumulativo, sem reconstrução. Versão 2026.12.13.10-semana6. A sequência original foi mantida: não existe questionário de antecipação nesta semana.

## Matriz pedagógica
| Dia | Tema original | Microtarefa original resumida | Complemento diário |
|---|---|---|---|
| 1 | Você lembra do que comeu. E do que bebeu? | Registrar uma ocasião no mapa das bebidas | Introdução sobre o copo e a sobremesa; atalho para o mapa |
| 2 | Fruta inteira ou suco | Experimentar a fruta inteira quando fizer sentido | Escolhas de sabor; pausa opcional antes de pedir |
| 3 | Em que momento a água fica para depois? | Facilitar o acesso à água quando sente sede, sem substituir refeições | Café e hidratação; quiz sobre água nos alimentos |
| 4 | A cerveja e o que veio à mesa | Relembrar o encontro e observar fome, petiscos e sono | Quiz sobre álcool e descanso; orientação GLP-1 original |
| 5 | Você queria um doce ou aquele doce? | Retomar uma ocasião da Semana 4 ou uma lembrança | Inclusão consciente do doce; quiz sobre vontade de doce |
| 6 | Urgência quando o doce parece proibido amanhã | Observar a escolha, sem proibir ou compensar | Quiz sobre retomar a refeição habitual |
| 7 | Na próxima vez que acontecer de novo | Integrar as descobertas das Semanas 4–6 em uma situação concreta | Reflexão e resumo para consulta; fechamento da Fase 2 |

Preservados todos os dados `days`, seus overrides, `myths`, `MEALS` e `MENUS` por comparação textual. Todos os conteúdos complementares, as orientações GLP-1 e os controles originais permanecem disponíveis na página semanal. Não houve revisão clínica independente nem inclusão de metas de água, restrição de doces ou recomendação de consumo de álcool.

## Código e registros
- Visão diária por `/semana-6?conteudos=1`, consulta semanal por `&visao=semana`, com o mesmo estado `rpa_s6` segregado por conta. Layout reutiliza os tokens e o CSS-base da Semana 1. Nenhum menu global ou formulário duplicado.
- Corrigido o botão Salvar no mapa, originalmente `type=button` sem handler de clique, para `type=submit`. Mantido o formulário original, com validação e restauração em falha de armazenamento; formulário só limpa após sucesso. Atalho direto do Dia 1 abre o mapa.
- Check-ins opcionais de bebida e doce, anotação, seletor para editar dias liberados, preservação da data `checkDates`; registros anteriores sem data utilizam a data de conclusão quando existente. Rollback para conclusão, mapa, check-in, notas, quiz, GLP-1 e reflexão. Nenhuma conclusão falsa em falha de armazenamento.
- Meu Progresso recebe categorias `drinkChoice` e `sweetContext` no histórico de 7/30/90 dias, sem escala artificial, sem converter observações em metas e sem duplicar o registro de água já existente. As respostas de não observação/opt-out não geram categoria. As anotações privadas e o mapa completo ficam na ferramenta semanal. Gráficos originais de comparação qualitativa permanecem na semana.
- Removido handler antigo de postMessage `reprograme:semana6-plan`, sem receptor no componente; links originais usam a navegação padrão. A navegação real no shell React não foi homologada. Checkout desativado por padrão, sem alterações comerciais.

## Evidências e testes
- `frontend/tests/semana6-browser.py`: sete dias em Chromium isolado com iframe e armazenamento de conta simulado; mapa e atalho, quatro quizzes, registro e edição de dia anterior, GLP-1, fechamento e resumo, rollback, bloqueio de dois dias no mesmo dia, retomada, estado compartilhado, isolamento entre contas simuladas; sem exceções JS; largura móvel 390px verificada. Captura em `etapa6-referencias/SEMANA-6-CHROMIUM.png` (dados de teste, não dados de paciente). Não representa o shell React completo.
- `frontend/tests/semana6-progress.mjs`: projeção real das categorias, convivência com cinco semanas anteriores, exclusão de opt-out e registros sem data, data legada e isolamento simulado. NutriScan em stub. A interface React não foi renderizada nesse teste.
- Seis testes de navegador aprovados (Semanas 1–6), dez conjuntos `.mjs` aprovados. Sintaxe dos scripts novos e inline verificada por Node. Comparação SHA-256: 1087 arquivos intactos, 8 alterados, 0 removidos, 6 novos (inclui este relatório). Os outros 11 HTMLs semanais e todos os ativos anteriores permanecem intactos.

## Limitações e próximo checkpoint
Ainda não homologados: compilação React, autenticação real, navegação integrada dos atalhos, visualização do histórico React, modo escuro integral, MongoDB, sincronização entre dispositivos, proteção premium, pagamentos, PWA instalado e integrações externas. Conteúdo original não foi submetido a revisão clínica independente. Não publicar nem ativar cobranças. Próximo checkpoint: Semana 7 — Músculo e movimento, fase FORTALECER.
