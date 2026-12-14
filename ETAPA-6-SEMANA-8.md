# Etapa 6.8 — Semana 8: Gatilhos, hábitos e autoperdão

Base: ReprogrAme-se_Etapa6_Semana07.zip. Checkpoint cumulativo, versão 2026.12.13.12-semana8. Sequência pedagógica original mantida; não existe questionário de antecipação nesta semana.

## Matriz pedagógica
| Dia | Conteúdo original | Microtarefa original resumida | Complemento |
|---|---|---|---|
| 1 | O que acontece antes? | Identificar a cena anterior à escolha | Introdução e gatilhos |
| 2 | Não era só vontade de comer | Observar o que comer resolveu e o que ficou pendente | Sequência do hábito, quiz sobre emoção e fome |
| 3 | Nem todo hábito nasceu com você | Identificar o que preservar numa situação familiar | Revisar a mesma cena |
| 4 | A conversa que acontece dentro da sua cabeça | Descrever a situação sem julgamento | Revisar a mesma cena |
| 5 | Pare de depender tanto da força de vontade | Experimentar ajuste no ambiente | Exemplo visual original e quiz de ambiente |
| 6 | Você não precisa se castigar | Escolher um cuidado sem compensação | Quiz sobre pausa; registro do aprendizado |
| 7 | Uma nova resposta começa pequena | Definir resposta, apoio e próxima oportunidade | Resumo e plano pessoal |

## Implementação
- Visão diária por padrão na rota de conteúdo, com alternância para a consulta semanal. Layout reutiliza CSS compartilhado e imagem original do Método 4R. Registro único `reprograme.fortalecer.s8.gatilhos.v1` por conta; elementos originais são movidos para a visão diária, sem duplicar formulários. Dias 1–4 revisitam a mesma situação, Dia 5 libera o experimento, Dia 6 o aprendizado, Dia 7 os três campos da próxima escolha. Anotação semanal já compartilha o campo learned; mantida na consulta semanal, sincronizada com o aprendizado da visão diária.
- Corrigida falsa conclusão se armazenamento falhar: rollback para último snapshot gravado, aviso visível e nova tentativa possível. Campos, quizzes, opção GLP-1 e anotação respeitam o resultado do salvamento. Mantido limite de uma conclusão ao dia, retomada e fechamento no dia 7.
- Meu Progresso usa o contador de microações e datas já existentes; nenhum texto livre pessoal é projetado no painel. Não há novos indicadores psicológicos nem escala de desempenho. Privacidade aqui significa exclusão da projeção do painel, não criptografia ou homologação de segurança.
- Conteúdos complementares, três quizzes, orientação GLP-1, exemplo visual, links de alimentação e fechamento originais preservados. Removido postMessage legado sem receptor. Versão PWA atualizada.

## Testes
- `frontend/tests/semana8-browser.py`: sete dias em HTML real no Chromium isolado, registro cumulativo, revisão de campos anteriores, alternância diária/semanal, edição da anotação sincronizada, quizzes, GLP-1, falha simulada de armazenamento, bloqueio de segunda conclusão no mesmo dia, retomada por avanço simulado de datas, fechamento, isolamento simulado e largura móvel 390px. Captura `etapa6-referencias/SEMANA-8-CHROMIUM.png` com dados fictícios; não é o shell React completo.
- `frontend/tests/semana8-progress.mjs`: módulos reais de projeção, duas conclusões contabilizadas nas datas corretas, ausência de textos privados na projeção e isolamento por conta. NutriScan em stub.
- Semanas 1–7 passaram novamente nos testes de navegador. 12 conjuntos `.mjs` aprovados. Sintaxe dos scripts da Semana 8 verificada. Seis declarações originais (`days`, `quiz`, `stages`, `nextSteps`, `MENUS`, `MEALS`) comparadas e idênticas.

## Limitações
React completo, navegação real dos atalhos, Meu Progresso renderizado no shell, autenticação real, modo escuro integral, sincronização entre dispositivos, proteção premium, MongoDB, pagamentos, PWA e integrações externas ainda exigem homologação. Sem nova revisão clínica independente. Não publicar nem ativar cobrança. Próximo checkpoint: Semana 9 — Imagem corporal e redes de apoio.

Comparação SHA-256: 1101 arquivos anteriores intactos, 6 alterados, 0 removidos, 6 novos. Os outros 11 HTMLs semanais permanecem intactos.
