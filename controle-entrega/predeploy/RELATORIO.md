# Pré-deploy econômico — 19/12/2026
Base: último consolidado Meu Ritmo; preservadas funcionalidades aprovadas. Ajustes: dashboard abre visão geral, não registro manual; marcadores PWA sincronizados, rota Meu Ritmo incluída na verificação de versão; tratamento de desconexão durante consulta e fallback de abertura de ajustes; teste movement31 atualizado para verificar rota aprovada, mantendo testes de isolamento e consentimento.

## Evidências locais
- 31 de 34 scripts JS passaram, executados no diretório frontend. Três falhas de Cora (`cora-context`, `cora-mentor`, `cora-presentation`) permanecem: testes e arquivos relevantes são idênticos aos da Cora 2.2; os primeiros dois exigem trechos de interface antigos, o terceiro exige alternância diária removida na versão atual. Não mascarar; conferir comportamento atual e substituir asserções antigas somente se a regra aprovada justificar. Não contam como homologação.
- 254 fontes JS/JSX/MJS/TS analisadas pelo parser TypeScript, zero erros sintáticos. 75 arquivos Python analisados por AST, zero erros sintáticos.
- 84 prévias editoriais conferidas pelo script original (Acorn disponível no ambiente global), sem regeneração.
- Health Rhythm: 12 asserções em mock, não em aparelho real. Nenhuma API nativa chamada neste ambiente.
- Build, dependências npm, integração real de Mongo, checkout, IA, navegador e aparelhos não homologados. Não tratar análise sintática como build.

## Separação de deploy
1. PWA: aplicar somente delta seguro; preservar base de dados, segredos, áudio e ambiente. Executar build e smoke em staging. Não instalar Capacitor no deploy web.
2. Lojas: tarefa separada, dependências nativas, Android SDK e macOS/Xcode para iOS, permissões e testes reais. Não bloquear a PWA por essa etapa. Não enviar dados nativos de saúde à IA; Cora não recebe esses dados nesta versão.
3. Não publicar sem aprovação. Não regenerar material aprovado. Não iniciar testes com IA paga automaticamente.

## Segunda revisão — economia de IA
Substitui a pendência dos três testes antigos: 34/34 scripts JS aprovados após reconciliar asserções estáticas com a experiência Cora 2.2; 5 scripts Python específicos aprovados. Auditoria, métricas, mudanças e limitações em AUDITORIA-IA.md. Não representa homologação de navegador, modelo real ou produção. Manter modelo e quotas atuais até validação comercial.

## Revisão V8 — prontidão comercial
Ver AUDITORIA-COMERCIAL-V8.md. 38/38 scripts JS, 13 scripts Python específicos e 84 prévias conferidas localmente; sem chamadas pagas. A nova reserva anual evita múltiplos links no fluxo atualizado; homologação real, conciliação legada, configuração jurídica e orçamento continuam pendentes. O JSON de testes frontend foi atualizado para a execução V8, substituindo o relatório inicial.
