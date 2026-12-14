# Etapa 6.11 — Semana 11: Persistência e retomada

Base: ReprogrAme-se_Etapa6_Semana10.zip. Checkpoint cumulativo 2026.12.13.15-semana11. Fase SUSTENTAR. Mantidas as semanas 1–10 e a semana 12 original.

## Matriz pedagógica
| Dia | Aprendizado original | Microtarefa | Complemento |
|---|---|---|---|
| 1 | Nem todo dia sai como planejado | Escolher um cuidado e identificar o primeiro obstáculo | Introdução e hábito versus ocasião |
| 2 | O perigo do tudo ou nada | Distinguir a frase automática dos fatos | Quiz sobre perder um dia |
| 3 | Recomeçar sem se punir | Escolher um gesto de cuidado sem compensação | Menor passo que atende à necessidade; quiz sobre versão curta |
| 4 | Quando a motivação desaparece | Definir um sinal reconhecível e uma ação pequena | Diário e escalas originais |
| 5 | O que fazer quando sair do ritmo | Identificar próxima ocasião se o plano mudar | Quiz sobre repetir a estratégia |
| 6 | Reconhecer o caminho percorrido | Descrever o que ajudou diante de uma dificuldade | Comparar ocasiões e rever o plano |
| 7 | Continuar é diferente de recomeçar | Registrar a próxima escolha e revisar as anteriores | Plano de retomada e anotação para Semana 12 |

## Implementação
- Visão diária por padrão na rota de conteúdo sem foco específico, com consulta semanal preservada. Reutiliza o CSS compartilhado e a imagem institucional original. Três complementos e três quizzes distribuídos. Ordem original mantida, pois a semana não contém questionário de antecipação.
- Os próprios campos de diário são movidos para a tela diária; não há formulários ou armazenamento concorrentes. Chave original `reprograme.sustentar.s11.v1`, inclusive leitura legada de ritual e GLP-1, preservada. Diário dos dias liberados editável. As escalas originais referem-se ao dia ativo; não foram criados novos campos de entrada. Notas opcionais, Alimentação Livre, rascunho e resumo para consulta preservados.
- Rollback em falha de armazenamento: restaura o último estado salvo, inclusive valores de diário, ritual, escalas, respostas, GLP-1, alimentação e anotação semanal; impede a conclusão e celebração prematuras. Retomada cronológica sem concluir dois dias no mesmo dia. Fechamento preservado.
- Meu Progresso projeta as escalas originais como dois indicadores independentes: dificuldade de começar (1 fácil, 5 difícil) e quanto coube no dia (1 pouco, 5 muito). Datas de check-in são preservadas em edições; registros antigos podem usar a data de conclusão. Sem valor registrado, não se inventa um dado. Textos pessoais não são incluídos na projeção geral. Sem notas de desempenho adicionais.
- Versão PWA atualizada e rota diária estendida até semana 11. Sem mudanças de preços, checkout, navegação global ou demais conteúdos.

## Evidências e testes
- `frontend/tests/semana11-browser.py`: Chromium isolado, HTML real com armazenamento fictício, largura 390px; sete dias, três quizzes, escalas, diário, edição de anteriores, rollback inclusive no fechamento, GLP-1, alimentação livre, anotação semanal, alternância de visão, retomada e isolamento simulado. Captura `etapa6-referencias/SEMANA-11-CHROMIUM.png` (não representa o shell React integral).
- `frontend/tests/semana11-progress.mjs`: módulos reais de projeção com histórico NutriScan simulado; datas, contagem de microações, duas escalas, exclusão de relatos privados, isolamento por conta.
- 15 conjuntos auxiliares `.mjs` aprovados, executados no diretório frontend. A primeira tentativa a partir da raiz falhou por caminho relativo; a execução correta passou integralmente. Onze semanas aprovadas em Chromium isolado, dez anteriores em grupos menores e semana 11 individualmente. Logs em `evidencias/etapa6-semana11/`.
- Comparação dos dados originais `days`, `quiz`, `tracked`: idênticos. Os outros 11 HTMLs semanais permanecem intactos.

## Limitações
Não homologados: build completo React, navegação real do shell, visualização integrada do Meu Progresso, modo escuro integral, autenticação real, sincronização entre aparelhos, segurança de dados em produção, PWA no domínio definitivo, MongoDB, proteção premium, pagamentos e integrações externas. Não houve nova revisão clínica independente. Não publicar nem ativar cobrança. Próxima etapa: Semana 12 — Autonomia e identidade.

Comparação SHA-256 final: 1119 arquivos anteriores intactos, 8 alterados, 0 removidos, 9 novos.
