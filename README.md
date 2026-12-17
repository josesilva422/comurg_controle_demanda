# Esteira PDSS — MVP visual (COMURG)

MVP **apenas visual e navegável** do PDSS — Processo de Desenvolvimento e Sustentação de Software da COMURG (Companhia de Urbanização de Goiânia). Serve para **mostrar à gestão como o processo funcionaria**. Não é a versão de produção.

> MVP de demonstração — dados fictícios — PDSS v0.1 (minuta para validação)

## Como rodar

Requisitos: Node.js 20 ou superior.

```powershell
npm install
npm run dev
```

Abra `http://localhost:5173`. Outros comandos:

| Comando | O que faz |
|---|---|
| `npm run build` | Checa os tipos (TypeScript) e gera a versão de produção em `dist/` |
| `npm run preview` | Serve a versão de `dist/` |
| `npm run teste:e2e` | Testes de ponta a ponta (Playwright) no navegador: fluxos principais no computador e versão de celular. Na primeira vez: `npx playwright install chromium` |
| `npm run teste:fluxo` | Teste de fumaça do motor: percorre a trilha de todos os tipos de demanda e confere segregação, bloqueios e dados de demonstração |

## Roteiro sugerido para a apresentação

**Antes de começar:** abra o site, clique em **Restaurar dados de demonstração** (barra lateral) e deixe "Visualizar como" em **Vitor**. Isso garante as 8 demandas de exemplo, os prazos relativos ao dia e o modelo recorrente de exemplo. Use um computador só durante a apresentação — os dados ficam no navegador.

1. **Painel** (como Vitor, visão "Todas"): números, demandas por fase e pendências por pessoa — Vitor concentra metade (gargalo).
2. **Paradas há mais tempo**: clique na **DEM-2026-0001** (parada há 9 dias com Vitor) → resumo da demanda. Troque para **Rafael** e envie um **alerta** ao Vitor; volte para **Vitor** → o alerta aparece em **Minhas pendências**.
3. **Painel por perfil**: troque para **Yuri** ou **TI Comurg** → o Painel abre em "Minhas demandas"; "Todas" mostra o conjunto.
4. **Aprovar com segregação**: como Vitor, em Minhas pendências, aprove a PDSS-08 da DEM-2026-0001. Abra a **DEM-2026-0003**: Vitor desenvolveu, então a aprovação passou para Rodrigo (aviso de segregação). Use **Imprimir / gerar PDF**.
5. **Regras de segurança**: na **DEM-2026-0002**, etapa 10, o "Não aplicável" aparece desabilitado (etapa obrigatória). Devolva a etapa; troque para **Abner** e veja o motivo no topo.
6. **Emergência e incidente**: **DEM-2026-0007** com regularização pendente e prazo ("Vence hoje", "Vencido há N dias"); **DEM-2026-0005 → 0006**, incidente que abriu uma correção vinculada.
7. **Nova demanda** (como Vitor):
   - no passo **Tipo de demanda**, mostre o **Ver fluxo** de um tipo e **retire uma etapa só para esta demanda**;
   - abra o modelo recorrente **"Melhoria no site institucional"** → cadastro completo já preenchido;
   - **Criar demanda com tipo próprio**: cadastro completo, **recorrente** (salva modelo) ou **pontual**;
   - na **Prévia da trilha**, mostre executor e aprovador de cada etapa; ao enviar uma etapa com campos vazios, o sistema avisa.
8. **Quadro**: em Demandas → Quadro, como **Vitor**, arraste a **DEM-2026-0001** para a fase seguinte → a janela pede a aprovação da etapa atual; ao aprovar, a demanda segue o fluxo.
9. **Cancelar demanda**: como **Regilson**, na **DEM-2026-0004** (devolvida), "Cancelar demanda" com justificativa.
10. **Processo (PDSS-00)** e **Matriz RACI**: referência do processo e **Decisões pendentes** — o que a gestão precisa validar.

"Restaurar dados de demonstração" volta tudo ao estado inicial. Para levar um cenário preparado a outro computador, use **Exportar dados** e, no outro navegador, **Importar dados**.

## O que o MVP demonstra

- **Tipos de demanda → trilhas**: sistema novo, evolução, correção, integração, incidente, infraestrutura/DNS e emergência, cada um com sua sequência de etapas.
- **As 20 etapas** com cabeçalho padrão, campos próprios, critério de conclusão e área de decisão (Aprovado / Devolvido / Não aplicável com justificativa).
- **Papéis**: só quem executa preenche; só o aprovador decide. O seletor "Visualizar como" troca a pessoa.
- **Segregação de funções**: ninguém aprova o próprio registro (Vitor → Rodrigo), com aviso visual; quem desenvolveu não autoriza a publicação; o autor do código não pode ser o revisor.
- **Bloqueios**: a PDSS-13 só é liberada com a PDSS-11 aprovada; as etapas 10 e 11 não podem ser dispensadas.
- **Proporcionalidade**: registro consolidado para risco baixo, trilha personalizável no cadastro (com regras: 10 e 11 não saem, 11 antes da 13) e regularização retroativa de emergências.
- **Trilha de auditoria** só de acréscimo, anexos simulados, matriz de rastreabilidade (PDSS-19), versão de impressão no layout do documento PDSS.
- **Gestão do fluxo**: Painel por perfil, resumo de demanda parada com **alerta ao responsável**, prazos vencidos destacados, **cancelamento** de demanda e aviso de **campos vazios** no envio.
- **Tipos de demanda flexíveis**: **Ver fluxo** em cada tipo, **retirar etapas só para uma demanda** e **cadastro completo com tipo próprio** — recorrente (modelo salvo) ou pontual.
- **Exportar e importar dados** para levar cenários entre computadores.
- **Lacunas visíveis**: selos "Papel proposto", "Responsável a definir" e "Proposta" onde a minuta ainda não decidiu.

## O que é simulado

- **Sem login**: o usuário é escolhido no seletor "Visualizar como".
- **Sem backend**: os dados ficam no `localStorage` do navegador.
- **Anexos**: só nome, tamanho e autor são registrados; o arquivo não é guardado.
- **PDF**: gerado pelo navegador (Imprimir → Salvar como PDF), a partir de CSS de impressão.
- **Notificações**: a pendência aparece em "Minhas pendências"; não há e-mail.
- Todas as demandas, sistemas e textos são **fictícios**.

## Documentação

- [docs/DOCUMENTACAO_TECNICA.md](docs/DOCUMENTACAO_TECNICA.md): arquitetura, modelo de dados, motor do fluxo, testes e publicação.
- [CHANGELOG.md](CHANGELOG.md): histórico de versões.
- [DECISOES.md](DECISOES.md): decisões tomadas e divergências em relação ao Kit PDSS.
- [CLAUDE.md](CLAUDE.md): regras do projeto para quem desenvolve com o Claude Code.

## Estrutura

```
src/config/pdss.ts      Configuração do processo: pessoas, etapas, campos, executores,
                        aprovadores, substitutos, trilhas e regras. TODA a lógica lê daqui.
src/lib/fluxo.ts        Motor do fluxo (funções puras): segregação, liberação, bloqueios,
                        decisões, auditoria.
src/data/types.ts       Modelo de dados.
src/data/repository.ts  Interface de persistência (implementação atual: localStorage).
src/data/seed.ts        Dados de demonstração, gerados executando o próprio motor.
src/store/useStore.ts   Estado global (Zustand).
src/pages/              Telas: Painel, Demandas, Detalhe, Etapa, Impressão, Nova demanda,
                        Pendências, Processo, RACI.
scripts/teste-fluxo.mjs Teste de fumaça do motor.
```

Para mudar um papel, um aprovador ou uma trilha, altere **apenas** `src/config/pdss.ts`.

## Próximos passos para produção

1. **Supabase com autenticação** (login institucional) substituindo o seletor "Visualizar como". Basta criar outra implementação de `Repository` em `src/data/repository.ts`.
2. **Permissões por linha (RLS)**: as regras de "quem preenche / quem aprova" aplicadas também no banco, não só na tela.
3. **Armazenamento de anexos** (Supabase Storage) com verificação de tipo e tamanho e varredura de segredos.
4. **Notificações por e-mail** quando uma etapa é liberada, devolvida ou fica parada.
5. **Integração com o SEI** para gerar o documento e colher a assinatura eletrônica.
6. Trilha de auditoria imutável no banco (tabela só de inserção) e relatórios gerenciais.
7. Validar com a gestão as **decisões pendentes** listadas na tela Processo (PDSS-00) e em `DECISOES.md`.

Fora do escopo deste MVP: backend, login real, e-mail, upload real, integração com SEI ou Git, multiempresa e gestão de contratos.

## Identidade visual

Cores, fonte (DM Sans) e marca oficiais do Manual de Identidade Visual da COMURG (Resolução nº 9/2026). A fonte DM Sans está em `src/assets/fonts` sob licença OFL (`src/assets/fonts/OFL.txt`).
