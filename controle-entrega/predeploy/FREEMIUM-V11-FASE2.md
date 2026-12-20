# V11 — Fase 2: experiência Essencial e Premium

## Uso e segurança
Pacote cumulativo sobre V11 fase 1, V10 e base original `reprogramese-2-main.zip`. **Homologação fechada apenas**, flag `RP_FREEMIUM_STAGING` desligada por padrão; checkout desativado. Não ativar em produção. Sem instalação de dependências, chamadas pagas, migrações ou alteração de dados remotos. O instalador mantém os nove áudios existentes, verifica hashes e não exclui arquivos.

## Rastreabilidade complementar à fase 1 (não substitui F01–F20)
| ID | Entrega nesta fase | Pendente / limite |
|---|---|---|
| F01/F17 | Comparação dos planos `/planos`, preço integral R$147, 12 meses, sem renovação automática, gratuito sem cartão/prazo. Banner da landing V5 e aviso pré-cadastro só se o servidor informa flag de homologação. Oferta discreta na dashboard. | Revisão final da landing, checkout real e termos na fase 4/5. |
| F02 | Interface usa `auth/me.subscription` e revalidação periódica em staging; considera expiração, mantém sessão do usuário gratuito. Proteção do servidor da fase 1 inalterada. | Teste de upgrade e vencimento em navegador e Mongo real. |
| F03 | Semana 1 disponível; acesso a rotas de semanas posteriores apresenta oferta contextual. Dashboard após conclusão da primeira semana não exibe microação futura e permite rever a semana. | Teste real de 7 dias; conteúdo estático de prévias ainda precisa de revisão de proteção. |
| F04/F05 | Aviso antes de gastar IA: até 3 tentativas Cora e 1 foto NutriScan por conta, sujeito a disponibilidade. Busca manual inicia por padrão para Essencial; mensagem de cota diferencia plano. | Três encontros autorais completos, leitura de saldo real, política de falhas, scanner de embalagens na fase 3. |
| F06 | `FreemiumReceitas.json`: 50 IDs reais, escolhidos para variedade e inclusão das sete receitas referenciadas no dia 1 guiado. Catálogo, busca, favoritos, links diretos e seletor do planejamento respeitam a seleção; filtros V10 preservados. | Revisão nutricional/editorial final. **O catálogo integral continua em módulos JS públicos: filtro de UI não é proteção comercial.** Migrar fonte para API privada e auditar outros pontos (incluindo Cora) antes de publicar. |
| F07 | Nutrição Guiada: dia 1, alternativas, lista calculada dos ingredientes disponíveis, sem sobrescrever lista semanal existente. Livre: um dia reutilizável, com seleção de receitas e lista; demais dias da semana 1 em consulta sem novas edições. | Guardar e consultar planos de semanas Premium antigas sem depender de acesso Premium, revisão de sincronização/proteção dos dados e de entradas alternativas. Não apagar os planos antigos. |
| F08/F09/F10 | Sem mudanças nesta fase; política mantém educação/segurança no escopo. | Scanner de alimentos/embalagens, Scan Seguro GLP-1 e diferenciação clínica Jejum Inteligente, fase 3. |
| F11 | Não foram adicionadas barreiras aos registros pessoais de peso, sintomas, água, aplicações, diário ou perfil. | Confirmar todas as rotas e histórico de contas reais em staging; limites preexistentes precisam auditoria. |
| F12 | Meu Ritmo preservado. | Diferenciação básico/avançado e conexão nativa. |
| F13 | Duas ferramentas completas: Meu Mapa de Gatilhos e Ambiente a Meu Favor. Cinco outras exibem aviso Premium e permitem leitura/exclusão das reflexões salvas no aparelho. | Proteção do conteúdo de ferramentas embutidas, revisão das demais atividades legadas e sincronização. |
| F14 | UI respeita `free_book_ids`; O Peso Invisível (PDF) aparece disponível e destacado para Essencial, demais títulos mostram Premium. Ao retornar ao Essencial, fecha leitor/player e limpa cache de áudio da biblioteca, sem excluir progresso. | Amostras reais de áudio, não liberar faixas completas por engano. PDF ainda marcado como revisão editorial necessária. |
| F15 | Apresentação discreta da comunidade para Essencial e texto sobre dicas educativas com nutricionista. Convite permanece protegido pelo servidor. | Programação e disponibilidade da nutricionista, controle de permanência WhatsApp, revisão de comunicação final na fase 4. |
| F16 | Pós-84 dias existente preservado, sem ampliação nesta fase. | Continuidade comercial e de experiência na fase 4. |
| F18 | Sem métricas inventadas. | Painel administrativo e funil na fase 5. |
| F19 | Cotas e teto servidor fase 1 preservados. | Múltiplas contas, saldo e disponibilidade em tempo real, custo efetivo. |
| F20 | Testes de política e regressão locais; integração V10 preservada. | Build integral, browser, banco real, clínica, jurídica e produção. |

## Decisões tomadas para implementação
- Dia livre fixo reutilizável: usa a chave existente do primeiro dia ('Meu dia'), em vez de reiniciar cota diariamente. Não é uma demonstração que desaparece.
- Dia guiado: primeiro dia do plano existente, sem modificar receitas ou criar prescrições novas. A lista não inventa ingredientes de alternativas textuais. Se perfil alimentar exige revisão, mantêm-se alertas V10.
- Duas ferramentas escolhidas: Mapa de Gatilhos e Ambiente a Meu Favor, alinhadas ao início da jornada. Registros pessoais das outras cinco continuam disponíveis para consulta e exclusão neste aparelho.
- A linguagem pública de homologação não promete disponibilidade de recursos futuros. Nenhum novo popup comercial automático nem oferta da personagem Cora.

## Testes locais
- 39 scripts JS existentes executados com sucesso; novo `frontend/tests/freemium-phase2.mjs` aprovado (40 scripts no total). Teste do modelo Essencial/Premium, expiração, semanas, dia, curadoria, continuidade, 2 ferramentas. Não são testes de renderização.
- Sintaxe dos arquivos JS/JSX/MJS modificados conferida com parser TypeScript local; Python via AST.
- Catálogo carregado localmente (593 registros), 50 IDs únicos existentes, todos com ingredientes e instruções; os 7 IDs da primeira sugestão guiada estão incluídos.
- Regressão backend `test_freemium_v11_unit.py` e `test_private_content_unit.py` aprovadas (banco/pagamentos simulados). `test_commercial_unit.py` bloqueado pelo PyMongo ausente no ambiente local.
- Sem `frontend/node_modules`/CRACO: build React e browser não executados; não afirmar homologação.

## Próximo bloco
Fase 3: Cora com experiências significativas, integração de scanner de rótulos/embalagens com objetivo, perfil e restrições, Scan Seguro sem certificação falsa, Jejum com triagem e salvaguardas; **resolver proteção dos conteúdos privados do catálogo**. Não enviar à Emergent antes de consolidar os blocos e preparar roteiro de homologação.
