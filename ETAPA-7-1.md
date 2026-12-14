# Etapa 7.1 — Página inicial unificada

Base: ReprogrAme-se_Etapa6_Semana12.zip. Versão 2026.12.13.17-inicio. Não publicar nem habilitar cobrança antes da homologação.

## Implementação
- DashboardResumoHoje usa dailyHome e editorialProgress. A tabela MICROACOES independente foi removida. O catálogo de prévias é gerado automaticamente das declarações originais dos 12 HTMLs (84 títulos e ações); não é fonte editorial editável. `npm run generate:daily-preview` regenera o artefato após alterações editoriais; `npm run check:daily-preview` verifica identidade, inclusive no prebuild. Não editar o JSON à mão.
- A ordem salva pelas semanas 1 e 3 é validada segundo os mesmos critérios do motor semanal. O dia cronológico não muda; o título e a microtarefa exibidos correspondem à atividade personalizada. Quando a atividade do dia está concluída e a seguinte aguarda liberação, o início oferece revisão, sem antecipar tarefa.
- O botão principal abre `/semana-N?conteudos=1&visao=diaria`, sem forçar uma âncora semanal. O motor da semana escolhe o dia ativo. Não há novo mecanismo de conclusão nem nova base de progresso. O painel se atualiza no foco, eventos de storage e a cada minuto.
- Cabeçalho ameixa, fase, dia cronológico, progresso real (inclui semanas completas já reconhecidas pelo histórico), cartão diário, resumo sálvia, atalho Cora e atalhos de alimentação, NutriScan, Meu Progresso e Biblioteca. O layout usa os tokens existentes, com adaptação desktop. A navegação global não foi substituída.
- O atalho Cora abre a instância já existente de CoraChat. Contextualização da IA é etapa 7.3; nenhum relato novo é enviado. Planejamento e check-in de sintomas existentes continuam acessíveis; corrigida a indicação de salvamento desse check-in quando o armazenamento falha. Sem formulários novos. Mantido o acesso ao plano de continuidade. Não inventamos tempo de leitura ou contagem de descobertas.
- Os 12 HTMLs, seus JS/CSS, ativos, backend, preços e fluxo comercial continuam idênticos. A versão PWA foi incrementada.

## Evidências desta execução
- `evidencias/etapa7-1/catalogo.txt`: projeção extraída e comparada com as 84 declarações originais.
- `regressao.txt`: 17 conjuntos auxiliares executados e aprovados, incluindo daily-home.mjs (84 combinações de prévia, 12 URLs, recomendações 1/3, espera, retomada, ordem inválida, histórico incompleto, 84 conclusões e isolamento).
- `sintaxe.txt`: sete módulos JS/JSX modificados ou acrescentados analisados com TypeScript transpileModule sem diagnóstico sintático. Não equivale a build React.
- `browser-3.txt` e `browser-12.txt`: regressões com HTMLs reais em Chromium isolado, armazenamento e navegação simulados. As demais semanas foram verificadas por hashes e testes auxiliares, não tiveram nova execução Chromium nesta subetapa.
- `install.txt` e `build.txt`: instalação offline bloqueada por ENOTCACHED (eslint); não houve build nem renderização do React completo. Novo teste Jest de interação foi escrito mas não executado. Não há screenshot homologado da nova home.

## Aceite obrigatório no ambiente integrado
1. Build com `npm ci --include=dev` e `npm run build`; executar `npm run check:daily-preview`, `node tests/daily-home.mjs` e suíte Jest.
2. Entrar como assinante de teste, clicar em Continuar minha jornada, verificar modo diário nas 12 semanas. Na semana 1, recomendar sódio e retornar ao início: a mesma atividade deve aparecer. Repetir com respiração/movimento da semana 3. Concluir, voltar, verificar total e espera; simular retomada e mudança de dia.
3. Validar visualmente no celular e desktop (modo claro e escuro): cabeçalho ameixa, cartões, progresso, Cora, atalhos, planejamento e sintomas. Comparar com a proposta aprovada sem redesenhar. Testar foco de teclado e navegação real.
4. Confirmar que Cora abre a conversa existente, não duplica componente nem solicita contexto novo. Validar links, ausência de duplicação de registros, separação por conta e continuidade com 84 ações concluídas. A sincronização real, dados legados conflitantes e demais transições precisam de auditoria.
5. Não remover funções consolidadas nem substituir textos científicos. Segurança, privacidade, pagamentos, conteúdos premium e integrações continuam pendentes antes do lançamento.

Próxima etapa 7.2: auditoria de navegação, desbloqueio e transições, incluindo rotas antigas com foco e continuidade entre fases. Não antecipar outras subetapas.

## Preservação SHA-256
1143 arquivos anteriores idênticos, 13 alterados, nenhum removido. Os 12 HTMLs semanais são idênticos. Consulte o manifesto em evidencias/etapa7-1/preservacao.txt.
