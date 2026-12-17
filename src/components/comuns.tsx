import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { etapaDef, nomePessoa, type PessoaId } from '../config/pdss'
import type { StatusDemanda, StatusEtapa } from '../data/types'
import { STATUS_DEMANDA, STATUS_ETAPA } from '../lib/ui'
import { useStore } from '../store/useStore'

export function StatusEtapaBadge({ status }: { status: StatusEtapa }) {
  const s = STATUS_ETAPA[status]
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-semibold ${s.badge}`}>{s.rotulo}</span>
}

export function StatusDemandaBadge({ status }: { status: StatusDemanda }) {
  const s = STATUS_DEMANDA[status]
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-semibold ${s.badge}`}>{s.rotulo}</span>
}

/** Selo amarelo para lacunas que a gestão ainda precisa decidir. */
export function Selo({ children, titulo }: { children: ReactNode; titulo?: string }) {
  return (
    <span title={titulo} className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-amber-300 bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-900">
      <AlertTriangle className="h-3 w-3" />
      {children}
    </span>
  )
}

const CORES_AVATAR: Partial<Record<PessoaId, string>> = {
  rafael: 'bg-azul', regilson: 'bg-azul', vitor: 'bg-verde-escuro', rodrigo: 'bg-verde',
  abner: 'bg-laranja', yuri: 'bg-verde-claro', natanael: 'bg-verde-limao', solicitante: 'bg-ouro', ti: 'bg-slate-500',
}

export function Avatar({ id, tamanho = 'sm' }: { id: PessoaId; tamanho?: 'sm' | 'md' }) {
  const nome = nomePessoa(id)
  const ini = id === 'ti' ? 'TI' : nome.charAt(0)
  const t = tamanho === 'sm' ? 'h-6 w-6 text-[11px]' : 'h-8 w-8 text-sm'
  return <span title={nome} className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ${t} ${CORES_AVATAR[id] ?? 'bg-slate-500'}`}>{ini}</span>
}

export function Pessoa({ id, vazio = '—' }: { id?: PessoaId; vazio?: string }) {
  if (!id) return <span className="text-slate-400">{vazio}</span>
  return (
    <span className="inline-flex items-center gap-1.5">
      <Avatar id={id} />
      <span>{nomePessoa(id)}</span>
    </span>
  )
}

export function Modal({ titulo, aberto, onFechar, children, rodape, largo }: { titulo: string; aberto: boolean; onFechar: () => void; children: ReactNode; rodape?: ReactNode; largo?: boolean }) {
  if (!aberto) return null
  return (
    <div className="nao-imprimir fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={onFechar}>
      <div className={`cartao flex max-h-[calc(100vh-2rem)] w-full flex-col ${largo ? 'max-w-2xl' : 'max-w-lg'}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 className="font-bold text-slate-900">{titulo}</h2>
          <button onClick={onFechar} className="rounded p-1 text-slate-500 hover:bg-slate-100" aria-label="Fechar"><X className="h-4 w-4" /></button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {rodape && <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3">{rodape}</div>}
      </div>
    </div>
  )
}

export function Avisos() {
  const avisos = useStore((s) => s.avisos)
  const fechar = useStore((s) => s.fecharAviso)
  return (
    <div className="nao-imprimir fixed bottom-4 right-4 z-[60] flex w-96 max-w-[calc(100vw-2rem)] flex-col gap-2">
      {avisos.map((a) => {
        const Icone = a.tipo === 'sucesso' ? CheckCircle2 : a.tipo === 'erro' ? XCircle : Info
        const cor = a.tipo === 'sucesso' ? 'border-verde text-verde-escuro' : a.tipo === 'erro' ? 'border-red-600 text-red-800' : 'border-azul text-azul'
        return (
          <div key={a.id} className={`cartao flex items-start gap-2 border-l-4 px-3 py-2.5 text-sm ${cor}`}>
            <Icone className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="flex-1 text-slate-800">{a.texto}</span>
            <button onClick={() => fechar(a.id)} className="text-slate-400 hover:text-slate-700" aria-label="Fechar aviso"><X className="h-4 w-4" /></button>
          </div>
        )
      })}
    </div>
  )
}

export function Vazio({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500">{children}</div>
}

export function CabecalhoPagina({ titulo, subtitulo, acoes }: { titulo: string; subtitulo?: ReactNode; acoes?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-sm text-slate-600">{subtitulo}</p>}
      </div>
      {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
    </div>
  )
}


export function TagRisco({ risco }: { risco: 'baixo' | 'medio' | 'alto' }) {
  const c = risco === 'alto' ? 'bg-red-50 text-red-800 border-red-300' : risco === 'medio' ? 'bg-amber-50 text-amber-800 border-ouro' : 'bg-slate-50 text-slate-700 border-slate-300'
  const r = risco === 'alto' ? 'Alto' : risco === 'medio' ? 'Médio' : 'Baixo'
  return <span className={`inline-flex whitespace-nowrap rounded border px-1.5 py-0.5 text-xs font-semibold ${c}`}>Risco {r}</span>
}

/** Código de etapa que mostra o nome do documento ao passar o mouse. */
export function CodigoEtapa({ codigo }: { codigo: string }) {
  const nome = `PDSS-${codigo} · ${etapaDef(codigo).nome}`
  return (
    <span title={nome} aria-label={nome} className="cursor-help rounded px-0.5 underline decoration-slate-300 decoration-dotted underline-offset-2 hover:bg-verde-10 hover:text-verde-escuro">
      {codigo}
    </span>
  )
}

/** Sequência de etapas de uma trilha (ex.: 01 → 02 → 17), com o nome de cada uma no mouse. */
export function TrilhaCodigos({ trilha, regularizacao, classeRegularizacao = '' }: { trilha: string[]; regularizacao?: string[]; classeRegularizacao?: string }) {
  return (
    <>
      {trilha.map((c, i) => (
        <span key={`${c}-${i}`}>{i > 0 && ' → '}<CodigoEtapa codigo={c} /></span>
      ))}
      {regularizacao && (
        <span className={classeRegularizacao}>
          {' → regularização ('}
          {regularizacao.map((c, i) => <span key={c}>{i > 0 && ', '}<CodigoEtapa codigo={c} /></span>)}
          {')'}
        </span>
      )}
    </>
  )
}
