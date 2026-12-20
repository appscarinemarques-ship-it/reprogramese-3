# Matriz consolidada — estado do código, não de produção
| ID | Requisito | Evidência no repositório | Estado |
|---|---|---|---|
| LP01 | Landing V5 aprovada | frontend/src/pages/LandingPage.jsx + LandingMarkup.generated.js | integrada, navegador pendente |
| ADM01 | Admin, CRM, financeiro, IA, comunidade, Beta | backend/routes/admin*.py, community.py, frontend/src/pages/AdminPage.jsx, BetaFeedback.jsx | 27 checks simulados |
| NUT01 | Cards guiada/livre, favoritas, retirar lista da tela estratégica | NutricaoLivreSemanal.jsx | código + sintaxe |
| NUT02 | Receita completa e orientações existentes | MeuPlanejamento.jsx | código, navegador pendente |
| NUT03 | PDF/WhatsApp/cópia e lista guiada/livre | ShoppingList.jsx, shoppingExport.js, NutricaoGuiadaSemanal.jsx | código, exportação real pendente |
| COR01 | Identidade, cinco expressões, primeiro encontro, presença global | CoraChat.jsx, CoraHomeCard.jsx, coraExperience.js, public/branding/cora | código, homologação visual pendente |
| COR02 | Gaia, princípios CORA, personalidade e núcleos | cora_personality.py, cora.py | código, teste local, qualidade real pendente |
| COR03 | Biblioteca real e recomendações | cora_knowledge.py, cora_knowledge.generated.json | 9 obras, 149 capítulos, busca testada, revisão editorial/clínica pendente |
| COR04 | 84 contextos, links e ferramentas | cora.py, coraContext.js, coraExperience.js | teste de contexto local |
| COR05 | Memória explícita e privacidade | cora.py, CoraChat.jsx, perfil.py | notas da conta; Mongo real, memória automática pendentes |
| COR06 | Retrospectiva semanal | CoraChat.jsx WeeklyRetrospective | código, sintaxe, navegador pendente; somente local |
| COR07 | Versionamento e gestão de prompts | cora_admin.py, CoraAdminPage.jsx | código, integração real pendente |
| COR08 | Quotas e economia | cora.py, cora_knowledge.py, teste de ai_usage | teste simulado |
| COR09 | 100 cenários | controle-entrega/cora-2.0/cenarios.json | cenários criados, execução real pendente |
| COMP01 | Sete ferramentas, registro/edição/exclusão | BehaviorTools.jsx, behaviorTools.js | código, sincronização e navegador pendentes |
| COMP02 | Atalhos no programa e áreas existentes | MeuMomento.jsx, SemanaConteudo.jsx, NutriScan.jsx, MeuProgresso.jsx, MeuPlanejamento.jsx, NutricaoLivreSemanal.jsx | código, navegador pendente |
| PUB01 | Landing Cora 2.0 | Não alterada por decisão aprovada | após homologação |
| PUB02 | Voz e animações avançadas | Não implementadas | fase posterior |
A matriz detalhada anterior da Cora está em controle-entrega/cora-2.0/MATRIZ.md. Os manifestos originais e relatório de sobreposição estão na mesma pasta desta matriz.
