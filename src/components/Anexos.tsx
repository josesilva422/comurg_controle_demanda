import { FileText, Paperclip } from 'lucide-react'
import { useRef } from 'react'
import { AVISO_SEGREDOS } from '../config/pdss'
import type { Demanda } from '../data/types'
import { rotuloEtapa } from '../lib/fluxo'
import { dataHora } from '../lib/ui'
import { useStore } from '../store/useStore'
import { Pessoa, Vazio } from './comuns'

/** Anexos simulados: guarda nome, tamanho e quem anexou; o arquivo não é armazenado. */
export default function Anexos({ d, etapaId, podeAnexar = true }: { d: Demanda; etapaId?: string; podeAnexar?: boolean }) {
  const anexar = useStore((s) => s.anexar)
  const input = useRef<HTMLInputElement>(null)
  const lista = etapaId ? d.anexos.filter((a) => a.etapaId === etapaId) : d.anexos

  return (
    <div>
      {lista.length === 0 ? (
        <Vazio>Nenhum anexo.</Vazio>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-md border border-slate-200 bg-white">
          {lista.map((a) => {
            const e = d.etapas.find((x) => x.id === a.etapaId)
            return (
              <li key={a.id} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
                <FileText className="h-4 w-4 text-verde" />
                <span className="font-medium text-slate-800">{a.nome}</span>
                <span className="text-xs text-slate-500">{a.tamanhoKb.toLocaleString('pt-BR')} KB</span>
                {!etapaId && e && <span className="text-xs text-slate-500">· {rotuloEtapa(e)}</span>}
                <span className="ml-auto flex items-center gap-2 text-xs text-slate-500"><Pessoa id={a.por} /> {dataHora(a.em)}</span>
              </li>
            )
          })}
        </ul>
      )}
      {podeAnexar && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <input
            ref={input}
            type="file"
            className="hidden"
            onChange={(ev) => {
              const f = ev.target.files?.[0]
              if (f) anexar(d.id, { nome: f.name, tamanhoKb: Math.max(1, Math.round(f.size / 1024)), etapaId })
              ev.target.value = ''
            }}
          />
          <button className="btn-secundario" onClick={() => input.current?.click()}><Paperclip className="h-4 w-4" /> Anexar arquivo (simulado)</button>
          <span className="text-xs text-slate-500">Só o nome e o tamanho são registrados. {AVISO_SEGREDOS}</span>
        </div>
      )}
    </div>
  )
}
