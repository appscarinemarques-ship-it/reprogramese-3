# Entrega consolidada para staging — não publicar
Base: ReprogrAme-se_DEV.zip. Aplicar apenas os caminhos do MANIFESTO-PATCH.json, verificando SHA-256 anterior e posterior. Se houver divergência, parar e informar; não sobrescrever mudanças novas. Fazer snapshot do código e backup do banco antes da integração. Não aplicar os pacotes parciais separadamente.

## Escopo e limites
Preserva a base Emergent e acumula as etapas 01–06G. Acrescenta consulta financeira paginada somente leitura, validação obrigatória de MP_WEBHOOK_SECRET quando checkout habilitado, configuração de hashes promocionais e correção de teste de recuperação. Não libera vagas automaticamente: pedidos expirados ou ambíguos exigem revisão financeira. Não altera o acervo, não migra MongoDB, não modifica preços. A sincronização integral, armazenamento externo do acervo e recuperação automática de reservas continuam pendentes. Não é versão homologada para produção.

## Execução mínima na Emergent
1. Conferir hashes e aplicar patch em staging; preservar todos os arquivos externos listados no manifesto DEV original. Não substituir o projeto pelo DEV reduzido.
2. Manter ENABLE_CHECKOUT=false e COMMERCIAL_HOMOLOGATED=false até homologação. Configurar MP_WEBHOOK_SECRET, MP_ACCESS_TOKEN, MP_COLLECTOR_ID, PROMO_FREE_CODE_SHA256 e PROMO_HALF_CODE_SHA256 no cofre, sem exibir valores. Verificar configuração Mongo, JWT, SMTP, CORS e URL pública.
3. Executar build React e testes backend com dependências existentes; executar rotinas mjs e testes comerciais do pacote. Validar 84 ações, acesso semanal, Cora e capítulos reais, áudio offline e retomada, NutriScan, movimento, sincronização em dois dispositivos e isolamento de contas. Conferir arquivos externos por hash sem regenerar conteúdo.
4. Testar checkout sandbox, assinatura webhook, duplicidade, descontos, estornos, pagamento tardio, links expirados, vagas e travas. Consultar pedidos antigos em modo somente leitura com plan_with_provider(db, provider); não liberar vagas automaticamente. Validar parâmetros e paginação na API real. Não ativar cobrança se houver falha.
5. Reportar apenas PASS/FAIL, arquivos alterados e bloqueios. Não refatorar, não gerar mídia, não migrar banco, não publicar e não chamar IA paga para testes sem autorização. Se necessário, usar dados simulados. Somente após aprovação explícita publicar.

## Regressão local
31 rotinas Node aprovadas; 24 testes comerciais isolados aprovados (7 scripts); 16 testes de configuração aprovados; 5 testes backend adicionais aprovados, 1 ignorado e 5 subtestes aprovados. Sintaxe Python verificada. Teste comercial que importa pymongo bloqueado por dependência ausente. Sem build React, browser ou serviços reais neste ambiente. Logs anexos.
