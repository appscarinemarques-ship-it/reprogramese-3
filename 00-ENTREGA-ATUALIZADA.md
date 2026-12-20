# ReprogrAme-se — código completo consolidado
Base: reprogramese-2-main.zip. Esta entrega é o repositório integral, não um patch. O código existente, mídias presentes na base, conteúdo e configurações de exemplo foram preservados. Não contém banco de dados de produção nem configuração secreta. Não substituir o banco existente.

## Integração já realizada
- Pacote editorial anterior (acervo), Admin, Landing V5 e Cora 2.1 com nutrição e comportamento. O componente LandingPage.jsx foi restaurado da base para renderizar de fato LandingMarkup.generated.js V5. A integração Cora já foi executada; não é necessário executar novamente.
- Cora global única, acesso administrativo, cinco expressões, 13 núcleos, índice literário, notas da conta e sete ferramentas comportamentais. Adicionada retrospectiva semanal local, opcional, com contagem real de dias concluídos e aprendizado editável/excluível; não é avaliação clínica e não usa IA.
- Ajustes adicionais: responsividade dos cards de nutrição; exclusão da memória Cora junto com a exclusão de conta.
- A landing permanece exatamente V5; não anunciar a nova Cora antes de homologação.

## Validação nesta consolidação
- Parser TypeScript: 250 arquivos JS/JSX/TS, zero erros sintáticos; nova retrospectiva também conferida.
- AST Python: 75 arquivos, zero erros sintáticos.
- test_cora_v2_unit.py, test_cora_context_unit.py, test_ai_usage_unit.py: passaram, provedor e armazenamento simulados onde aplicável. Admin smoke: 27 verificações passaram com sessão/banco simulados.
- As evidências anteriores estão arquivadas em controle-entrega/consolidacao-final, separadas dos testes desta entrega. Não equivalem a testes no navegador ou produção.

## Pendências explícitas
Build React e testes de navegador, integração Mongo e provedor real, 100 cenários de conversação com modelo real, avaliação científica/autoral dos conteúdos, confirmação de links e mídias (áudio do livro fundador ausente na base), sincronização de reflexões comportamentais e aprendizado semanal entre dispositivos (locais por privacidade), memória automática inferida (apenas notas explícitas atualmente), voz/expressões animadas avançadas, editor/publicador integral de conteúdo e custos reais da IA, revisão de privacidade/termos, consentimento de depoimentos e checkout. Não há homologação de produção. A retrospectiva nova passou somente por análise sintática. O acesso administrativo precisa ser configurado via RP_ADMIN_USER_IDS no ambiente; comunidade deve ser configurada no Admin com convite autorizado. Preservar segredos, dados e contas existentes.

## Emergent
Criar checkpoint de código e banco; comparar com a branch atual para não perder mudanças remotas posteriores. Usar o repositório consolidado como referência única, sem reaplicar ZIPs antigos. Preservar Mongo, segredos, checkout e assinaturas. Executar build e testes existentes, corrigir conflitos de integração pontuais e homologar no staging. Não fazer deploy antes de aprovação. Não regenerar acervo, imagens, prompts nem módulos. Máxima economia de créditos.

## Distribuição compacta
O envio do ZIP de 284 MB falhou. Esta versão contém o repositório completo de código, PDFs, imagens, manifestos e transcrições, mas não duplica os nove arquivos binários de áudio que já existem no projeto. **Não apagar nem substituir a pasta de áudios do ambiente Emergent.** Em instalação nova, restaurar os binários do ZIP original `reprogramese-2-main.zip` com `python scripts/restaurar_audios_originais.py CAMINHO_DO_ZIP_ORIGINAL`. A lista de arquivos e seus hashes está em `controle-entrega/consolidacao-final/audios-existentes.json`. O script verifica integridade e nunca sobrescreve um áudio divergente. Não há áudio novo gerado nem áudio fundador inventado.

## Atualização cumulativa — Cora 2.2 (19/12/2026)
Este ZIP substitui o consolidado anterior como referência de código. A experiência principal da Cora foi simplificada para uma conversa livre, com personagem transparente da arte aprovada, seis estados de apresentação (incluindo digitação por duas mãos animadas), saudação contextual, preferências secundárias, continuidade em RAM e zero chamadas extras de IA. A animação representa apresentação de texto já recebido, não streaming; avisos de cuidado aparecem imediatamente. Não há galeria de expressões para assinantes. Leia `controle-entrega/cora-2.2/MATRIZ.md` e os testes específicos. A versão PWA foi atualizada nos três marcadores. O protótipo independente é material de conferência, não página do produto. Todas as limitações anteriores não especificamente resolvidas continuam abertas, incluindo build/staging, avaliação real de IA e sincronização entre aparelhos. Preservar áudios já existentes e landing V5. Não publicar sem homologação.
