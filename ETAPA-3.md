# Etapa 3 — estrutura comercial (pré-homologação)

Base: ZIP da etapa 2. Alterações focadas no comércio, sem edição dos conteúdos das 12 semanas nem das imagens. A documentação anterior e evidências da etapa 2 são históricas, não certificam esta versão.

## Implementado
- Catálogo canônico no backend: Fundadora R$ 97/12 meses, Anual R$ 147/12 meses, Mensal R$ 27/1 mês. Pagamento antecipado, renovação manual (não há cobrança recorrente automática). O preço fundador vale para a compra inicial; não foi presumido direito vitalício ao desconto.
- Checkout Pro cria preferência autenticada com referência de pedido e valor no servidor. Retorno do navegador não concede acesso. A confirmação consulta API do provedor e verifica identificador, referência, titularidade quando consulta autenticada, moeda, valor e recebedor. Pedidos aprovados são contabilizados uma vez; estornos/cancelamentos recebidos são tratados. Status e validade calculados no servidor.
- Limite fundador: até 200 contas reservam vagas ao iniciar checkout; não é ainda uma contagem exata das primeiras 200 compradoras pagantes. Reserva abandonada não expira automaticamente. Homologar política de expiração, múltiplas tentativas e concorrência antes de publicar a oferta.
- Controle de acesso por assinatura nos endpoints autenticados e entrada do app. Rotas públicas legadas e conteúdo HTML estático ainda precisam de revisão de proteção comercial. `REQUIRE_PAID_ACCESS=false` exclusivamente para testes/ambiente legado; padrão exige assinatura. Contas beta existentes não recebem acesso automaticamente.
- Recuperação de senha: token aleatório, hash persistido, validade 30 min, consumo único, intervalo de solicitação por conta, envio SMTP e revogação de sessões anteriores à troca. Necessita teste real de entrega e limitação adicional por IP.
- Telas comerciais, conta e recuperação revisadas; layout geral preservado. O fluxo não foi testado visualmente.

## Configuração no Emergent (segredos apenas no servidor)
`MONGO_URL`, `DB_NAME`, `JWT_SECRET`, `ENVIRONMENT=production`, `CORS_ORIGINS`, `PUBLIC_APP_URL=https://dominio`, `MP_ACCESS_TOKEN`, `MP_COLLECTOR_ID`, `SMTP_HOST`, `SMTP_PORT=587`, `SMTP_FROM`, `SMTP_USER`, `SMTP_PASSWORD`, `REQUIRE_PAID_ACCESS=true`. Frontend: `REACT_APP_BACKEND_URL` quando API em origem distinta. Configurar domínio e HTTPS. Se origem pública e API forem diferentes, encaminhar /api no domínio público para o backend, inclusive webhook. Não usar a URL fixa de checkout antiga.

## Bloqueios de lançamento / testes obrigatórios
1. Instalar dependências, rodar build React, Jest e testes completos do backend contra MongoDB de teste. Testes de jornada com acesso pago desativado explicitamente ou fixtures de pagamentos aprovados.
2. Validar Checkout Pro em sandbox: criação de preferência, aprovação, pendência, recusa, estorno, reembolso parcial (ainda não tratado), pagamento repetido, concorrência e titularidade. Webhook usa consulta autenticada ao provedor como fonte de verdade; validação da assinatura HMAC, proteção contra abuso e reconciliação periódica ainda pendentes. Não publicar antes disso. Revisar pedidos pendentes e pagamentos duplicados (não há reembolso automático).
3. Testar oferta fundadora com 201 contas, política de abandono e simultaneidade; corrigir para contar as primeiras 200 compras aprovadas caso seja a regra definitiva. Revisar renovação automática se desejada, pois a implementação atual é manual. Definir migração das contas existentes.
4. Validar e-mail, token expirado/reutilizado, revogação de sessão, limitação de tentativas e fluxos mobile. Homologar links de termos/privacidade e condições de compra.
5. Auditar todo conteúdo premium estático/público, autorização e expiração durante sessão. Notificações WhatsApp não habilitadas pelo novo status; revisar integração legada Hotmart se for mantida.

## Evidências desta execução
`evidencias/etapa3`: sintaxe Python/JS, três regressões auxiliares JS, cinco verificações isoladas de preço/calendário. Pytest bloqueado por falta de pymongo no ambiente. npm ci offline não concluiu (ver log). Sem build, testes integrados ou homologação real. Esta entrega é código candidato, não produção.
