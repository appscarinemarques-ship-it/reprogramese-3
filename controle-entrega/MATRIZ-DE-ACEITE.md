# Matriz de aceite e congelamento de produto — staging

**Regra:** esta matriz complementa (não substitui) DEPLOY-EMERGENT.md. Todos os critérios começam como pendentes no ambiente real. Registrar para cada item: versão/commit, ambiente, data, conta fictícia, passos, resultado esperado/observado, evidência, responsável e aprovação. Sem evidência, não marcar aprovado.

| ID | Fluxo | Aceite obrigatório |
|---|---|---|
| A01 | Importação e build | Instalação pelo lockfile, npm run build com postbuild, backend iniciado, health/ready, sem segredos; demonstrar 37 ativos privados fora do webroot. |
| A02 | Visual | Comparar 13 referências semanais e 2 capturas de tema; revisar React real em 320, 768, 1280 px e aparelhos; preservar paleta ameixa/sálvia, Fraunces/Inter, logomarca, imagens, hierarquia e navegação. |
| A03 | Entrada e conta | Cadastro, login, configuração inicial, recuperação SMTP, logout, revogação, troca de senha, acesso expirado; não permitir acesso cruzado. |
| A04 | Jornada | 12 semanas, 7 experiências cada; fonte única, atividade elegível, personalização 1/3, consulta sem gravação, edição, falha de salvamento, quatro fases e retorno após ausência; não duplicar registros. |
| A05 | Alimentação | Guiada 1–9, livre 10–12, catálogo, filtros, ficha, favoritos, planejamento, lista de compras, retornos; testar guardas de acesso e imagens. |
| A06 | Ferramentas | Cora híbrida: mentoria local sem geração, consentimento revogável por conta, padrões verificáveis, IA somente por escolha explícita e envio, zero chamadas de geração no modo guiado (ver CORA-MENTORIA.md), NutriScan, GLP-1 e Scan Seguro, Meu Momento, Meu Progresso e Biblioteca; testar erros, privacidade, retorno, integrações reais com dados fictícios. |
| A07 | Continuidade | 84 dias, plano pessoal, carta, impressão seletiva, revisão de 30 dias, manutenção, histórico fora de ordem e lembretes opcionais; sem criar outra jornada. |
| A08 | Segurança | Conta A/B, dois aparelhos, todos endpoints e arquivos diretos HTML/JS/CSS/PDF/áudio, cookies, cache/CDN, revogação, XSS/CSP, rate limits, revisão dependências e backup. |
| A09 | Comercial | Fundadoras R$97/ano (200 vagas), anual R$147, mensal R$27, renovação manual; Mercado Pago sandbox, webhook autêntico, idempotência, concorrência, reembolso e recusa. Manter cobrança real desativada. |
| A10 | Administração/privacidade | Verificar suporte operacional, gestão de contas e assinaturas efetivamente disponível, exportação/exclusão, política/termos, LGPD, retenção, logs, incidentes; não pressupor painel administrativo completo. |
| A11 | PWA e desempenho | Confirmar em staging as referências e os atalhos PWA corrigidos na release 27, incluindo redirecionamento dos atalhos legados; testar instalação, atualização, offline, cache privado, leitores de tela e métricas reais. Push/WhatsApp desativados. |
| A12 | Editorial/clínica | Aprovação humana dos 9 ebooks marcados draft_review_required e revisão independente de conteúdos, respostas de IA e alertas GLP-1; sem promessa de eficácia clínica. |
| A13 | Liberação | Evidências de todos os bloqueadores, testes piloto, backup restaurável, rollback verificado e autorização humana expressa. |

## Controle de mudanças
Permitido: correções mínimas de bugs, segurança, ambiente, dependências justificadas, acessibilidade e links quebrados. Proibido sem aprovação expressa: refazer telas, substituir imagens/fontes, reorganizar menus, duplicar formulários, mudar regras da jornada ou valores comerciais, eliminar recursos ou preencher conteúdo faltante por invenção. Se a correção exigir mudança visual/funcional, apresentar diff e capturas antes/depois para aprovação. Fazer backup do código e banco; versionar cada alteração e repetir regressões afetadas. Não restaurar banco antigo sem plano de reconciliação de dados. Não ativar cobrança ou publicar por iniciativa própria.
