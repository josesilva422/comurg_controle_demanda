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
| `npm run teste:fluxo` | Teste de fumaça do motor: percorre a trilha de todos os tipos de demanda e confere segregação, bloqueios e dados de demonstração |

## Roteiro sugerido para a apresentação

1. **Painel**: números, demandas por fase, quem está segurando (Vitor concentra metade das pendências) e a demanda parada há 9 dias.
2. **Visualizar como** (topo): troque para *Vitor* e abra **Minhas pendências** → aprove a PDSS-08 da DEM-2026-0001.
3. Abra a **DEM-2026-0002** (integração) como Vitor: o achado de segurança está registrado e o botão "Não aplicável" aparece **desabilitado** na etapa 10. Devolva a etapa; troque para *Abner* e veja o motivo no topo.
4. **DEM-2026-0003**: registro consolidado (risco baixo). Vitor desenvolveu, então a aprovação passou para Rodrigo (aviso de segregação). Use **Imprimir / gerar PDF**.
5. **DEM-2026-0007**: emergência publicada com **regularização pendente** e prazo vencendo.
6. **DEM-2026-0005 → 0006**: incidente que abriu automaticamente uma correção vinculada.
7. **Nova demanda**: o assistente mostra a **prévia da trilha** com executor e aprovador de cada etapa, e permite **editar a trilha** (incluir, retirar e reordenar etapas).
8. **Processo (PDSS-00)** e **Matriz RACI**: referência e lacunas ("Decisões pendentes", selos amarelos).

"Restaurar dados de demonstração" (barra lateral) volta tudo ao estado inicial. Para levar um cenário a outro computador, use **Exportar dados** e, no outro navegador, **Importar dados**.

## O que o MVP demonstra

- **Tipos de demanda → trilhas**: sistema novo, evolução, correção, integração, incidente, infraestrutura/DNS e emergência, cada um com sua sequência de etapas.
- **As 20 etapas** com cabeçalho padrão, campos próprios, critério de conclusão e área de decisão (Aprovado / Devolvido / Não aplicável com justificativa).
- **Papéis**: só quem executa preenche; só o aprovador decide. O seletor "Visualizar como" troca a pessoa.
- **Segregação de funções**: ninguém aprova o próprio registro (Vitor → Rodrigo), com aviso visual; quem desenvolveu não autoriza a publicação; o autor do código não pode ser o revisor.
- **Bloqueios**: a PDSS-13 só é liberada com a PDSS-11 aprovada; as etapas 10 e 11 não podem ser dispensadas.
- **Proporcionalidade**: registro consolidado para risco baixo, trilha personalizável no cadastro (com regras: 10 e 11 não saem, 11 antes da 13) e regularização retroativa de emergências.
- **Trilha de auditoria** só de acréscimo, anexos simulados, matriz de rastreabilidade (PDSS-19), versão de impressão no layout do documento PDSS.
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
