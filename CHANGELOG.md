# Changelog

Todas as mudanças relevantes da Esteira PDSS (MVP). Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/); versões no estilo [SemVer](https://semver.org/lang/pt-BR/). Os números de decisão citados estão no [DECISOES.md](DECISOES.md).

## [0.7.0] — 2026-12-17

### Adicionado
- **Resumo da demanda no Painel**: em "Paradas há mais tempo", clicar na demanda abre uma janela com etapa atual, responsável, dias parada, prazo e últimas movimentações.
- **Alerta ao responsável** (proposta): Rafael, Regilson e Vitor podem cobrar quem está com uma demanda parada há mais de 5 dias ou com prazo vencendo/vencido. O alerta aparece em "Minhas pendências" do destinatário até ser marcado como lido e fica na auditoria (decisão 48).

- **Ver fluxo** em cada tipo de demanda: janela com as etapas na ordem, fase, execução e aprovação.
- **Criar demanda com tipo próprio** (proposta): janela com o cadastro completo — dados da demanda, nome do tipo, fluxo (a partir de um tipo do PDSS) e risco. **Recorrente** salva tudo como modelo (só a gestão) e, nas próximas vezes, o card do modelo abre o cadastro já preenchido; **pontual** vale só para esta solicitação. Modelos aparecem também na tela Processo e vão no exportar/importar (decisões 49 e 50).

- **Retirar etapas para esta demanda** pela janela "Ver fluxo": o ajuste vale só para a demanda em registro, o tipo não muda e o card mostra o que foi retirado (decisão 51).

- **Arrastar no quadro**: soltar o card em outra fase abre uma janela com a etapa atual para completar e enviar, aprovar ou devolver; a demanda segue o fluxo normal (decisão 52).

- **Matriz RACI editável** (proposta): a gestão liga e desliga R, A, C e I por etapa; o sistema passa a usar a matriz para quem preenche e quem aprova, e mostra responsáveis, aprovadores, consultados e informados em cada etapa. Histórico de alterações e "Restaurar padrão do Kit" (decisão 55).
- **Testes de ponta a ponta com Playwright** (`npm run teste:e2e`): 24 testes, fluxos principais no computador e versão de celular.
- **Quadro mostra o caminho**: a janela do arraste lista as etapas que faltam até a fase de destino e com quem está cada uma; depois da ação, o card mostra "a caminho da fase X", quem precisa agir agora e quantas etapas faltam (decisão 54).
- **Versão para celular**: cabeçalho com logotipo, menu em ícones (com o número de pendências) e botão "Dados deste navegador" (exportar, importar, restaurar); listas em cartões no Painel ("Paradas há mais tempo"), em Demandas, nas etapas do detalhe e na Prévia da trilha; filtros de Demandas recolhidos em "Filtros"; quadro com uma fase por tela; botão "Dar andamento" no quadro em telas de toque, que não têm arrastar (decisão 53).

### Corrigido
- No celular a página ficava com 648 px de largura (o seletor "Visualizar como" e a tabela do Painel estouravam), e o navegador reduzia tudo. Também no tablet (768 px) o seletor estourava.
- Matriz RACI no celular: a coluna "Etapa" ocupava a tela e as letras R/A/C/I não apareciam.
- Título "Registro e evidências" encostado no primeiro campo do formulário da etapa.

### Alterado
- Exemplos dos campos da Nova demanda e do cancelamento passam a ser de demandas de tecnologia (melhoria no site, alteração de tela, inclusão de função, correção de erro).

## [0.6.0] — 2026-12-16

### Adicionado
- **Cancelar demanda** (proposta): o patrocinador encerra uma demanda que não vai seguir, com justificativa obrigatória. Novo status "Cancelada"; nenhuma etapa pode mais ser preenchida ou decidida (decisão 45).
- **Exportar e importar dados** na barra lateral, para levar o cenário de um navegador para outro (decisão 46).
- Aviso de **campos vazios** ao enviar uma etapa, com a lista do que ficou em branco; o aprovador vê o mesmo aviso (decisão 43).
- Situação do prazo de regularização: "Faltam N dias", "Vence hoje/amanhã" ou "Vencido há N dias" no detalhe, na etapa, nas pendências e no painel (decisão 44).
- **Painel por perfil**: Rafael, Regilson e Vitor abrem na visão geral; os demais em "Minhas demandas", com opção "Todas". A lista de Demandas ganhou o filtro correspondente (decisão 47).
- Testes de envio vazio, cancelamento, prazo, exportar/importar e painel por perfil no `npm run teste:fluxo`.

### Corrigido
- Prazo de regularização vencido aparecia como "(vencendo)".
- Etapas de regularização no detalhe vinham fixas no texto ("08, 09 e 12"); agora saem da trilha da demanda.

### Alterado
- Não é mais possível enviar para aprovação uma etapa sem nenhum campo preenchido.
- Quadro (kanban): a opção passa a ser "Mostrar concluídas e canceladas".
- Anexos só podem ser incluídos em demanda em andamento.

## [0.5.0] — 2026-12-16

### Adicionado
- `CLAUDE.md` com as regras do projeto para quem desenvolve com o Claude Code.
- `CHANGELOG.md` (este arquivo).
- Documentação técnica em [docs/DOCUMENTACAO_TECNICA.md](docs/DOCUMENTACAO_TECNICA.md).

## [0.4.0] — 2026-12-14

### Adicionado
- Repositório no GitHub ([josesilva422/comurg_controle_demanda](https://github.com/josesilva422/comurg_controle_demanda)).
- Publicação automática no GitHub Pages por GitHub Actions a cada push na `main`, com o teste de fluxo antes de publicar.
- Página `404.html` igual ao app, para links diretos às telas funcionarem no Pages.

### Corrigido
- Site em branco no GitHub Pages: o Pages servia o código-fonte cru. Agora publica a versão compilada, com rotas, logotipo, ícone, fontes e link de impressão funcionando no subendereço `/comurg_controle_demanda/`.

### Alterado
- Fontes DM Sans movidas de `public/fonts` para `src/assets/fonts`, para entrarem no build.

## [0.3.0] — 2026-12-14

### Adicionado
- **Trilha editável** na prévia da Nova demanda: incluir qualquer etapa, retirar e reordenar. Etapas 10 e 11 não podem sair, a 11 precisa vir antes da 13, sem etapas repetidas. A demanda ganha o selo "Trilha personalizada" e a auditoria registra o que mudou (decisão 42).
- Nome da etapa ao passar o mouse sobre os códigos das trilhas (Nova demanda e Processo).

### Alterado
- "Maria – Diretoria Operacional" substituída por um **Solicitante genérico** (área demandante) (decisão 40).
- Formato dos dados salvos na versão 2: dados de versões anteriores no navegador são trocados pelos de demonstração.

### Removido
- **Origem interna/terceiro**: passo do cadastro, filtro e coluna da lista e o rótulo "Evidência entregue pelo fornecedor" (decisão 41).

## [0.2.0] — 2026-12-11

### Alterado
- Conferência com o **Kit PDSS v0.1** (PDSS-00 a PDSS-20): textos de Execução e Aprovação com a redação exata dos documentos, nomes e descrições das fases do PDSS-00, cabeçalho "COMURG / ENGENHARIA DE SOFTWARE / PROPOSTA" e rótulos do modelo na tela e na impressão (decisões 32 a 39).
- Regra do PDSS-00: quando Vitor desenvolve, Rodrigo também aprova a revisão (07) e a publicação (13), além da 06 e da 11 (decisão 33).
- PDSS-17 mostra a aprovação como no documento; a regra provisória do MVP aparece com o selo "Regra do MVP".
- PDSS-18: o campo "Exige correção de software?" fica marcado como "Campo do sistema" e não sai na impressão.

### Removido
- José (DPO) e a consulta ao DPO nas etapas 03, 10 e 18 (decisão 25).

## [0.1.0] — 2026-12-11

### Adicionado
- Primeira versão do MVP: Vite + React + TypeScript + Tailwind, com identidade visual oficial da COMURG.
- Configuração do processo em `src/config/pdss.ts`: 20 etapas, papéis, substitutos e 7 tipos de demanda com suas trilhas.
- Motor de fluxo: segregação de funções, bloqueio da 13 sem a 11 aprovada, etapas 10 e 11 não dispensáveis, registro consolidado (risco baixo), regularização de emergência (5 dias úteis, proposta), incidente que abre correção vinculada e trilha de auditoria só de acréscimo.
- Telas: Painel, Minhas pendências, Demandas (tabela e quadro), Detalhe da demanda, Formulário da etapa, Impressão, Nova demanda, Processo (PDSS-00) e Matriz RACI.
- Seletor "Visualizar como" para simular cada pessoa.
- 8 demandas de demonstração e botão "Restaurar dados de demonstração".
- Teste de fumaça do motor (`npm run teste:fluxo`).
- `README.md` e `DECISOES.md`.

[0.7.0]: https://github.com/josesilva422/comurg_controle_demanda/compare/4a5912d...main
[0.6.0]: https://github.com/josesilva422/comurg_controle_demanda/compare/7199909...4a5912d
[0.5.0]: https://github.com/josesilva422/comurg_controle_demanda/commit/7199909
[0.4.0]: https://github.com/josesilva422/comurg_controle_demanda/commit/cb0665d
[0.3.0]: https://github.com/josesilva422/comurg_controle_demanda/commit/3207847
