import type { FaseId, Natureza, PessoaId, RaciEtapa, Risco, TipoDemandaId } from '../config/pdss'

/** Registro de uma alteração da Matriz RACI. */
export interface AlteracaoRaci {
  id: string
  em: string
  por: PessoaId
  mudancas: string[]
}

/** Tipo de demanda montado no cadastro, sobre um tipo-base do PDSS. */
export interface TipoPersonalizado {
  nome: string
  descricao: string
  /** Recorrente = veio de um modelo salvo; pontual = só desta demanda. */
  recorrente: boolean
  modeloId?: string
}

/** Dados de cadastro guardados num modelo recorrente (a demanda que se repete). */
export interface DadosModelo {
  titulo: string
  sistema: string
  areaSolicitante: string
  solicitanteNome: string
  descricao: string
  natureza: Natureza
  risco: Risco
  consolidado: boolean
  dadosPessoais: boolean
}

/** Modelo recorrente: demanda que se repete, com dados de cadastro, nome do tipo e fluxo salvos. */
export interface ModeloDemanda {
  id: string
  nome: string
  descricao: string
  /** Tipo do PDSS em que o modelo se baseia (define regras como regularização). */
  base: TipoDemandaId
  trilha: string[]
  /** Cadastro completo da demanda recorrente (modelos antigos podem não ter). */
  dados?: DadosModelo
  criadoPor: PessoaId
  criadoEm: string
}

export type StatusEtapa =
  | 'nao_iniciada'
  | 'em_preenchimento'
  | 'aguardando_aprovacao'
  | 'aprovada'
  | 'devolvida'
  | 'nao_aplicavel'
  | 'bloqueada'

export type StatusDemanda =
  | 'em_andamento'
  | 'aguardando_aprovacao'
  | 'devolvida'
  | 'regularizacao_pendente'
  | 'concluida'
  | 'cancelada'

export interface Substituicao {
  original: PessoaId
  motivo: string
}

export interface EtapaInstancia {
  id: string
  /** Um código (etapa simples) ou vários (registro consolidado). */
  codigos: string[]
  /** Etapa retroativa de regularização (emergência). */
  regularizacao?: boolean
  status: StatusEtapa
  responsavel: PessoaId
  /** Quem enviou o registro para aprovação. */
  executor?: PessoaId
  /** Valores dos campos, chave `CC.n` (código.campo). */
  valores: Record<string, string>
  /** Número de envios para aprovação (versão do registro). */
  versao: number
  motivoDevolucao?: string
  justificativaNA?: string
  decisao?: {
    tipo: 'aprovado' | 'devolvido' | 'nao_aplicavel'
    por: PessoaId
    em: string
    comentario?: string
  }
  iniciadaEm?: string
  atualizadaEm?: string
  /** Prazo (ISO) — usado na regularização de emergência. */
  prazo?: string
}

export interface EventoAuditoria {
  id: string
  em: string
  por: PessoaId
  acao: string
  etapa?: string
  comentario?: string
}

export interface Alerta {
  id: string
  /** Quem recebe: o responsável atual da demanda no momento do envio. */
  para: PessoaId
  por: PessoaId
  em: string
  mensagem: string
  /** Etapa em que a demanda estava parada. */
  etapa?: string
  lidoEm?: string
}

export interface Anexo {
  id: string
  nome: string
  tamanhoKb: number
  por: PessoaId
  em: string
  etapaId?: string
}

export interface LinhaRastreabilidade {
  id: string
  demanda: string
  requisito: string
  criterio: string
  commit: string
  teste: string
  aceite: string
  versao: string
}

export interface Demanda {
  id: string
  titulo: string
  sistema: string
  areaSolicitante: string
  solicitanteNome: string
  descricao: string
  natureza: Natureza
  tipo: TipoDemandaId
  risco: Risco
  consolidado: boolean
  dadosPessoais: boolean
  trilhaPersonalizada?: string[]
  tipoPersonalizado?: TipoPersonalizado
  vinculadaA?: string
  criadaEm: string
  criadaPor: PessoaId
  concluidaEm?: string
  /** Demanda encerrada sem conclusão (proposta do MVP). */
  cancelamento?: { por: PessoaId; em: string; justificativa: string }
  etapas: EtapaInstancia[]
  auditoria: EventoAuditoria[]
  anexos: Anexo[]
  rastreabilidade: LinhaRastreabilidade[]
  /** Alertas de cobrança enviados ao responsável (opcional: dados antigos não têm). */
  alertas?: Alerta[]
  /** Fase para onde a demanda foi arrastada no quadro (só indicação visual; não muda o fluxo). */
  metaQuadro?: { fase: FaseId; por: PessoaId; em: string }
}

export interface NovaDemandaInput {
  titulo: string
  sistema: string
  areaSolicitante: string
  solicitanteNome: string
  descricao: string
  natureza: Natureza
  tipo: TipoDemandaId
  /** Sequência de etapas escolhida no cadastro, quando difere da trilha padrão do tipo. */
  trilhaPersonalizada?: string[]
  /** Nome e descrição do tipo, quando montado no cadastro (pontual) ou vindo de um modelo. */
  tipoPersonalizado?: TipoPersonalizado
  risco: Risco
  consolidado: boolean
  dadosPessoais: boolean
  vinculadaA?: string
}

export interface EstadoPersistido {
  versaoEsquema: number
  sequencia: number
  demandas: Demanda[]
  usuarioAtual: PessoaId
  /** Tipos de demanda recorrentes salvos (opcional: dados antigos não têm). */
  modelos?: ModeloDemanda[]
  /** Alterações da Matriz RACI em relação ao padrão do Kit, por código de etapa. */
  raci?: Record<string, RaciEtapa>
  /** Histórico de alterações da Matriz RACI (só acréscimo). */
  historicoRaci?: AlteracaoRaci[]
}
