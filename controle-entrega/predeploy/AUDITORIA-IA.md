# Auditoria de economia operacional — Cora e NutriScan
19/12/2026 — pacote cumulativo, segunda revisão pré-deploy.

## Achados e alterações
- Há duas rotas de inferência online identificadas: Cora e NutriScan. Ambas usam a integração Emergent e o modelo padrão gpt-4o, configurável por ambiente. Não alteramos modelo nem fornecedor sem validação de qualidade e tarifa. A ferramenta de transcrição é um script separado; não executar novamente.
- Limites preexistentes: Cora 40 tentativas/conta/mês e NutriScan 10, configuráveis. Reserva atômica em Mongo antes da chamada ao provedor; tentativas com falha também podem custar. A administração já exibe tentativas, não tokens faturados nem valores monetários. Não se trata de uma garantia de teto financeiro.
- Cora: orçamento de histórico original (16 itens e 11.500 caracteres, 2.400 por item) preservado para mensagens curtas, sensíveis ou referenciais. Para perguntas longas aparentemente autônomas, 8 itens e 6.500 caracteres. Heurística conservadora, não sumário gerado por IA. Preserva mensagem atual, regras de segurança, memória não vazia autorizada, fontes recuperadas e regras especializadas. Compactação JSON e remoção de campos vazios. Uma chamada para orientação complexa; sem chamada adicional para resumir, classificar ou recuperar livros.
- Perguntas exatas de duração/fases do 4R e atalhos explícitos podem ser respondidos localmente, sem reservar quota de IA. Não aplicar respostas prontas a reflexões pessoais.
- Telemetria opcional RP_AI_PAYLOAD_METRICS=true: logs de tamanho dos textos de entrada/saída e bytes da foto, sem texto, imagem, ID do usuário ou conteúdo de saúde. Desligada por padrão. Requer coleta de log INFO no ambiente; não cria chamadas de IA nem gravações adicionais no Mongo. Caracteres não são tokens; bytes de imagem não determinam preço da inferência visual.
- Corrigidos atalhos da Cora para Meu Ritmo, filtro de destinos, contexto de tela e convite discreto. A página de saúde é ocultada do contexto externo (page=home); nenhum dado nativo de saúde é enviado à IA.
- Três testes legados da interface reconciliados com Cora 2.2: diálogo unificado, opt-in, cancelamento, foco e estabilidade do convite. Preservadas as verificações comportamentais, isolamento e privacidade; asserções estáticas não equivalem a teste de navegador.

## Medição offline (sem chamadas reais)
100 mensagens do banco de cenários autorais, com histórico longo sintético: 1.927.760 -> 1.904.729 caracteres somados nas partes medidas (prompt fixo, mensagem, histórico, material editorial). Redução de 1,19%; todos os 100 tiveram compactação; nenhuma dessas mensagens justificou reduzir a janela de histórico pela regra conservadora. Não representa redução em reais ou tokens faturados. Caso sintético adicional, pedido longo e autônomo: histórico serializado 11.184 -> 6.088 caracteres (-45,57% somente no histórico, não no prompt inteiro). O teste preserva o histórico original para seguimentos curtos e sensíveis. Não é teste de qualidade das respostas reais.

## Evidências
- 34/34 scripts JavaScript executados em frontend/tests; zero falhas.
- 5/5 scripts Python focados: test_cora_budget_unit, test_cora_context_unit, test_cora_v2_unit, test_ai_usage_unit, test_nutriscan_ai_unit. Provedor/autenticação/coleção simulados onde aplicável.
- 288 arquivos frontend src/tests analisados pelo parser TypeScript sem diagnósticos sintáticos; 77 fontes Python verificadas por AST.
- Nenhuma chamada de IA paga, nenhuma instalação de dependência, nenhuma alteração da LP V5, nenhum deploy.

## Pendências e próximos passos
- Em staging, conferir modelo disponível, preço efetivo pelo fornecedor da chave e faturamento real; validar qualidade e continuidade da Cora com amostra autorizada antes de substituir modelo. Não executar os 100 cenários pagos indiscriminadamente. Confirmar limites de produto (40/10) antes de divulgá-los comercialmente; não aumentar ou reduzir sem decisão. Não confundir reserva de tentativas com cobrança. Exemplo aritmético com 500 assinantes usando toda a quota: 20.000 tentativas Cora + 5.000 NutriScan por mês (25.000), não previsão de consumo.
- Avaliar próximo: segurança/abuso, consultas Mongo e índices, fluxo completo de usuário, possíveis caminhos legados de NutriScan (componentes antigos que salvam após análise; rastrear se alcançáveis antes de corrigir), tamanho de fotos, custos efetivos de modelos e testes reais de memória/qualidade. Revisão de custos não autoriza reduzir qualidade ou uso clínico seguro.
- Build integral, banco real, navegador, checkout, aparelhos reais e revisão de políticas nativas continuam pendentes. Não usar o ambiente Emergent para instalar Capacitor durante deploy web.
