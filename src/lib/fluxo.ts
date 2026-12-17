/**
 * Motor do fluxo PDSS: funções puras que aplicam as regras da configuração
 * (src/config/pdss.ts) sobre uma demanda. Nenhuma etapa é fixada aqui.
 */
import {
  APROVADOR_FALLBACK,
  DIAS_ALERTA_PRAZO,
  INTERVALO_MINIMO_ALERTA_HORAS,
  PODEM_CRIAR_MODELO,
  PODEM_ENVIAR_ALERTA,
  CAMPOS_PREENCHIDOS_NO_REGISTRO,
  DIAS_PARADA,
  ETAPAS_CONSOLIDADAS,
  ETAPA_REGRA_CONSOLIDADO,
  PRAZO_REGULARIZACAO_DIAS_UTEIS,
  SUBSTITUTOS,
  etapaDef,
  nomePessoa,
  podemCancelarDemanda,
  raciAlteradaDe,
  tipoDemanda,
  type CampoDef,
  type ContextoRegra,
  type EtapaDef,
  type FaseId,
  type PessoaId,
  type RaciEtapa,
} from '../config/pdss'
import type {
  Alerta,
  Anexo,
  Demanda,
  EtapaInstancia,
  LinhaRastreabilidade,
  ModeloDemanda,
  NovaDemandaInput,
  StatusDemanda,
  StatusEtapa,
  Substituicao,
} from '../data/types'

// ---------------------------------------------------------------------------
// Utilitários
// ---------------------------------------------------------------------------

let contador = 0
export const uid = (prefixo = 'id'): string =>
  `${prefixo}-${Date.now().toString(36)}-${(contador++).toString(36)}-${Math.random().toString(36).slice(2, 6)}`

export const DIA_MS = 24 * 60 * 60 * 1000

export function addDiasUteis(iso: string, dias: number): string {
  const d = new Date(iso)
  let restantes = dias
  while (restantes > 0) {
    d.setDate(d.getDate() + 1)
    const dia = d.getDay()
    if (dia !== 0 && dia !== 6) restantes--
  }
  return d.toISOString()
}

export const diasDesde = (iso: string | undefined, agora = Date.now()): number =>
  iso ? Math.floor((agora - new Date(iso).getTime()) / DIA_MS) : 0

const clonar = (d: Demanda): Demanda => structuredClone(d)

export class ErroFluxo extends Error {}
const falhar = (msg: string): never => {
  throw new ErroFluxo(msg)
}

// ---------------------------------------------------------------------------
// Leitura da configuração para uma instância de etapa
// ---------------------------------------------------------------------------

export const ehConsolidada = (e: EtapaInstancia) => e.codigos.length > 1

/** Definição cujas regras (executor/aprovador/fase) valem para a instância. */
export const regraDef = (e: EtapaInstancia): EtapaDef =>
  etapaDef(ehConsolidada(e) ? ETAPA_REGRA_CONSOLIDADO : e.codigos[0])

export const defsDaEtapa = (e: EtapaInstancia): EtapaDef[] => e.codigos.map(etapaDef)

export const codigoEtapa = (e: EtapaInstancia) => e.codigos.join('·')

export const rotuloEtapa = (e: EtapaInstancia): string =>
  ehConsolidada(e) ? `PDSS-${codigoEtapa(e)} · Registro consolidado` : `PDSS-${e.codigos[0]} · ${etapaDef(e.codigos[0]).nome}`

export const nomeEtapa = (e: EtapaInstancia): string =>
  ehConsolidada(e) ? 'Registro consolidado' : etapaDef(e.codigos[0]).nome

export const dispensavel = (e: EtapaInstancia) => defsDaEtapa(e).every((d) => d.dispensavel)

export function contexto(d: Demanda): ContextoRegra {
  const executores: Partial<Record<string, PessoaId>> = {}
  for (const e of d.etapas) {
    if (e.executor) for (const c of e.codigos) executores[c] = e.executor
  }
  return { natureza: d.natureza, risco: d.risco, executores }
}

/**
 * Quem pode preencher a etapa. Se a gestão alterou a RACI da etapa, valem os R da matriz
 * (a revisão de código continua sem quem executou o plano de desenvolvimento, PDSS-06).
 */
export function executoresPermitidos(d: Demanda, e: EtapaInstancia): PessoaId[] {
  const def = regraDef(e)
  const ctx = contexto(d)
  const alterada = raciAlteradaDe(def.codigo)
  if (!alterada) return def.executores(ctx)
  const autor = ctx.executores['06']
  const lista = alterada.R.filter((p) => !(e.codigos.includes('07') && !ehConsolidada(e) && p === autor))
  return lista.length ? lista : alterada.R
}

export interface AprovadorResolvido {
  aprovador: PessoaId
  substituicao?: Substituicao
}

/**
 * Resolve o aprovador aplicando a regra de segregação: ninguém aprova o próprio
 * registro (nem, quando a configuração diz, aquilo que desenvolveu).
 */
export function resolverAprovador(d: Demanda, e: EtapaInstancia, executor?: PessoaId): AprovadorResolvido {
  const def = regraDef(e)
  const ctx = contexto(d)
  const exec = executor ?? e.executor ?? e.responsavel
  // Regra do processo escolhe o aprovador; se a gestão alterou a RACI, ele precisa estar entre os A.
  const regra = def.aprovadorBase(ctx, exec)
  const aprovadoresRaci = raciAlteradaDe(def.codigo)?.A
  const base = !aprovadoresRaci || aprovadoresRaci.includes(regra) ? regra : aprovadoresRaci[0]
  const conflitos = new Set<PessoaId>([exec, ...(def.conflitos?.(ctx) ?? [])])
  if (!conflitos.has(base)) return { aprovador: base }

  const motivo =
    base === exec
      ? `${nomePessoa(base)} executou esta etapa e não pode aprovar o próprio registro.`
      : `${nomePessoa(base)} desenvolveu a demanda (PDSS-06) e, pelo PDSS-00, não aprova o desenvolvimento nem a publicação dessa entrega.`

  // Com RACI alterada, outro A da matriz assume antes da cadeia de substitutos.
  const outroA = aprovadoresRaci?.find((p) => !conflitos.has(p))
  if (outroA) return { aprovador: outroA, substituicao: { original: base, motivo } }

  const fila = [...(SUBSTITUTOS[base] ?? [])]
  const vistos = new Set<PessoaId>([base])
  while (fila.length) {
    const cand = fila.shift()!
    if (vistos.has(cand)) continue
    vistos.add(cand)
    if (!conflitos.has(cand)) return { aprovador: cand, substituicao: { original: base, motivo } }
    fila.push(...(SUBSTITUTOS[cand] ?? []))
  }
  return { aprovador: APROVADOR_FALLBACK, substituicao: { original: base, motivo } }
}

function responsavelPadrao(d: Demanda, e: EtapaInstancia, preferido?: PessoaId): PessoaId {
  const permitidos = executoresPermitidos(d, e)
  if (e.executor && permitidos.includes(e.executor)) return e.executor
  if (preferido && permitidos.includes(preferido)) return preferido
  return permitidos[0]
}

// ---------------------------------------------------------------------------
// Estado derivado
// ---------------------------------------------------------------------------

const FINAIS: StatusEtapa[] = ['aprovada', 'nao_aplicavel']
export const etapaFinalizada = (e: EtapaInstancia) => FINAIS.includes(e.status)
export const etapaEditavel = (e: EtapaInstancia) => e.status === 'em_preenchimento' || e.status === 'devolvida'

export const principais = (d: Demanda) => d.etapas.filter((e) => !e.regularizacao)
export const deRegularizacao = (d: Demanda) => d.etapas.filter((e) => e.regularizacao)

/** Primeira etapa não finalizada da trilha (mesmo em demanda cancelada: é onde ela parou). */
export const primeiraAberta = (d: Demanda): EtapaInstancia | undefined => d.etapas.find((e) => !etapaFinalizada(e))

/** Etapa onde a demanda está agora. Demanda cancelada não tem etapa atual. */
export function etapaAtual(d: Demanda): EtapaInstancia | undefined {
  return d.cancelamento ? undefined : primeiraAberta(d)
}

export const estaCancelada = (d: Demanda) => !!d.cancelamento

/** Códigos exigidos (e presentes na trilha) que ainda não estão aprovados. */
export function requisitosPendentes(d: Demanda, e: EtapaInstancia): string[] {
  const exigidos = defsDaEtapa(e).flatMap((x) => x.requer ?? [])
  return exigidos.filter((cod) => {
    const req = d.etapas.find((x) => x.codigos.includes(cod))
    return req !== undefined && req.status !== 'aprovada'
  })
}

/** Status para exibição: uma etapa não iniciada com pré-requisito pendente aparece como bloqueada. */
export function statusVisual(d: Demanda, e: EtapaInstancia): StatusEtapa {
  if (e.status === 'nao_iniciada' && requisitosPendentes(d, e).length) return 'bloqueada'
  return e.status
}

export function statusDemanda(d: Demanda): StatusDemanda {
  if (d.cancelamento) return 'cancelada'
  const atual = etapaAtual(d)
  if (!atual) return 'concluida'
  if (atual.regularizacao) return 'regularizacao_pendente'
  if (atual.status === 'aguardando_aprovacao') return 'aguardando_aprovacao'
  if (atual.status === 'devolvida') return 'devolvida'
  return 'em_andamento'
}

export function faseDemanda(d: Demanda): FaseId {
  const atual = primeiraAberta(d) ?? principais(d).at(-1)!
  return regraDef(atual).faseKanban
}

/** Quem está "segurando" a demanda agora. */
export function responsavelAtual(d: Demanda): PessoaId | undefined {
  const atual = etapaAtual(d)
  if (!atual) return undefined
  if (atual.status === 'aguardando_aprovacao') return resolverAprovador(d, atual).aprovador
  if (atual.status === 'nao_iniciada') return undefined
  return atual.responsavel
}

export const diasParada = (d: Demanda, agora = Date.now()) => {
  const atual = etapaAtual(d)
  return atual ? diasDesde(atual.atualizadaEm ?? atual.iniciadaEm, agora) : 0
}

/** Demanda que ainda está em curso (nem concluída nem cancelada). */
export const estaAtiva = (d: Demanda) => !['concluida', 'cancelada'].includes(statusDemanda(d))

export const estaParada = (d: Demanda, agora = Date.now()) => estaAtiva(d) && diasParada(d, agora) > DIAS_PARADA

export const prazoRegularizacao = (d: Demanda): string | undefined => deRegularizacao(d).find((e) => e.prazo)?.prazo

export interface SituacaoPrazo {
  estado: 'no_prazo' | 'vencendo' | 'vencido'
  /** Dias até o prazo (positivo) ou desde o vencimento (negativo). */
  dias: number
  texto: string
}

/** Situação de um prazo: no prazo, vencendo (até DIAS_ALERTA_PRAZO) ou vencido. */
export function situacaoPrazo(prazo: string, agora = Date.now()): SituacaoPrazo {
  // Compara dias de calendário: o prazo vale até o fim do dia indicado.
  const dia = (t: number | string) => { const x = new Date(t); x.setHours(0, 0, 0, 0); return x.getTime() }
  const dias = Math.round((dia(prazo) - dia(agora)) / DIA_MS)
  if (dias < 0) return { estado: 'vencido', dias, texto: `Vencido há ${-dias} ${dias === -1 ? 'dia' : 'dias'}` }
  if (dias <= DIAS_ALERTA_PRAZO) return { estado: 'vencendo', dias, texto: dias === 0 ? 'Vence hoje' : `Vence em ${dias} ${dias === 1 ? 'dia' : 'dias'}` }
  return { estado: 'no_prazo', dias, texto: `Faltam ${dias} dias` }
}

/** Situação do prazo de regularização de uma demanda, se houver regularização pendente. */
export function situacaoRegularizacao(d: Demanda, agora = Date.now()): SituacaoPrazo | undefined {
  const prazo = prazoRegularizacao(d)
  return prazo && statusDemanda(d) === 'regularizacao_pendente' ? situacaoPrazo(prazo, agora) : undefined
}

// ---------------------------------------------------------------------------
// Preenchimento mínimo
// ---------------------------------------------------------------------------

/** Campos que o executor preenche (exclui campos de controle do sistema e sim/não). */
export const camposDoRegistro = (e: EtapaInstancia): CampoDef[] =>
  defsDaEtapa(e).flatMap((x) => x.campos).filter((c) => !c.doSistema && c.tipo !== 'simnao')

/** Campos do registro que estão vazios. A tabela da PDSS-19 conta como preenchida se tiver linhas. */
export function camposVazios(d: Demanda, e: EtapaInstancia, valores: Record<string, string> = e.valores): CampoDef[] {
  return camposDoRegistro(e).filter((c) => (c.tipo === 'tabela' ? d.rastreabilidade.length === 0 : !(valores[c.id] ?? '').trim()))
}


// ---------------------------------------------------------------------------
// Permissões ("Visualizar como")
// ---------------------------------------------------------------------------

export function podePreencher(d: Demanda, e: EtapaInstancia, usuario: PessoaId) {
  return !d.cancelamento && etapaEditavel(e) && requisitosPendentes(d, e).length === 0 && executoresPermitidos(d, e).includes(usuario)
}

export function podeDecidir(d: Demanda, e: EtapaInstancia, usuario: PessoaId) {
  return !d.cancelamento && e.status === 'aguardando_aprovacao' && resolverAprovador(d, e).aprovador === usuario
}

export function podeMarcarNA(d: Demanda, e: EtapaInstancia, usuario: PessoaId) {
  return (
    !d.cancelamento &&
    (etapaEditavel(e) || e.status === 'aguardando_aprovacao') &&
    resolverAprovador(d, e).aprovador === usuario
  )
}

/**
 * A pessoa está envolvida na demanda? Sim se registrou a demanda, já fez alguma ação
 * (auditoria), está com a pendência agora ou pode executar ou aprovar a etapa atual.
 */
export function demandaEnvolve(d: Demanda, p: PessoaId): boolean {
  if (d.criadaPor === p || responsavelAtual(d) === p) return true
  if (d.auditoria.some((ev) => ev.por === p)) return true
  const e = etapaAtual(d)
  return !!e && e.status !== 'nao_iniciada' && (executoresPermitidos(d, e).includes(p) || resolverAprovador(d, e).aprovador === p)
}

// ---------------------------------------------------------------------------
// Quadro (kanban): arrastar demanda entre fases
// ---------------------------------------------------------------------------

export type MovimentoQuadro = 'mesma' | 'avancar' | 'voltar' | 'bloqueado'

/**
 * O que significa soltar a demanda na coluna `destino`. Arrastar não pula o processo:
 * avançar = tratar a etapa atual (preencher/enviar ou aprovar); voltar = devolver a
 * etapa (só o aprovador). A demanda muda de coluna quando a etapa é aprovada.
 */
export function movimentoQuadro(d: Demanda, destino: FaseId): MovimentoQuadro {
  const e = etapaAtual(d)
  if (!estaAtiva(d) || !e || e.status === 'nao_iniciada') return 'bloqueado'
  const atual = faseDemanda(d)
  return destino === atual ? 'mesma' : destino > atual ? 'avancar' : 'voltar'
}

export interface PassoCaminho {
  etapa: EtapaInstancia
  fase: FaseId
  /** Quem precisa agir nesta etapa (na atual, quem está com ela; nas futuras, o executor previsto). */
  quem?: PessoaId
  acao: 'preencher' | 'aprovar'
  atual: boolean
  /** Primeira etapa já na fase de destino: é onde o card muda de coluna. */
  chegada: boolean
}

/**
 * Etapas entre a etapa atual e a fase de destino, na ordem da trilha. A última é a
 * "chegada" (primeira etapa na fase de destino ou além). `alcanca` é falso quando a
 * trilha termina antes de chegar lá.
 */
export function caminhoAteFase(d: Demanda, destino: FaseId): { passos: PassoCaminho[]; alcanca: boolean } {
  const atual = etapaAtual(d)
  if (!atual) return { passos: [], alcanca: false }
  const inicio = d.etapas.indexOf(atual)
  const passos: PassoCaminho[] = []
  for (let i = inicio; i < d.etapas.length; i++) {
    const e = d.etapas[i]
    const fase = regraDef(e).faseKanban
    if (i > inicio && fase >= destino) {
      passos.push({ etapa: e, fase, quem: e.responsavel, acao: 'preencher', atual: false, chegada: true })
      return { passos, alcanca: true }
    }
    passos.push({
      etapa: e,
      fase,
      quem: i === inicio ? responsavelAtual(d) : e.responsavel,
      acao: e.status === 'aguardando_aprovacao' ? 'aprovar' : 'preencher',
      atual: i === inicio,
      chegada: false,
    })
  }
  return { passos, alcanca: false }
}

/** Destino marcado no quadro que ainda não foi alcançado (some ao chegar, concluir ou cancelar). */
export function metaPendente(d: Demanda): Demanda['metaQuadro'] | undefined {
  const m = d.metaQuadro
  return m && estaAtiva(d) && faseDemanda(d) < m.fase ? m : undefined
}

/** Marca no card a fase para onde a demanda foi arrastada. Só indicação visual. */
export function marcarMetaQuadro(orig: Demanda, fase: FaseId, por: PessoaId, agora: string): Demanda {
  const d = clonar(orig)
  d.metaQuadro = { fase, por, em: agora }
  return d
}

/** Quem pode mover a demanda no quadro agora e o que cabe a ela fazer. */
export function acaoNoQuadro(d: Demanda, usuario: PessoaId): 'preencher' | 'aprovar' | 'nenhuma' {
  const e = etapaAtual(d)
  if (!e) return 'nenhuma'
  if (podePreencher(d, e, usuario)) return 'preencher'
  if (podeDecidir(d, e, usuario)) return 'aprovar'
  return 'nenhuma'
}

/** Quem pode cancelar a demanda agora (vazio se já concluída ou cancelada). */
export function quemPodeCancelar(d: Demanda): PessoaId[] {
  return estaAtiva(d) ? podemCancelarDemanda(contexto(d)) : []
}

// ---------------------------------------------------------------------------
// Criação
// ---------------------------------------------------------------------------

/** Monta a sequência de etapas a partir do tipo (e do modo consolidado). */
export function montarTrilha(input: Pick<NovaDemandaInput, 'tipo' | 'consolidado' | 'risco' | 'trilhaPersonalizada'>): {
  codigos: string[]
  regularizacao?: boolean
}[] {
  const tipo = tipoDemanda(input.tipo)
  let grupos: string[][] = (input.trilhaPersonalizada ?? tipo.trilha).map((c) => [c])
  if (input.consolidado && input.risco === 'baixo') {
    const pos = grupos.findIndex((g) => ETAPAS_CONSOLIDADAS.includes(g[0]))
    if (pos >= 0) {
      grupos = grupos.filter((g) => !ETAPAS_CONSOLIDADAS.includes(g[0]))
      grupos.splice(pos, 0, [...ETAPAS_CONSOLIDADAS])
    }
  }
  return [
    ...grupos.map((codigos) => ({ codigos })),
    ...(tipo.regularizacao ?? []).map((c) => ({ codigos: [c], regularizacao: true })),
  ]
}

// ---------------------------------------------------------------------------
// Trilha personalizada
// ---------------------------------------------------------------------------

export interface ValidacaoTrilha {
  erros: string[]
  avisos: string[]
}

/**
 * Valida uma trilha editada no cadastro, a partir das regras da configuração:
 * - não pode ficar vazia nem repetir etapa;
 * - etapas não dispensáveis (10 e 11) da trilha padrão não podem ser retiradas;
 * - uma etapa exigida (ex.: 11 para a 13) tem de vir antes da que depende dela.
 */
export function validarTrilha(tipoId: NovaDemandaInput['tipo'], codigos: string[]): ValidacaoTrilha {
  const erros: string[] = []
  const avisos: string[] = []
  const padrao = tipoDemanda(tipoId).trilha
  if (!codigos.length) erros.push('A trilha precisa ter pelo menos uma etapa.')
  const repetidas = codigos.filter((c, i) => codigos.indexOf(c) !== i)
  if (repetidas.length) erros.push(`Etapa repetida: ${[...new Set(repetidas)].map((c) => `PDSS-${c}`).join(', ')}.`)
  for (const c of padrao) {
    if (!codigos.includes(c) && !etapaDef(c).dispensavel) erros.push(`PDSS-${c} (${etapaDef(c).nome}) é obrigatória e não pode ser retirada.`)
  }
  codigos.forEach((c, i) => {
    for (const req of etapaDef(c).requer ?? []) {
      const pos = codigos.indexOf(req)
      if (pos > i) erros.push(`PDSS-${req} (${etapaDef(req).nome}) precisa vir antes da PDSS-${c}.`)
      if (pos < 0 && padrao.includes(req)) erros.push(`PDSS-${c} exige a PDSS-${req} (${etapaDef(req).nome}) na trilha.`)
      if (pos < 0 && !padrao.includes(req) && !padrao.includes(c)) avisos.push(`PDSS-${c} incluída sem a PDSS-${req}: a publicação não terá autorização explícita.`)
    }
  })
  return { erros, avisos }
}

export const trilhaIgual = (a: string[], b: string[]) => a.length === b.length && a.every((c, i) => c === b[i])

export function descreverPersonalizacao(tipoId: NovaDemandaInput['tipo'], codigos: string[]): string {
  const padrao = tipoDemanda(tipoId).trilha
  const retiradas = padrao.filter((c) => !codigos.includes(c))
  const incluidas = codigos.filter((c) => !padrao.includes(c))
  const partes = [`Padrão do tipo: ${padrao.join(' → ')}.`, `Trilha usada: ${codigos.join(' → ')}.`]
  if (retiradas.length) partes.push(`Retiradas: ${retiradas.map((c) => `PDSS-${c}`).join(', ')}.`)
  if (incluidas.length) partes.push(`Incluídas: ${incluidas.map((c) => `PDSS-${c}`).join(', ')}.`)
  if (!retiradas.length && !incluidas.length) partes.push('Ordem alterada.')
  return partes.join(' ')
}

function evento(d: Demanda, por: PessoaId, em: string, acao: string, etapa?: EtapaInstancia, comentario?: string) {
  // A auditoria só é acrescentada, nunca editada.
  d.auditoria.push({ id: uid('ev'), em, por, acao, etapa: etapa ? rotuloEtapa(etapa) : undefined, comentario })
}

export function criarDemanda(input: NovaDemandaInput, id: string, por: PessoaId, agora: string): Demanda {
  const d: Demanda = {
    ...input,
    consolidado: input.consolidado && input.risco === 'baixo',
    id,
    criadaEm: agora,
    criadaPor: por,
    etapas: montarTrilha(input).map((g) => ({
      id: uid('et'),
      codigos: g.codigos,
      regularizacao: g.regularizacao,
      status: 'nao_iniciada',
      responsavel: 'vitor',
      valores: {},
      versao: 0,
    })),
    auditoria: [],
    anexos: [],
    rastreabilidade: [],
  }
  for (const e of d.etapas) {
    e.responsavel = responsavelPadrao(d, e)
    for (const [campo, origem] of Object.entries(CAMPOS_PREENCHIDOS_NO_REGISTRO)) {
      if (e.codigos.includes(campo.slice(0, 2)) && d[origem]) e.valores[campo] = d[origem]
    }
  }
  evento(
    d, por, agora, 'Demanda registrada', undefined,
    `Tipo: ${nomeTipoDemanda(d)}${d.tipoPersonalizado ? ` (${d.tipoPersonalizado.recorrente ? 'modelo recorrente' : 'tipo pontual'}, sobre ${tipoDemanda(d.tipo).nome})` : ''}. Risco: ${d.risco}.${d.consolidado ? ' Registro consolidado.' : ''}`,
  )
  if (d.trilhaPersonalizada) evento(d, por, agora, 'Trilha personalizada', undefined, descreverPersonalizacao(d.tipo, d.trilhaPersonalizada))
  liberarProxima(d, por, agora, por)
  return d
}

/** Libera a próxima etapa não iniciada da trilha (ou conclui a demanda). */
function liberarProxima(d: Demanda, por: PessoaId, agora: string, preferido?: PessoaId) {
  const principalPendente = principais(d).find((e) => !etapaFinalizada(e))
  if (principalPendente) {
    if (principalPendente.status !== 'nao_iniciada') return
    if (requisitosPendentes(d, principalPendente).length) {
      evento(d, por, agora, 'Etapa bloqueada', principalPendente,
        `Aguarda aprovação de: ${requisitosPendentes(d, principalPendente).map((c) => `PDSS-${c}`).join(', ')}.`)
      return
    }
    abrir(d, principalPendente, por, agora, preferido)
    return
  }

  const reg = deRegularizacao(d)
  const regPendente = reg.find((e) => !etapaFinalizada(e))
  if (regPendente) {
    if (regPendente.status !== 'nao_iniciada') return
    if (!reg.some((e) => e.prazo)) {
      const prazo = addDiasUteis(agora, PRAZO_REGULARIZACAO_DIAS_UTEIS)
      reg.forEach((e) => (e.prazo = prazo))
      evento(d, por, agora, 'Regularização pendente', undefined,
        `Etapas retroativas ${reg.map((e) => `PDSS-${codigoEtapa(e)}`).join(', ')} com prazo de ${PRAZO_REGULARIZACAO_DIAS_UTEIS} dias úteis (proposta).`)
    }
    abrir(d, regPendente, por, agora)
    return
  }

  if (!d.concluidaEm) {
    d.concluidaEm = agora
    evento(d, por, agora, 'Demanda concluída')
  }
}

function abrir(d: Demanda, e: EtapaInstancia, por: PessoaId, agora: string, preferido?: PessoaId) {
  e.status = 'em_preenchimento'
  e.responsavel = responsavelPadrao(d, e, preferido)
  e.iniciadaEm = agora
  e.atualizadaEm = agora
  evento(d, por, agora, 'Etapa liberada', e, `Pendência de preenchimento com ${nomePessoa(e.responsavel)}.`)
}

// ---------------------------------------------------------------------------
// Ações
// ---------------------------------------------------------------------------

function obter(d: Demanda, etapaId: string): EtapaInstancia {
  return d.etapas.find((e) => e.id === etapaId) ?? falhar('Etapa não encontrada.')
}

export function salvarRascunho(orig: Demanda, etapaId: string, valores: Record<string, string>, por: PessoaId, agora: string): Demanda {
  const d = clonar(orig)
  const e = obter(d, etapaId)
  if (!podePreencher(d, e, por)) falhar(`${nomePessoa(por)} não pode preencher esta etapa.`)
  e.valores = { ...e.valores, ...valores }
  e.atualizadaEm = agora
  evento(d, por, agora, 'Rascunho salvo', e)
  return d
}

export function assumirEtapa(orig: Demanda, etapaId: string, por: PessoaId, agora: string): Demanda {
  const d = clonar(orig)
  const e = obter(d, etapaId)
  if (d.cancelamento || !etapaEditavel(e) || !executoresPermitidos(d, e).includes(por)) falhar(`${nomePessoa(por)} não pode assumir esta etapa.`)
  const anterior = e.responsavel
  e.responsavel = por
  evento(d, por, agora, 'Etapa assumida', e, `Responsável alterado de ${nomePessoa(anterior)} para ${nomePessoa(por)}.`)
  return d
}

export function enviarParaAprovacao(orig: Demanda, etapaId: string, valores: Record<string, string>, por: PessoaId, agora: string): Demanda {
  const d = clonar(orig)
  const e = obter(d, etapaId)
  if (!podePreencher(d, e, por)) falhar(`${nomePessoa(por)} não pode preencher esta etapa.`)
  e.valores = { ...e.valores, ...valores }
  if (camposVazios(d, e).length === camposDoRegistro(e).length) falhar('Preencha ao menos um campo do registro antes de enviar para aprovação.')
  e.executor = por
  e.responsavel = por
  e.versao += 1
  e.status = 'aguardando_aprovacao'
  e.atualizadaEm = agora
  const r = resolverAprovador(d, e, por)
  evento(d, por, agora, 'Enviada para aprovação', e,
    `Versão ${e.versao}. Aprovador: ${nomePessoa(r.aprovador)}.` +
      (r.substituicao ? ` Segregação: ${r.substituicao.motivo} Aprovação transferida de ${nomePessoa(r.substituicao.original)} para ${nomePessoa(r.aprovador)}.` : ''))
  return d
}

export interface ResultadoDecisao {
  demanda: Demanda
  /** Demanda vinculada a criar (ex.: incidente que exige correção). */
  vinculada?: NovaDemandaInput
}

export function aprovar(orig: Demanda, etapaId: string, por: PessoaId, agora: string, comentario?: string): ResultadoDecisao {
  const d = clonar(orig)
  const e = obter(d, etapaId)
  if (!podeDecidir(d, e, por)) falhar(`${nomePessoa(por)} não é o aprovador desta etapa.`)
  if (requisitosPendentes(d, e).length) falhar('Etapa bloqueada por pré-requisito.')
  e.status = 'aprovada'
  e.decisao = { tipo: 'aprovado', por, em: agora, comentario }
  e.atualizadaEm = agora
  evento(d, por, agora, 'Aprovada', e, comentario)

  let vinculada: NovaDemandaInput | undefined
  if (e.codigos.includes('18') && e.valores['18.correcao'] === 'sim') {
    vinculada = {
      titulo: `Correção — ${d.titulo}`,
      sistema: d.sistema,
      areaSolicitante: d.areaSolicitante,
      solicitanteNome: d.solicitanteNome,
      descricao: `Correção aberta automaticamente a partir do incidente ${d.id}.`,
      natureza: d.natureza,
      tipo: 'correcao',
      risco: d.risco,
      consolidado: false,
      dadosPessoais: d.dadosPessoais,
      vinculadaA: d.id,
    }
  }
  liberarProxima(d, por, agora)
  return { demanda: d, vinculada }
}

export function devolver(orig: Demanda, etapaId: string, por: PessoaId, agora: string, motivo: string): Demanda {
  const d = clonar(orig)
  const e = obter(d, etapaId)
  if (!podeDecidir(d, e, por)) falhar(`${nomePessoa(por)} não é o aprovador desta etapa.`)
  if (!motivo.trim()) falhar('Informe o motivo da devolução.')
  e.status = 'devolvida'
  e.motivoDevolucao = motivo.trim()
  e.decisao = { tipo: 'devolvido', por, em: agora, comentario: motivo.trim() }
  e.atualizadaEm = agora
  evento(d, por, agora, 'Devolvida', e, motivo.trim())
  return d
}

export function marcarNaoAplicavel(orig: Demanda, etapaId: string, por: PessoaId, agora: string, justificativa: string): Demanda {
  const d = clonar(orig)
  const e = obter(d, etapaId)
  if (!dispensavel(e)) falhar('Etapa obrigatória — não pode ser dispensada.')
  if (!podeMarcarNA(d, e, por)) falhar(`${nomePessoa(por)} não pode dispensar esta etapa.`)
  if (!justificativa.trim()) falhar('Informe a justificativa para "Não aplicável".')
  e.status = 'nao_aplicavel'
  e.justificativaNA = justificativa.trim()
  e.decisao = { tipo: 'nao_aplicavel', por, em: agora, comentario: justificativa.trim() }
  e.atualizadaEm = agora
  evento(d, por, agora, 'Não aplicável', e, justificativa.trim())
  liberarProxima(d, por, agora)
  return d
}

export function adicionarAnexo(orig: Demanda, anexo: Omit<Anexo, 'id'>): Demanda {
  const d = clonar(orig)
  const novo: Anexo = { ...anexo, id: uid('ax') }
  d.anexos.push(novo)
  const e = anexo.etapaId ? d.etapas.find((x) => x.id === anexo.etapaId) : undefined
  evento(d, anexo.por, anexo.em, 'Anexo incluído', e, `${anexo.nome} (${anexo.tamanhoKb} KB) — arquivo simulado.`)
  return d
}

export function salvarRastreabilidade(orig: Demanda, linhas: LinhaRastreabilidade[], por: PessoaId, agora: string): Demanda {
  const d = clonar(orig)
  d.rastreabilidade = linhas
  const e = d.etapas.find((x) => x.codigos.includes('19'))
  evento(d, por, agora, 'Rastreabilidade atualizada', e, `${linhas.length} linha(s) na matriz.`)
  return d
}

export function registrarVinculo(orig: Demanda, idVinculada: string, por: PessoaId, agora: string): Demanda {
  const d = clonar(orig)
  evento(d, por, agora, 'Demanda vinculada aberta', undefined, `Correção ${idVinculada} aberta automaticamente.`)
  return d
}

export function cancelarDemanda(orig: Demanda, por: PessoaId, agora: string, justificativa: string): Demanda {
  const d = clonar(orig)
  if (!quemPodeCancelar(d).includes(por)) falhar(`${nomePessoa(por)} não pode cancelar esta demanda.`)
  if (!justificativa.trim()) falhar('Informe a justificativa do cancelamento.')
  d.cancelamento = { por, em: agora, justificativa: justificativa.trim() }
  evento(d, por, agora, 'Demanda cancelada', primeiraAberta(d), justificativa.trim())
  return d
}

// ---------------------------------------------------------------------------
// Alertas de cobrança (proposta)
// ---------------------------------------------------------------------------

export interface RegraAlerta {
  pode: boolean
  /** Por que não pode (quando `pode` é falso). */
  motivo?: string
  /** Quem receberia o alerta. */
  para?: PessoaId
  /** Por que a demanda merece alerta (parada, prazo). */
  razao?: string
}

/** Pode `por` enviar um alerta sobre esta demanda agora? */
export function regraAlerta(d: Demanda, por: PessoaId, agora = Date.now()): RegraAlerta {
  const para = responsavelAtual(d)
  if (!estaAtiva(d) || !para) return { pode: false, motivo: 'A demanda não está com ninguém agora.' }
  const sp = situacaoRegularizacao(d, agora)
  const dias = diasParada(d, agora)
  const razoes = [
    dias > DIAS_PARADA ? `parada há ${dias} dias` : '',
    sp && sp.estado !== 'no_prazo' ? `prazo de regularização: ${sp.texto.toLowerCase()}` : '',
  ].filter(Boolean)
  const razao = razoes.join('; ')
  if (!razoes.length) return { pode: false, para, motivo: `Alerta só para demanda parada há mais de ${DIAS_PARADA} dias ou com prazo vencendo ou vencido.` }
  if (!PODEM_ENVIAR_ALERTA.includes(por)) return { pode: false, para, razao, motivo: `Só ${PODEM_ENVIAR_ALERTA.map((p) => nomePessoa(p)).join(', ')} podem enviar alertas.` }
  if (para === por) return { pode: false, para, razao, motivo: 'A pendência está com você mesmo.' }
  const ultimo = ultimoAlerta(d, para)
  if (ultimo && agora - new Date(ultimo.em).getTime() < INTERVALO_MINIMO_ALERTA_HORAS * 3600_000) {
    return { pode: false, para, razao, motivo: `${nomePessoa(para)} já recebeu um alerta desta demanda nas últimas ${INTERVALO_MINIMO_ALERTA_HORAS} horas.` }
  }
  return { pode: true, para, razao }
}

export const ultimoAlerta = (d: Demanda, para?: PessoaId): Alerta | undefined =>
  [...(d.alertas ?? [])].reverse().find((a) => !para || a.para === para)

export function mensagemAlertaPadrao(d: Demanda, agora = Date.now()): string {
  const e = etapaAtual(d)
  const r = regraAlerta(d, PODEM_ENVIAR_ALERTA[0], agora)
  return `A demanda ${d.id} (${d.titulo}) está ${e?.status === 'aguardando_aprovacao' ? 'aguardando sua aprovação' : 'com você'} na ${e ? rotuloEtapa(e) : 'etapa atual'}${r.razao ? ` — ${r.razao}` : ''}. Por favor, dê andamento ou registre o motivo do atraso.`
}

export function enviarAlerta(orig: Demanda, por: PessoaId, agora: string, mensagem: string): Demanda {
  const d = clonar(orig)
  const r = regraAlerta(d, por, new Date(agora).getTime())
  if (!r.pode || !r.para) falhar(r.motivo ?? 'Não é possível enviar alerta.')
  if (!mensagem.trim()) falhar('Escreva a mensagem do alerta.')
  const e = etapaAtual(d)
  d.alertas = [...(d.alertas ?? []), { id: uid('al'), para: r.para!, por, em: agora, mensagem: mensagem.trim(), etapa: e ? rotuloEtapa(e) : undefined }]
  evento(d, por, agora, 'Alerta enviado', e, `Para ${nomePessoa(r.para)} (${r.razao}). ${mensagem.trim()}`)
  return d
}

export function marcarAlertaLido(orig: Demanda, alertaId: string, por: PessoaId, agora: string): Demanda {
  const d = clonar(orig)
  const a = d.alertas?.find((x) => x.id === alertaId) ?? falhar('Alerta não encontrado.')
  if (a.para !== por) falhar('Só quem recebeu o alerta pode marcá-lo como lido.')
  if (!a.lidoEm) {
    a.lidoEm = agora
    evento(d, por, agora, 'Alerta lido', undefined, `Alerta de ${nomePessoa(a.por)} de ${new Date(a.em).toLocaleDateString('pt-BR')}.`)
  }
  return d
}

// ---------------------------------------------------------------------------
// Tipos personalizados e modelos recorrentes
// ---------------------------------------------------------------------------

/** Nome do tipo exibido nas telas: o personalizado, se houver, ou o do PDSS. */
export const nomeTipoDemanda = (d: Pick<Demanda, 'tipo' | 'tipoPersonalizado'>): string => d.tipoPersonalizado?.nome ?? tipoDemanda(d.tipo).nome

export const podeCriarModelo = (p: PessoaId) => PODEM_CRIAR_MODELO.includes(p)

/** Valida e cria um modelo recorrente de tipo de demanda. */
export function criarModelo(dados: Pick<ModeloDemanda, 'nome' | 'descricao' | 'base' | 'trilha' | 'dados'>, por: PessoaId, agora: string, existentes: ModeloDemanda[] = []): ModeloDemanda {
  if (!podeCriarModelo(por)) falhar(`Só ${PODEM_CRIAR_MODELO.map((p) => nomePessoa(p)).join(', ')} podem salvar tipos recorrentes.`)
  const nome = dados.nome.trim()
  if (!nome) falhar('Informe o nome do tipo de demanda.')
  if (existentes.some((m) => m.nome.toLowerCase() === nome.toLowerCase())) falhar(`Já existe um modelo chamado "${nome}".`)
  const v = validarTrilha(dados.base, dados.trilha)
  if (v.erros.length) falhar(v.erros[0])
  const c = dados.dados
  if (c && (!c.titulo.trim() || !c.sistema.trim() || !c.areaSolicitante.trim() || !c.descricao.trim())) falhar('Preencha título, sistema, área solicitante e problema da demanda.')
  const cadastro = c && { ...c, consolidado: c.consolidado && c.risco === 'baixo', titulo: c.titulo.trim(), sistema: c.sistema.trim(), areaSolicitante: c.areaSolicitante.trim(), solicitanteNome: c.solicitanteNome.trim(), descricao: c.descricao.trim() }
  return { id: uid('md'), nome, descricao: dados.descricao.trim(), base: dados.base, trilha: [...dados.trilha], dados: cadastro, criadoPor: por, criadoEm: agora }
}

// ---------------------------------------------------------------------------
// Matriz RACI editável
// ---------------------------------------------------------------------------

const LETRAS_RACI = ['R', 'A', 'C', 'I'] as const

/** Erros que impedem salvar a matriz: toda etapa precisa de ao menos um R e um A. */
export function validarRaci(matriz: Record<string, RaciEtapa>): string[] {
  const erros: string[] = []
  for (const [codigo, r] of Object.entries(matriz)) {
    if (!r.R.length) erros.push(`PDSS-${codigo}: escolha ao menos um Responsável (R).`)
    if (!r.A.length) erros.push(`PDSS-${codigo}: escolha ao menos um Aprovador (A).`)
  }
  return erros
}

/** Descreve, em texto, o que mudou na RACI de uma etapa (para o histórico). */
export function descreverMudancaRaci(codigo: string, antes: RaciEtapa, depois: RaciEtapa): string | undefined {
  const partes: string[] = []
  for (const l of LETRAS_RACI) {
    const a = antes[l] ?? []
    const b = depois[l] ?? []
    const mais = b.filter((p) => !a.includes(p)).map((p) => `+${nomePessoa(p)}`)
    const menos = a.filter((p) => !b.includes(p)).map((p) => `−${nomePessoa(p)}`)
    if (mais.length || menos.length) partes.push(`${l}: ${[...mais, ...menos].join(', ')}`)
  }
  return partes.length ? `PDSS-${codigo} — ${partes.join('; ')}` : undefined
}

const mesmaRaci = (a: RaciEtapa, b: RaciEtapa) =>
  LETRAS_RACI.every((l) => [...(a[l] ?? [])].sort().join() === [...(b[l] ?? [])].sort().join())

/**
 * A partir da matriz editada (todas as etapas), guarda só o que difere do padrão do Kit
 * e devolve a descrição das mudanças em relação à matriz em vigor.
 */
export function compararRaci(editada: Record<string, RaciEtapa>, emVigor: (codigo: string) => RaciEtapa) {
  const alteracoes: Record<string, RaciEtapa> = {}
  const mudancas: string[] = []
  for (const [codigo, r] of Object.entries(editada)) {
    if (!mesmaRaci(r, etapaDef(codigo).raci)) alteracoes[codigo] = r
    const m = descreverMudancaRaci(codigo, emVigor(codigo), r)
    if (m) mudancas.push(m)
  }
  return { alteracoes, mudancas }
}

export const formatarId = (ano: number, seq: number) => `DEM-${ano}-${String(seq).padStart(4, '0')}`
