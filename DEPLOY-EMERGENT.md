# ReprogrAme-se — implantação e homologação controladas (7.10)

**Pacote candidato à homologação, não aprovado para publicação.** Não ativar cobranças, push ou WhatsApp; não substituir interfaces, conteúdos ou regras consolidadas. Manter a versão anterior e o banco de dados intactos. Trabalhar primeiro em ambiente de staging, com dados fictícios, backups e acesso restrito.

## 1. Ordem de implantação obrigatória

1. Descompactar o ZIP integral mantendo `frontend/` e `backend/` no mesmo nível. Nunca servir a raiz do repositório, `frontend/public`, `backend/data`, evidências ou relatórios como arquivos públicos. O conteúdo original de desenvolvimento permanece em `frontend/public` para permitir manutenção e os testes existentes.
2. Instalar dependências do frontend com `npm ci` a partir do lockfile existente. Não alterar a árvore de dependências sem justificar e repetir os testes. Configurar `REACT_APP_BACKEND_URL` vazio (proxy de mesma origem), `REACT_APP_PRIVACY_POLICY_URL` com a URL real aprovada da política de privacidade. Executar `npm run build`. A fase `postbuild` valida a identidade de 37 arquivos semanais (12 HTML, 13 JS e 12 CSS), copia-os para `backend/data/private_weekly` e remove as cópias do `frontend/build`. Não usar `craco build` isoladamente. A compilação precisa terminar com sucesso antes do backend de produção. Publicar somente o diretório `frontend/build`, após verificar que os 37 arquivos não estão nele. Em contêineres separados, copiar `backend/data/private_weekly` para a imagem/volume privado do backend.
3. Instalar `backend/requirements.txt`, incluindo a fonte autenticada do Emergent para `emergentintegrations`. Provisionar `MONGO_URL`, `DB_NAME`, `JWT_SECRET` aleatório persistente (no mínimo 32 caracteres), `ENVIRONMENT=production`, `REQUIRE_PAID_ACCESS=true`, `PUBLIC_APP_URL` HTTPS, origens CORS explícitas e segredos no cofre. Preservar `ENABLE_CHECKOUT=false` e `COMMERCIAL_HOMOLOGATED=false`. Não adicionar segredos no frontend, ZIP, URL ou logs. As credenciais opcionais de SMTP, IA e pagamento serão provisionadas em staging somente para homologação correspondente. A ausência dos ativos privados interrompe o startup de produção.
4. Executar no diretório backend `python -m uvicorn server:app --host 0.0.0.0 --port 8001 --no-access-log`. Manter o backend em rede interna. Configurar o domínio HTTPS de mesma origem, com TLS no ingress; servir o build React e encaminhar `/api/` ao backend. Para os 37 caminhos `/semana-N-*.html/js/css`, encaminhar internamente a `/api/content/weekly/{filename}` preservando cookie e parâmetros da URL, sem redirecionamento externo. Usar `deploy/nginx.conf` como referência de configuração, adaptando root e upstream; incluir tipos MIME no contexto `http` e usar domínio real. Proibir fallback estático para ativos privados. Não registrar URLs com ingressos de áudio em logs de acesso, proxy, observabilidade ou CDN. Desativar cache compartilhado das rotas privadas. Não usar configuração de teste em produção.
5. Verificar `/health`, `/ready`, políticas de cache, redirecionamentos, configuração TLS, cookies e versão `2026.12.13.31-movimento`. Os arquivos privados só são entregues mediante cookie HTTPS HttpOnly SameSite=Strict com prazo máximo de 10 minutos, emitido após autenticação Bearer e assinatura ativa. O servidor revalida a sessão e o direito de acesso em cada entrega. O modo de desenvolvimento CRA não é um ambiente seguro para assinantes.

## 2. Homologação obrigatória antes da publicação

| Área | Critério de aceite (staging) |
|---|---|
| Build | `npm ci`, `npm run build`, React tests e APIs reais executam; artefatos privados fora do webroot; sem segredos ou dependências não justificadas. |
| Segurança | Contas A e B, usuário não autenticado, assinatura expirada/revogada, logout e alteração de senha: negar ativos exclusivos e dados indevidos; testar URLs diretas, variações codificadas, CDN, cache e PWA, downloads, áudio/Range, mudança de conta, múltiplas abas. Testar todas as rotas de dados, inclusive as legadas; limitação de tentativas de login e abuso da API/IA no gateway; varredura de dependências e revisão de autorização no servidor. |
| Jornada | 84 dias nas 12 semanas; questionários 1 e 3; consulta sem gravação, fases, fechamento, manutenção, retomada e lembretes; preservar dados existentes; verificar divergência de revisão após conclusão fora de ordem. |
| Sincronização | MongoDB real, isolamento A/B, dois aparelhos, concorrência, perda de conexão, troca de conta, migração de dados, recuperação de backup. Não prometer sincronização de diários/medidas locais antes de provar persistência e reconciliação. |
| Visual | Comparar com capturas em `etapa6-referencias/` e `evidencias/etapa7-9/`; React em mobile/tablet/desktop, Safari/Android, tema claro/escuro/sistema, zoom, teclado, leitor de tela, impressão; medir carregamento real. |
| Cora/NutriScan/GLP-1 | Provedores reais em staging, dados fictícios, consentimento, opt-out, erros e limites; revisão clínica independente de respostas e conteúdo. Não usar IA como diagnóstico ou prescrição. |
| Comercial | Preservar Fundadora R$97/ano (200 vagas), Anual R$147/ano, Mensal R$27; renovação manual. Validar Mercado Pago em sandbox: aprovação, recusa, reembolso, chargeback, repetição de webhook, vagas, concorrência, idempotência, autenticação do webhook e correspondência de pagamento. Não ativar cobrança real sem aprovação expressa. |
| Privacidade | Política e termos aprovados e publicados, controlador e canal de atendimento, mapa de dados (inclusive armazenamento local, fornecedores de IA, logs e backups), bases legais e consentimentos, retenção, exportação/correção/exclusão, revogação de consentimento, testes de atendimento a solicitações, avaliação de riscos e incidentes. Não afirmar conformidade LGPD automaticamente. |
| Infraestrutura | TLS, firewall, rate limits, observabilidade sem dados sensíveis, backup e restauração, gestão de segredos, SMTP e e-mail de recuperação real, domínio, atualização PWA, rollback, teste de carga. Push/WhatsApp continuam desativados. |

## 3. Limites e decisões

- Receitas públicas e as prévias editoriais de 84 atividades já incluídas no bundle React permanecem disponíveis de acordo com a arquitetura anterior. A proteção nova cobre os HTML/JS/CSS integrais da jornada e reforça os ingressos de áudio; não é DRM e não impede captura ou cópia feita por assinante autorizada. A política de biblioteca completa para assinantes ativos permanece inalterada.
- JWT de sessão ainda é armazenado no navegador pela arquitetura anterior; o novo cookie protege a entrega dos arquivos semanais, não transforma todo o sistema de autenticação em cookies. Registros locais não são criptografados pela aplicação. A revisão de XSS, CSP, migração de armazenamento e gestão de retenção é requisito de homologação.
- A alteração de senha passa a invalidar sessões anteriores, inclusive cookies e ingressos de áudio; a assinante pode precisar entrar novamente. Ingressos de áudio antigos devem ser reemitidos. Uma transmissão já iniciada não é interrompida retroativamente; novos pedidos de Range são revalidados.
- O build integral não rodou neste ambiente por falta de acorn/CRACO e dependências; a separação dos ativos foi verificada em build simulado e o Nginx teve sintaxe verificada com upstream fictício. A configuração de rede e o funcionamento real dos cookies exigem staging. Não houve MongoDB real, pagamento, IA real, envio externo ou publicação.

## 4. Testes reproduzíveis

`cd frontend && npm run check:daily-preview && npm run build && CI=true npm test -- --watchAll=false`.

Os 24 arquivos `frontend/tests/*.mjs` são testes auxiliares; executar individualmente com Node 22 `node --experimental-default-type=module tests/NOME.mjs`. Repetir `frontend/tests/*-browser.py` no ambiente Playwright/Chromium, e o teste integrado React real com dois usuários. No backend executar `python tests/test_private_content_unit.py`, `python tests/test_cora_context_unit.py`, `python tests/test_journey_transitions_unit.py`, `python tests/test_notifications_preferences_unit.py` e `python -m pytest tests/test_deployment.py` a partir da pasta backend, além dos testes de integração existentes configurados para staging. Não executar helpers de criação de usuários em produção.

Registrar comando, ambiente, resultado, screenshots e falhas. Se qualquer critério crítico falhar, não publicar; corrigir pontualmente e repetir regressão. Enviar relatório de homologação para aprovação humana, não mudar layouts ou fluxo por conta própria. O arquivo `PROMPT-EMERGENT-HOMOLOGACAO.txt` é a instrução de trabalho.

## Release 28 — Cora híbrida
A mentoria local não exige chave LLM. Leia `controle-entrega/CORA-MENTORIA.md`; confirme zero chamadas de geração no modo guiado e limites de custo no modo IA. A ausência de CRACO impedeu o build local; execute-o em staging antes de qualquer liberação.

## Release 29 — experiência Cora
Preservar `controle-entrega/CORA-EXPERIENCIA.md`. Homologar o cartão no início, opt-ins independentes, pausa de sete dias e retomada, isolamento das contas, diálogo nativo com foco e Escape, modo escuro, teclado móvel e rotas existentes. O teste isolado do CSS não substitui execução React. Confirmar zero chamadas generativas na mentoria e não duplicar avisos.


**Release 30:** leia `controle-entrega/INTELIGENCIA-NUTRICIONAL-V30.md` e aplique os critérios de aceite adicionais. Sem ampliar escopo ou alterar a interface aprovada.


**Release 31:** Meu Movimento opcional no Meu Progresso, com atalhos home/Semana 7, registros locais por conta e Cora opt-in sem IA. Leia `controle-entrega/MEU-MOVIMENTO-V31.md`. Desativação independente: `REACT_APP_MOVEMENT_ENABLED=false` e novo build; não condiciona o lançamento.
