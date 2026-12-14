# Etapa 7.9 — Auditoria visual, acessibilidade e desempenho

Base: `ReprogrAme-se_Etapa7_8.zip`. Versão `2026.12.13.25-acessibilidade`. Não publicar, não ativar cobrança. Esta é uma revisão incremental, não homologação de produção.

## Alterações implementadas

- Removida a restrição de zoom na página inicial do aplicativo; mantidos viewport responsivo e safe area.
- Centralizada a resolução de tema das páginas semanais no script compartilhado: preferência explícita claro/escuro ou tema do sistema, inclusive alterações da preferência e do sistema sem recarregar os registros.
- Ajustados contrastes em cartões, textos secundários, controles, estados selecionados, chamadas educativas e links no modo escuro das 12 semanas. Preservados cabeçalho ameixa, destaque sálvia, imagens, fontes declaradas e conteúdos. Não foi aplicado filtro de inversão sobre fotografias.
- Foco visível, controles diários com área de toque mínima de 44 px (exceto seletores compactos específicos), campos de texto de 16 px, grid diário com coluna flexível, suporte à preferência de movimento reduzido e impressão legível do plano.
- Ajustados cartões de consulta e reflexão do React com tokens já existentes; botão de tema de 44 px. Imagens de receitas e capas secundárias já carregadas sob demanda agora têm decodificação assíncrona. Sem remoção, redução de resolução ou recompressão de imagens.
- Atualização coordenada do identificador de versão PWA. Nenhuma alteração nas regras clínicas, comerciais, de desbloqueio, no armazenamento de progresso ou no backend.

## Evidências executadas

- `visual-accessibility-browser.py`: 12 HTMLs reais, duas visões, dois temas e três larguras (320, 768, 1280 px), 144 estados iniciais. Zero rolagem horizontal da raiz e zero apontamentos na triagem automatizada de texto sobre fundos sólidos; cada largura também verifica as mudanças de preferência e do tema do sistema nas 12 semanas. O teste usa iframe srcdoc e armazenamento de conta simulado, com CSS/JS locais embutidos. Exclui gradientes, transparências, fallback de vídeo e botões desabilitados; não certifica WCAG, leitores de tela, todos os estados interativos, contraste não textual ou navegação por teclado integral. Fontes externas não são carregadas neste ambiente.
- 24 conjuntos auxiliares JavaScript passaram (`regressao.txt`).
- As 12 páginas em consulta passaram novamente (`consulta.txt`).
- Semana 12: sete dias, edição, falhas de gravação, bloqueio, compartilhamento de estado, continuidade, revisão, impressão e isolamento passaram (`semana12.txt`).
- Gerador editorial confirmou 84 prévias idênticas às originais; sintaxe do script compartilhado verificada com Node.
- Capturas reais do estado inicial da Semana 11 em claro e escuro, 320 px, fonte alternativa local.
- A tentativa inicial de teste por navegação HTTP local foi bloqueada; substituída por fixture srcdoc. Uma asserção inicialmente síncrona para evento de tema foi ajustada para aguardar o evento; os testes finais passaram. As três larguras foram executadas separadamente após limite de execução combinado.

## Desempenho e pendências

Decodificação assíncrona é uma melhoria técnica de carregamento, não uma medição de velocidade. Não há medição confiável de LCP, INP, CLS, transferência em rede real, tamanho do bundle final ou Lighthouse. O `npm run build` passou pela checagem das 84 prévias usando Acorn disponível no ambiente, mas parou em `craco: not found`. Não foi possível renderizar e auditar todo o React (home, Biblioteca, NutriScan, Cora, Meu Progresso, alimentação, login, checkout). As capturas são das semanas, não do shell React. Homologar com dependências instaladas, autenticação real, dados isolados por conta, teste de foco, zoom 200%, reflow, leitores de tela, toque, teclado, iOS/Android, temas e preferências, impressão em claro/escuro, métricas reais e revisão da navegação global. Preservar conteúdo original. Ainda não há autorização para produção.

## Próxima etapa

7.10 — segurança, privacidade, testes e pacote definitivo. Verificar autenticação, autorização premium e acesso direto a recursos, validação de sessão e dados, sincronização MongoDB, Cora, pagamentos sem ativar cobranças, LGPD e rotas de deploy. Manter registro explícito dos bloqueios de homologação. A entrega local não equivale a aprovação de publicação.

## Preservação SHA-256

1223 arquivos anteriores idênticos, 12 alterados, 15 adicionados e zero removidos. Os 12 HTMLs semanais são idênticos. Ver `evidencias/etapa7-9/preservacao.txt`.
