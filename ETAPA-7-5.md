# Etapa 7.5 — Reconhecimento das quatro fases

Base: ReprogrAme-se_Etapa7_4.zip. Release: 2026.12.13.21-fases. Pacote cumulativo para homologação privada.

## Alterações
- Uma projeção de leitura das semanas concluídas, sem persistência ou novas regras de desbloqueio. Cada fase tem exatamente três semanas próprias e só é reconhecida quando as três estão concluídas. A jornada completa exige as 12. Conclusões antigas são preservadas mesmo com lacunas; uma fase concluída fora de ordem não implica conclusão das anteriores. Não se utiliza ponteiro cronológico, tempo de acesso, pontuação ou registro clínico como prova de conclusão.
- No cartão de evolução da página inicial, a lista das quatro fases mostra o total reconhecido e a quantidade de semanas concluídas de cada uma. No cartão de fase existente do Método 4R, mensagem editorial específica aparece quando a fase está concluída. Não há novo menu, modal, fluxo, medalha, formulário, evento de salvamento ou modificação de fechamento semanal. As mensagens reconhecem a participação registrada, não afirmam melhora clínica ou habilidades demonstradas.
- Os nomes e descrições existentes foram movidos para o módulo compartilhado. As cores e fontes utilizam os tokens oficiais. A lista reutiliza a projeção de progresso da página inicial, e os cartões de fase usam o progresso consolidado existente. A jornada é remontada na troca de userId para evitar reutilização de estado de outra conta. A sincronização e autorização reais ainda devem ser verificadas.
- Mantidos os HTMLs semanais, as 84 experiências originais, os planos, a Cora, Meu Progresso, a navegação, o acesso à continuidade, os fechamentos existentes e o Mapa de Cuidados opcional. Versão PWA atualizada pelo mecanismo anterior.

## Testes e limitações
- 21 conjuntos auxiliares JavaScript executados com sucesso, incluindo o novo teste de 4.096 combinações de semanas e 16.384 decisões de fase, duplicações, valores inválidos, lacunas, conclusões antigas, registros editoriais, troca de conta simulada e verificação de ligação dos componentes. Ver `evidencias/etapa7-5/regressao.txt`.
- Pré-build: 84 prévias originais conferidas. Build completo: falhou por ausência de CRACO no ambiente. Ver `build.txt`. Análise sintática dos arquivos de código alterados e CSS: ver `sintaxe.txt`.
- Dois testes React adicionais foram escritos, mas não executados, pois React/CRACO não estão disponíveis no ambiente. Não houve renderização real do novo cartão, comparação visual ou teste de modo escuro. Não há evidência de segurança de produção ou de autenticação real nesta etapa.
- Comparação SHA-256 com o ZIP anterior: ver `preservacao.txt`.

## Critérios de aceite no Emergent
1. Instalar dependências, executar build e testes React, abrir a página inicial com 0, 2, 3, 6, 9 e 12 semanas concluídas. Conferir os quatro estados e a mensagem de continuidade. Testar lacunas e conclusão fora da ordem, sem liberar fases futuras indevidamente.
2. Concluir o último dia das semanas 3, 6, 9 e 12. Voltar ao início, abrir o Método 4R e conferir o mesmo reconhecimento, inclusive após atualização e troca de conta. Não adicionar nova tela, tarefa ou armazenamento para reconhecimento. Preservar a opção de rever Mapa de Cuidados e o plano de continuidade.
3. Conferir estados de autenticação, respostas remotas tardias, histórico local/remoto, responsividade e temas claro/escuro. Não inferir melhora clínica. Preservar todos os 12 HTMLs e o layout anterior; validar contraste, legibilidade e navegação por teclado.
4. Todas as pendências de homologação comercial, segurança, MongoDB e integrações externas permanecem obrigatórias. Não publicar nem ativar cobrança.

Próxima etapa: 7.6 — Experiência de retorno após ausência.
