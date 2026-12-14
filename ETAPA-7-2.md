# Etapa 7.2 — Navegação, desbloqueio e transições

Base: ReprogrAme-se_Etapa7_1.zip. Release 2026.12.13.18-transicoes. Não publicar nem habilitar cobrança antes da homologação.

## Correções
- O progresso da página inicial, mapa 4R, páginas semanais e resumo do backend passa a identificar a primeira semana realmente pendente. Um ponteiro legado mais alto não prova conclusão; as semanas concluídas são preservadas, inclusive quando há lacunas. Nenhum dado histórico é apagado. A lista de conclusões já reconhecidas continua válida.
- O modo diário é a entrada padrão das semanas, inclusive a rota histórica /semana-1. Alimentação Guiada/Livre continua disponível pelas rotas próprias. Consulta de uma semana futura abre o HTML original em modo somente leitura: textos, imagens, mídias e detalhes educativos podem ser consultados; os controles de registro e quiz ficam indisponíveis e o armazenamento semanal rejeita alterações. O botão de retorno leva à semana ativa. Uma semana concluída no histórico remoto sem registros detalhados locais também entra em consulta, sem criar uma segunda jornada vazia. Esta é uma proteção de UX no navegador, não uma autorização de segurança do servidor.
- Fechamento e links de próxima semana usam a mesma regra. Se a próxima semana estiver elegível, abre a visão diária; se ainda não estiver, abre consulta. A próxima semana pode começar quando a anterior é concluída, inclusive no mesmo dia: não foi criada uma nova carência entre semanas. Dentro de cada semana mantêm-se os motores originais, incluindo o intervalo diário e a personalização das semanas 1 e 3.
- Links antigos com foco dia-N abrem o detalhe semanal correspondente; uma solicitação explícita de visão diária prioriza o dia elegível. A volta de Meu Momento conserva o foco e a visão de origem. O acesso ao plano de continuidade respeita o encerramento da semana 12; conclusão integral exige as 12 semanas, não apenas a última.
- O resumo semanal mostra sete dias quando a conclusão histórica já é reconhecida, sem inventar datas ou respostas. Atualização de progresso no mapa em eventos de armazenamento/foco. O service worker foi atualizado para buscar os dois scripts compartilhados sem cache.

## Testes efetivamente executados
- 18 conjuntos Node em frontend/tests/*.mjs aprovados (regressao.txt). O novo teste percorre todas as 4096 combinações possíveis de semanas concluídas, 49152 decisões de acesso, as 11 transições, 84 focos/retornos, lacunas legadas e isolamento. São testes da lógica de navegação, não 4096 sessões reais.
- 15 casos do resumo backend com cursor simulado aprovados (backend.txt).
- 12 HTMLs reais em Chromium isolado no modo consulta: controles desativados, nenhum registro gravado, links de consulta verificados (browser-consulta.txt). A query de consulta e o armazenamento foram injetados pelo fixture; não foi executado o roteador React.
- Regressões ativas das semanas 1, 3 e 12 aprovadas no Chromium isolado (browser-ativa-*.txt). As demais foram verificadas em consulta e por testes auxiliares, não tiveram nova execução completa dos sete dias nesta etapa.
- 84 prévias reextraídas do conteúdo original e comparadas com o JSON. A primeira tentativa sem dependências locais falhou por falta de acorn; repetida com o Acorn já instalado globalmente, passou (catalogo.txt).
- Sintaxe dos 13 arquivos JS/JSX/MJS relevantes verificada com TypeScript transpileModule, e sintaxe Python por AST. Isso não é compilação integral do React. Dependências React não instaladas; build e Jest não executados nesta etapa.

## Aceite obrigatório no Emergent
1. Instalar dependências, executar build e testes integrados. Validar as rotas em sessão autenticada real: semana atual, consulta futura, históricos completos sem detalhes locais, retorno de Meu Momento, navegação de ida e volta e abertura do plano de continuidade. Validar botões, títulos e layout em celular/desktop, claro/escuro.
2. Simular transições 3→4, 6→7, 9→10, 11→12, finalização dos 84 dias e histórico incompleto. Verificar que a Alimentação Livre permanece a modalidade das semanas 10–12. O fechamento não cria um novo requisito além da conclusão diária.
3. Validar que consulta não registra conclusão, inclusive após mudar de conta, atualizar o PWA ou abrir outra aba. Confirmar sincronização e migração real no MongoDB; a lógica local não substitui autorização no servidor. Proteção dos HTMLs premium continua pendente.
4. Conferir a atualização dos scripts compartilhados após deploy. Homologar todos os pontos de segurança, pagamentos, privacidade e infraestrutura das etapas anteriores.

## Preservação
A comparação SHA-256 em evidencias/etapa7-2/preservacao.txt registra todas as diferenças. Nenhum HTML semanal, imagem, fonte, PDF, conteúdo científico, CSS semanal, preço, plano comercial, Cora, NutriScan ou Biblioteca foi alterado. Próxima subetapa: 7.3 — integração contextual da Cora. Não antecipada nesta entrega.
