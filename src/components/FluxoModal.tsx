import type { ReactNode } from 'react'
import { SELO_TEXTO, etapaDef, nomeFase } from '../config/pdss'
import { Modal, Selo } from './comuns'

/**
 * Mostra o fluxo (trilha) de um tipo de demanda: as etapas PDSS, na ordem,
 * com fase, quem executa e quem aprova.
 */
export default function FluxoModal({ titulo, descricao, trilha, regularizacao = [], onFechar, rodape }: {
  titulo: string
  descricao?: string
  trilha: string[]
  regularizacao?: string[]
  onFechar: () => void
  rodape?: ReactNode
}) {
  return (
    <Modal
      largo
      aberto
      titulo={`Fluxo — ${titulo}`}
      onFechar={onFechar}
      rodape={
        <>
          {rodape}
          <button className="btn-secundario" onClick={onFechar}>Fechar</button>
        </>
      }
    >
      {descricao && <p className="text-sm text-slate-700">{descricao}</p>}
      <p className="mt-1 text-xs text-slate-500">
        Cada número é uma etapa do PDSS (um documento de registro e aprovação). A demanda passa por elas nesta ordem: uma etapa só é liberada quando a anterior é aprovada ou dispensada.
      </p>
      <ol className="mt-4 space-y-2">
        {trilha.map((c, i) => <Passo key={`${c}-${i}`} numero={i + 1} codigo={c} />)}
      </ol>
      {regularizacao.length > 0 && (
        <div className="mt-4 rounded-md border border-dashed border-laranja bg-orange-50/60 p-3">
          <div className="text-xs font-bold uppercase tracking-wide text-orange-800">Depois da publicação — regularização retroativa, com prazo</div>
          <ol className="mt-2 space-y-2">
            {regularizacao.map((c, i) => <Passo key={c} numero={trilha.length + i + 1} codigo={c} />)}
          </ol>
        </div>
      )}
    </Modal>
  )
}

function Passo({ numero, codigo }: { numero: number; codigo: string }) {
  const e = etapaDef(codigo)
  const selos = [...new Set(e.selos.map((s) => SELO_TEXTO[s]))]
  return (
    <li className="flex gap-3 rounded-md border border-slate-200 p-2.5">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-verde text-xs font-bold text-white">{numero}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-bold text-verde-escuro">PDSS-{codigo}</span>
          <span className="font-semibold text-slate-900">{e.nome}</span>
          {!e.dispensavel && <span className="rounded bg-red-50 px-1.5 py-0.5 text-[11px] font-bold text-red-800">Obrigatória</span>}
          {selos.map((s) => <Selo key={s}>{s}</Selo>)}
        </div>
        <div className="mt-0.5 text-xs text-slate-500">{nomeFase(e.fase)}</div>
        <div className="mt-1 grid gap-x-4 text-xs text-slate-700 sm:grid-cols-2">
          <div><span className="font-semibold">Execução:</span> {e.executaTexto}</div>
          <div><span className="font-semibold">Aprovação:</span> {e.aprovaTexto}</div>
        </div>
      </div>
    </li>
  )
}
