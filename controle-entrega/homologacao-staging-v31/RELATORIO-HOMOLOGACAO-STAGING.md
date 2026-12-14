# Relatório de homologação em staging — ReprogrAme-se v31 (2026.12.13.31-movimento)

**Data:** 14/12/2026 (UTC) · **Status: NÃO aprovado para publicação.** Este relatório vai para aprovação humana.
**URL de staging:** https://reprogramese--2tfguh60.preview.emergentagent.com (senha de staging desativada a pedido em 14/12; acesso protegido apenas pelo login do app)

## Ambiente
- Pacote: `ReprogrameSe_Atualizado_31.zip`. Teste do ZIP: sem erros. `sha256sum -c INVENTARIO-SHA256.txt`: 1318/1318 OK.
- Frontend: Node 24.19, npm 11.17, `npm ci` pelo lockfile (sem mudar a árvore de dependências). `npm run build`: prebuild (84 prévias) → craco build → postbuild com **PASS: 37 arquivos exclusivos transferidos** para `backend/data/private_weekly`. O build não contém nenhum dos 37 arquivos (0 em `frontend/build`).
- Backend: Python 3.11, `requirements.txt` instalado no venv (fonte Emergent para emergentintegrations). uvicorn na porta 8001 (supervisor da plataforma, com `--reload` e log de acesso ativo — ver pendências). MongoDB local, banco `reprogramese_staging`.
- `.env` do backend: `ENVIRONMENT=production`, `REQUIRE_PAID_ACCESS=true`, **`ENABLE_CHECKOUT=false`, `COMMERCIAL_HOMOLOGATED=false`**, JWT_SECRET aleatório (64 caracteres), CORS e PUBLIC_APP_URL = origem HTTPS de staging. SMTP, LLM, Mercado Pago, VAPID, ElevenLabs e Hotmart **não configurados** (não houve IA real, pagamento, push, WhatsApp nem envio de e-mail).
- Gateway de mesma origem para staging: `frontend/scripts/staging-gateway.mjs` (reproduz `deploy/nginx.conf`): serve só `frontend/build`, reescreve `/semana-N-*.html|js|css` → `/api/content/weekly/…` com cookie, 404 para `.pdf/.mp3`/dotfiles, fallback SPA e senha de staging. TLS termina no ingress da plataforma. O ingress envia `/api/*` direto ao backend, então a API **não passa pela senha de staging**; ela é protegida pela autenticação do próprio app.
- Backups: código original intacto em `/root/pacote-v31-original`, template anterior em `/root/backup-20261214010221`, Mongo em `/root/backup-mongo-staging-202612140121` (restauração testada: 16/16 usuários).
- Dados fictícios: 4 contas `stg.teste.*@example.com` (A ativa anual, B ativa mensal, expirada, sem plano) e pedidos `FICTICIO-STAGING` inseridos direto no banco (`backend/staging_seed.py`, que só roda em banco `*_staging`).

## Arquivos modificados (diff em `DIFF-CORRECOES.patch`)
| Arquivo | Mudança | Por quê |
|---|---|---|
| `frontend/src/components/DashboardResumoHoje.jsx` | Saudação: 0h–4h59 passa a mostrar “Boa noite” | Falha comprovada: às 01h UTC a introdução dizia “Boa noite” e a página inicial dizia “Bom dia”. Agora segue a mesma regra de `TelaIntroducao.jsx`. |
| `frontend/craco.config.js` | `moduleNameMapper` para os subcaminhos de `@radix-ui/utils` | O Jest 27 (CRA 5) ignora o campo `exports`, então 3 suítes React nem iniciavam. Só afeta os testes, não o app. |
| `frontend/package.json` | Removido `packageManager`; adicionado script `dev` (gateway de staging) | A plataforma inicia com `yarn dev`, e o Yarn 1.22 abortava por causa do campo `packageManager`. O `npm ci` e o build não mudam. |
| `frontend/.gitignore` | Ignora `.env.staging-gateway` | Evita versionar a senha de staging. |
| Novos: `frontend/scripts/staging-gateway.mjs`, `backend/staging_seed.py`, `.env` (front/back), `frontend/.env.staging-gateway` | Infraestrutura de staging | Nada disso é usado em produção. |

## Testes executados
- Build completo: OK, refeito depois da correção (`build.log`). 4 avisos ESLint, sem erros.
- React (`craco test`): 17 suítes / 64 testes. Na primeira execução 3 suítes não iniciaram (radix/Jest); depois da correção, as 3 passaram (10/10).
- 29 testes auxiliares `tests/*.mjs` (Node 24, `--experimental-default-type=module`): 29/29 com saída 0.
- Backend, testes unitários do manual: private_content, cora_context, journey_transitions, notifications_preferences = OK; `test_deployment.py` = 15/15.
- Backend, integração (pytest sobre `tests/`):
  - Contra o staging com cobrança exigida: 39 passaram, 19 falharam. Todas as 19 recebem 403 “Assinatura ativa necessária”, porque o teste cria contas novas sem pagamento.
  - Contra uma instância isolada com `REQUIRE_PAID_ACCESS=false` e banco descartável: **58 passaram, 6 ignorados (skip)**.
  - Conclusão: as 19 falhas vêm do bloqueio por assinatura, que é o comportamento esperado, e não de defeito.
- **Não executados:** `frontend/tests/*-browser.py` (o substituto foram os passes Playwright reais abaixo), testes em Safari/Android, carga e leitor de tela.

## Resultado por critério
| ID | Situação | Evidência / observação |
|---|---|---|
| A01 Importação e build | **Aprovado no staging (técnico)** | `npm ci` e build com postbuild 37/37; nenhum ativo exclusivo no webroot; `/health` 200, `/api/ready` 200 (Mongo ok), `release.json` = `2026.12.13.31-movimento`. Pendência: o log de acesso do uvicorn está ativo (o supervisor da plataforma não usa `--no-access-log`). |
| A02 Visual | **Parcial — com divergências** | React real em 320, 390, 768 e 1280 px, claro e escuro (screenshots 05, 30–34). Paleta ameixa/sálvia, logomarca e navegação preservadas. Divergências (não corrigidas, por exigirem aprovação visual): (1) uma regra inline `.j12 h1,.j12 h2,.j12 h3{font-family:Georgia…}` em `Jornada12Semanas.jsx:102` sobrepõe a Fraunces nos títulos da página inicial; no Linux sem Georgia, eles aparecem em Times; (2) em 768 px a barra lateral fixa espreme os cartões da página inicial; (3) NutriScan em 320 px quebra “NutriSc/an” e “Pe/rfil”; (4) a tela de assinatura expirada aparece sem estilo (links colados). Não comparei pixel a pixel com as 13 referências semanais. |
| A03 Entrada e conta | **Parcial** | Cadastro, login, senha errada (401), `/auth/me` sem token (401), configuração inicial pela interface, sessão inválida → `/login`, acesso expirado → “Escolha seu plano”, conta A não vê dados da B (403 no acesso cruzado). Não testados: recuperação de senha por SMTP (sem SMTP), troca de senha e revogação ponta a ponta. |
| A04 Jornada | **Parcial** | Semana 1, dia 1 abre a partir da página inicial (questionário 1 renderizado); contador 0/84 e quatro fases exibidos; os testes `semana1..12-progress`, `journey-transitions` e `return-visit` passaram. Não testei manualmente as 84 experiências, a edição, a falha de salvamento nem o retorno após ausência. |
| A05 Alimentação | **Parcial** | Alimentação (filtros, receitas), Meu planejamento e lista de compras renderizam; `shopping-regression` passou. Não testei favoritos e ficha pela interface, nem a semana 10–12 (modo livre). |
| A06 Ferramentas | **Parcial** | Cora: a mentoria guiada abriu com **0 chamadas à API** (rede monitorada) e o consentimento de personalização vem desmarcado; IA só pela aba “Conversar com IA” (sem chave, não testada). NutriScan, Meu Progresso (com Meu Movimento), Biblioteca, GLP-1/Scan Seguro e Meu Momento renderizam. Não testados: NutriScan com foto/IA real, download de ebook pela interface e erros de provedor. |
| A07 Continuidade | **Não testado** no React; só os testes `continuity-status` e `semana12-progress` passaram. |
| A08 Segurança | **Parcial** | Testes diretos pela URL pública: arquivo semanal sem cookie → 401; com cookie da conta ativa → 200 (`no-store`); conta expirada → emissão do cookie negada com 403; travessia `..%2F` → 404; `.pdf`/dotfile → 404; acesso cruzado A→B → 403. O service worker não guarda os semanais (rede, `no-store`). `npm audit --omit=dev`: 67 alertas (1 crítico, 16 altos), **não corrigidos** porque mudariam a árvore de dependências. Não testados: XSS/CSP, limite de tentativas, Range de áudio, múltiplas abas e dois aparelhos. |
| A09 Comercial | **Não testado** (proibido ativar). Os preços em `/api/commercial/plans` conferem: Fundadora R$97 (12 meses), Anual R$147, Mensal R$27, `checkout_enabled:false`. Mercado Pago sandbox não foi configurado. |
| A10 Admin/privacidade | **Não testado**. `REACT_APP_PRIVACY_POLICY_URL` está vazio (não há URL aprovada). |
| A11 PWA | **Parcial** | manifest/sw/offline/ícones respondem 200 com o MIME correto; todos os ícones e atalhos do manifest existem; os atalhos Receitas/Planejador e o legado `/nutricao` levam a `/nutricao-livre/1?view=…` (tela “Nutrição Estratégica” com Guiada e Livre); com sessão inválida, o atalho leva a `/login`; `pwa-shortcuts.mjs` passou. Observação: o ingress do preview força `no-store` em tudo, então a política de cache real só pode ser validada no domínio final. Não testei instalação, atualização nem modo offline em aparelho. |
| A12 Editorial/clínica | **Pendente** — 9 ebooks em `draft_review_required`; precisa de revisão humana. |
| A13 Liberação | **Não aprovado** — backup e restauração do Mongo testados; rollback de código disponível (pacote original e backup). Faltam piloto, domínio final e autorização humana. |

## Pendências indispensáveis para publicar
1. Aprovar ou recusar as 4 divergências visuais do A02 (a correção da fonte é de 1 linha; não aplicada sem autorização).
2. Credenciais no cofre: SMTP (recuperação de senha), Mercado Pago **sandbox**, chave de IA, se o modo IA for homologado (escolher um modelo econômico; o padrão é gpt-4o).
3. URL da política de privacidade e dos termos, mais o processo LGPD (A10).
4. Revisão editorial e clínica dos 9 ebooks e dos alertas GLP-1 (A12).
5. Produção: domínio próprio com gateway conforme `deploy/nginx.conf`, uvicorn com `--no-access-log` e sem `--reload`, e tratamento dos alertas do `npm audit`.
6. Testes em Safari/Android, dois aparelhos, carga e leitor de tela.
