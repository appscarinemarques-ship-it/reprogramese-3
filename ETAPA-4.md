# Etapa 4 — auditoria da experiência (pré-homologação)
Base: ReprogrAme-se_Etapa3.zip. Preservados conteúdos editoriais, imagens, identidade e funcionalidades existentes. Não é uma homologação integral.

## Correções efetuadas
- Escolha do plano preservada na URL durante cadastro/login e troca entre essas telas, com lista permitida de identificadores e retorno restrito ao pagamento. Oferta fundadora indisponível gera aviso e exige novo clique para prosseguir com plano anual.
- Reconsulta dos planos em caso de falha; retirada de link de privacidade fictício na página de pagamento e substituição de texto editorial provisório na landing page. Documentos legais reais continuam obrigatórios antes da publicação.
- Retorno do Mercado Pago reconhece payment_id e collection_id; consulta autenticada do status quando não há identificador e opção de verificar novamente, sem liberar acesso por parâmetro da URL. Resultado tardio de consulta anterior é ignorado.
- Minha conta passou a ter atalho no menu e rota própria. Chamadas de perfil incluem autorização, e resposta de erro não é tratada como perfil. Botão de 2FA simulada desativado. Exclusão integral permanece pendente: não há rotina abrangente de exclusão validada.
- Menu de nutrição utiliza o maior progresso local/remoto conhecido, sem retroceder por resumo desatualizado. Página não encontrada usa texto de retorno à jornada. Recuperação de senha em português brasileiro, mantendo alias antigo. Manifesto de rotas e versão PWA atualizados.

## Matriz de auditoria
| Jornada | Verificação | Situação |
|---|---|---|
| Vendas / planos | revisão de código e função de navegação | corrigida, sem renderização |
| Cadastro / login / recuperação | revisão de rotas e retorno | parcial, SMTP não homologado |
| Pagamento / acesso | revisão do fluxo e estado | parcial, provedor não testado |
| Configuração inicial | revisão de guard e rota | teste integrado pendente |
| Início / Método 4R | revisão das rotas, 12 arquivos e entrada | sem teste visual |
| Nutrição guiada 1–9 / livre 10–12 | revisão das condições e rotas | regressão integrada pendente |
| Planejamento e compras | teste auxiliar | aprovado |
| Meu Momento / Jejum | testes auxiliares existentes | aprovados |
| NutriScan / GLP-1 / Biblioteca / Meu Progresso | revisão da exposição das rotas | teste funcional completo pendente |
| Semana 12 e continuidade 30 dias | revisão da rota existente | teste com jornada real pendente |
| Conta / PWA | revisão das rotas e versão | teste em dispositivo pendente |

## Testes desta versão
- Parser TypeScript em modo JSX: 216 arquivos JS/JSX, zero erros de sintaxe. Não é compilação nem verificação de dependências.
- Quatro scripts auxiliares Node passaram: checkout-navigation (12 verificações), jejum, meu-momento, shopping (5 verificações). Logs em evidencias/etapa4.
- Chromium bloqueou navegação ao servidor local (ERR_BLOCKED_BY_ADMINISTRATOR); não houve teste visual das semanas. Não foram instaladas dependências React nem executados build, Jest integral ou backend integrado. Nenhuma transação real realizada.

## Bloqueios de publicação
Mantêm-se os bloqueios de ETAPA-3.md: limite fundador por compras aprovadas, expiração de reservas, webhooks e estornos, proteção dos conteúdos premium estáticos, migração beta, SMTP, MongoDB, políticas legais e testes integrados. Adicionalmente: exclusão integral de dados, revisão do consentimento e homologação de autenticação em dois fatores caso seja oferecida. Revisar experiência com foco, teclado, contraste, mobile, telas vazias/erros e fluxo real de 12 semanas. Não publicar sem homologação. Sem alteração de preços, renovação manual mantida.
