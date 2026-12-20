# V11 — Fase 1: fundação comercial e controle de acesso

**Status:** implementação parcial, somente homologação fechada. NÃO é lançamento Freemium. A flag `RP_FREEMIUM_STAGING=false` mantém comportamento V10. Para testes isolados, `ENVIRONMENT=staging`, `REQUIRE_PAID_ACCESS=true`, `ENABLE_CHECKOUT=false` e `RP_FREEMIUM_STAGING=true`. A inicialização rejeita a flag em produção ou outro ambiente. Não altere `.env` real nem ative checkout/IA paga. Nenhuma migração ou alteração de dados executada.

## Matriz de rastreabilidade do escopo aprovado

| ID | Escopo aprovado | Estado / evidência |
|---|---|---|
| F01 | Essencial permanente, sem cartão; Premium R$147/12 meses, pagamento único web, sem renovação automática | Política central `routes/freemium.py`, preço e checkout anual existentes preservados. UX, aquisição e comunicação pré-cadastro pendentes. |
| F02 | Autorizações por plano no servidor; upgrade e retorno ao gratuito no vencimento | Núcleo `authz.py`, `auth.py`, `freemium.py`; acesso calculado por pedidos verificados. Testes simulados. Rotas não classificadas ficam bloqueadas para gratuitos em staging. |
| F03 | 7 dias completos grátis, 84 Premium; progresso preservado | `private_content.py`: semana 1 permitida, semanas 2–12 exigem Premium; JWT/cookie mantidos; escrita de jornada grátis restrita à semana 1, leitura de histórico próprio mantida. Dashboard, revisão de semana e oferta contextual pendentes. |
| F04 | Cora: 3 encontros gratuitos significativos; Premium com cota | `ai_usage.py`: até 3 tentativas de provedor por conta ao longo da vida, não renovam por mês; limites Premium existentes preservados; teto global obrigatório para uso gratuito. Design dos 3 encontros, contadores na UI e teste de qualidade pendentes. Não confundir tentativa de IA com encontro completo. |
| F05 | NutriScan manual gratuito; 1 foto inicial, Premium cota mensal | Cota vitalícia de 1 tentativa no servidor e cota mensal existente; mesmas proteções. Fluxo e comunicação de limites pendentes. |
| F06 | 50 receitas selecionadas, favoritos, restrições; Premium catálogo integral | V10 preservada. Curadoria de 50 e proteção das receitas atualmente incluídas em JavaScript pendentes. API pública de receitas passa a exigir autenticação quando flag ativa; catálogo ainda não liberado ao gratuito. |
| F07 | Planejamento de 1 dia e lista de compras funcional; Premium planejamento completo | Pendente. Rotas avançadas bloqueadas para gratuitos; não remover registros existentes. |
| F08 | Scanner de embalagens: código de barras/consulta manual, experiência por foto, metas e restrições autorizadas | Pendente. Priorizar base existente/consulta por código, fallback manual, dados desconhecidos explícitos, análise por foto limitada. Não rotular bom/ruim nem garantir ausência de alérgenos. |
| F09 | Jejum Inteligente: educação e triagem gratuitas; acompanhamento Premium quando indicado | Rota de acesso existente preservada. Separação real de recursos e regras clínicas/consentimento pendentes. Não recomendar jejum se contraindicado. |
| F10 | Scan Seguro GLP-1: alertas oficiais e segurança grátis; análise assistida de embalagem Premium | Rota existente de consulta oficial incluída na política gratuita. Análise fotográfica, cota, validação e UX pendentes. Ausência em alertas ou fotografia não autentica medicamento. |
| F11 | Registros próprios de peso, medidas, água, sintomas, aplicações, diário alimentar, lembretes, histórico e direitos | Famílias de rotas existentes autorizadas para gratuito em staging; controles de identidade e consentimento mantidos. Limites técnicos preexistentes (ex. janela de progresso) não removidos: confirmar acesso a todo histórico e UX. |
| F12 | Meu Ritmo básico/avançado; dispositivos conectados | V10 preservada; diferenciação de funcionalidades e homologação nativa pendentes. |
| F13 | Duas ferramentas comportamentais completas grátis; demais Premium | Pendente selecionar e proteger ferramentas; preservar as sete ferramentas aprovadas e os registros. |
| F14 | O Peso Invisível integral grátis; demais livros Premium, áudio de amostra | Autorização do PDF específico implementada no servidor e testada com fixture. Catálogo sinaliza `free_book_ids`. Interface e amostras de áudio independentes pendentes; não liberar faixa integral como capítulo de amostra. Obra consta como rascunho para revisão no catálogo: revisar antes de publicar. |
| F15 | Comunidade Premium com nutricionista; acesso condicionado a assinatura ativa; apresentação grátis | Rota de convite existente mantém verificação de assinatura; comunicação e programação da profissional pendentes. Link não comprova permanência/ingresso; remoção de vencidos no WhatsApp requer processo próprio. Não prometer consultas individuais ou frequência sem acordo. |
| F16 | Pós-84 dias: manutenção, Cora, planejamento, biblioteca e continuidade | Pendente. Preservar 84 microações e trajetória. |
| F17 | Dashboard adaptada, plano claro antes de cadastro, manifesto anticilada, oferta contextual discreta, landing revisada | Pendente. Nenhum popup intrusivo, não usar Cora para venda, não bloquear registros, preço integral destacado. Landing V5 mantida nesta fase. |
| F18 | Admin: gratuitos, Premium, conversão, conclusão semana 1, receita, custos/cotas IA, uso e abandono checkout | Pendente. Não usar números fictícios, separar tentativas de IA de custo faturado. |
| F19 | Proteção contra abuso de cadastros, cotas e custos | Cotas vitalícias atômicas por conta, teto mensal global exigido para chamadas gratuitas, TTS grátis bloqueado, controles V10 preservados. Proteção contra múltiplas contas e monitoramento real pendentes. Falhas/reservas negadas pelo teto global podem consumir tentativa: explicitar e tratar antes de publicar. |
| F20 | Segurança, privacidade, acessibilidade, configurações integradas e teste de regressão | V10 cumulativa preservada. Testes abaixo. Homologação clínica, jurídica, Mongo real, navegador, build e produção pendentes. |

## Validação executada
- `python backend/tests/test_freemium_v11_unit.py`: 20 tentativas concorrentes, 3 aceitas/17 recusadas; não reinicia em janeiro; isolamento, upgrade/vencimento, teto global obrigatório/zero, TTS negado, matriz de rotas, bloqueio de produção.
- `python backend/tests/test_private_content_unit.py`: HTTP via ASGI, contas/pedidos simulados; semana 1, bloqueio URL semana 2, livro grátis, anonimato, vencimento, revalidação de cookie e regressão de áudio.
- `python backend/tests/test_ai_usage_unit.py` e `python backend/tests/test_authz_v7_unit.py`: regressões aprovadas.
- Sintaxe Python: todos os arquivos backend analisados com AST.
- Zero chamadas externas, zero IA paga, zero novas dependências.

## Bloqueadores explícitos
O frontend ainda contém catálogo/recursos em bundles locais e páginas não adaptadas. O acesso gratuito em staging não equivale à proteção comercial completa. **Não tornar staging público, não ativar flag em produção e não vender o novo plano até completar F06–F20 e homologar.** O PDF gratuito não está liberado na interface atual, a liberação é por API. A política contém as quantidades aprovadas, não declara implementados os recursos pendentes. A flag não altera o preço, segredos, pagamento nem assinatura real. Testes usam banco/pedidos simulados, sem build ou Mongo real.
