# Etapa 6.12 — Semana 12: Autonomia e identidade

Base: ReprogrAme-se_Etapa6_Semana11.zip. Checkpoint cumulativo 2026.12.13.16-semana12. Fase SUSTENTAR. As 84 experiências estão implementadas na visão diária, com os limites de homologação abaixo.

## Matriz pedagógica
| Dia | Aprendizado original | Microtarefa |
|---|---|---|
| 1 | Olhe para o caminho que percorreu | Meu mapa da jornada: descobertas, percepções e perguntas |
| 2 | Você é mais do que o seu corpo no espelho | Meu corpo na vida que tenho hoje: reconhecer uma capacidade e um cuidado |
| 3 | A sua história também senta à mesa | O que preservo e o que adapto |
| 4 | Quando o caminho sair do planejado | Minha próxima resposta: perceber, nomear, escolher, praticar e rever |
| 5 | Um cuidado para cada tipo de dia | Meus três planos: mínimo, habitual e expansão |
| 6 | Você não precisa caminhar sozinha | Meu mapa de apoio e um pedido concreto |
| 7 | Caber em mim mesma | Minha carta e meus próximos 30 dias |

## Implementação
- Visão diária com CSS compartilhado, imagem institucional original e identidade aprovada; conversas originais divididas entre aprendizado e aprofundamento; microtarefa e registro do dia. Campos originais movidos, não clonados. A página semanal continua acessível; não adicionados quizzes, escalas, questionário ou conteúdo GLP-1 inexistentes nesta página.
- Mesma chave `reprograme.sustentar.s12.v1`, respostas, datas e plano original. Edição dos dias liberados. Limite de uma conclusão por dia, sem perda dos registros por ausência. Rollback em falha de salvamento, inclusive da última conclusão e da revisão de 30 dias. Erro de salvamento informa necessidade de nova tentativa. Revisão não salva mantém texto no formulário até nova tentativa.
- Plano de continuidade original aparece após sete dias concluídos; reúne descobertas, plano mínimo/habitual/expansão, apoio, resposta a imprevistos, carta e primeiro passo. Mantidos copiar, imprimir e revisão de 30 dias (data sugerida, não é notificação). Estilos de impressão isolam o plano. Mantida a rota direta `plano=1`, com prioridade sobre visão diária, e a navegação Alimentação Livre.
- Não declarar a jornada completa só pela conclusão da Semana 12: mensagem local reconhece os sete dias. O mecanismo existente do shell reconhece 12 semanas quando todas estão concluídas. Mantido o critério original de acesso ao plano pela conclusão da Semana 12. Não há nova fonte de progresso; o leitor original já reconhece `completedOn`. O painel geral não recebe os textos privados.
- PWA atualizado, nenhuma mudança comercial, backend, navegação global ou outros HTMLs semanais.

## Evidências e testes
- `frontend/tests/semana12-browser.py`: sete dias, campos originais, revisão dos dias anteriores, bloqueio no mesmo dia, retomada simulada por datas, rollback em falhas, compartilhamento das duas visões, acesso a Alimentação Livre (link), plano original, revisão de 30 dias, isolamento de impressão, largura de 390px e isolamento simulado por conta. Capturas em `etapa6-referencias/SEMANA-12-CHROMIUM.png` e `SEMANA-12-CONTINUIDADE.png`; dados fictícios. Não representa o shell React integral. Teste de impressão verificou visibilidade CSS, não impressão física; não testou clipboard real.
- `frontend/tests/semana12-progress.mjs`: leitura dos módulos reais, confirmação dos sete dias, 84 microações com as onze semanas anteriores concluídas em fixture, datas sem duplicação, exclusão de textos privados e isolamento por conta. Histórico NutriScan simulado.
- 16/16 conjuntos auxiliares `.mjs` passaram. 12/12 testes de navegador passaram em grupos menores, usando HTML real e armazenamento simulado. Logs em `evidencias/etapa6-semana12/`.
- Declarações originais `days` e `planSections` idênticas. Outros onze HTMLs semanais intactos.

## Limitações e próxima etapa
Implementação local concluída; não homologada para produção. Pendente build React, testes integrados do shell e rotas (inclusive acesso direto ao plano), autenticação real, renderização integrada do Meu Progresso, modo escuro integral, segurança e sincronização de dados, PWA no domínio definitivo, MongoDB, proteção dos conteúdos premium, pagamentos e demais integrações. Não houve nova revisão clínica independente. Manter cobrança desativada. Próxima etapa: auditoria integrada da experiência das 84 atividades, antes de encaminhar ao Emergent.

Comparação SHA-256 final: 1130 arquivos anteriores intactos, 6 alterados, 0 removidos, 20 novos.
