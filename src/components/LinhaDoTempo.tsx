import { Check, Lock, Minus, Undo2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Demanda, EtapaInstancia } from '../data/types'
import { codigoEtapa, ehConsolidada, nomeEtapa, statusVisual } from '../lib/fluxo'
import { STATUS_ETAPA } from '../lib/ui'

/** Linha do tempo horizontal com todas as etapas da trilha e o status de cada uma. */
export default function LinhaDoTempo({ d, atualId }: { d: Demanda; atualId?: string }) {
  const principais = d.etapas.filter((e) => !e.regularizacao)
  const reg = d.etapas.filter((e) => e.regularizacao)
  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex min-w-max items-start">
        {principais.map((e, i) => (
          <No key={e.id} d={d} e={e} ultimo={i === principais.length - 1 && !reg.length} atual={e.id === atualId} />
        ))}
        {reg.length > 0 && (
          <div className="ml-2 flex items-start rounded-lg border border-dashed border-laranja bg-orange-50/60 px-2 pt-1">
            <div className="mr-1 mt-1 w-20 text-[10px] font-bold uppercase leading-tight text-orange-800">Regularização (retroativa)</div>
            {reg.map((e, i) => <No key={e.id} d={d} e={e} ultimo={i === reg.length - 1} atual={e.id === atualId} />)}
          </div>
        )}
      </div>
    </div>
  )
}

function No({ d, e, ultimo, atual }: { d: Demanda; e: EtapaInstancia; ultimo: boolean; atual: boolean }) {
  const st = statusVisual(d, e)
  const s = STATUS_ETAPA[st]
  const Icone = st === 'aprovada' ? Check : st === 'bloqueada' ? Lock : st === 'nao_aplicavel' ? Minus : st === 'devolvida' ? Undo2 : null
  return (
    <Link to={`/demandas/${d.id}/etapas/${e.id}`} className="group flex w-[104px] shrink-0 flex-col items-center text-center" title={`${nomeEtapa(e)} — ${s.rotulo}`}>
      <div className="flex w-full items-center">
        <div className="h-0.5 flex-1 bg-transparent" />
        <div className={`relative flex h-8 w-8 items-center justify-center rounded-full border-2 text-white transition group-hover:scale-110 ${s.ponto} ${atual ? 'ring-4 ring-verde/25' : ''}`}>
          {Icone ? <Icone className={`h-4 w-4 ${st === 'bloqueada' ? 'text-red-600' : st === 'nao_aplicavel' ? 'text-slate-400' : ''}`} /> : <span className={`text-[10px] font-bold ${st === 'nao_iniciada' ? 'text-slate-600' : ''}`}>{ehConsolidada(e) ? 'C' : e.codigos[0]}</span>}
        </div>
        <div className={`h-0.5 flex-1 ${ultimo ? 'bg-transparent' : 'bg-slate-300'}`} />
      </div>
      <div className="mt-1.5 text-[11px] font-bold text-slate-800">PDSS-{codigoEtapa(e)}</div>
      <div className="line-clamp-2 px-1 text-[10.5px] leading-tight text-slate-600">{nomeEtapa(e)}</div>
      <div className={`mt-1 whitespace-nowrap rounded-full border px-1.5 text-[10px] font-semibold ${s.badge}`}>{s.rotulo}</div>
    </Link>
  )
}
