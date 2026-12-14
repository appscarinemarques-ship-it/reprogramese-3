# Validação da Etapa 2

Os registros anexos mostram os resultados locais. Os 71 testes da interface incluem regressões atualizadas para as telas vigentes e dois testes adicionais de isolamento de dados e validade de sessão. As regras de Jejum e Meu Momento seguem o acesso autenticado da versão de homologação. O teste de pagamento só verifica se a navegação não confirma a compra.

Para reproduzir a validação de sessão com dados fictícios, use uma virtualenv de teste com as dependências de autenticação e rotas do backend, httpx, pytest, uvicorn, mongomock-motor e playwright. Instale o navegador do Playwright ou indique um executável Chromium em CHROMIUM_PATH. Após compilar, execute dentro de frontend os comandos python tests/session_smoke.py --backend e python tests/session_smoke.py. O teste usa porta aleatória em 127.0.0.1, banco em memória e chave descartável. Não exige conexão com o banco da clínica nem do aplicativo. A largura simulada no Chromium é de 390 e 1366 pixels.

As rotinas auxiliares são node tests/jejum-regression.mjs, node tests/meu-momento-regression.mjs e node tests/shopping-regression.mjs dentro de frontend. Em backend, execute python tests/test_jejum_access.py e python tests/test_meu_momento_access.py separadamente.

A suíte Python inclui testes das rotas de progresso, conflitos de revisão, bloqueio entre contas e validação de respostas nutricionais com provedor simulado. No navegador foram usados dados fictícios temporários, duas fotos de alimentos do próprio pacote como arquivos de teste e um banco em memória. As imagens foram usadas apenas para validar armazenamento, comparação e exclusão. O código comercial, o MongoDB de produção, a análise real da câmera e o servidor completo do Emergent não foram homologados.
