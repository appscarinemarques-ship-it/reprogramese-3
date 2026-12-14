# Etapa 5 — consolidação e pré-homologação
Base: ZIP Etapa 4. Versão 2026.12.13.5-homologacao. Entrega de código, não publicação nem homologação final.

## Alterações desta etapa
- Checkout desativado por padrão no servidor e no botão da página de pagamento. Ativação explícita com ENABLE_CHECKOUT=true; em produção exige também COMMERCIAL_HOMOLOGATED=true (declaração operacional, não prova de homologação).
- Validação de configuração no startup: segredo JWT de pelo menos 32 caracteres, não local; acesso pago obrigatório e origens CORS HTTPS explícitas em produção; URL pública e credenciais comerciais presentes quando checkout habilitado. Não verifica entropia nem autenticidade das credenciais.
- Mensagens genéricas para erros internos de cadastro/login e inicialização React, sem renderizar stack trace ou HTML derivado da exceção. SMTP STARTTLS usa contexto com validação de certificados.
- Exemplos de variáveis sem credenciais; versão PWA sincronizada. Layout, conteúdos e preços preservados. Renovação manual mantida.

## Evidências desta execução
- pytest tests/test_deployment.py: 15/15 aprovados (funções de configuração, sem servidor/banco).
- Quatro scripts Node de regressão: todos aprovados (checkout navigation, jejum, Meu Momento, compras).
- AST Python: 45 arquivos sem erro de sintaxe. Parser TypeScript: 224 arquivos JS/JSX/MJS sem erro de sintaxe. Não equivalem a build.
- npm ci offline: falhou ENOTCACHED (eslint); não executados build React ou Jest integral. Ambiente não dispõe de motor, pymongo, emergentintegrations e outras dependências necessárias; backend integrado não executado. Nenhuma cobrança ou integração real testada. Logs em evidencias/etapa5.

## Critérios de aceite e bloqueios (todos obrigatórios antes de cobrar)
1. Build e testes integrados em projeto privado, com Node/npm compatíveis com lockfile; instalar dependências Python na fonte do Emergent, configurar Mongo isolado e índices. Testar cadastro concorrente, unicidade de e-mail/ID (índices ainda precisam revisão), reset de senha, revogação, autorização em todos os endpoints e isolamento de contas/navegadores.
2. Mercado Pago sandbox: verificar credenciais, autenticar webhooks conforme documentação vigente, idempotência, eventos fora de ordem, valor/moeda/recebedor, repetição de checkout, estorno e chargeback, renovação manual, vencimento e acesso. Fundadoras: contabilizar até 200 compras aprovadas com reserva temporária, reconciliação de pagamentos tardios e concorrência; código atual reserva vagas sem prazo e não resolve compras duplicadas. Não ligar checkout público até corrigir.
3. Proteger as 12 páginas HTML semanais e demais conteúdos premium, inclusive APIs de receitas atualmente públicas, ativos, acessos diretos e cache. Não basta esconder link. Implementar entrega autenticada compatível com iframe/navegação e tokens de sessão sem expor credenciais na URL. Verificar migração Beta mediante decisão da proprietária.
4. Privacidade: inventário de dados e consentimentos, política real, termos, exclusão integral incluindo IndexedDB e dados em serviços externos, retenção/backups, acesso a dados de saúde. Validar com responsável jurídico e profissional de saúde. Revisar limites e mensagens de Cora, GLP-1, NutriScan e metas. Não prometer diagnóstico ou garantia de resultados.
5. Testar jornada completa em desktop e celulares: vendas, cadastro, pagamento, configuração, semana 1–12, alimentação guiada/livre, Cora, NutriScan, GLP-1, lista, biblioteca, progresso, continuidade, erro/offline, PWA e atualização. Verificar foco, teclado, contraste, responsividade e textos. Usar dados sintéticos.
6. Implantar só após aprovação explícita: domínio HTTPS, proxy /api, backups/restauração, observabilidade sem dados sensíveis, limitação de requisições, rollback. Habilitar checkout somente após todos os bloqueios encerrados e aprovação da proprietária. Não marcar COMMERCIAL_HOMOLOGATED=true automaticamente.

## Decisões e limites
Checkout fechado por padrão é uma proteção operacional nova; renovação manual e preços seguem decisão anterior provisória. Nenhuma funcionalidade fora do escopo. Não foi feita migração nem alteração de produção. Histórico em ETAPA-3.md, ETAPA-4.md e evidencias. A versão final do código local ainda exige correções e homologação externa: não é uma versão pronta para comercialização.
