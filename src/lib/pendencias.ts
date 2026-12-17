import { useMemo } from 'react'
import type { PessoaId } from '../config/pdss'
import type { Alerta, Demanda, EtapaInstancia } from '../data/types'
import { useStore } from '../store/useStore'
import { etapaAtual, podeDecidir, requisitosPendentes, responsavelAtual } from './fluxo'

export interface Pendencia {
  demanda: Demanda
  etapa: EtapaInstancia
}

/** Pendências de uma pessoa: o que precisa preencher ou aprovar, e alertas não lidos. */
export function calcularPendencias(demandas: Demanda[], usuario: PessoaId) {
  const preencher: Pendencia[] = []
  const aprovar: Pendencia[] = []
  const alertas: { demanda: Demanda; alerta: Alerta }[] = []
  for (const d of demandas) {
    for (const a of d.alertas ?? []) if (a.para === usuario && !a.lidoEm) alertas.push({ demanda: d, alerta: a })
    const e = etapaAtual(d)
    if (!e) continue
    if ((e.status === 'em_preenchimento' || e.status === 'devolvida') && e.responsavel === usuario && !requisitosPendentes(d, e).length) preencher.push({ demanda: d, etapa: e })
    if (podeDecidir(d, e, usuario)) aprovar.push({ demanda: d, etapa: e })
  }
  return { preencher, aprovar, alertas }
}

export function usePendencias(usuario: PessoaId) {
  const demandas = useStore((s) => s.demandas)
  return useMemo(() => calcularPendencias(demandas, usuario), [demandas, usuario])
}

/** Quantas demandas estão paradas com cada pessoa (responsável atual). */
export function pendenciasPorPessoa(demandas: Demanda[]) {
  const mapa = new Map<PessoaId, { preencher: number; aprovar: number }>()
  for (const d of demandas) {
    const e = etapaAtual(d)
    const p = responsavelAtual(d)
    if (!e || !p) continue
    const atual = mapa.get(p) ?? { preencher: 0, aprovar: 0 }
    if (e.status === 'aguardando_aprovacao') atual.aprovar++
    else atual.preencher++
    mapa.set(p, atual)
  }
  return mapa
}
