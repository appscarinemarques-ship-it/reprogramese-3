# Etapa 7.6 — Retorno acolhedor após ausência

Base: ReprogrAme-se_Etapa7_5.zip. Release: 2026.12.13.22-retomada. Pacote cumulativo para homologação privada.

## Implementação
- Um único metadado local por conta validada (`journey_return_visit_v1`, namespace `rp:v2` existente), contendo apenas a última visita visível e um indicador de convite pendente. Não é registro clínico nem fonte de conclusão. A visita é registrada no shell autenticado, após os guards de acesso/configuração, em todas as rotas do produto. A página aberta em primeiro plano é considerada acesso: atualização a cada minuto, ao voltar o foco e ao tornar a página visível. Abas ocultas não atualizam o horário. Não há rastreamento de cliques, envio ao backend ou integração de analytics.
- Decisão provisória: cinco períodos de 24h sem visita visível. O primeiro acesso e registros inválidos, indisponíveis ou com horário futuro não disparam convite. A detecção começa quando a versão é usada; não reconstrói ausências anteriores, nem sincroniza aparelhos. O indicador pendente persiste no mesmo navegador até a confirmação/dispensa; alterações de outras abas são observadas. O armazenamento local é uma aproximação da última visita, não uma medida de atenção real.
- O cartão existente da jornada diária apresenta a mensagem de retorno e reutiliza seu botão principal para continuar no dia elegível; quando o dia ainda não está liberado, mantém a opção de revisão. Não altera regras de tempo, ordem personalizada, atividades, respostas ou progresso. O convite não aparece na jornada já concluída; a experiência pós-jornada fica para 7.8.
- O atalho de ajuda abre a Cora já existente, sem enviar mensagem, dados de ausência ou contexto automaticamente. O consentimento contextual permanece como na 7.3. O atalho de consulta abre o conteúdo semanal atual pela rota existente, e não cria uma segunda jornada. Continuar ou Agora não confirma/dispensa o convite. Abrir Cora ou consultar conteúdo não o dispensa. Durante o retorno, o cartão separado da Cora é substituído pelo atalho de ajuda, evitando redundância; o chat permanece disponível.
- Mantidos os tokens de tema, conteúdos, 12 HTMLs, 84 experiências e estrutura comercial. Release PWA atualizada.

## Testes
- 22 conjuntos auxiliares JavaScript aprovados (`evidencias/etapa7-6/regressao.txt`), incluindo retorno após 5/15 dias, limite, registro inválido, primeiro acesso, dispensa, novo retorno, isolamento entre contas, falha de armazenamento e invariância do progresso. As ligações de UI e visibilidade foram verificadas estaticamente.
- Pré-build com Acorn disponível globalmente: 84 prévias conferidas. Build completo bloqueado por CRACO ausente (`build.txt`). Sintaxe JS/JSX e CSS verificadas (`sintaxe.txt`). Um teste React de retomada foi escrito, mas não executado. Não houve captura real do cartão, teste integrado de múltiplas abas, comparação visual, autenticação de produção ou sincronização entre aparelhos.

## Aceite no Emergent
1. Instalar dependências, executar build e suíte React; testar primeira visita, 4/5/15 dias, aba oculta/visível, duas abas, reload, troca de contas, storage bloqueado e relógio alterado.
2. Simular ausência com recomendação personalizada das semanas 1 e 3, atividade pendente, espera pelo próximo dia, semana anterior incompleta e jornada finalizada. Conferir que o botão abre a atividade elegível sem modificar progresso, e que dispensa persiste.
3. Conferir que consulta abre conteúdo semanal atual; ajuda abre a Cora sem enviar informação ou iniciar solicitação automaticamente. Validar consentimento, acessibilidade por teclado e responsividade/contraste nos dois temas.
4. Manter todas as pendências de homologação comercial, proteção de conteúdo premium, privacidade, MongoDB, integrações e segurança. Não publicar nem ativar cobrança antes do aceite.

Próxima etapa: 7.7 — Integração dos lembretes existentes.
