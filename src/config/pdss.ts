/**
 * Configuração do PDSS — Processo de Desenvolvimento e Sustentação de Software da COMURG.
 *
 * TODA a lógica do sistema lê deste arquivo: pessoas, papéis, etapas, campos,
 * executores, aprovadores, trilhas e regras. Quando a gestão mudar um papel,
 * altere apenas aqui.
 */

// ---------------------------------------------------------------------------
// Pessoas e papéis (simulados — sem login)
// ---------------------------------------------------------------------------

export type PessoaId =
  | 'rafael'
  | 'regilson'
  | 'vitor'
  | 'rodrigo'
  | 'abner'
  | 'yuri'
  | 'natanael'
  | 'solicitante'
  | 'ti'

export interface Pessoa {
  id: PessoaId
  nome: string
  papel: string
  /** Papel que ainda é proposta (não consta na minuta original). */
  proposta?: boolean
}

export const PESSOAS: Pessoa[] = [
  { id: 'rafael', nome: 'Rafael', papel: 'Aprovador de demandas técnicas/executivas (GTE)' },
  { id: 'regilson', nome: 'Regilson', papel: 'Aprovador de demandas da área de negócio' },
  { id: 'vitor', nome: 'Vitor', papel: 'Líder da operação; aprovador técnico principal; também desenvolve' },
  { id: 'rodrigo', nome: 'Rodrigo', papel: 'Requisitos, arquitetura, inventário, rastreabilidade, DNS; substituto de Vitor' },
  { id: 'abner', nome: 'Abner', papel: 'Segurança, implantação, publicação, monitoramento, backup' },
  { id: 'yuri', nome: 'Yuri', papel: 'Desenvolvimento e testes' },
  { id: 'natanael', nome: 'Natanael', papel: 'Desenvolvimento e testes' },
  { id: 'solicitante', nome: 'Solicitante', papel: 'Área demandante: abre a demanda e dá o aceite funcional' },
  { id: 'ti', nome: 'TI Comurg', papel: 'Rede e infraestrutura' },
]

export const pessoa = (id: PessoaId): Pessoa => PESSOAS.find((p) => p.id === id)!
export const nomePessoa = (id?: PessoaId): string => (id ? pessoa(id).nome : '—')

/**
 * Regra de segregação: ninguém aprova o próprio registro.
 * Se o aprovador for quem executou, a aprovação passa ao substituto.
 * Vitor → Rodrigo está na minuta; os demais são proposta do MVP (ver DECISOES.md).
 */
export const SUBSTITUTOS: Partial<Record<PessoaId, PessoaId[]>> = {
  vitor: ['rodrigo'],
  rodrigo: ['vitor', 'rafael'],
  ti: ['vitor', 'rodrigo'],
  rafael: ['regilson'],
  regilson: ['rafael'],
}
/** Último recurso quando toda a cadeia de substitutos está em conflito. */
export const APROVADOR_FALLBACK: PessoaId = 'rafael'


// ---------------------------------------------------------------------------
// Fases
// ---------------------------------------------------------------------------

export type FaseId = 1 | 2 | 3 | 4 | 5 | 6 | 7

export const FASES: { id: FaseId; nome: string; descricao: string }[] = [
  // Nomes e descrições conforme PDSS-00, seção 2 (Fluxo e pontos de controle).
  { id: 1, nome: 'Identificar e priorizar', descricao: 'Registrar necessidade, decisão e backlog.' },
  { id: 2, nome: 'Refinar requisitos e arquitetura', descricao: 'Validar escopo, critérios de aceite, inventário e riscos.' },
  { id: 3, nome: 'Desenvolver', descricao: 'Versionar código e realizar revisão independente.' },
  { id: 4, nome: 'Testar e homologar', descricao: 'Registrar resultados, corrigir falhas e obter manifestação funcional.' },
  { id: 5, nome: 'Validar segurança', descricao: 'Abner verifica; Vitor aprova.' },
  { id: 6, nome: 'Autorizar e implantar', descricao: 'Aprovação anterior à execução, plano de rollback e registro de versão.' },
  { id: 7, nome: 'Sustentar', descricao: 'Monitorar, manter backups, testar restauração e tratar incidentes.' },
]

export const nomeFase = (f: FaseId | 'T'): string =>
  f === 'T' ? 'Transversal' : `${f}. ${FASES.find((x) => x.id === f)!.nome}`

// ---------------------------------------------------------------------------
// Demanda — atributos usados pelas regras
// ---------------------------------------------------------------------------

export type TipoDemandaId =
  | 'sistema_novo'
  | 'evolucao'
  | 'correcao'
  | 'integracao'
  | 'incidente'
  | 'infraestrutura'
  | 'emergencia'

export type Risco = 'baixo' | 'medio' | 'alto'
/** Define quem aprova as etapas 01 e 02: GTE (Rafael) ou área de negócio (Regilson). */
export type Natureza = 'tecnica' | 'negocio'

/** Contexto mínimo que as regras precisam conhecer da demanda. */
export interface ContextoRegra {
  natureza: Natureza
  risco: Risco
  /** Quem executou cada etapa (código → pessoa), para regras como "Rodrigo se Vitor desenvolveu". */
  executores: Partial<Record<string, PessoaId>>
}

// ---------------------------------------------------------------------------
// Etapas (os 20 documentos)
// ---------------------------------------------------------------------------

export type TipoCampo = 'textarea' | 'texto' | 'simnao' | 'tabela'

export interface CampoDef {
  id: string
  rotulo: string
  tipo: TipoCampo
  ajuda?: string
  /** Campo de controle do sistema, que não consta no modelo do documento (não sai na impressão). */
  doSistema?: boolean
}

export type Selo = 'executor_proposto' | 'aprovador_proposto' | 'a_definir'

/** Papéis RACI de uma etapa: R executa, A aprova, C é consultado, I é informado. */
export interface RaciEtapa {
  R: PessoaId[]
  A: PessoaId[]
  C?: PessoaId[]
  I?: PessoaId[]
}

export interface EtapaDef {
  codigo: string
  nome: string
  fase: FaseId | 'T'
  /** Para etapas transversais: em qual coluna do kanban a demanda aparece. */
  faseKanban: FaseId
  /** Textos de Execução e Aprovação exatamente como no documento do kit. */
  executaTexto: string
  aprovaTexto: string
  /** Como o MVP interpreta uma regra que o documento deixa em aberto. */
  notaMvp?: string
  /** RACI estático (para a matriz). */
  raci: RaciEtapa
  selos: Selo[]
  campos: CampoDef[]
  criterio: string
  /** Pode ser marcada como "Não aplicável"? */
  dispensavel: boolean
  /** Etapas que precisam estar aprovadas para esta ser liberada (se estiverem na trilha). */
  requer?: string[]
  /** Quem pode preencher, dado o contexto da demanda. */
  executores: (ctx: ContextoRegra) => PessoaId[]
  /** Aprovador antes da regra de segregação. */
  aprovadorBase: (ctx: ContextoRegra, executor?: PessoaId) => PessoaId
  /** Pessoas que não podem aprovar além do executor (ex.: quem desenvolveu). */
  conflitos?: (ctx: ContextoRegra) => PessoaId[]
}

const campos = (codigo: string, rotulos: string[]): CampoDef[] =>
  rotulos.map((rotulo, i) => ({ id: `${codigo}.${i + 1}`, rotulo, tipo: 'textarea' as const }))

const patrocinador = (ctx: ContextoRegra): PessoaId => (ctx.natureza === 'negocio' ? 'regilson' : 'rafael')
const vitor = (): PessoaId => 'vitor'
const DEVS: PessoaId[] = ['yuri', 'natanael', 'vitor']
/** Quem executou o plano de desenvolvimento (PDSS-06) — conta como quem desenvolveu. */
const quemDesenvolveu = (ctx: ContextoRegra): PessoaId[] => (ctx.executores['06'] ? [ctx.executores['06']] : [])

export const ETAPAS: EtapaDef[] = [
  {
    codigo: '01', nome: 'Formalização da demanda', fase: 1, faseKanban: 1,
    executaTexto: 'Solicitante / Vitor / Yuri ou Natanael', aprovaTexto: 'Rafael ou Regilson',
    raci: { R: ['solicitante', 'vitor', 'yuri', 'natanael'], A: ['rafael', 'regilson'], I: ['vitor'] },
    selos: [],
    campos: campos('01', ['Problema atual', 'Área solicitante', 'Objetivo e benefício esperado', 'Escopo inicial', 'Urgência e justificativa', 'Evidências e anexos']),
    criterio: 'Demanda identificada e decisão registrada',
    dispensavel: true,
    executores: () => ['solicitante', 'vitor', 'yuri', 'natanael'],
    aprovadorBase: patrocinador,
  },
  {
    codigo: '02', nome: 'Viabilidade e priorização', fase: 1, faseKanban: 1,
    executaTexto: 'Vitor', aprovaTexto: 'Rafael ou Regilson',
    raci: { R: ['vitor'], A: ['rafael', 'regilson'], C: ['rodrigo'], I: ['solicitante'] },
    selos: [],
    campos: campos('02', ['Alternativas', 'Impacto no negócio', 'Esforço estimado', 'Dependências', 'Riscos', 'Prioridade e justificativa', 'Decisão e posição no backlog']),
    criterio: 'Prioridade e decisão formalizadas',
    dispensavel: true,
    executores: () => ['vitor'],
    aprovadorBase: patrocinador,
  },
  {
    codigo: '03', nome: 'Especificação de requisitos', fase: 2, faseKanban: 2,
    executaTexto: 'Rodrigo', aprovaTexto: 'Vitor',
    raci: { R: ['rodrigo'], A: ['vitor'], C: ['solicitante'] },
    selos: [],
    campos: campos('03', ['Escopo e exclusões', 'Atores', 'Requisitos funcionais com IDs', 'Requisitos não funcionais', 'Regras de negócio', 'Critérios de aceite', 'Integrações e dados pessoais']),
    criterio: 'Requisitos verificáveis e validados com solicitante',
    dispensavel: true,
    executores: () => ['rodrigo'],
    aprovadorBase: vitor,
  },
  {
    codigo: '04', nome: 'Arquitetura de software', fase: 2, faseKanban: 2,
    executaTexto: 'Rodrigo (proposto)', aprovaTexto: 'Vitor (proposto)',
    raci: { R: ['rodrigo'], A: ['vitor'], C: ['abner'] },
    selos: ['executor_proposto', 'aprovador_proposto'],
    campos: campos('04', ['Contexto e componentes', 'Diagrama e fluxos de dados', 'Tecnologias e justificativas', 'Modelo de dados', 'Integrações', 'Ambientes', 'Segurança e decisões arquiteturais']),
    criterio: 'Arquitetura revisada e riscos registrados',
    dispensavel: true,
    executores: () => ['rodrigo'],
    aprovadorBase: vitor,
  },
  {
    codigo: '05', nome: 'Inventário técnico e de código-fonte', fase: 2, faseKanban: 2,
    executaTexto: 'Rodrigo', aprovaTexto: 'Vitor',
    raci: { R: ['rodrigo'], A: ['vitor'], I: ['abner'] },
    selos: [],
    campos: campos('05', ['Repositório institucional e acesso', 'Módulos e responsáveis', 'Dependências e licenças', 'Banco e migrações', 'Ambientes e configurações', 'Documentação de execução', 'Local de gestão de segredos (sem valores)']),
    criterio: 'Inventário atualizado e acesso institucional verificado',
    dispensavel: true,
    executores: () => ['rodrigo'],
    aprovadorBase: vitor,
  },
  {
    codigo: '06', nome: 'Plano de desenvolvimento', fase: 3, faseKanban: 3,
    executaTexto: 'Yuri / Natanael ou Vitor', aprovaTexto: 'Vitor ou Rodrigo se Vitor executar',
    raci: { R: ['yuri', 'natanael', 'vitor'], A: ['vitor', 'rodrigo'] },
    selos: [],
    campos: campos('06', ['Requisitos vinculados', 'Tarefas e responsáveis', 'Estimativas', 'Branches e estratégia de integração', 'Dependências', 'Critérios de conclusão']),
    criterio: 'Código versionado e tarefas concluídas',
    dispensavel: true,
    executores: () => DEVS,
    aprovadorBase: vitor,
  },
  {
    codigo: '07', nome: 'Revisão de código', fase: 3, faseKanban: 3,
    executaTexto: 'Revisor independente (proposto)', aprovaTexto: 'Vitor ou Rodrigo se Vitor executar',
    raci: { R: ['yuri', 'natanael', 'rodrigo', 'vitor'], A: ['vitor', 'rodrigo'] },
    selos: ['executor_proposto'],
    campos: campos('07', ['Pull request e commit', 'Autor e revisor', 'Legibilidade e padrões', 'Testes automatizados', 'Dependências e segurança', 'Achados e correções', 'Resultado da revisão']),
    criterio: 'Achados impeditivos resolvidos e revisão independente registrada',
    dispensavel: true,
    // Revisor independente: qualquer desenvolvedor, exceto quem executou o plano de desenvolvimento (06).
    executores: (ctx) => ['yuri', 'natanael', 'rodrigo', 'vitor'].filter((p) => p !== ctx.executores['06']) as PessoaId[],
    aprovadorBase: vitor,
    // PDSS-00: quando Vitor desenvolve, Rodrigo assume a aprovação técnica do desenvolvimento.
    conflitos: quemDesenvolveu,
  },
  {
    codigo: '08', nome: 'Plano e registro de testes', fase: 4, faseKanban: 4,
    executaTexto: 'Yuri / Natanael', aprovaTexto: 'Vitor',
    raci: { R: ['yuri', 'natanael'], A: ['vitor'] },
    selos: [],
    campos: campos('08', ['Ambiente e versão', 'Casos de teste com ID e requisito', 'Dados de teste', 'Resultado esperado e obtido', 'Evidência', 'Defeitos e severidade', 'Reteste e regressão']),
    criterio: 'Testes críticos aprovados e defeitos impeditivos resolvidos',
    dispensavel: true,
    executores: () => ['yuri', 'natanael'],
    aprovadorBase: vitor,
  },
  {
    codigo: '09', nome: 'Homologação e aceite funcional', fase: 4, faseKanban: 4,
    executaTexto: 'Yuri / Natanael; manifestação do solicitante proposta', aprovaTexto: 'Vitor',
    raci: { R: ['yuri', 'natanael', 'solicitante'], A: ['vitor'], C: ['solicitante'] },
    selos: ['executor_proposto'],
    campos: campos('09', ['Versão homologada', 'Cenários de negócio', 'Resultados e evidências', 'Pendências', 'Manifestação do solicitante', 'Decisão técnica']),
    criterio: 'Aceite funcional registrado e aprovação técnica obtida',
    dispensavel: true,
    executores: () => ['yuri', 'natanael', 'solicitante'],
    aprovadorBase: vitor,
  },
  {
    codigo: '10', nome: 'Segurança e boas práticas', fase: 5, faseKanban: 5,
    executaTexto: 'Abner', aprovaTexto: 'Vitor',
    raci: { R: ['abner'], A: ['vitor'] },
    selos: [],
    campos: campos('10', ['Autenticação e autorização', 'Segredos e configurações', 'Vulnerabilidades e dependências', 'Logs e auditoria', 'Proteção de dados', 'Achados, severidade e correção', 'Evidências']),
    criterio: 'Riscos impeditivos tratados antes da publicação',
    dispensavel: false,
    executores: () => ['abner'],
    aprovadorBase: vitor,
  },
  {
    codigo: '11', nome: 'Autorização de publicação', fase: 6, faseKanban: 6,
    executaTexto: 'Instrutor a definir', aprovaTexto: 'Vitor ou Rodrigo se Vitor desenvolver',
    raci: { R: ['abner', 'rodrigo'], A: ['vitor', 'rodrigo'], I: ['solicitante'] },
    selos: ['a_definir'],
    campos: campos('11', ['Versão e mudança', 'Referências de testes e aceite', 'Parecer de segurança', 'Plano de implantação e rollback', 'Riscos residuais', 'Decisão e condições']),
    criterio: 'Autorização explícita anterior à implantação',
    dispensavel: false,
    executores: () => ['abner', 'rodrigo'],
    aprovadorBase: vitor,
    // Quem desenvolveu (executou o plano 06) não autoriza a própria publicação.
    conflitos: quemDesenvolveu,
  },
  {
    codigo: '12', nome: 'Plano de implantação e rollback', fase: 6, faseKanban: 6,
    executaTexto: 'Abner (proposto para o plano)', aprovaTexto: 'Vitor (proposto para o plano)',
    raci: { R: ['abner'], A: ['vitor'], I: ['ti'] },
    selos: ['executor_proposto', 'aprovador_proposto'],
    campos: campos('12', ['Ambiente e janela', 'Pré-requisitos', 'Backup prévio', 'Passos e responsáveis', 'Validação pós-implantação', 'Gatilhos e passos de rollback', 'Comunicação']),
    criterio: 'Plano executável e recuperação prevista',
    dispensavel: true,
    executores: () => ['abner'],
    aprovadorBase: vitor,
  },
  {
    codigo: '13', nome: 'Publicação e versionamento', fase: 6, faseKanban: 6,
    executaTexto: 'Abner', aprovaTexto: 'Vitor',
    raci: { R: ['abner'], A: ['vitor'], I: ['solicitante', 'ti'] },
    selos: [],
    campos: campos('13', ['Autorização vinculada', 'Versão e commit', 'Data e ambiente', 'Passos executados', 'Resultados pós-publicação', 'Rollback se necessário', 'Comunicação']),
    criterio: 'Versão implantada e evidências registradas',
    dispensavel: true,
    requer: ['11'],
    executores: () => ['abner'],
    aprovadorBase: vitor,
    // PDSS-00: "Quando Vitor desenvolve, Rodrigo assume a aprovação técnica do desenvolvimento e da publicação."
    conflitos: quemDesenvolveu,
  },
  {
    codigo: '14', nome: 'Monitoramento e sustentação', fase: 7, faseKanban: 7,
    executaTexto: 'Abner', aprovaTexto: 'Vitor',
    raci: { R: ['abner'], A: ['vitor'], I: ['ti'] },
    selos: [],
    campos: campos('14', ['Serviços e responsáveis', 'Indicadores e limites', 'Alertas e escalonamento', 'Rotinas e frequência', 'SLA acordado', 'Registro de indisponibilidade']),
    criterio: 'Monitoramento ativo e responsabilidades registradas',
    dispensavel: true,
    executores: () => ['abner'],
    aprovadorBase: vitor,
  },
  {
    codigo: '15', nome: 'Backup e recuperação', fase: 7, faseKanban: 7,
    executaTexto: 'Abner', aprovaTexto: 'Vitor',
    raci: { R: ['abner'], A: ['vitor'], C: ['ti'] },
    selos: [],
    campos: campos('15', ['Dados e sistemas cobertos', 'Frequência e retenção', 'RPO e RTO acordados', 'Local e proteção das cópias', 'Procedimento de recuperação', 'Calendário de testes']),
    criterio: 'Cópias verificadas e plano de recuperação aprovado',
    dispensavel: true,
    executores: () => ['abner'],
    aprovadorBase: vitor,
  },
  {
    codigo: '16', nome: 'Teste de restauração', fase: 7, faseKanban: 7,
    executaTexto: 'Abner', aprovaTexto: 'Vitor',
    raci: { R: ['abner'], A: ['vitor'] },
    selos: [],
    campos: campos('16', ['Backup utilizado', 'Ambiente isolado', 'Data e procedimento', 'Integridade dos dados', 'Tempo de recuperação e perda observada', 'Comparação com RPO/RTO', 'Falhas e ações']),
    criterio: 'Restauração comprovada ou ação corretiva aberta',
    dispensavel: true,
    executores: () => ['abner'],
    aprovadorBase: vitor,
  },
  {
    codigo: '17', nome: 'Solicitação de mudança', fase: 'T', faseKanban: 1,
    executaTexto: 'Solicitante / Vitor (proposto)',
    aprovaTexto: 'Conforme fase e natureza da mudança',
    notaMvp: 'Regra provisória do MVP: aprova Vitor; Rafael ou Regilson quando o risco da demanda for Alto.',
    raci: { R: ['solicitante', 'vitor'], A: ['vitor', 'rafael', 'regilson'], I: ['abner'] },
    selos: ['executor_proposto', 'aprovador_proposto'],
    campos: campos('17', ['Sistema e versão', 'Motivo', 'Tipo e criticidade', 'Impactos e requisitos afetados', 'Testes necessários', 'Rollback', 'Decisão e vínculo com publicação']),
    criterio: 'Mudança rastreável e aprovada antes da publicação',
    dispensavel: true,
    executores: () => ['solicitante', 'vitor'],
    aprovadorBase: (ctx) => (ctx.risco === 'alto' ? patrocinador(ctx) : 'vitor'),
  },
  {
    codigo: '18', nome: 'Incidentes e problemas', fase: 'T', faseKanban: 7,
    executaTexto: 'Abner para ambiente; TI Comurg para rede', aprovaTexto: 'Vitor para ambiente; TI Comurg para rede',
    raci: { R: ['abner', 'ti'], A: ['vitor', 'ti'], I: ['solicitante'] },
    selos: [],
    campos: [
      ...campos('18', ['Data e serviço', 'Sintomas e impacto', 'Severidade', 'Responsável e escalonamento', 'Contenção', 'Causa raiz quando aplicável', 'Correção e validação']),
      { id: '18.correcao', rotulo: 'Exige correção de software? (abre demanda de Correção vinculada ao aprovar)', tipo: 'simnao', doSistema: true },
    ],
    criterio: 'Serviço restabelecido e ações registradas',
    dispensavel: true,
    executores: () => ['abner', 'ti'],
    // Incidente de rede (registrado pela TI Comurg) é aprovado pela TI Comurg; de ambiente, por Vitor.
    aprovadorBase: (_ctx, executor) => (executor === 'ti' ? 'ti' : 'vitor'),
  },
  {
    codigo: '19', nome: 'Rastreabilidade de requisitos', fase: 'T', faseKanban: 6,
    executaTexto: 'Rodrigo (proposto)', aprovaTexto: 'Vitor (proposto)',
    raci: { R: ['rodrigo'], A: ['vitor'], I: ['abner'] },
    selos: ['executor_proposto', 'aprovador_proposto'],
    campos: [{ id: '19.tabela', rotulo: 'Matriz de rastreabilidade', tipo: 'tabela' }],
    criterio: 'Requisitos vinculados às evidências de entrega',
    dispensavel: true,
    executores: () => ['rodrigo'],
    aprovadorBase: vitor,
  },
  {
    codigo: '20', nome: 'Infraestrutura, rede e DNS', fase: 'T', faseKanban: 6,
    executaTexto: 'TI Comurg para rede; Rodrigo para DNS', aprovaTexto: 'TI Comurg',
    raci: { R: ['ti', 'rodrigo'], A: ['ti'], I: ['vitor', 'abner'] },
    selos: [],
    campos: campos('20', ['Serviço e ambiente', 'Dependências de rede', 'Domínio e registros DNS', 'Mudança e janela', 'Validação e evidência', 'Comunicação a Vitor e Abner conforme RACI']),
    criterio: 'Configuração validada e comunicação registrada',
    dispensavel: true,
    executores: () => ['ti', 'rodrigo'],
    aprovadorBase: () => 'ti',
  },
]

/**
 * Quem pode cancelar (arquivar) uma demanda que não vai seguir — por exemplo, recusada
 * na formalização ou na priorização. Proposta do MVP: o patrocinador da demanda, isto é,
 * quem aprova as etapas 01 e 02 (Rafael para técnica/executiva, Regilson para negócio).
 */
export const podemCancelarDemanda = (ctx: ContextoRegra): PessoaId[] => [patrocinador(ctx)]

/**
 * Perfis que abrem o Painel na visão geral (todas as demandas). Os demais abrem em
 * "Minhas demandas" e podem trocar para "Todas". É só visualização: no MVP qualquer
 * pessoa pode trocar de perfil; restrição de acesso de verdade depende de login.
 */
export const PERFIS_VISAO_GERAL: PessoaId[] = ['rafael', 'regilson', 'vitor']

/**
 * Alertas de cobrança (proposta do MVP): quem pode enviar e o intervalo mínimo entre
 * dois alertas da mesma demanda para a mesma pessoa. O alerta só vale para demanda
 * parada há mais de DIAS_PARADA dias ou com prazo vencendo/vencido.
 */
export const PODEM_ENVIAR_ALERTA: PessoaId[] = ['rafael', 'regilson', 'vitor']
export const INTERVALO_MINIMO_ALERTA_HORAS = 24

/**
 * Quem pode salvar um tipo de demanda "recorrente" (modelo reutilizável com nome e fluxo
 * próprios). Proposta do MVP: a gestão. Qualquer pessoa pode montar um tipo "pontual",
 * que vale só para a demanda que está registrando.
 */
export const PODEM_CRIAR_MODELO: PessoaId[] = ['rafael', 'regilson', 'vitor']

/** Prazo é destacado como "vencendo" quando faltam até N dias. */
export const DIAS_ALERTA_PRAZO = 1

// ---------------------------------------------------------------------------
// Matriz RACI em vigor (padrão do Kit + alterações feitas pela gestão na tela RACI)
// ---------------------------------------------------------------------------

/** Quem pode editar a Matriz RACI na tela. Proposta do MVP: a gestão. */
export const PODEM_EDITAR_RACI: PessoaId[] = ['rafael', 'regilson', 'vitor']

/** Alterações da RACI em vigor, por código de etapa. Definidas pelo estado ao carregar/salvar. */
let raciAlterada: Record<string, RaciEtapa> = {}

export function definirRaciAlterada(alteracoes: Record<string, RaciEtapa> | undefined) {
  raciAlterada = alteracoes ?? {}
}

/** Alteração da RACI para a etapa, se a gestão mudou o padrão. */
export const raciAlteradaDe = (codigo: string): RaciEtapa | undefined => raciAlterada[codigo]

/** RACI em vigor da etapa: a alterada, se houver, ou a padrão do Kit. */
export const raciDe = (codigo: string): RaciEtapa => raciAlterada[codigo] ?? etapaDef(codigo).raci

export const etapaDef = (codigo: string): EtapaDef => {
  const e = ETAPAS.find((x) => x.codigo === codigo)
  if (!e) throw new Error(`Etapa PDSS-${codigo} não configurada`)
  return e
}

/** Colunas da tabela de rastreabilidade (etapa 19). */
export const COLUNAS_RASTREABILIDADE = [
  { id: 'demanda', rotulo: 'ID da demanda' },
  { id: 'requisito', rotulo: 'ID do requisito' },
  { id: 'criterio', rotulo: 'Critério de aceite' },
  { id: 'commit', rotulo: 'Tarefa e commit' },
  { id: 'teste', rotulo: 'Caso de teste e resultado' },
  { id: 'aceite', rotulo: 'Aceite' },
  { id: 'versao', rotulo: 'Versão publicada' },
] as const

export const SELO_TEXTO: Record<Selo, string> = {
  executor_proposto: 'Papel proposto',
  aprovador_proposto: 'Papel proposto',
  a_definir: 'Responsável a definir',
}

// ---------------------------------------------------------------------------
// Registro consolidado (risco Baixo)
// ---------------------------------------------------------------------------

/** No modo "Registro consolidado", estas etapas viram um único formulário. */
export const ETAPAS_CONSOLIDADAS = ['03', '06', '07', '08']
/** Etapa cujas regras de executor/aprovador valem para o registro consolidado. */
export const ETAPA_REGRA_CONSOLIDADO = '06'

// ---------------------------------------------------------------------------
// Tipos de demanda e trilhas
// ---------------------------------------------------------------------------

export interface TipoDemanda {
  id: TipoDemandaId
  nome: string
  descricao: string
  trilha: string[]
  /** Etapas retroativas, liberadas depois da trilha principal (emergência). */
  regularizacao?: string[]
}

export const TIPOS_DEMANDA: TipoDemanda[] = [
  {
    id: 'sistema_novo', nome: 'Sistema novo',
    descricao: 'Desenvolvimento de um sistema que ainda não existe.',
    trilha: ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '19', '13', '14', '15', '16'],
  },
  {
    id: 'evolucao', nome: 'Evolução de sistema existente',
    descricao: 'Nova funcionalidade ou alteração relevante em sistema em produção.',
    trilha: ['01', '02', '17', '03', '06', '07', '08', '09', '10', '11', '12', '13', '19'],
  },
  {
    id: 'correcao', nome: 'Correção (bug)',
    descricao: 'Correção de defeito em sistema em produção.',
    trilha: ['01', '17', '06', '07', '08', '09', '10', '11', '13'],
  },
  {
    id: 'integracao', nome: 'Integração',
    descricao: 'Integração entre sistemas internos ou com sistemas externos.',
    trilha: ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14'],
  },
  {
    id: 'incidente', nome: 'Incidente',
    descricao: 'Interrupção ou degradação de serviço. Se exigir correção, abre automaticamente uma demanda de Correção vinculada.',
    trilha: ['18'],
  },
  {
    id: 'infraestrutura', nome: 'Infraestrutura / rede / DNS',
    descricao: 'Mudança de rede, servidores ou registros DNS.',
    trilha: ['01', '20', '13'],
  },
  {
    id: 'emergencia', nome: 'Emergência',
    descricao: 'Mudança urgente publicada antes do rito completo, com regularização posterior obrigatória.',
    trilha: ['17', '10', '11', '13'],
    regularizacao: ['08', '09', '12'],
  },
]

export const tipoDemanda = (id: TipoDemandaId): TipoDemanda => TIPOS_DEMANDA.find((t) => t.id === id)!

/** Prazo de regularização de emergência, em dias úteis. Proposta: o PDSS ainda não define. */
export const PRAZO_REGULARIZACAO_DIAS_UTEIS = 5
/** Demanda é considerada "parada" quando a etapa atual não muda há mais de N dias. */
export const DIAS_PARADA = 5

export const RISCOS: { id: Risco; nome: string }[] = [
  { id: 'baixo', nome: 'Baixo' },
  { id: 'medio', nome: 'Médio' },
  { id: 'alto', nome: 'Alto' },
]

/** Campos de etapa preenchidos automaticamente com dados informados ao registrar a demanda. */
export const CAMPOS_PREENCHIDOS_NO_REGISTRO: Record<string, 'descricao' | 'areaSolicitante' | 'sistema'> = {
  '01.1': 'descricao',
  '01.2': 'areaSolicitante',
  '17.1': 'sistema',
  '18.1': 'sistema',
  '20.1': 'sistema',
}

export const AVISO_SEGREDOS = 'Não registre senhas, tokens ou chaves nos campos ou anexos.'
export const VERSAO_PDSS = 'v0.1'
