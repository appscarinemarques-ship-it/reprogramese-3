# ReprogrAme-se v31 — staging de homologação

Código oficial: pacote ReprogrameSe_Atualizado_31.zip importado sem mudanças em /app (frontend CRA/craco em JS, backend FastAPI). NÃO redesenhar nem reconstruir; consultar /app/DEPLOY-EMERGENT.md e /app/controle-entrega/MATRIZ-DE-ACEITE.md.

## Execução no pod
- Frontend: `cd frontend && npm ci && npm run build` (o postbuild move os 37 ativos semanais para backend/data/private_weekly). A porta 3000 roda `yarn dev` = `node scripts/staging-gateway.mjs`, que serve frontend/build. Depois de mudar o código do frontend, é preciso **refazer o build** (não há HMR).
- Backend: server.py na porta 8001; ENVIRONMENT=production, REQUIRE_PAID_ACCESS=true, ENABLE_CHECKOUT=false, COMMERCIAL_HOMOLOGATED=false.
- Acesso pago: a assinatura vem de `commercial_orders` (state=approved, paid_at). Contas novas sem pedido recebem 403.
- Auth: Bearer JWT no localStorage (`menopausa_token`); o cookie `__Host-rp_weekly` (10 min) libera os semanais.

## Relatório
/app/controle-entrega/homologacao-staging-v31/RELATORIO-HOMOLOGACAO-STAGING.md (A01–A13, diffs, screenshots).

## Códigos promocionais (secretos — nunca escrever o texto dos códigos em código/docs)
- Hashes SHA-256 em backend/.env: PROMO_FREE_CODE_SHA256 (acesso gratuito = pedido approved plano annual, 12 meses, cents 0, _id promo-free-<uid>) e PROMO_HALF_CODE_SHA256 (50% no checkout; pedido guarda cents/2 e promo='half').
- POST /api/commercial/redeem {code} (autenticado): uma vez por conta; 10 tentativas inválidas/hora por conta (coleção promo_attempts). Códigos ignoram espaços e maiúsculas/minúsculas.
- UI: campo "Tem um código?" no card de /pagamento (PagamentoPage.jsx).
- VOUCHER_CODES em backend/.env não é usado pelo código (deixado como estava).

## Offline / sincronização / Dia 1 / peso (15/12)
- Offline: sw.js guarda shell + arquivos em `rp-offline-<RELEASE>`; sem conexão, abre /, /fluxo-4d, /nutricao*, com faixa "Você está offline". releaseGate tem estado 'offline'. AuthContext reaproveita a sessão validada sem conexão.
- Sync: /api/sync/state (GET/PUT); chaves permitidas: nutriscan_history/today, receitas_favoritas, reprograme:planejamento-*, shopping_list_v7 da própria conta; por chave, a mais recente vence. utils/accountSync.js baixa no login e envia a cada 4s.
- Dia 1: data-first-step na página inicial até a 1ª microação.
- Peso: o registro mais recente do Meu Progresso atualiza perfil_saude.peso/imc (o do cadastro fica em peso_inicial); o resumo GLP-1 usa progresso/diário/perfil.

## Landing e Comunidade (dez/2026)
- Landing aprovada (ReprogrAme-se_Landing_PrePublicacao.html) em `/` para visitantes e em `/vendas`; Shadow DOM em pages/LandingPage.jsx + LandingMarkup.generated.js; imagens em public/branding/landing. Botão do plano habilita só se /api/commercial/plans.checkout_enabled.
- Comunidade WhatsApp: backend/routes/community.py (GET /api/community/status, POST /community/invite {accept_rules,accept_privacy} → url só p/ assinante ativa, POST /community/dismiss, GET/PUT /api/admin/community p/ e-mails em ADMIN_EMAILS). Coleções app_settings (_id community), community_members (aceite, convite aberto ≠ ingresso). Link: painel admin (DB) ou COMMUNITY_WHATSAPP_URL.
- Frontend components/Comunidade.jsx: boas-vindas (uma vez), link discreto na home, seção em Minha Conta (+admin), sugestão estática na Cora (sem IA).
