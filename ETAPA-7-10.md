# Etapa 7.10 — Segurança, privacidade e pacote candidato à homologação

**Escopo:** última subetapa de desenvolvimento planejado, sobre `ReprogrAme-se_Etapa7_9.zip`. Sem deploy, ativação de cobranças, acesso a dados reais ou reformulação visual. Versão `2026.12.13.26-seguranca`.

## Correções realizadas

- As 12 páginas HTML integrais e os 25 JS/CSS numerados permanecem idênticos aos originais. O novo `postbuild` retira os 37 ativos do webroot compilado e os disponibiliza em diretório privado do backend. Produção falha no startup sem o inventário. A rota do servidor valida cookie de conteúdo HTTPS, HttpOnly, SameSite Strict, com prazo máximo de 10 minutos, emitido com JWT e assinatura ativa. O servidor verifica existência da conta, revogação de sessão, alteração de senha e direito de acesso em cada pedido. O iframe utiliza a mesma origem e mantém o URL, o conteúdo, a comunicação e o armazenamento existentes. Configuração Nginx de referência incluída. O ambiente CRA de desenvolvimento ainda contém os originais públicos e não deve ser exposto à internet.
- O ingresso de áudio passa a ter finalidade, faixa, sessão e usuário vinculados e validade limitada ao JWT original. Acesso revalidado a cada novo pedido, inclusive Range, após cancelamento/revogação de assinatura, logout, conta removida ou troca de senha. A biblioteca mantém a política anterior de acesso completo para assinantes ativos. Ingressos antigos precisam ser reemitidos. Não há DRM nem interrupção retroativa de uma transferência em andamento.
- A alteração de senha invalida sessões anteriores e limpa tokens pendentes de recuperação; logout remove cookie de conteúdo. Respostas de erro de autenticação não expõem texto interno de exceções. Todas as respostas `/api/` recebem diretiva de não armazenamento em cache e cabeçalhos de proteção. A documentação automática da API fica desativada em produção. O service worker força busca sem cache dos ativos semanais e limita a abertura de notificações à mesma origem.
- As receitas públicas, prévias editoriais no bundle, arquivos de imagem e políticas comerciais originais foram preservados. Não houve criação de novo sistema de autenticação ou migração automática dos registros locais.

## Evidências executadas

| Verificação | Resultado |
|---|---|
| 24 conjuntos auxiliares JavaScript | 24/24 passaram |
| 15 testes da configuração de implantação | 15/15 passaram |
| Teste das rotas reais FastAPI com JWT e banco/pagamentos simulados | Passou: anônimo, inadimplente, cookie com atributos, acesso válido, arquivo ausente, revogação, senha alterada, conta removida, ingresso expirado ou de finalidade incorreta; áudio/Range, faixa errada, revogação |
| Separação de 37 arquivos em build simulado | Passou; bytes idênticos, arquivo obsoleto removido da pasta gerada, falha em build incompleto |
| Nginx | Sintaxe passou com upstream fictício; não houve implantação integrada |
| Cora, jornada, lembretes | Testes isolados passaram (84 contextos Cora, 15 cenários de jornada e 5 testes de preferências) |
| Sintaxe Python e JS compartilhado | Passou; JSX não compilado |
| Build React integral | Bloqueado: falta acorn no prebuild; CRACO e dependências também ausentes |

O teste novo de segurança inicialmente falhou por dependência pymongo ausente; foi adaptado para simular explicitamente essa dependência e o módulo auth, mantendo as rotas, o verificador JWT do fixture, a lógica real de sessão, os grants e a lógica de direito comercial. Reexecutado com sucesso. Não é um teste de autenticação real com bcrypt, Motor/MongoDB ou provedor de pagamento. Evidências em `evidencias/etapa7-10/`.

## Bloqueadores para publicação

- Instalação de dependências, compilação React completa e teste de integração com o proxy HTTPS, cookie e arquivos privados (em staging). O pipeline de produção deve executar `npm run build`, não `craco build` isolado, antes de iniciar o backend. Não servir `frontend/public`, repositório ou `backend/data` como diretório público. O proxy precisa proteger caminhos diretos e não registrar tickets de mídia.
- Testes reais de autenticação, autorização de todas as APIs, proteção contra abuso/força bruta, auditoria de dependências, XSS/CSP, gestão de segredos, recuperação de senha SMTP, PWA e restauração de backup. Não houve auditoria de segurança externa.
- MongoDB real e sincronização entre aparelhos, especialmente diários, notas, carta e escalas que permanecem localmente; histórico de revisão fora de ordem. Não declarar sincronização total sem demonstrá-la.
- Privacidade: dados locais não são criptografados pela aplicação, JWT permanece no armazenamento anterior; prévias da jornada no bundle não são privadas. Política de privacidade/termos, retenção, gestão de consentimento, direitos dos titulares, fornecedores, revisão jurídica e operacional LGPD. Sem garantia de conformidade.
- Mercado Pago sandbox, assinatura/renovação manual, assinatura de webhook e reembolsos, concorrência e vagas; nenhuma cobrança real habilitada. Revisão clínica independente e IA real (Cora/NutriScan), testes dos aparelhos, leitor de tela e métricas reais de desempenho. Notificações externas desativadas.

## Próximo passo

Homologação controlada no Emergent, não reconstrução. `DEPLOY-EMERGENT.md` traz ordem de instalação, configuração e matriz de aceite. `PROMPT-EMERGENT-HOMOLOGACAO.txt` contém a instrução de importação e homologação. Publicação condicionada à aprovação humana após evidências dos critérios críticos.

## Preservação

1238 arquivos anteriores idênticos por SHA-256, 12 alterados, 19 novos e 0 removidos. Total: 1269 arquivos. 12 HTMLs e 37 ativos numerados originais idênticos. O código do acervo e integrações foi preservado, exceto correções explicitadas.
