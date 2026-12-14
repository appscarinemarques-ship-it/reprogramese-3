# ReprogrAme-se v31 — staging de homologação

Código oficial: pacote ReprogrameSe_Atualizado_31.zip importado sem mudanças em /app (frontend CRA/craco em JS, backend FastAPI). NÃO redesenhar nem reconstruir; consultar /app/DEPLOY-EMERGENT.md e /app/controle-entrega/MATRIZ-DE-ACEITE.md.

## Execução no pod
- Frontend: `cd frontend && npm ci && npm run build` (o postbuild move os 37 ativos semanais para backend/data/private_weekly). A porta 3000 roda `yarn dev` = `node scripts/staging-gateway.mjs`, que serve frontend/build. Depois de mudar o código do frontend, é preciso **refazer o build** (não há HMR).
- Backend: server.py na porta 8001; ENVIRONMENT=production, REQUIRE_PAID_ACCESS=true, ENABLE_CHECKOUT=false, COMMERCIAL_HOMOLOGATED=false.
- Acesso pago: a assinatura vem de `commercial_orders` (state=approved, paid_at). Contas novas sem pedido recebem 403.
- Auth: Bearer JWT no localStorage (`menopausa_token`); o cookie `__Host-rp_weekly` (10 min) libera os semanais.

## Relatório
/app/controle-entrega/homologacao-staging-v31/RELATORIO-HOMOLOGACAO-STAGING.md (A01–A13, diffs, screenshots).
