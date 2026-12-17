# Documentação técnica — Esteira PDSS (MVP)

Sistema web que implementa o **PDSS — Processo de Desenvolvimento e Sustentação de Software da COMURG** como uma esteira de demandas: cada demanda percorre uma trilha de etapas (os documentos PDSS-01 a PDSS-20), e cada etapa é preenchida por um executor e decidida por um aprovador.

Este é um **MVP de demonstração**: não há backend nem login. Os dados ficam no navegador (`localStorage`) e as pessoas são simuladas pelo seletor "Visualizar como".

- Site: https://josesilva422.github.io/comurg_controle_demanda/
- Repositório: https://github.com/josesilva422/comurg_controle_demanda
- Uso e roteiro de apresentação: [README.md](../README.md) · Decisões: [DECISOES.md](../DECISOES.md) · Histórico: [CHANGELOG.md](../CHANGELOG.md)

---

## 1. Stack

| Camada | Tecnologia |
|---|---|
| Build e servidor de desenvolvimento | Vite 8 |
| Interface | React 19 + TypeScript 7 |
| Estilo | Tailwind CSS 4 (plugin do Vite), tokens da identidade COMURG em `src/index.css` |
| Rotas | React Router 7 (`BrowserRouter`) |
| Estado global | Zustand 5 |
| Ícones | lucide-react |
| Lint | oxlint |
| Publicação | GitHub Actions → GitHub Pages |

Não há dependência de backend, banco, API externa ou biblioteca de gráficos (os gráficos do painel são HTML/CSS).

## 2. Como rodar

Requisito: Node.js 20 ou superior (o CI usa Node 22).

| Comando | O que faz |
|---|---|
| `npm install` | Instala as dependências |
| `npm run dev` | Servidor de desenvolvimento em `http://localhost:5173/` (na raiz) |
| `npm run build` | Checa os tipos (`tsc -b`) e gera `dist/` para o subendereço do Pages |
| `npm run preview` | Serve `dist/` em `http://localhost:4173/comurg_controle_demanda/`, igual ao Pages |
| `npm run teste:fluxo` | Teste de fumaça do motor (ver seção 10) |
| `npm run lint` | oxlint |

## 3. Arquitetura

O código é organizado em camadas, e cada camada só depende das de baixo:

```mermaid
flowchart TD
    P["Telas<br/>src/pages, src/components"] --> S["Estado global<br/>src/store/useStore.ts"]
    P --> M
    S --> M["Motor do fluxo<br/>src/lib/fluxo.ts"]
    S --> R["Persistência<br/>src/data/repository.ts"]
    M --> C["Configuração do processo<br/>src/config/pdss.ts"]
    S --> D["Dados de demonstração<br/>src/data/seed.ts"]
    D --> M
    R --> L[("localStorage")]
```

| Camada | Responsabilidade |
|---|---|
| **Configuração** (`src/config/pdss.ts`) | Única fonte das regras: pessoas, papéis, substitutos, fases, as 20 etapas (campos, executores, aprovadores, critérios, selos), tipos de demanda e trilhas, prazos. |
| **Motor** (`src/lib/fluxo.ts`) | Funções puras que aplicam a configuração a uma demanda: criar, salvar, enviar, aprovar, devolver, dispensar, resolver aprovador, calcular status. Não conhece React nem armazenamento. |
| **Estado** (`src/store/useStore.ts`) | Guarda demandas e usuário atual, chama o motor, transforma erros de regra em avisos na tela e persiste a cada mudança. |
| **Persistência** (`src/data/repository.ts`) | Interface `Repository` com implementação em `localStorage`. Ponto único de troca para um backend. |
| **Telas** (`src/pages`, `src/components`) | Só exibem e chamam ações do estado. Decisões de permissão vêm do motor (`podePreencher`, `podeDecidir`, `podeMarcarNA`). |

### Estrutura de pastas

```
.github/workflows/pages.yml   Publicação no GitHub Pages
public/logos/                 Logotipos oficiais (SVG)
scripts/teste-fluxo.mjs       Teste de fumaça do motor
src/
  assets/fonts/               DM Sans (licença OFL)
  config/pdss.ts              Configuração do processo
  data/
    types.ts                  Modelo de dados
    repository.ts             Persistência (localStorage)
    seed.ts                   Dados de demonstração
  lib/
    fluxo.ts                  Motor do fluxo
    pendencias.ts             Pendências por pessoa
    ui.ts                     Cores/rótulos de status e formatação de datas
  store/useStore.ts           Estado global (Zustand)
  components/                 Layout, linha do tempo, anexos, rastreabilidade, componentes comuns
  pages/                      Telas (seção 7)
  index.css                   Tailwind + identidade visual + CSS de impressão
  App.tsx, main.tsx           Rotas e inicialização
```

## 4. Configuração do processo (`src/config/pdss.ts`)

| Export | Conteúdo |
|---|---|
| `PESSOAS`, `pessoa()`, `nomePessoa()` | Pessoas simuladas e seus papéis |
| `SUBSTITUTOS`, `APROVADOR_FALLBACK` | Cadeia de substituição para a segregação de funções |
| `FASES`, `nomeFase()` | As 7 fases do PDSS-00 |
| `ETAPAS`, `etapaDef()` | As 20 etapas (`EtapaDef`) |
| `TIPOS_DEMANDA`, `tipoDemanda()` | Tipos de demanda e trilha padrão de cada um |
| `ETAPAS_CONSOLIDADAS`, `ETAPA_REGRA_CONSOLIDADO` | Registro consolidado (03, 06, 07, 08; regras da 06) |
| `COLUNAS_RASTREABILIDADE` | Colunas da matriz da PDSS-19 |
| `CAMPOS_PREENCHIDOS_NO_REGISTRO` | Campos de etapa preenchidos com dados do cadastro |
| `PRAZO_REGULARIZACAO_DIAS_UTEIS`, `DIAS_PARADA`, `DIAS_ALERTA_PRAZO` | Prazos (5 dias úteis; parada após 5 dias; "vencendo" a 1 dia do fim) |
| `podemCancelarDemanda()` | Quem pode cancelar uma demanda (proposta: o patrocinador) |
| `PERFIS_VISAO_GERAL` | Perfis que abrem o Painel na visão geral (Rafael, Regilson, Vitor) |
| `PODEM_EDITAR_RACI`, `raciDe()`, `raciAlteradaDe()`, `definirRaciAlterada()` | Matriz RACI em vigor: padrão do Kit + alterações salvas pela gestão (o estado chama `definirRaciAlterada` ao carregar e salvar) |
| `PODEM_CRIAR_MODELO` | Quem salva e exclui tipos de demanda recorrentes (modelos) |
| `PODEM_ENVIAR_ALERTA`, `INTERVALO_MINIMO_ALERTA_HORAS` | Quem envia alerta de cobrança e o intervalo mínimo entre alertas (24 h) |
| `RISCOS`, `SELO_TEXTO`, `AVISO_SEGREDOS`, `VERSAO_PDSS` | Listas e textos fixos |

### `EtapaDef` — definição de uma etapa

| Campo | Uso |
|---|---|
| `codigo`, `nome`, `criterio` | Iguais ao Kit PDSS |
| `fase` / `faseKanban` | Fase do PDSS (`'T'` = transversal) e coluna do quadro |
| `executaTexto`, `aprovaTexto` | Texto exato de "Execução" e "Aprovação" do documento |
| `notaMvp` | Interpretação do MVP quando o documento deixa a regra em aberto |
| `raci` | Letras R/A/C/I estáticas para a Matriz RACI |
| `selos` | "Papel proposto" / "Responsável a definir" |
| `campos` | Campos do formulário (`CampoDef`: `textarea`, `texto`, `simnao`, `tabela`; `doSistema` = não está no modelo e não sai na impressão) |
| `dispensavel` | `false` nas etapas 10 e 11 (não aceitam "Não aplicável" nem podem sair da trilha) |
| `requer` | Etapas que precisam estar aprovadas antes (13 requer 11) |
| `executores(ctx)` | Quem pode preencher, dado o contexto da demanda |
| `aprovadorBase(ctx, executor)` | Aprovador antes da segregação |
| `conflitos(ctx)` | Quem mais não pode aprovar (ex.: quem desenvolveu, nas etapas 07, 11 e 13) |

`ContextoRegra` (montado pelo motor) traz `natureza` (técnica → Rafael; negócio → Regilson), `risco` e quem executou cada etapa.

### Trilhas padrão

| Tipo | Trilha |
|---|---|
| Sistema novo | 01 02 03 04 05 06 07 08 09 10 11 12 19 13 14 15 16 |
| Evolução | 01 02 17 03 06 07 08 09 10 11 12 13 19 |
| Correção (bug) | 01 17 06 07 08 09 10 11 13 |
| Integração | 01 02 03 04 05 06 07 08 09 10 11 12 13 14 |
| Incidente | 18 |
| Infraestrutura / rede / DNS | 01 20 13 |
| Emergência | 17 10 11 13 + regularização 08 09 12 |

## 5. Modelo de dados (`src/data/types.ts`)

```mermaid
classDiagram
    class Demanda {
      id
      titulo
      sistema
      areaSolicitante
      natureza
      tipo
      risco
      consolidado
      trilhaPersonalizada
      vinculadaA
      criadaEm
      concluidaEm
      cancelamento
    }
    class EtapaInstancia {
      id
      codigos
      regularizacao
      status
      responsavel
      executor
      valores
      versao
      motivoDevolucao
      justificativaNA
      decisao
      prazo
    }
    class EventoAuditoria {
      em
      por
      acao
      etapa
      comentario
    }
    class Alerta {
      para
      por
      em
      mensagem
      lidoEm
    }
    class Anexo {
      nome
      tamanhoKb
      por
      em
      etapaId
    }
    class LinhaRastreabilidade {
      requisito
      criterio
      commit
      teste
      aceite
      versao
    }
    Demanda "1" *-- "n" EtapaInstancia : etapas
    Demanda "1" *-- "n" EventoAuditoria : auditoria
    Demanda "1" *-- "n" Anexo : anexos
    Demanda "1" *-- "n" Alerta : alertas
    Demanda "1" *-- "n" LinhaRastreabilidade : rastreabilidade
```

- O ID da demanda segue o padrão `DEM-AAAA-NNNN`. `solicitanteNome`, `descricao`, `dadosPessoais` e `criadaPor` completam a demanda.
- `codigos` tem um código (etapa simples) ou vários (registro consolidado `03·06·07·08`).
- Valores de campo usam a chave `código.n` (ex.: `03.4`), definida em `CampoDef.id`.
- `versao` conta os envios para aprovação (v1, v2…).
- Status de etapa: `nao_iniciada`, `em_preenchimento`, `aguardando_aprovacao`, `aprovada`, `devolvida`, `nao_aplicavel`, `bloqueada` (este só para exibição).
- Status da demanda é **derivado** (não armazenado): `cancelada` (se houver `cancelamento`), `em_andamento`, `aguardando_aprovacao`, `devolvida`, `regularizacao_pendente`, `concluida`. Demanda cancelada não tem etapa atual; `primeiraAberta` indica onde ela parou.

O estado salvo (`EstadoPersistido`) é `{ versaoEsquema, sequencia, demandas, usuarioAtual, modelos }`. `modelos` guarda as demandas recorrentes (`ModeloDemanda`: nome do tipo, descrição, tipo-base, trilha e `dados` — o cadastro completo: título, sistema, área, solicitante, problema, natureza, risco); a demanda guarda `tipoPersonalizado` (nome, descrição, recorrente ou pontual).

## 6. Motor do fluxo (`src/lib/fluxo.ts`)

### Ciclo de vida de uma etapa

```mermaid
stateDiagram-v2
    [*] --> nao_iniciada
    nao_iniciada --> em_preenchimento: etapa anterior aprovada ou dispensada
    nao_iniciada --> bloqueada: requisito pendente (ex. 13 sem 11), só exibição
    em_preenchimento --> aguardando_aprovacao: executor envia
    aguardando_aprovacao --> aprovada: aprovador aprova
    aguardando_aprovacao --> devolvida: aprovador devolve (motivo obrigatório)
    devolvida --> aguardando_aprovacao: executor reenvia (versão +1)
    em_preenchimento --> nao_aplicavel: aprovador dispensa (justificativa)
    devolvida --> nao_aplicavel: aprovador dispensa
    aguardando_aprovacao --> nao_aplicavel: aprovador dispensa
    aprovada --> [*]
    nao_aplicavel --> [*]
```

Ao aprovar ou dispensar, `liberarProxima` abre a próxima etapa da trilha. Quando a trilha principal termina, abrem as etapas de regularização (emergência), com prazo; quando tudo termina, a demanda ganha `concluidaEm`.

### Regras implementadas

| Regra | Onde |
|---|---|
| Só executores da etapa preenchem; só o aprovador resolvido decide | `podePreencher`, `podeDecidir`, `podeMarcarNA` |
| **Segregação**: ninguém aprova o próprio registro; o aprovador passa ao substituto (`SUBSTITUTOS`) | `resolverAprovador` |
| Quem desenvolveu (executou a 06) não aprova 07, 11 e 13 | `conflitos` na configuração + `resolverAprovador` |
| Revisor (07) diferente de quem executou a 06 | `executores` da etapa 07 |
| 13 só abre com a 11 aprovada (quando a 11 está na trilha) | `requer` + `requisitosPendentes` |
| 10 e 11 não aceitam "Não aplicável" | `dispensavel` + `marcarNaoAplicavel` |
| Registro consolidado (risco baixo) agrupa 03, 06, 07, 08 | `montarTrilha` |
| Trilha personalizada no cadastro, com validação | `validarTrilha`, `montarTrilha`, `descreverPersonalizacao` |
| Emergência: regularização com prazo em dias úteis | `liberarProxima`, `addDiasUteis` |
| Incidente com "exige correção = sim" abre Correção vinculada | `aprovar` → `ResultadoDecisao.vinculada` |
| Envio exige ao menos um campo preenchido; a tela pede confirmação se houver campos vazios e mostra ao aprovador quais ficaram vazios | `camposDoRegistro`, `camposVazios`, `enviarParaAprovacao` |
| Cancelamento com justificativa pelo patrocinador; depois disso nada mais é preenchido ou decidido | `quemPodeCancelar`, `cancelarDemanda`, `podePreencher`/`podeDecidir` |
| Prazo no prazo / vencendo / vencido (dias de calendário) | `situacaoPrazo`, `situacaoRegularizacao` |
| Painel por perfil: "Minhas demandas" = registrou, já agiu, está com a pendência ou pode executar/aprovar a etapa atual | `demandaEnvolve` |
| Alerta de cobrança: só demanda parada ou com prazo vencendo/vencido, só gestão, nunca para si, intervalo mínimo | `regraAlerta`, `enviarAlerta`, `marcarAlertaLido` |
| Tipo personalizado: modelo recorrente (só gestão, nome único, fluxo válido) ou pontual; nome exibido no lugar do tipo do PDSS | `criarModelo`, `nomeTipoDemanda`, `tipoPersonalizado` |
| Quadro: arrastar para a frente trata a etapa atual (enviar/aprovar); para trás só devolve; nada pula aprovação | `movimentoQuadro`, `acaoNoQuadro`, `caminhoAteFase`, `metaPendente`, `marcarMetaQuadro` |
| RACI em vigor: R decide quem preenche; A limita quem aprova (a regra escolhe entre os A; segregação mantida) | `executoresPermitidos`, `resolverAprovador`, `validarRaci`, `compararRaci` |
| Auditoria só de acréscimo em toda ação | `evento` (interno) |

### Ações (todas puras)

`criarDemanda`, `salvarRascunho`, `assumirEtapa`, `enviarParaAprovacao`, `aprovar`, `devolver`, `marcarNaoAplicavel`, `cancelarDemanda`, `enviarAlerta`, `marcarAlertaLido`, `adicionarAnexo`, `salvarRastreabilidade`, `registrarVinculo`.

Cada ação recebe a demanda, **clona** (`structuredClone`), aplica a regra, registra o evento e devolve a nova demanda. Violação de regra lança `ErroFluxo` com mensagem em português, que o estado global mostra como aviso.

### Consultas

`etapaAtual`, `primeiraAberta`, `statusDemanda`, `statusVisual`, `estaAtiva`, `faseDemanda`, `responsavelAtual`, `diasParada`, `estaParada`, `prazoRegularizacao`, `situacaoPrazo`, `situacaoRegularizacao`, `camposVazios`, `quemPodeCancelar`, `executoresPermitidos`, `requisitosPendentes`, `rotuloEtapa`, `nomeEtapa`, `codigoEtapa`.

## 7. Telas e rotas

| Rota | Tela | Arquivo |
|---|---|---|
| `/` | Painel (indicadores, demandas por fase, pendências por pessoa, paradas), com visão "Minhas demandas" ou "Todas" conforme o perfil | `pages/Painel.tsx` |
| `/pendencias` | Minhas pendências (alertas recebidos, preencher, aprovar) | `pages/Pendencias.tsx` |
| `/demandas` | Lista com filtros na URL (`?minhas=1` = só as do perfil atual); tabela ou quadro (`?vista=kanban`), com arrastar e soltar entre fases | `pages/Demandas.tsx` |
| `/demandas/:id` | Detalhe: cabeçalho, linha do tempo, abas Etapas/Rastreabilidade/Anexos/Auditoria | `pages/DemandaDetalhe.tsx` |
| `/demandas/:id/etapas/:etapaId` | Formulário da etapa e área de decisão | `pages/EtapaFormulario.tsx` |
| `/demandas/:id/etapas/:etapaId/imprimir` | Versão de impressão (sem menu), layout do documento PDSS | `pages/EtapaImpressao.tsx` |
| `/nova` | Assistente: dados → tipo (com "Ver fluxo", modelos recorrentes e "Criar demanda com tipo próprio", que abrem o cadastro completo em janela) → risco → prévia/edição da trilha → confirmar | `pages/NovaDemanda.tsx` |
| `/processo` | PDSS-00: objetivo, governança, fases, trilhas, catálogo, decisões pendentes | `pages/Processo.tsx` |
| `/raci` | Matriz RACI gerada da configuração | `pages/Raci.tsx` |

Componentes compartilhados: `Layout` (menu, "Visualizar como", rodapé), `ResumoDemanda` (janela de resumo e alerta do Painel), `MoverDemandaModal` (janela ao soltar um card no quadro), `FluxoModal` (etapas de um fluxo; com `edicao`, retira etapas só para a demanda em registro), `CadastroDemandaModal` (cadastro completo com tipo próprio, recorrente ou pontual), `LinhaDoTempo`, `Anexos` (simulados), `Rastreabilidade` (tabela da 19) e `comuns.tsx` (selos, badges, avatar, modal, avisos, `TrilhaCodigos`).

## 8. Persistência

- Chave do `localStorage`: `pdss-comurg-mvp`.
- `VERSAO_ESQUEMA` (hoje **2**) em `repository.ts`: se o dado salvo tiver outra versão, é descartado e os dados de demonstração são recarregados. **Aumente a versão sempre que mudar o formato de `types.ts`.**
- Usuário salvo que não existe mais em `PESSOAS` volta para Vitor.
- "Restaurar dados de demonstração" regenera os dados com `gerarDadosDemo()`.

### Exportar e importar

Na barra lateral, **Exportar dados** baixa um arquivo `esteira-pdss-AAAA-MM-DD.json` com o estado completo (`gerarBackup`: `{ app, exportadoEm, versaoEsquema, sequencia, demandas, usuarioAtual }`). **Importar dados** lê um arquivo desses e, após confirmação, substitui os dados do navegador.

`lerBackup` recusa, com mensagem em português: arquivo que não é JSON, arquivo de outro sistema (`app` diferente), cópia de outra versão de esquema e cópia sem demandas ou com demanda malformada. Serve para levar um cenário de uma máquina para outra ou guardar o estado antes de uma apresentação.

### Dados de demonstração (`src/data/seed.ts`)

A classe `Roteiro` cria cada demanda e executa as ações do próprio motor com datas retroativas (`passa(dias)`, `envia`, `aprova`, `devolve`…). Assim, auditoria, versões e status são sempre coerentes, e as datas são relativas ao momento do carregamento ("parada há 9 dias" continua verdadeiro em qualquer dia).

## 9. Identidade visual e impressão

- Paleta oficial da COMURG (Resolução nº 9/2026) como tokens Tailwind em `src/index.css` (`verde`, `verde-escuro`, `verde-claro`, `verde-limao`, `laranja`, `azul`, `ouro`) e utilitários (`btn-primario`, `btn-secundario`, `campo`, `cartao`, `titulo-secao`, `faixa-comurg`).
- Cores de status centralizadas em `src/lib/ui.ts` (`STATUS_ETAPA`, `STATUS_DEMANDA`).
- Fonte DM Sans empacotada pelo Vite a partir de `src/assets/fonts`.
- Impressão: rota própria + `@media print` (A4, oculta `.nao-imprimir`). O PDF sai pelo "Salvar como PDF" do navegador.

## 10. Testes

`npm run teste:fluxo` sobe o Vite em modo SSR (`scripts/teste-fluxo.mjs`), carrega o motor e verifica:

- cada tipo de demanda percorre a trilha inteira até concluir, trocando de usuário;
- ninguém aprova o próprio registro, e quem não é aprovador é recusado;
- a 13 nunca abre antes da 11 aprovada; 10 e 11 não podem ser dispensadas; devolução sem motivo é recusada;
- registro consolidado agrupa 03/06/07/08;
- segregação Vitor → Rodrigo nas etapas 06, 07, 11 e 13; autor da 06 não revisa a 07;
- incidente gera correção vinculada; emergência ganha prazo de regularização;
- trilha personalizada: validações e registro na auditoria;
- envio com todos os campos vazios é recusado;
- cancelamento: só o patrocinador, com justificativa, e nada mais é feito depois;
- situação de prazo (no prazo, vencendo, vencido);
- exportar e importar: ida e volta igual, e arquivos inválidos recusados;
- painel por perfil: quem está envolvido em cada demanda;
- alertas: quem pode enviar, para quem vai, intervalo mínimo, leitura;
- quadro: avançar, voltar e bloqueio ao arrastar;
- tipos personalizados: quem salva modelo, nome repetido, fluxo inválido, tipo pontual na auditoria, modelos no backup;
- dados de demonstração cobrem os estados esperados.

### Testes de ponta a ponta (Playwright)

`npm run teste:e2e` compila o site, serve em `http://localhost:4174/comurg_controle_demanda/` (igual ao Pages) e roda `e2e/*.spec.ts` no Chromium, cada teste com o navegador limpo (dados de demonstração do zero):

- **Computador (1366×768)** — `e2e/fluxo.spec.ts`: Painel por perfil, aprovar pela lista de pendências, segregação, etapa 10 não dispensável, aviso de campos vazios, nova demanda com tipo pontual, retirar etapa pelo "Ver fluxo", arrastar no quadro (caminho e destino no card), arrastar para trás, alerta de cobrança, cancelamento e impressão.
- **Celular (Pixel 7)** — `e2e/celular.spec.ts`: nenhuma tela com rolagem lateral, menu "Dados deste navegador", "Dar andamento" no quadro e lista em cartões.

Na primeira vez, instale o navegador: `npx playwright install chromium`. Relatório em `playwright-report/` (não versionado).

## 11. Publicação

`.github/workflows/pages.yml` roda a cada push na `main`: `npm ci` → `npm run teste:fluxo` → `npm run build` → copia `index.html` para `404.html` → publica `dist/` no GitHub Pages.

- `vite.config.ts` usa `base: '/comurg_controle_demanda/'` no build e no preview, e `/` no `npm run dev`.
- O `BrowserRouter` usa `basename` = `import.meta.env.BASE_URL`.
- Arquivos de `public/` são referenciados com `import.meta.env.BASE_URL`; em `index.html`, com `%BASE_URL%`.
- O `404.html` faz links diretos funcionarem (o Pages responde com status 404, mas a tela abre normalmente).

## 12. Como alterar

| Quero… | Onde mexer |
|---|---|
| Trocar executor ou aprovador de uma etapa | `executores`, `aprovadorBase`, `executaTexto`, `aprovaTexto`, `raci` da etapa em `pdss.ts` |
| Adicionar substituto na segregação | `SUBSTITUTOS` em `pdss.ts` |
| Mudar a trilha de um tipo | `trilha` em `TIPOS_DEMANDA` |
| Criar um tipo de demanda | Novo item em `TIPOS_DEMANDA` + `TipoDemandaId` |
| Incluir/alterar um campo de etapa | `campos` da etapa (chaves `código.n`; mudar a ordem altera as chaves dos dados salvos) |
| Mudar prazos | `PRAZO_REGULARIZACAO_DIAS_UTEIS`, `DIAS_PARADA` |
| Incluir uma pessoa | `PessoaId` + `PESSOAS` (+ cor do avatar em `comuns.tsx`) |
| Mudar o formato dos dados salvos | `types.ts` + aumentar `VERSAO_ESQUEMA` |

Depois de qualquer alteração: `npm run build` e `npm run teste:fluxo`; registrar no `CHANGELOG.md` e, se for decisão de processo, no `DECISOES.md`.

## 13. Limitações e próximos passos

Limitações do MVP: sem login (seleção manual de pessoa), dados presos ao navegador (há exportar/importar manual), anexos só simulados (nome e tamanho), sem e-mail, sem integração com SEI ou Git, a trilha só é editável no cadastro.

Caminho para produção (depende de aprovação da gestão):

1. **Supabase**: nova implementação de `Repository` com tabelas para demandas, etapas, eventos, anexos e rastreabilidade; autenticação institucional substituindo "Visualizar como".
2. **Permissões no banco** (RLS) espelhando `podePreencher` / `podeDecidir`; auditoria em tabela só de inserção.
3. **Armazenamento de anexos** com controle de tipo e tamanho.
4. **Notificações** por e-mail (etapa liberada, devolvida ou parada).
5. **Integração com o SEI** para gerar o documento e colher assinatura.
6. Hospedagem definitiva (Netlify ou ambiente institucional).
