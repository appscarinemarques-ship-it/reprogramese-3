# Etapa 6.10 — Semana 10: Comer fora, festas e imprevistos

Base: ReprogrAme-se_Etapa6_Semana09.zip. Checkpoint cumulativo 2026.12.13.14-semana10. Início da fase SUSTENTAR; preservação das semanas anteriores.

## Matriz pedagógica (conteúdos originais)
| Dia | Aprendizado | Microtarefa | Complemento |
|---|---|---|---|
| 1 | O que você faz questão de aproveitar? | Escolher um encontro e aquilo que deseja aproveitar | Introdução e conexão com semanas 5, 6, 8 e 9 |
| 2 | E se o jantar atrasar? | Observar a fome e considerar manter refeição ou lanche habitual | Restaurante escolhido; quiz sobre alimentação à tarde |
| 3 | O prato já veio servido | Perceber o que deseja provar, repetir ou deixar | Quiz sobre porções servidas |
| 4 | Quando todo mundo vai pegando | Escolher petiscos e perceber o que deseja comer | Registro do mesmo encontro |
| 5 | Só mais um pedaço, fiz pensando em você | Experimentar uma resposta que reconheça o gesto e a própria escolha | Registro do aprendizado |
| 6 | O encontro mudou de rumo | Identificar uma próxima decisão possível | Decisões em cada momento; quiz sobre mudança de restaurante |
| 7 | Leve uma escolha para a próxima mesa | Construir o plano pessoal de continuidade | Fechamento e ligação com semana 11 |

## Implementação
- Visão diária por padrão na rota de conteúdo (sem foco específico), alternância com consulta semanal; reaproveita o CSS da semana 1 e a estrutura validada na semana 9. Imagem institucional original. Não existe questionário de antecipação; preservada a ordem pedagógica.
- Reutiliza a chave `reprograme.sustentar.s10.encontros.v1` e os próprios elementos do formulário: dia 1, intenção; dias 2–4, experiência; dias 5–6, aprendizado; dia 7, três campos de próxima escolha. Campos anteriores editáveis; uma única conclusão por dia. Os dois complementos e os três quizzes foram distribuídos sem reescrever seus textos. A anotação semanal compartilha `learned`.
- Mantidos Alimentação Livre e rascunho semanal, sem cardápio guiado adicional. Orientação e anotação GLP-1 opcionais preservadas. Desativar a opção exclui a nota do resumo, sem apagar dados existentes.
- Rollback de salvamento: restaura estado persistido, impede conclusão falsa e celebração prematura, restaura valores dos campos, registra aviso e permite nova tentativa. Não altera o contrato dos dados.
- Meu Progresso já reconhece a chave da Semana 10: teste confirma contagem e datas das microações, segregação por conta e exclusão de textos pessoais da projeção. Não há novos indicadores de ingestão, desempenho alimentar ou classificações.
- Versão PWA atualizada, rota diária/semanal estendida até semana 10. Não alteradas as rotas de alimentação, fechamento ou acesso comercial.

## Evidências e testes
- `frontend/tests/semana10-browser.py`: HTML real em Chromium isolado, dados fictícios, sete dias, três quizzes, planejamento livre, edição dos campos, anotação GLP-1 e exclusão do resumo após desativação, falhas de salvamento, alternância de visão, retomada, fechamento, anotação semanal e isolamento simulado de contas. Largura de 390px. Captura em `etapa6-referencias/SEMANA-10-CHROMIUM.png` (não é o shell React inteiro).
- `frontend/tests/semana10-progress.mjs`: projeção dos módulos reais de progresso (NutriScan em stub), dois registros de conclusão em datas diferentes, privacidade da projeção e isolamento por conta.
- 14 conjuntos auxiliares `.mjs` aprovados. Semanas 1–8 passaram em execução agrupada; o limite de execução interrompeu o grupo antes da semana 9, que foi aprovada separadamente. Semana 10 aprovada duas vezes. Logs em `evidencias/etapa6-semana10/`.
- Comparação com o ZIP anterior: as quatro declarações originais days, quiz, stages, nextSteps são idênticas. Também são idênticas as seções HTML originais glpbox, comer, measure, weekly-note, reflection. Outros 11 HTMLs semanais intactos.

## Limitações
Não homologados: build completo React, navegação real no shell, modo escuro integral, autenticação real, sincronização entre aparelhos, segurança de dados em produção, PWA em domínio definitivo, MongoDB, proteção premium, pagamentos e integrações externas. Não houve nova revisão clínica independente. Não publicar ou ativar cobrança. Próxima etapa: Semana 11 — Persistência e retomada.

Comparação SHA-256 final: 1113 arquivos anteriores intactos, 6 alterados, 0 removidos, 8 novos.
