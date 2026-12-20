# ReprogrAme-se — fechamento local V9 / decisão de lançamento
Data: 19/12/2026. Base: reprogramese-2-main.zip + delta V8. Esta é uma candidata à homologação WEB, não um release autorizado para produção. Congelamento de funcionalidades: não redesenhar, regenerar conteúdo ou instalar dependências nativas. O monitoramento de saúde nativo não é parte deste deploy web.

## Evidência desta rodada
- Aplicação da V8 sobre base original: 177 arquivos, zero conflitos, zero áudios ausentes.
- 38/38 scripts JS existentes em frontend/tests executados individualmente; 84 prévias conferidas com acorn global já disponível (sem instalar dependências). 299 fontes JS/JSX/MJS/TS/TSX analisadas por parser TypeScript; 92 Python por AST. Sem erros sintáticos, não equivale a build.
- 24 de 25 arquivos de teste Python selecionados executados com sucesso (18 arquivos unit + 7 commercial; dois scripts de conciliação exigiram PYTHONPATH=backend). test_commercial_unit.py é uma suíte pytest, não script autônomo: não coletada por falta de pymongo. Os outros 24 scripts passaram, incluindo testes que usam mocks. 16 casos de test_deployment.py passaram via pytest. Nenhum banco real, pagamento ou IA utilizado.
- `npm run build` com acorn disponível: prebuild passou 84/84; CRACO não instalado no ambiente local (exit não zero). Não existe build integral homologado.
- Em fixture isolada, executar o postbuild original com os 37 arquivos reais: todos transferidos para backend/data/private_weekly, conteúdo idêntico byte a byte e removido do build de teste. Não representa compilação CRA.
- V9 reforça `backend/tools/preflight_web.py`: exige correspondência exata dos 37 nomes e bytes com os originais, procura arquivos semanais indevidos inclusive em subpastas do build e confere `release.json` e `sw.js` compilados contra a versão de origem. Testes adicionados para cópia divergente, vazamento aninhado, worker desatualizado. Sem alterações na interface, versão web, dependências ou regras comerciais.

## Portões de decisão (não marcar automaticamente)
| Portão | Evidência necessária | Situação local |
|---|---|---|
| G1 — aplicação em staging | checkpoint/backup, dry-run sem conflitos, arquivos aplicados | Instalador local aprovado; destino real não verificado |
| G2 — build e isolamento | build com exit 0, preflight completo, 37 privados e gateway correto | Pendente de ambiente |
| G3 — jornada e segurança | contas fictícias A/B/admin, isolamento, recuperação, offline, conteúdo exclusivo, revisão de logs | Pendente de homologação |
| G4 — privacidade | controlador, provedores, bases legais, retenção, documentos aprovados, URLs versionadas, processo efetivo de exclusão | Minutas e protocolo disponíveis; execução integral pendente |
| G5 — pagamentos | sandbox, webhook, concorrência real, reembolso, acesso liberado e revisão dos pedidos antigos | Pendente; manter checkout desligado |
| G6 — IA | orçamento e tetos aprovados, limites, qualidade e uso real de uma interação Cora e uma foto autorizadas; não executar em massa | Pendente; não ativar serviços não homologados |
| G7 — autorização | evidência dos portões anteriores, aprovação expressa da proprietária, rollback pronto | NÃO autorizada |

A fase de staging fechado pode começar sem G4/G5/G6 concluídos, com contas fictícias, dados isolados, checkout desligado e sem chamadas pagas. Não abrir vendas nem disponibilizar coleta de dados sensíveis ao público antes dos portões aplicáveis. Não tratar flags de ambiente como evidência de homologação. Não substituir segredos. Não ativar integração nativa ou anunciar que passos/sono sincronizam na web. Não apresentar protocolo de exclusão como exclusão efetiva. Não alegar que o app está conforme LGPD ou regras das lojas sem revisão.

## Decisões da proprietária, em paralelo (sem IA paga)
1. Identificação jurídica/fiscal da Elevare e contato do controlador, fornecedores reais e fluxo de dados sensíveis. Aprovar minutas com revisão profissional e publicação versionada; definir público elegível, suporte, cancelamento/reembolso e retenção, inclusive backups e terceiros.
2. Aprovar procedimento de exclusão efetivo (não executar deleções indiscriminadas). Protocolo já existe; inventário é somente leitura. Implementar/homologar executor somente após retenção definida e conferência do banco real em staging.
3. Fixar orçamento mensal de IA e configurar tetos individuais/globais adequados; zero bloqueia chamadas conforme código, vazio não limita globalmente. Não inventar custo de faturamento. Aprovar testes pagos mínimos separadamente.
4. Confirmar ambiente sandbox Mercado Pago e revisão dos links/ordens legados, sem cobrança pública.

## Entrega mínima da Emergent
Executar somente roteiro ROTEIRO-HOMOLOGACAO-WEB.md e PROMPT-EMERGENT-FINAL-V9.txt. Não repetir testes locais em massa; somente testes dependentes do ambiente. Reportar exit codes, portões PASS/FAIL/BLOQUEADO com evidência e arquivo de eventual correção. Não publicar. Sem segredos no relatório. Se encontrar conflito ou falha, interromper o portão afetado; não reescrever módulos.
