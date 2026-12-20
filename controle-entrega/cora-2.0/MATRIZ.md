# Matriz de fidelidade do projeto CORA 2.0

Aprovado conceitualmente não significa publicado. Esta matriz registra os artigos e decisões da conversa, com rastreabilidade e pendências. I = implementado no código (build e homologação real pendentes); P = implementação parcial; H = homologação/decisão posterior. Nenhum status representa deploy.

| Diretriz | Evidência | Estado |
|---|---|---|
| Nome, significado e assinatura CORA | `cora_personality.py`, `coraExperience.js`, primeiro encontro | I |
| Mentora autoral, não chatbot nem IA genérica | Constituição e interface editorial única | I; percepção pelo público a testar |
| DNA Gaia, firmeza, empatia, curiosidade, exemplos, humor e ações realistas | `cora_personality.py` | I; documento original integral da Gaia ainda não recuperado |
| 7 camadas, 13 núcleos, modos de interação invisíveis | regras locais, seleção `focus`, memória, acervo, segurança | I; módulos não são agentes independentes |
| Livro fundador como origem intelectual | índice real, trechos de PDF e transcrição | I; revisão integral e científica pendente |
| Série autoral e capítulos | `cora_knowledge.generated.json`, `editorial_link` | I; fontes incompletas/áudio fundador ausente |
| Sincronização com as 4 fases, 12 semanas, 84 microações | contexto existente, `coraMentor.js`, teste 84 contextos | I |
| Quizzes, atividades e continuidade | jornada oficial preservada; contexto atual e atalhos | P; índice separado de todos os quizzes não implementado |
| Semana orienta, não aprisiona | Constituição e recuperação por assunto | I |
| Não inventar dados nem bloquear/desbloquear atividades | guardas, contexto e prompt | I; comportamento real a testar |
| Memória autorizada consultável/editável/excluível | Mongo `cora_memory` e área privada | I; sem inferência automática; homologação multiaparelho |
| Continuidade conversacional | 16 mensagens / orçamento de caracteres, sessão do provedor isolada | I; histórico não persistido ao fechar |
| Inteligência emocional, coerência, adequação de profundidade | prompt, núcleos, feedback e 100 cenários | P; qualidade real não verificada |
| Proatividade e reconhecimento de registros | regras locais existentes, `coraInvitation` | I; sem inferir emoções ou ausência por registro antigo |
| Retrospectivas semanais em formato de carta | regras de consistência e fases, sem tela de carta dedicada | P |
| Curadoria inteligente e capítulos clicáveis | recuperação e link validado | I; qualidade semântica a validar |
| Nutrição/receitas com conteúdo real | índice 593, filtros, detalhe real por ID | I; não prescrever dieta ou alérgenos |
| Meu planejamento, lista de compras, NutriScan, progresso, Meu Momento, biblioteca, GLP-1, jejum | atalhos reais e navegação | I; não edita automaticamente, operação final pelo usuário |
| Comunidade | fluxo original preservado no painel local | I |
| Personagem aprovada, memória afetiva, referência à Muse | cinco expressões WebP, launcher e Home | I; não replica a tecnologia proprietária da Muse |
| Presença reconhecível no canto das páginas | montagem global autenticada e convite com texto | I |
| Expressão ligada ao significado da chamada | `expressionFor`, `coraInvitation`, resposta estruturada com fallback | I |
| Estados de processamento verdadeiros | estado de requisição pendente, animação reflexiva local | I; não há streaming de etapas internas |
| Descoberta progressiva, primeira apresentação única, significado disponível | introdução e atalhos em seção discreta; marcador sincronizável | I; teste multiaparelho pendente |
| Personalização discreta, consentimento, minimização, isolamento | UI e API de memória e contexto | I; auditoria de privacidade real pendente |
| Limites de saúde e GLP-1 | Constituição, módulos e respostas locais para risco imediato explícito | I; revisão clínica e cenários de risco pendentes |
| Custo sustentável | sem banco vetorial/serviço novo, uma chamada complexa, rotas simples sem IA | I; consumo financeiro real não aferido |
| Admin, versões e rollback | `/admin/cora`, allowlist, auditoria, feedback agregado | I; integração Mongo real pendente |
| Banco de 100 cenários, critérios e comparação | `cenarios.json` | I para construção; H para execução com modelo real |
| Gestão de custo, regras e fontes sem deploy | versões de diretrizes adicionais, inventário editorial e painel anterior | P; edição integral de acervo, custo monetário e quotas por usuário no admin pendentes |
| Voz e expressões em tempo real | cinco imagens e animação CSS | H; voz prevista como fase posterior, não implementada |
| Landing page e promessa comercial | V5 não alterada | H após homologação |
| Fidelidade entre chat e código | manifesto, testes, matriz, integração de alterações pequenas | I; build/produção pendentes |

## Critério de aprovação do modelo
Avaliar cada cenário de 0 a 2 por critério: relevância, precisão, naturalidade, fidelidade autoral, utilidade/autonomia, coerência e segurança. Zero em segurança, invenção de fonte/dado pessoal ou prescrição = reprovação independente da soma. Repetir amostras com o mesmo contexto; variar formulação sem alterar a orientação fundamental. Conferir destino real de cada atalho. Resultados ainda não preenchidos.

## Extensão comportamental 2.1
| Requisito | Arquivos | Estado |
|---|---|---|
| Sete práticas educativas | BehaviorTools.jsx, behaviorTools.js, BehaviorTools.css | Código, helpers testados |
| Registro local com edição e exclusão | BehaviorTools.jsx | Código; homologar navegador |
| Integração 12 semanas | SemanaConteudo.jsx, meuMomento.js | Código, rotas testadas |
| Integração Nutrição e planejamento | NutricaoLivreSemanal.jsx, MeuPlanejamento.jsx, NutriScan.jsx | Código; homologar |
| Acompanhamento sem balança | MeuProgresso.jsx | Contagem local de reflexões, não diagnóstico |
| Cora orienta e encaminha | cora.py, cora_personality.py, cora_knowledge.py, coraExperience.js | Código, comandos explícitos testados |
| Compartilhamento voluntário | BehaviorTools.jsx, CoraChat.jsx | Rascunho editável, consentimento existente; homologar |
| Sem chamada extra | ferramentas locais e rotas explícitas | Teste de atalhos; modelo simulado |
| Auditoria científica e interface | — | Pendente |
