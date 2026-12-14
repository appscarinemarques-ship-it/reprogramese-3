# Etapa 7.3 — Cora contextual

Base: ReprogrAme-se_Etapa7_2.zip. Release 2026.12.13.19-cora. Esta entrega não autoriza publicação ou cobrança.

## Implementação
- Mantido um único chat Cora no Home e o atalho existente. Não foi criado outro chat nem alterada a navegação das semanas.
- Corrigido o envio de JWT em todas as chamadas de rede do componente Cora. Eliminada a busca automática de contexto pessoal na abertura. Boas-vindas locais; convite continua usando a rota original autenticada.
- Contexto da jornada opcional por conversa, desligado inicialmente. Ao enviar uma pergunta ou ação rápida, a mesma função homeJourney calcula semana, dia, atividade (inclusive ordem das semanas 1/3), espera e conclusão. Nenhuma nova gravação de progresso. O cliente envia apenas coordenadas estruturadas; o servidor consulta a projeção editorial canônica, não aceita títulos ou tarefas arbitrárias enviados pelo navegador. A projeção é gerada junto com a do frontend a partir dos 12 HTMLs; não é uma nova fonte editorial.
- A ação rápida Minha jornada de hoje aparece com consentimento e usa o mesmo chat. Estado de espera não gera nova tarefa; estado completo orienta a consultar o plano de continuidade. O modelo recebe uma orientação explícita de não desbloquear, concluir ou alterar atividades. Não há ferramenta de escrita da jornada na Cora.
- Contexto enviado à IA: seção genérica permitida e, se autorizado, semana, dia, fase, estado e título/microtarefa oficiais. Não são anexados automaticamente nome, ID, sintomas, medidas, uso de GLP-1, respostas, relatos, preferências ou carta pessoal. Perguntas digitadas e até seis mensagens recentes são enviadas ao provedor; informações que a própria pessoa escrever podem constar nesses textos. Seções GLP-1 são neutralizadas no contexto externo. A revogação cancela a espera local, descarta respostas tardias, limpa o histórico exibido e não reenvia o contexto nas próximas chamadas. Não garante cancelamento do processamento externo nem exclusão de dados já enviados.
- Sessão do provedor usa identificador aleatório por solicitação (não contém ID da conta); continuidade textual por histórico explícito. Timeout de 25s no servidor/30s no cliente. Ausência de chave ou falha gera aviso, sem resposta inventada. Nenhuma chave incorporada ao pacote.
- Prompt de sistema em português brasileiro: escopo educativo, acolhimento, sem diagnóstico, prescrição, ajuste de medicamento, promessas ou manipulação de progresso. Segurança clínica do modelo requer avaliação real; prompt não é garantia absoluta. A funcionalidade anterior de sugestões do catálogo foi mantida e continua dependente de homologação.
- Único ajuste visual novo: controle de autorização e aviso de privacidade no chat, ação rápida contextual e altura máxima adaptada ao espaço do dispositivo. Não alterados os conteúdos das semanas, paleta ou navegação global.

## Verificações executadas
- 19 conjuntos JS (18 anteriores e novo cora-context), aprovados. Após ajuste de revogação, o teste específico e análise sintática do JSX foram repetidos com sucesso.
- Teste de backend com autenticação e provedor simulados: 84 contextos canônicos, personalização, validação estrita, espera/revisão/conclusão, ausência de campos sensíveis, recusa de conta de terceiros e ausência de autenticação, opt-out, ID opaco da sessão, ação rápida, histórico e indisponibilidade da chave.
- 15 cenários anteriores de transições do servidor repetidos e aprovados com banco simulado.
- Conferência da geração das 84 prévias (frontend/backend) com os HTMLs originais, `node scripts/generate-daily-preview.mjs --check --check-server` a partir do frontend. Na implantação separada, a conferência do servidor deve ocorrer com o repositório completo.
- Análise sintática dos arquivos JS/JSX modificados e compilação sintática Python. O primeiro teste isolado do backend falhou por reimportação de classe Pydantic no harness simulado; corrigido o harness e repetido com sucesso.
- SHA-256: 1174 arquivos anteriores intactos, 8 alterados, 0 removidos. 12 HTMLs semanais idênticos ao checkpoint anterior.

## Limitações e homologação obrigatória
Não houve teste com serviço de IA real, autenticação JWT real, MongoDB ou renderização integrada do React nesta etapa. Sem credenciais e dependências instaladas não se confirma resposta efetiva, UX, responsividade nem comportamento em produção. O contexto local é indicativo, não prova de autorização ou verdade clínica. A IA não recebe a íntegra de todo material pedagógico, apenas a prévia oficial; não foi implementado envio automático de dados clínicos, preferências, dificuldades ou plano privado, por minimização de dados. Consentimento do componente não substitui base legal, política de privacidade, análise de retenção e contratos do provedor. Revisar segurança clínica (incluindo respostas sobre GLP-1 e sintomas), limites de consumo/rate limiting, catálogo e proteção de conteúdos, junto com as pendências anteriores.

### Critérios de aceite no Emergent
1. Instalar e compilar frontend; configurar EMERGENT_LLM_KEY exclusivamente no servidor.
2. Entrar com duas contas de teste. Verificar JWT de convite, chat e ações rápidas e que conta A não tem acesso a B. Testar expiração, logout e ausência de assinatura.
3. Simular semana 1 com sódio recomendado e semana 3 com respiração/movimento: comparar o título/atividade real com o contexto da Cora. Testar espera diária e jornada completa. Não permitir alteração do progresso via chat.
4. Confirmar no tráfego que a autorização desligada não envia a jornada e que a revogação limpa histórico contextual inclusive durante uma solicitação. Verificar que o provedor não recebe ID e campos privados automaticamente, revisar retenção e informações legais.
5. Testar perguntas reais em português e tentativas de alterar as regras. Verificar respostas não diagnósticas, atendimento urgente quando necessário, não inventar receitas/tarefas, falha/timeout sem falsa resposta.
6. Conferir o mesmo chat e atalho em celular, computador e modo escuro. Verificar aviso de privacidade, navegação por teclado e se o chat não cobre a atividade principal. Não reconstruir a interface.
7. Executar regressões e homologar os bloqueios das etapas anteriores antes de qualquer publicação.

Próxima etapa: 7.4 — Refinamento do Meu Progresso, sem criar novos registros concorrentes.
