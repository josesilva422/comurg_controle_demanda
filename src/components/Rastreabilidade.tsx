import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { COLUNAS_RASTREABILIDADE } from '../config/pdss'
import type { Demanda, LinhaRastreabilidade } from '../data/types'
import { uid } from '../lib/fluxo'
import { useStore } from '../store/useStore'
import { Vazio } from './comuns'

/** Tabela da etapa 19 (rastreabilidade de requisitos). Editável só por quem pode preencher a etapa 19. */
export default function Rastreabilidade({ d, editavel }: { d: Demanda; editavel: boolean }) {
  const salvar = useStore((s) => s.salvarRastreabilidade)
  const [linhas, setLinhas] = useState<LinhaRastreabilidade[]>(d.rastreabilidade)
  const [sujo, setSujo] = useState(false)

  const alterar = (id: string, campo: keyof LinhaRastreabilidade, valor: string) => {
    setLinhas((ls) => ls.map((l) => (l.id === id ? { ...l, [campo]: valor } : l)))
    setSujo(true)
  }
  const nova = () => {
    setLinhas((ls) => [...ls, { id: uid('rs'), demanda: d.id, requisito: '', criterio: '', commit: '', teste: '', aceite: '', versao: '' }])
    setSujo(true)
  }

  const lista = editavel ? linhas : d.rastreabilidade
  return (
    <div>
      {lista.length === 0 && !editavel ? (
        <Vazio>Nenhum requisito vinculado ainda.</Vazio>
      ) : (
        <div className="overflow-x-auto rounded-md border border-slate-200">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                {COLUNAS_RASTREABILIDADE.map((c) => <th key={c.id} className="px-3 py-2">{c.rotulo}</th>)}
                {editavel && <th className="w-10" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lista.map((l) => (
                <tr key={l.id}>
                  {COLUNAS_RASTREABILIDADE.map((c) => (
                    <td key={c.id} className="px-3 py-1.5 align-top">
                      {editavel && c.id !== 'demanda' ? (
                        <input className="campo px-2 py-1" value={l[c.id]} onChange={(e) => alterar(l.id, c.id, e.target.value)} aria-label={c.rotulo} />
                      ) : (
                        <span className={c.id === 'demanda' ? 'font-semibold text-verde-escuro' : 'text-slate-700'}>{l[c.id] || '—'}</span>
                      )}
                    </td>
                  ))}
                  {editavel && (
                    <td className="px-1">
                      <button className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700" aria-label="Remover linha" onClick={() => { setLinhas((ls) => ls.filter((x) => x.id !== l.id)); setSujo(true) }}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editavel && (
        <div className="mt-3 flex gap-2">
          <button className="btn-secundario" onClick={nova}><Plus className="h-4 w-4" /> Adicionar requisito</button>
          <button className="btn-primario" disabled={!sujo} onClick={() => { if (salvar(d.id, linhas)) setSujo(false) }}>Salvar matriz</button>
        </div>
      )}
    </div>
  )
}
