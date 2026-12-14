# Etapa 6.1 — Semana 1: sono e ritmo

## Escopo e decisão de arquitetura
Base: ZIP Etapa 5, mantido sem alterações. Esta entrega altera somente a experiência da Semana 1 e os pontos compartilhados necessários de entrada, gráfico e versão. Semanas 2–12 não foram alteradas. A rota `/semana-1?conteudos=1` abre a jornada diária; `&visao=semana` abre a página original completa. Âncoras temáticas e rotas de alimentação/fechamento foram mantidas. A rota histórica `/semana-1` continua com seu comportamento anterior de nutrição. A navegação global já existente é preservada, sem uma segunda barra de menu dentro do iframe.

## Matriz pedagógica (ordem padrão)
| Dia | Conteúdo original | Microtarefa original | Ferramentas |
|---|---|---|---|
| 1 | Luz da manhã | Contato com luz natural ao ar livre | Questionário inicial; quiz sobre luz; registro |
| 2 | Cafeína | Observar e antecipar último consumo | Horários; quiz sobre cafeína; registro |
| 3 | Relógio biológico | Escolher regularidade de um sinal diário | Quiz sobre fim de semana; respiração; registro |
| 4 | Horários das refeições | Observar horários | Linha do tempo; registro |
| 5 | Sódio | Comparar três rótulos | Quiz sobre sódio; registro |
| 6 | Potássio e sódio | Observar fontes alimentares | Avisos originais e registro |
| 7 | Peso e inchaço | Rever evolução e escolher mudanças | Gráfico, relatório e fechamento |

A matriz é um índice: não substitui nem reescreve o conteúdo original. A fonte canônica continua sendo os arrays D, Q, R e quizData do HTML original. A personalização troca somente atividades elegíveis ainda não realizadas; mantém a reflexão de encerramento no slot 7, sem duplicação. Se a recomendação já foi cumprida, a interface informa isso; se o dia seguinte ainda não está disponível, não libera uma segunda conclusão no mesmo dia. A consulta educativa não equivale a uma conclusão.

## Design lock e dados
- Cabeçalho ameixa #48324f, progresso sálvia #bec9ac, cards, microtarefa #e7ecdf, botão principal ameixa; Fraunces/Inter e tokens existentes. Imagens do acervo original, não imagens externas do protótipo. Cartão de questionário antes do conteúdo para permitir a personalização do Dia 1; questionários de verdadeiro/mito/depende somente nos temas que já os possuíam. Sem inventar novos quizzes.
- Arquivos: `frontend/public/semana-1-diaria.css`, `semana-1-diaria.js`, `semana-1-motor.js`, e HTML original da Semana 1. Não recriar tela, não migrar para outra biblioteca, não clonar os controles.
- Estado único `rp:v2:<conta>:rpa_s1`; `dn` e `completedOn` continuam representando dias cronológicos; `dailyOrder` mapeia slots para conteúdos. `recommendationSignature` impede reaplicação da mesma recomendação; `checkDates` guarda datas dos check-ins sem criar outro histórico. Os controles originais são movidos no DOM, não clonados. Meu Progresso lê os indicadores de energia e inchaço com escala 1–5; registros antigos sem data conhecida não recebem data inventada.
- As respostas e os registros desta semana permanecem no navegador; sincronização real entre dispositivos, proteção premium dos HTMLs, MongoDB e homologação comercial continuam pendentes da Etapa 5. Não publicar como produto final.

## Evidências
- 11 cenários do motor passaram: ordem, recomendação, 7 dias únicos, legado, ausência e limites.
- Chromium isolado, HTML e CSS reais injetados em srcdoc, armazenamento e roteamento simulados: teste de recomendação de sódio no primeiro dia, quiz, check-ins, conclusão, consulta semanal, retorno após ausência e isolamento simulado entre contas; nenhuma exceção JavaScript. Captura em `etapa6-referencias/SEMANA-1-CHROMIUM.png`. Fontes externas não carregadas nesse teste; menu React não faz parte da captura.
- Testes auxiliares existentes: Meu Momento, Jejum Inteligente, lista de compras e navegação comercial passaram.
- Verificação SHA-256 dos 1.064 arquivos da base: 1.054 inalterados, 10 modificados, nenhum removido (antes de adicionar esta documentação). Todos os 11 HTMLs das semanas 2–12, 699 arquivos de mídia/ativos e os arrays D, M, Q, R, quizData da Semana 1 mantidos exatamente.
- O navegador bloqueou a navegação HTTP (`ERR_BLOCKED_BY_ADMINISTRATOR`). O teste real integrado React + backend + autenticação + API não foi executado; tampouco o Jest da alteração em Meu Progresso. Não declarar o aplicativo integralmente homologado.

## Aceite antes da Semana 2
Conservar este ZIP como checkpoint. Validar na aplicação integral: rotas entre visão diária e semanal, retorno do menu, identidade visual claro/escuro, questionários persistentes, gráfico de energia/inchaço, fechamento, fluxo de alimentação e usuário legado. Não alterar semanas posteriores nesta entrega. Não enviar ao Emergent para reconstrução: executar somente testes e correções objetivamente necessárias sem mudar o design ou a arquitetura.
