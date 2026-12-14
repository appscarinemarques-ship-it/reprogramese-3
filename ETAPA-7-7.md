# Etapa 7.7 — Lembretes inteligentes

Base: ReprogrAme-se_Etapa7_6.zip. Release: 2026.12.13.23-lembretes. Não publicar ou ativar cobrança antes da homologação.

## Alterações
- Substituição do gerenciador de notificações legado, que inferia conclusão de semanas pela idade da fase, pelo componente existente `SistemaNotificacoes`, montado exclusivamente no painel inicial. O acesso “Meus lembretes” usa o modal existente `NotificationSettings` e as mesmas rotas/coleção de preferências. Não há um novo sistema de progresso.
- Opt-in separado, desativado por padrão mesmo para quem já possuía `push_enabled`. Horário inicial 08:00, ajustável, no fuso local do aparelho. Uma janela de duas horas após o horário escolhido, sem envio acumulado. Pausa de sete dias com expiração automática, retomada manual e opção de desativar. O backend confirma a gravação antes da interface anunciar sucesso.
- Uma mensagem diária por conta/navegador, usando registro de entrega segregado e Web Locks quando disponível; sem travas entre dispositivos. A falha de leitura das preferências impede o envio; a falha de gravação do registro local também. Sem reenvio automático das notificações anteriores. Abas sem Web Locks podem competir; testar isso na homologação.
- Prioridade: revisão de 30 dias, conclusão de fase no dia correspondente, atividade diária elegível. A revisão requer conclusão integral e datas reais das 84 ações, pelo menos 30 dias a partir da última conclusão registrada e ausência de revisão já salva. Fases exigem três semanas concluídas e datas de todas as 21 atividades. Sem datas suficientes (ex.: migração de aparelho), não inferir datas. O atalho utiliza navegação existente. Não notifica uma ação bloqueada, já concluída ou uma jornada encerrada como se fosse pendente. A retomada após ausência já tem seu cartão acolhedor na Etapa 7.6; evita-se outro alerta diário nesse estado.
- JWT nas consultas/alterações de preferências; validação explícita de proprietário nos handlers existentes, validação de horário e duração da pausa. Falha real de envio não pode ser reportada como sucesso pelo endpoint de teste. Não transmite dados de saúde, relatos ou respostas à IA. O armazenamento local de entrega não contém o texto dos relatos nem modifica o progresso.
- O backend anterior continha apenas serviços push/WhatsApp desativados. O antigo modal anunciava inscrição, teste e lembretes personalizados que não tinham entrega confirmada (a API nem persistia a lista `reminders`). Substituí esses controles por configuração funcional de lembretes internos, com aviso explícito de indisponibilidade dos canais externos. Os campos legados no banco e endpoints anteriores foram preservados, sem migração automática de consentimento. Não se implementou push externo, agendador no servidor ou WhatsApp. A nova configuração é acessível na página inicial e não altera a navegação global.

## Testes realizados
- 23 conjuntos auxiliares Node aprovados (`evidencias/etapa7-7/regressao.txt`), incluindo testes novos de consentimento, horário, pausa, espera, ausência, marcos, revisão, isolamento e deduplicação.
- 5 testes unitários Python aprovados (`backend.txt`), incluindo validação Pydantic, defaults, serviços desativados e checagem estática de autorização.
- Sintaxe dos arquivos JS/JSX/Python alterados verificada (`sintaxe.txt`). Prévia editorial 84/84 confirmada usando Acorn disponível no ambiente (`build.txt`).
- Testes React atualizados para substituir expectativas legadas; não executados porque CRACO e dependências não estão instalados. Build completo falhou com `craco: not found`. Nenhum teste de entrega externa ou MongoDB real executado.

## Aceite no Emergent
1. Instalar dependências pelo lockfile e executar build, testes React e API com MongoDB real; verificar que uma conta não consulta nem altera as preferências de outra.
2. Verificar modal em celular/desktop, modo claro/escuro, teclado, fechamento, mudança de horário, pausa, retomada e feedback de erros.
3. Simular relógio, aba oculta, navegador sem Web Locks, duas abas e dois aparelhos; confirmar não duplicar lembretes e que links abrem atividade elegível/Meu Progresso/plano oficial. Testar migração de dados históricos sem datas e revogação da sessão.
4. Se desejar notificação com app fechado, configurar provedor, VAPID e agendador real sob opt-in explícito, segurança e deduplicação no servidor, testar em aparelhos e revisar privacidade. Não anunciar canais externos até comprovar entrega. Revisão em 30 dias não é enviada com app fechado neste pacote.
5. Manter os conteúdos, preços, navegação e integrações consolidados; seguir 7.8 (experiência pós-jornada), depois 7.9/7.10. Nenhuma alteração dos HTMLs semanais.
