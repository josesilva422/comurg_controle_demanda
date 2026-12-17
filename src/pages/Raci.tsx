import { Fragment } from 'react'
import { ETAPAS, PESSOAS, SELO_TEXTO, nomeFase, type PessoaId } from '../config/pdss'
import { CabecalhoPagina, Selo } from '../components/comuns'

type Letra = 'R' | 'A' | 'C' | 'I'
const COR: Record<Letra, string> = {
  R: 'bg-azul text-white',
  A: 'bg-verde-escuro text-white',
  C: 'bg-ouro text-slate-900',
  I: 'bg-slate-200 text-slate-700',
}
const LIMITE_A = 8

/** Matriz RACI gerada a partir da configuração (src/config/pdss.ts). */
export default function Raci() {
  const papel = (codigo: string, p: PessoaId): Letra[] => {
    const r = ETAPAS.find((e) => e.codigo === codigo)!.raci
    return (['R', 'A', 'C', 'I'] as Letra[]).filter((l) => r[l]?.includes(p))
  }
  const totalA = Object.fromEntries(PESSOAS.map((p) => [p.id, ETAPAS.filter((e) => e.raci.A.includes(p.id)).length])) as Record<PessoaId, number>
  const totalR = Object.fromEntries(PESSOAS.map((p) => [p.id, ETAPAS.filter((e) => e.raci.R.includes(p.id)).length])) as Record<PessoaId, number>

  return (
    <div>
      <CabecalhoPagina
        titulo="Matriz RACI"
        subtitulo="Etapas × pessoas, gerada automaticamente da configuração do processo. Destaque quando uma pessoa acumula muitas aprovações (A)."
      />
      <div className="mb-3 flex flex-wrap gap-3 text-xs">
        {(['R', 'A', 'C', 'I'] as Letra[]).map((l) => (
          <span key={l} className="flex items-center gap-1.5">
            <span className={`inline-flex h-5 w-5 items-center justify-center rounded text-[11px] font-bold ${COR[l]}`}>{l}</span>
            {{ R: 'Responsável (executa)', A: 'Aprovador (presta contas)', C: 'Consultado', I: 'Informado' }[l]}
          </span>
        ))}
      </div>

      <div className="cartao overflow-x-auto">
        <table className="w-full text-sm sm:min-w-[1100px]">
          <thead>
            <tr className="bg-slate-50 text-xs text-slate-600">
              <th className="sticky left-0 z-10 bg-slate-50 px-2 py-2 text-left uppercase tracking-wide shadow-[1px_0_0_#e2e8f0] sm:px-3">Etapa</th>
              {PESSOAS.map((p) => (
                <th key={p.id} className={`px-1.5 py-2 text-center ${totalA[p.id] >= LIMITE_A ? 'bg-orange-100' : ''}`}>
                  <div className="font-bold text-slate-800">{p.id === 'solicitante' ? 'Solicitante' : p.nome}</div>
                  {p.proposta && <div className="mt-0.5 text-[9px] font-bold uppercase text-amber-700">proposta</div>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ETAPAS.map((e, i) => (
              <Fragment key={e.codigo}>
                {(i === 0 || ETAPAS[i - 1].fase !== e.fase) && (
                  <tr className="bg-verde-10"><td colSpan={PESSOAS.length + 1} className="sticky left-0 px-3 py-1 text-xs font-bold uppercase tracking-wide text-verde-escuro">{nomeFase(e.fase)}</td></tr>
                )}
                <tr className="hover:bg-slate-50">
                  <td className="sticky left-0 z-10 w-32 max-w-32 bg-white px-2 py-1.5 text-xs leading-tight shadow-[1px_0_0_#e2e8f0] sm:w-auto sm:max-w-none sm:px-3 sm:text-sm">
                    <span className="font-semibold text-verde-escuro">PDSS-{e.codigo}</span> <span className="text-slate-800">{e.nome}</span>
                    {e.selos.length > 0 && <span className="ml-1.5 hidden sm:inline">{[...new Set(e.selos.map((s) => SELO_TEXTO[s]))].map((s) => <Selo key={s}>{s}</Selo>)}</span>}
                  </td>
                  {PESSOAS.map((p) => (
                    <td key={p.id} className={`px-1 py-1.5 text-center ${totalA[p.id] >= LIMITE_A ? 'bg-orange-50' : ''}`}>
                      <div className="flex justify-center gap-0.5">
                        {papel(e.codigo, p.id).map((l) => (
                          <span key={l} className={`inline-flex h-5 w-5 items-center justify-center rounded text-[11px] font-bold ${COR[l]}`}>{l}</span>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
              </Fragment>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-slate-300 bg-slate-50 text-xs">
            <tr>
              <td className="sticky left-0 bg-slate-50 px-3 py-2 font-bold">Total de A (aprovações)</td>
              {PESSOAS.map((p) => (
                <td key={p.id} className={`px-1 py-2 text-center text-base font-extrabold ${totalA[p.id] >= LIMITE_A ? 'bg-orange-100 text-orange-800' : 'text-slate-700'}`}>{totalA[p.id] || '–'}</td>
              ))}
            </tr>
            <tr>
              <td className="sticky left-0 bg-slate-50 px-3 py-2 font-bold">Total de R (execuções)</td>
              {PESSOAS.map((p) => <td key={p.id} className="px-1 py-2 text-center font-bold text-slate-600">{totalR[p.id] || '–'}</td>)}
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="mt-3 text-sm text-slate-600">
        Colunas em laranja: pessoa com {LIMITE_A} ou mais aprovações. Indica concentração de decisões e risco de gargalo — e reforça a necessidade de substitutos formais além de Vitor → Rodrigo.
      </p>
      <p className="mt-1 text-xs text-slate-500">Quando o aprovador também executa, a regra de segregação transfere a aprovação ao substituto. "Solicitante" é a área demandante, que abre a demanda e dá o aceite funcional.</p>
    </div>
  )
}
