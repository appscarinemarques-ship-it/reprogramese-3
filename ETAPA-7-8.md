# Etapa 7.8 — Experiência pós-jornada

Base: `ReprogrAme-se_Etapa7_7.zip`. Release: `2026.12.13.24-continuidade`. Não publicar nem ativar cobrança antes da homologação.

## Implementação
- O painel inicial existente muda para a continuidade somente quando o modelo consolidado confirma as 12 semanas. Mantém a contagem de 84 microações, o reconhecimento das quatro fases e o acesso a todos os conteúdos. Não inicia novo ciclo, não cria uma Semana 13 e não zera o histórico.
- Uma projeção somente de leitura (`continuityStatus`) distingue: primeiros 30 dias; revisão sugerida a partir de 30 dias; manutenção após revisão salva; plano disponível sem datas suficientes; conclusão histórica sem plano detalhado no aparelho. O último caso oferece consulta à Semana 12, não uma promessa de restauração dos dados. Revisão é voluntária e pode ser realizada antes ou depois da data sugerida.
- Data de conclusão calculada pela última data válida das 84 atividades, usando calendário local e sem presumir datas ausentes ou futuras. Mantida a regra dos lembretes da Etapa 7.7. O HTML original da Semana 12 sugere sua própria revisão 30 dias após o Dia 7; em históricos fora de ordem essas datas podem divergir. A data na página inicial é a da jornada integral; validar esse caso na homologação.
- Reutiliza o plano original da Semana 12, inclusive edição, carta, rede de apoio, impressão e revisão; não copia relatos nem cria armazenamento novo. A verificação de revisão usa somente a existência de uma resposta de texto salva, não o conteúdo. Plano e revisão continuam locais e associados à conta. Lembretes não oferecem revisão se os dados detalhados estiverem indisponíveis.
- Após a jornada, a página inicial oferece Alimentação Livre pelo catálogo existente da Semana 12, planejamento existente mesmo se vazio, NutriScan, Cora, Meu Progresso e Biblioteca. O planejamento mantém a chave já existente da Semana 12, sem duplicação ou perda de receitas. A linguagem de continuidade também aparece no cartão da Cora; seu consentimento contextual permanece inalterado.
- Mantidos cartões, classes CSS, navegação global, preços, condições de assinatura e política de acesso. Nenhum HTML semanal, conteúdo editorial, imagem, fonte ou recurso clínico modificado. Não implementada nova assinatura, renovação, notificação externa ou sincronização remota do plano.

## Testes e limitações
- 24 conjuntos auxiliares Node executados com saída 0, incluindo novo teste de continuidade: limites de 29/30 dias, conclusão incompleta, registros históricos, revisão já salva, datas ausentes/inválidas/futuras, histórico fora de ordem, separação de contas, privacidade, ausência de gravações, integração estática de atalhos e lembretes.
- Sintaxe dos arquivos modificados conferida pelo parser TypeScript. As 84 prévias oficiais passaram no prebuild. O build integral falhou por falta de CRACO (`craco: not found`); o teste React atualizado não foi executado.
- Semana 12 real executada novamente no Chromium isolado com armazenamento simulado: sete dias, edição, rollback, bloqueio no mesmo dia, estado compartilhado, planejamento livre, plano de continuidade, revisão de 30 dias, impressão e largura móvel. Não é teste da integração React/API.
- A continuidade depende de dados presentes neste navegador. Não foi homologada a recuperação em outro aparelho, sincronização MongoDB, troca de conta na interface integrada, assinatura expirada/renovada, resposta real da Cora, responsividade e modo escuro do novo estado. Não afirmar que os recursos estão disponíveis após expiração da assinatura; mantida a proteção de acesso existente.

## Critérios de aceite no Emergent
1. Instalar dependências pelo lockfile e executar build e todos os testes React/API. Não reconstruir o layout.
2. Verificar transição 83/84 para 84/84, conclusão com histórico fora de ordem, ausência de datas e conclusão remota sem plano. Confirmar que a jornada incompleta nunca entra na manutenção e que dados anteriores permanecem intactos.
3. Testar relógio no limite de 30 dias, revisão antecipada, revisão tardia, edição da revisão, retorno após meses e fuso do aparelho. Confirmar a consistência da sugestão de revisão do HTML original em dados históricos atípicos.
4. Testar todos os atalhos reais, planejamento livre vazio e preenchido, Cora e consentimento, retorno aos conteúdos, acessibilidade, mobile/desktop, claro/escuro, troca de conta e logout. Validar mensagens e falha de armazenamento. Confirmar que o plano não é prometido quando indisponível e que nenhum relato privado é encaminhado automaticamente.
5. Validar elegibilidade da assinatura durante toda a manutenção. Manter preços e faturamento como aprovados. Homologar a sincronização antes de prometer recuperação em outro dispositivo. Notificações externas continuam desativadas.
6. Próxima etapa: 7.9, auditoria visual, acessibilidade e desempenho; depois 7.10, segurança, privacidade e pacote definitivo.
