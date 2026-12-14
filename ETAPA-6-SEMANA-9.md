# Etapa 6.9 — Semana 9: Imagem corporal, redes e apoio

Base: ReprogrAme-se_Etapa6_Semana08.zip. Checkpoint cumulativo, versão 2026.12.13.13-semana9. Sequência original mantida; não existe questionário de antecipação. A terceira fase do Método 4R (FORTALECER) agora possui visão diária nas três semanas.

## Matriz pedagógica
| Dia | Tema original | Microtarefa original resumida | Complemento |
|---|---|---|---|
| 1 | Uma olhada no espelho pode decidir o seu dia? | Identificar uma ocasião que vinha adiando | Introdução, experiências diante do espelho |
| 2 | De quem era essa frase antes de virar sua? | Escolher um critério de conforto | Respeito nas decisões; quiz sobre roupa |
| 3 | O que ficou fora da foto? | Observar o efeito de uma publicação e experimentar silenciar um perfil se desejar | Exemplo da foto; quiz sobre perfis |
| 4 | Como encerrar um comentário sobre seu corpo? | Escolher uma frase para estabelecer limites | Quiz sobre comentários e elogios |
| 5 | O que você gostaria de voltar a fazer? | Retomar a situação inicial e identificar um primeiro passo possível | Revisitar o registro do experimento |
| 6 | Que ajuda faria diferença antes de você sair de casa? | Formular um pedido concreto de apoio | Exemplo de duas maneiras de perguntar |
| 7 | O que você quer fazer, mesmo num dia em que o espelho incomoda? | Guardar uma ocasião, cuidado e pedido de apoio | Plano pessoal e resumo opcional |

## Implementação
- Visão diária por padrão na rota de conteúdo, com alternância para consulta semanal. CSS compartilhado e imagem original institucional do Método 4R. O registro único `reprograme.fortalecer.s9.imagem.v1` é reutilizado: dias 1–2, situação; dias 3–5, experimento; dia 6, aprendizado; dia 7, três campos de próxima escolha. Campos anteriores editáveis, mesmos dados em ambas as visões. Anotação semanal sincronizada com learned.
- Dois conteúdos complementares originais, dois exemplos visuais textuais, três quizzes, GLP-1, alimentação e fechamento preservados. Anotação opcional GLP-1 movida para junto da orientação na visão diária; não há segundo formulário. Desativar GLP-1 exclui a anotação do resumo, sem apagar o registro original.
- Rollback de armazenamento: restaura o último estado gravado, impede falsa conclusão, permite nova tentativa. Aplicado também às anotações GLP-1, quizzes, alimentação e registro cumulativo. Mantida uma conclusão por dia, retomada e fechamento no Dia 7. Removidos postMessages legados sem receptor; rota diária/semanal habilitada para semana 9, versão PWA atualizada.
- Meu Progresso já usa a chave original da Semana 9. Mantida a projeção de datas e microações sem exibir conteúdo livre pessoal. Isso não constitui garantia de criptografia ou privacidade em produção. Não foram criadas notas de imagem corporal ou avaliações psicológicas.

## Testes
- `frontend/tests/semana9-browser.py`: HTML real em Chromium isolado, sete dias, três quizzes, registro único cumulativo, revisão dos campos anteriores, GLP-1 com anotação opcional e rollback, edição e conclusão com falha simulada de armazenamento, alternância diária/semanal, nota sincronizada, retomada, fechamento, isolamento simulado de contas e largura móvel 390px. Captura `etapa6-referencias/SEMANA-9-CHROMIUM.png` usa dados fictícios, não o shell React completo.
- `frontend/tests/semana9-progress.mjs`: módulos reais de projeção; duas conclusões e datas corretas, relatos e anotação GLP-1 excluídos da projeção, isolamento por conta. NutriScan em stub.
- 13 conjuntos `.mjs` aprovados. Semanas 1–8 passaram novamente no navegador; uma execução paralela e uma execução agrupada atingiram o limite do executor, e os testes restantes foram concluídos em novas execuções. Sintaxe dos scripts novos e internos da Semana 9 verificada.

## Limitações
React completo, gráficos renderizados no shell, navegação real dos atalhos, modo escuro integral, autenticação, sincronização, MongoDB, PWA, segurança de dados, proteção premium, pagamentos e integrações externas continuam pendentes de homologação. Não houve nova revisão clínica independente. Não publicar nem ativar cobrança. Próxima etapa: Semana 10 — Comer fora, festas e imprevistos.

Comparação SHA-256: 1107 arquivos anteriores intactos, 6 alterados, 0 removidos, 6 novos. Os outros 11 HTMLs semanais permanecem intactos. Seis declarações originais (days, quiz, stages, nextSteps, MENUS, MEALS) comparadas e idênticas.
