# Entrega cumulativa: Meu Ritmo + Cora 2.2
- Base: ReprogrAme-se_Consolidado_Cora_2.2.zip. Sem remoção de arquivos anteriores.
- Meu Ritmo: frontend/src/pages/MeuRitmo.jsx, CSS e rotas; separado de Meu Progresso; acesso dashboard e Semana 7; manual anterior preservado.
- Conector: frontend/src/utils/healthRhythm.mjs, leitura em memória por sessão, permissão seletiva, consulta agregada, intervalos sem duplicação por sobreposição, histórico 7/30 dias e médias. Sem envio de dados nativos à IA/servidor.
- Preparação Android/iOS: native-health/; script, manifest/plist fragmentos, instruções; não gerados nem compilados os projetos nativos. npm inacessível (EAI_AGAIN). Sem APK/IPA.
- Cora: atalho e rota corrigida; interpretação automática de dados importados não implementada (privacidade e políticas pendentes); Cora 2.2 e landing preservadas.
- Testes: health-rhythm.mjs com mock, verificação sintática JS/JSX alterados, XML/plist e bash. Build React, SDKs, dispositivos, integração backend e regressão completa pendentes. Sem homologação.
- Pendências: gráficos avançados, estágios detalhados do sono, modalidades, sincronização em segundo plano/entre aparelhos, novos múltiplos registros manuais, peso e composição corporal, integração Cora nativa. Não solicitar chaves para Health Connect/HealthKit. Verificar licença, versão e configuração do plugin no ambiente conectado.
- Os áudios pesados não estavam no ZIP base 2.2; preservar os originais na Emergent e usar o restaurador anterior quando aplicável.

## Pré-deploy econômico
Leia `controle-entrega/predeploy/RELATORIO.md` e `testes-frontend.json`. A entrada da dashboard abre a visão geral, marcadores PWA atualizados. 31/34 testes JS locais aprovados; três testes legados de Cora ainda falham. O pacote diferencial separado permite aplicar somente alterações, com conferência de hashes e sem exclusões. Deploy web não depende de Capacitor.
