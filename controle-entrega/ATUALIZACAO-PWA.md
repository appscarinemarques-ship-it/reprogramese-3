# Atualização de entrega — release 2026.12.13.27-pwa
Base: pacote mestre integral, 1.275 arquivos. A versão anterior permanece como backup.

- Removida a referência a uma captura de tela inexistente (não foi fabricada imagem).
- Reutilizado o ícone oficial de 96 px nos dois atalhos e o de 192 px no fallback do service worker.
- Atalhos Receitas e Planejador direcionam à rota existente /fluxo-4d e à visão correspondente da semana atual, com fallback seguro. Redirecionamento da rota legada /nutricao; sem novos formulários ou mudanças de regras da jornada. Sessão expirada continua sujeita ao login normal, com retorno à página inicial.
- Atualizados os identificadores de release e as instruções de homologação.
- 25/25 conjuntos JavaScript aprovados, incluindo 24 destinos de atalhos (12 semanas x 2 visões), fallback e referências locais. Service worker passou em node --check.
- Build React tentou executar prebuild, mas Acorn não está instalado no ambiente local; não foi possível validar renderização, instalação PWA real ou fluxo completo após login. Não publicar nem habilitar pagamento. A auditoria anterior é histórica; suas pendências de manifesto foram corrigidas no código, não homologadas em produção.
- Os nove ebooks mantêm draft_review_required; permanecem as demais pendências clínicas, jurídicas, comerciais e operacionais.
- A falha de download no navegador não foi reproduzida aqui; não há evidência de corrupção do ZIP.

Preservação: 1263 arquivos anteriores idênticos, 12 modificados, 4 novos, zero removidos. 12 HTMLs semanais e 677 ativos visuais/mídia preservados.

Arquivos modificados:
- `00-COMECE-AQUI.md`
- `DEPLOY-EMERGENT.md`
- `PROMPT-EMERGENT-ENTREGA-MESTRE.txt`
- `controle-entrega/INVENTARIO-SHA256.txt`
- `controle-entrega/MATRIZ-DE-ACEITE.md`
- `frontend/public/index.html`
- `frontend/public/manifest.json`
- `frontend/public/release.json`
- `frontend/public/sw.js`
- `frontend/src/App.js`
- `frontend/src/pages/Home.jsx`
- `frontend/src/utils/nutricaoMode.js`
