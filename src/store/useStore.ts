import { create } from 'zustand'
import { PESSOAS, PODEM_EDITAR_RACI, definirRaciAlterada, raciDe, type FaseId, type PessoaId, type RaciEtapa } from '../config/pdss'
import { gerarBackup, lerBackup, repository, VERSAO_ESQUEMA, type Backup } from '../data/repository'
import { gerarDadosDemo } from '../data/seed'
import type { Anexo, Demanda, EstadoPersistido, LinhaRastreabilidade, ModeloDemanda, NovaDemandaInput } from '../data/types'
import * as fluxo from '../lib/fluxo'

export interface Aviso {
  id: number
  tipo: 'sucesso' | 'erro' | 'info'
  texto: string
}

interface Estado extends EstadoPersistido {
  avisos: Aviso[]
  setUsuario: (p: PessoaId) => void
  restaurarDemo: () => void
  avisar: (tipo: Aviso['tipo'], texto: string) => void
  fecharAviso: (id: number) => void
  demanda: (id: string) => Demanda | undefined
  criar: (input: NovaDemandaInput) => Demanda
  salvarRascunho: (demandaId: string, etapaId: string, valores: Record<string, string>) => boolean
  enviar: (demandaId: string, etapaId: string, valores: Record<string, string>) => boolean
  assumir: (demandaId: string, etapaId: string) => boolean
  aprovar: (demandaId: string, etapaId: string, comentario?: string) => boolean
  devolver: (demandaId: string, etapaId: string, motivo: string) => boolean
  naoAplicavel: (demandaId: string, etapaId: string, justificativa: string) => boolean
  anexar: (demandaId: string, anexo: Omit<Anexo, 'id' | 'por' | 'em'>) => boolean
  salvarRastreabilidade: (demandaId: string, linhas: LinhaRastreabilidade[]) => boolean
  cancelar: (demandaId: string, justificativa: string) => boolean
  alertar: (demandaId: string, mensagem: string) => boolean
  marcarMetaQuadro: (demandaId: string, fase: FaseId) => void
  salvarRaci: (matriz: Record<string, RaciEtapa>) => boolean
  restaurarRaciPadrao: () => void
  salvarModelo: (dados: Pick<ModeloDemanda, 'nome' | 'descricao' | 'base' | 'trilha' | 'dados'>) => ModeloDemanda | null
  excluirModelo: (id: string) => void
  marcarAlertaLido: (demandaId: string, alertaId: string) => boolean
  exportar: () => Backup
  importar: (texto: string) => boolean
}

const inicial = (): EstadoPersistido => {
  const salvo = repository.carregar()
  if (salvo) {
    definirRaciAlterada(salvo.raci)
    if (!PESSOAS.some((p) => p.id === salvo.usuarioAtual)) salvo.usuarioAtual = 'vitor'
    return salvo
  }
  const demo = gerarDadosDemo()
  repository.salvar(demo)
  return demo
}

let seqAviso = 0
const agora = () => new Date().toISOString()

export const useStore = create<Estado>((set, get) => {
  const persistir = (parcial: Partial<EstadoPersistido>) => {
    set(parcial)
    const { sequencia, demandas, usuarioAtual } = get()
    definirRaciAlterada(get().raci)
    repository.salvar({ versaoEsquema: VERSAO_ESQUEMA, sequencia, demandas, usuarioAtual, modelos: get().modelos, raci: get().raci, historicoRaci: get().historicoRaci })
  }

  const substituir = (d: Demanda) => persistir({ demandas: get().demandas.map((x) => (x.id === d.id ? d : x)) })

  /** Executa uma ação do motor; erros de regra viram aviso na tela. */
  const executar = (demandaId: string, acao: (d: Demanda) => Demanda, sucesso: string): boolean => {
    const d = get().demanda(demandaId)
    if (!d) return false
    try {
      substituir(acao(d))
      get().avisar('sucesso', sucesso)
      return true
    } catch (e) {
      get().avisar('erro', e instanceof Error ? e.message : String(e))
      return false
    }
  }

  const novoId = () => {
    const seq = get().sequencia + 1
    return { seq, id: fluxo.formatarId(new Date().getFullYear(), seq) }
  }

  return {
    ...inicial(),
    avisos: [],

    setUsuario: (p) => persistir({ usuarioAtual: p }),

    restaurarDemo: () => {
      const demo = gerarDadosDemo()
      persistir({ raci: {}, historicoRaci: [], ...demo, usuarioAtual: get().usuarioAtual })
      get().avisar('info', 'Dados de demonstração restaurados.')
    },

    avisar: (tipo, texto) => {
      const id = ++seqAviso
      set({ avisos: [...get().avisos, { id, tipo, texto }] })
      setTimeout(() => get().fecharAviso(id), 4500)
    },
    fecharAviso: (id) => set({ avisos: get().avisos.filter((a) => a.id !== id) }),

    demanda: (id) => get().demandas.find((d) => d.id === id),

    criar: (input) => {
      const { seq, id } = novoId()
      const d = fluxo.criarDemanda(input, id, get().usuarioAtual, agora())
      persistir({ sequencia: seq, demandas: [d, ...get().demandas] })
      get().avisar('sucesso', `Demanda ${id} registrada.`)
      return d
    },

    salvarRascunho: (did, eid, valores) =>
      executar(did, (d) => fluxo.salvarRascunho(d, eid, valores, get().usuarioAtual, agora()), 'Rascunho salvo.'),

    enviar: (did, eid, valores) =>
      executar(did, (d) => fluxo.enviarParaAprovacao(d, eid, valores, get().usuarioAtual, agora()), 'Etapa enviada para aprovação.'),

    assumir: (did, eid) => executar(did, (d) => fluxo.assumirEtapa(d, eid, get().usuarioAtual, agora()), 'Você assumiu esta etapa.'),

    aprovar: (did, eid, comentario) => {
      const d = get().demanda(did)
      if (!d) return false
      try {
        const r = fluxo.aprovar(d, eid, get().usuarioAtual, agora(), comentario)
        let demandas = get().demandas.map((x) => (x.id === did ? r.demanda : x))
        let sequencia = get().sequencia
        if (r.vinculada) {
          const n = novoId()
          sequencia = n.seq
          const nova = fluxo.criarDemanda(r.vinculada, n.id, get().usuarioAtual, agora())
          const origem = fluxo.registrarVinculo(r.demanda, n.id, get().usuarioAtual, agora())
          demandas = [nova, ...demandas.map((x) => (x.id === did ? origem : x))]
          get().avisar('info', `Correção vinculada ${n.id} aberta automaticamente.`)
        }
        persistir({ demandas, sequencia })
        get().avisar('sucesso', 'Etapa aprovada.')
        return true
      } catch (e) {
        get().avisar('erro', e instanceof Error ? e.message : String(e))
        return false
      }
    },

    devolver: (did, eid, motivo) =>
      executar(did, (d) => fluxo.devolver(d, eid, get().usuarioAtual, agora(), motivo), 'Etapa devolvida.'),

    naoAplicavel: (did, eid, justificativa) =>
      executar(did, (d) => fluxo.marcarNaoAplicavel(d, eid, get().usuarioAtual, agora(), justificativa), 'Etapa marcada como não aplicável.'),

    anexar: (did, anexo) =>
      executar(did, (d) => fluxo.adicionarAnexo(d, { ...anexo, por: get().usuarioAtual, em: agora() }), 'Anexo incluído (simulado).'),

    cancelar: (did, justificativa) =>
      executar(did, (d) => fluxo.cancelarDemanda(d, get().usuarioAtual, agora(), justificativa), 'Demanda cancelada.'),

    salvarModelo: (dados) => {
      try {
        const m = fluxo.criarModelo(dados, get().usuarioAtual, agora(), get().modelos ?? [])
        persistir({ modelos: [...(get().modelos ?? []), m] })
        get().avisar('sucesso', `Tipo "${m.nome}" salvo como modelo recorrente.`)
        return m
      } catch (e) {
        get().avisar('erro', e instanceof Error ? e.message : String(e))
        return null
      }
    },

    excluirModelo: (id) => {
      const m = (get().modelos ?? []).find((x) => x.id === id)
      if (!m) return
      if (!fluxo.podeCriarModelo(get().usuarioAtual)) {
        get().avisar('erro', 'Só a gestão pode excluir tipos recorrentes.')
        return
      }
      persistir({ modelos: (get().modelos ?? []).filter((x) => x.id !== id) })
      get().avisar('info', `Modelo "${m.nome}" excluído. Demandas já registradas com ele não mudam.`)
    },

    salvarRaci: (matriz) => {
      const usuario = get().usuarioAtual
      if (!PODEM_EDITAR_RACI.includes(usuario)) {
        get().avisar('erro', 'Só Rafael, Regilson e Vitor podem editar a Matriz RACI.')
        return false
      }
      const erros = fluxo.validarRaci(matriz)
      if (erros.length) {
        get().avisar('erro', erros[0])
        return false
      }
      const { alteracoes, mudancas } = fluxo.compararRaci(matriz, raciDe)
      if (!mudancas.length) {
        get().avisar('info', 'Nenhuma alteração na matriz.')
        return true
      }
      const registro = { id: fluxo.uid('rc'), em: agora(), por: usuario, mudancas }
      persistir({ raci: alteracoes, historicoRaci: [...(get().historicoRaci ?? []), registro] })
      get().avisar('sucesso', `Matriz RACI salva: ${mudancas.length} etapa(s) alterada(s). Vale a partir de agora para todas as demandas.`)
      return true
    },

    restaurarRaciPadrao: () => {
      const usuario = get().usuarioAtual
      if (!PODEM_EDITAR_RACI.includes(usuario)) return
      const atuais = Object.keys(get().raci ?? {})
      if (!atuais.length) return
      const registro = { id: fluxo.uid('rc'), em: agora(), por: usuario, mudancas: ['Matriz restaurada para o padrão do Kit PDSS: ' + atuais.map((c) => `PDSS-${c}`).join(', ')] }
      persistir({ raci: {}, historicoRaci: [...(get().historicoRaci ?? []), registro] })
      get().avisar('info', 'Matriz RACI restaurada para o padrão do Kit.')
    },

    marcarMetaQuadro: (did, fase) => {
      const d = get().demanda(did)
      if (d) substituir(fluxo.marcarMetaQuadro(d, fase, get().usuarioAtual, agora()))
    },

    alertar: (did, mensagem) =>
      executar(did, (d) => fluxo.enviarAlerta(d, get().usuarioAtual, agora(), mensagem), 'Alerta enviado.'),

    marcarAlertaLido: (did, aid) =>
      executar(did, (d) => fluxo.marcarAlertaLido(d, aid, get().usuarioAtual, agora()), 'Alerta marcado como lido.'),

    exportar: () => {
      const { versaoEsquema, sequencia, demandas, usuarioAtual, modelos, raci, historicoRaci } = get()
      return gerarBackup({ versaoEsquema, sequencia, demandas, usuarioAtual, modelos, raci, historicoRaci })
    },

    importar: (texto) => {
      try {
        const estado = lerBackup(texto)
        if (!PESSOAS.some((p) => p.id === estado.usuarioAtual)) estado.usuarioAtual = 'vitor'
        persistir(estado)
        get().avisar('sucesso', `Dados importados: ${estado.demandas.length} demanda(s).`)
        return true
      } catch (e) {
        get().avisar('erro', e instanceof Error ? e.message : String(e))
        return false
      }
    },

    salvarRastreabilidade: (did, linhas) =>
      executar(did, (d) => fluxo.salvarRastreabilidade(d, linhas, get().usuarioAtual, agora()), 'Matriz de rastreabilidade salva.'),
  }
})
