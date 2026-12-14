# Etapa 6.5 — Semana 5: Saciedade e fome emocional

Base: ReprogrAme-se_Etapa6_Semana04.zip. Checkpoint cumulativo, sem reconstrução. Mantém o design diário das quatro semanas anteriores, a página de consulta original e o checkout desativado por padrão.

## Matriz pedagógica
| Dia | Conteúdo original | Microtarefa original | Complemento |
|---|---|---|---|
| 1 | Seu ponto de partida | Observar fome antes e satisfação depois de uma refeição | Pistas de fome física; quiz sobre sinais de fome |
| 2 | Sirva-se primeiro | Experimentar servir o prato antes de levar travessas à mesa, se prático, com liberdade de repetir | Explicação e observação do arranjo da refeição |
| 3 | Faça uma pausa antes de repetir | Observar fome, sabor e ritmo antes de decidir livremente | Pergunta de pausa; quiz; cronômetro opcional de 3 min |
| 4 | Uma refeição com menos telas | Experimentar reduzir distrações | Explicação e observação da experiência |
| 5 | Terminei de comer. Por que ainda procuro alguma coisa? | Identificar o que faria diferença após uma refeição | Diferença entre ausência de fome e satisfação |
| 6 | E se for fome e cansaço ao mesmo tempo? | Observar necessidades coexistentes, sem rótulos | Vontade de comer e contexto; quiz sobre alimento específico |
| 7 | Escolha o que quer levar adiante | Identificar situação concreta e escolha para a próxima ocasião | Reflexão, comparação e resumo para consulta |

Sem questionário de antecipação na fonte. Ordem original mantida para preservar a referência inicial e o encerramento. Quatro aprofundamentos e três quizzes originais distribuídos; todas as explicações, alternativas rápidas, observações, orientações GLP-1 e materiais permanecem na consulta semanal. Nenhuma revisão científica externa foi realizada. A pausa é opcional, não é uma regra para adiar comer quando existe fome. Nenhuma pontuação constitui diagnóstico ou objetivo clínico.

## Código e registros
- Visão diária via `/semana-5?conteudos=1`, consulta semanal via `&visao=semana`. Usa o mesmo DOM original para escalas, quiz, contexto, cronômetro, gráfico, reflexão, GLP-1 e atalhos de alimentação. Nenhum menu global ou formulário duplicado. Removido handler antigo sem receptor, usando navegação padrão do app.
- Registro único no armazenamento `reprograme-se-semana5-saciedade-v1`, com leitura do legado `reprograme-se-semana4-v1`. Incluído seletor dos dias já liberados para corrigir registros e `checkDates` para preservar a data. Registros históricos sem data não geram pontos inventados; na edição explícita de um registro sem data, é usada a data de conclusão se existente ou a data do registro atual. O modo de consulta e a visão diária compartilham a mesma fonte.
- Fome e satisfação entram em Meu Progresso como `hunger` e `satisfaction`, escala 1–5, sem metas, separados de vontade de doce, energia e vontade de comer por emoção. Rollback em falha de armazenamento para conclusão, escalas, contexto, quizzes, reflexão e GLP-1. Registro diário e pausa seguem opcionais, sem bloquear alimentação ou conclusão.
- Captura de tela em `etapa6-referencias/SEMANA-5-CHROMIUM.png`, viewport móvel 390 px, HTML real em iframe isolado com conta simulada. Dados da captura são de teste, não dados de paciente. Não representa o shell React completo.

## Testes
- `frontend/tests/semana5-browser.py`: sete dias, três quizzes, escalas, contexto, edição de registro anterior com data preservada, cronômetro iniciar/reset, GLP-1, resumo e reflexão, rollback, limite diário, retomada, troca de visão e isolamento simulado. Sem exceções JavaScript. Captura inspecionada; largura verificada no viewport de 390 px.
- `frontend/tests/semana5-progress.mjs`: projeção dos indicadores reais, coexistência com quatro semanas anteriores, omissão de registros sem data, legado e isolamento simulado. NutriScan substituído por stub. A renderização do gráfico React não foi testada.
- Quatro testes de navegador anteriores reexecutados e aprovados. Nove conjuntos auxiliares `.mjs` aprovados (inclui o novo teste). Node verificou a sintaxe do script inline e do novo módulo de visão diária.
- Declarações contexts, days, quiz, MENUS, MEALS e tracked, mais todos os overrides originais de days, comparados e idênticos.

## Limites e aceite
Ainda não homologados: build React, autenticação e navegação integrada com iframe, gráficos React renderizados, modo escuro integral, MongoDB, sincronização entre dispositivos, proteção premium, pagamentos, PWA instalado e integrações externas. Não publicar nem ativar cobrança. Próximo checkpoint: Semana 6 — Água e bebidas doces.

Comparação SHA-256 com o checkpoint anterior: 1080 arquivos intactos, 9 alterados, 0 removidos, 6 novos (inclui este relatório). Os outros 11 HTMLs semanais e todos os ativos anteriores permanecem intactos.
