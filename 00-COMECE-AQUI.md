# ReprogrAme-se — entrega mestre para homologação
**13/12/2026 | base canônica 7.10, release 2026.12.13.31-movimento**

Este pacote reúne integralmente o último código-fonte, acervo, testes e evidências da Etapa 7.10. Todos os arquivos da base continuam presentes. Esta revisão corrige referências do manifesto PWA, ícones e atalhos para receitas e planejamento, preservando os conteúdos e layouts. Consulte `controle-entrega/ATUALIZACAO-PWA.md`. A release 28 acrescenta a mentoria guiada local da Cora, mantendo a IA sob escolha explícita; leia `controle-entrega/CORA-MENTORIA.md`. A release 29 refina somente a Cora (cartão contextual autorizado, pausa, interface responsiva e acessibilidade); leia `controle-entrega/CORA-EXPERIENCIA.md`. A entrega não constitui homologação clínica, jurídica, comercial ou em produção.

## Ordem de trabalho
1. Descompacte em um projeto de staging restrito, sem sobrescrever o ambiente existente. Verifique `controle-entrega/INVENTARIO-SHA256.txt` com `sha256sum -c controle-entrega/INVENTARIO-SHA256.txt` a partir da raiz extraída (Linux).
2. Leia `PROMPT-EMERGENT-ENTREGA-MESTRE.txt`, `DEPLOY-EMERGENT.md`, `ETAPA-7-10.md` e `controle-entrega/MATRIZ-DE-ACEITE.md`. Em caso de divergência com instruções antigas, prevalecem a base 7.10 e estas instruções de homologação; os relatórios anteriores são históricos.
3. Importe `frontend/`, `backend/` e `deploy/` mantendo a estrutura. Instale as dependências a partir dos manifests e lockfile. Execute o pipeline integral e a proteção dos ativos conforme o manual. Nunca sirva a raiz, `frontend/public` ou `backend/data` em produção.
4. Corrija somente falhas demonstradas. Preserve layout, fluxos, conteúdo e regras de negócio; registre diff, evidências e testes. Mantenha o checkout e a publicação desativados até aprovação humana.

## Entregáveis internos
- `frontend/`: aplicação React, 12 semanas, recursos visuais, receitas, testes, lockfile, PWA.
- `backend/`: FastAPI, rotas de dados/autenticação/pagamentos/IA, nove ebooks e catálogos, testes, requisitos.
- `deploy/nginx.conf`: referência de proxy HTTPS de mesma origem.
- `etapa6-referencias/` e `evidencias/etapa7-9/`: capturas reais em Chromium isolado, não renderização integral de React.
- `evidencias/`: histórico de resultados, incluindo limites do ambiente.
- `controle-entrega/`: auditoria atual, hashes, matriz de aceite e prompt de importação na raiz.

## Situação de liberação
Código-fonte consolidado e íntegro; build integral e homologação real pendentes. Nove ebooks constam como `draft_review_required`. As integrações comerciais, revisão clínica, LGPD, PWA, sincronização e segurança de produção são bloqueadores. Não publicar nem cobrar antes de aprovação.


**Release 30:** leia `controle-entrega/INTELIGENCIA-NUTRICIONAL-V30.md` e aplique os critérios de aceite adicionais. Sem ampliar escopo ou alterar a interface aprovada.


**Release 31:** Meu Movimento opcional no Meu Progresso, com atalhos home/Semana 7, registros locais por conta e Cora opt-in sem IA. Leia `controle-entrega/MEU-MOVIMENTO-V31.md`. Desativação independente: `REACT_APP_MOVEMENT_ENABLED=false` e novo build; não condiciona o lançamento.
