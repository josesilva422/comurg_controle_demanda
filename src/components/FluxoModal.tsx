import { RotateCcw, Scissors, Undo2, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { SELO_TEXTO, etapaDef, nomeFase, type TipoDemandaId } from '../config/pdss'
import { validarTrilha } from '../lib/fluxo'
import { Modal, Selo } from './comuns'

export interface EdicaoFluxo {
  /** Tipo do PDSS cujas regras valem (etapas obrigatórias etc.). */
  base: TipoDemandaId
  /** Fluxo que já está valendo para esta demanda (pode já ter etapas retiradas). */
  trilhaAtual: string[]
  /** Aplica o fluxo ajustado só à demanda em registro. */
  onAplicar: (trilha: string[]) => void
}

/**
 * Mostra o fluxo (trilha) de um tipo de demanda: as etapas PDSS, na ordem,
 * com fase, quem executa e quem aprova. Com `edicao`, permite retirar etapas
 * só para a demanda em registro.
 */
export default function FluxoModal({ titulo, descricao, trilha, regularizacao = [], onFechar, rodape, edicao }: {
  titulo: string
  descricao?: string
  trilha: string[]
  regularizacao?: string[]
  onFechar: () => void
  rodape?: ReactNode
  edicao?: EdicaoFluxo
}) {
  const jaAjustado = !!edicao && edicao.trilhaAtual.length !== trilha.length
  const [editando, setEditando] = useState(jaAjustado)
  const [mantidas, setMantidas] = useState<string[]>(edicao?.trilhaAtual ?? trilha)
  // Etapas incluídas em outro lugar (fora do padrão) continuam no fim, na ordem atual.
  const lista = editando ? [...trilha, ...mantidas.filter((c) => !trilha.includes(c))] : trilha
  const retiradas = trilha.filter((c) => !mantidas.includes(c))
  const validacao = edicao ? validarTrilha(edicao.base, mantidas) : { erros: [], avisos: [] }

  const alternar = (c: string) =>
    setMantidas((m) => (m.includes(c) ? m.filter((x) => x !== c) : lista.filter((x) => x === c || m.includes(x))))

  return (
    <Modal
      largo
      aberto
      titulo={`Fluxo — ${titulo}`}
      onFechar={onFechar}
      rodape={
        <>
          {rodape}
          {edicao && !editando && (
            <button className="btn-secundario mr-auto" onClick={() => setEditando(true)}><Scissors className="h-4 w-4" /> Retirar etapas para esta demanda</button>
          )}
          {edicao && editando && retiradas.length > 0 && (
            <button className="btn-secundario mr-auto" onClick={() => setMantidas(trilha)}><RotateCcw className="h-4 w-4" /> Voltar ao fluxo completo</button>
          )}
          <button className="btn-secundario" onClick={onFechar}>{editando ? 'Cancelar' : 'Fechar'}</button>
          {edicao && editando && (
            <button className="btn-primario" disabled={validacao.erros.length > 0} onClick={() => edicao.onAplicar(mantidas)}>
              Usar este fluxo nesta demanda
            </button>
          )}
        </>
      }
    >
      {descricao && <p className="text-sm text-slate-700">{descricao}</p>}
      {editando ? (
        <p className="mt-1 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Retire as etapas que não se aplicam a <strong>esta demanda</strong>. O tipo de demanda continua com o fluxo completo para as próximas. Etapas obrigatórias não podem ser retiradas. A mudança fica registrada na auditoria da demanda.
        </p>
      ) : (
        <p className="mt-1 text-xs text-slate-500">
          Cada número é uma etapa do PDSS (um documento de registro e aprovação). A demanda passa por elas nesta ordem: uma etapa só é liberada quando a anterior é aprovada ou dispensada.
        </p>
      )}
      <ol className="mt-4 space-y-2">
        {lista.map((c, i) => {
          const fora = editando && !mantidas.includes(c)
          const numero = fora ? null : mantidas.filter((x) => lista.indexOf(x) <= i).length
          return (
            <Passo
              key={`${c}-${i}`}
              numero={editando ? numero : i + 1}
              codigo={c}
              retirada={fora}
              acao={editando && (
                etapaDef(c).dispensavel ? (
                  <button className={`btn py-1 text-xs ${fora ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100' : 'text-red-700 hover:bg-red-50'}`} onClick={() => alternar(c)}>
                    {fora ? <><Undo2 className="h-3.5 w-3.5" /> Devolver</> : <><X className="h-3.5 w-3.5" /> Retirar</>}
                  </button>
                ) : (
                  <span className="text-[11px] font-semibold text-slate-500">Não pode sair</span>
                )
              )}
            />
          )
        })}
      </ol>
      {regularizacao.length > 0 && (
        <div className="mt-4 rounded-md border border-dashed border-laranja bg-orange-50/60 p-3">
          <div className="text-xs font-bold uppercase tracking-wide text-orange-800">Depois da publicação — regularização retroativa, com prazo</div>
          <ol className="mt-2 space-y-2">
            {regularizacao.map((c, i) => <Passo key={c} numero={(editando ? mantidas.length : trilha.length) + i + 1} codigo={c} />)}
          </ol>
        </div>
      )}
      {editando && (validacao.erros.length > 0 || validacao.avisos.length > 0) && (
        <div className="mt-3 space-y-1 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">
          {[...validacao.erros, ...validacao.avisos].map((x) => <div key={x}>{x}</div>)}
        </div>
      )}
      {editando && retiradas.length > 0 && (
        <p className="mt-3 text-sm text-slate-700">Retiradas nesta demanda: <strong>{retiradas.map((c) => `PDSS-${c}`).join(', ')}</strong> · fluxo com {mantidas.length} etapas.</p>
      )}
    </Modal>
  )
}

function Passo({ numero, codigo, retirada, acao }: { numero: number | null; codigo: string; retirada?: boolean; acao?: ReactNode }) {
  const e = etapaDef(codigo)
  const selos = [...new Set(e.selos.map((s) => SELO_TEXTO[s]))]
  return (
    <li className={`flex gap-3 rounded-md border p-2.5 ${retirada ? 'border-dashed border-slate-300 bg-slate-50 opacity-70' : 'border-slate-200'}`}>
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${retirada ? 'border border-dashed border-slate-400 text-slate-400' : 'bg-verde text-white'}`}>{numero ?? '–'}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`font-bold ${retirada ? 'text-slate-500 line-through' : 'text-verde-escuro'}`}>PDSS-{codigo}</span>
          <span className={`font-semibold ${retirada ? 'text-slate-500 line-through' : 'text-slate-900'}`}>{e.nome}</span>
          {retirada && <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[11px] font-bold text-slate-600">Retirada nesta demanda</span>}
          {!retirada && !e.dispensavel && <span className="rounded bg-red-50 px-1.5 py-0.5 text-[11px] font-bold text-red-800">Obrigatória</span>}
          {!retirada && selos.map((s) => <Selo key={s}>{s}</Selo>)}
        </div>
        {!retirada && (
          <>
            <div className="mt-0.5 text-xs text-slate-500">{nomeFase(e.fase)}</div>
            <div className="mt-1 grid gap-x-4 text-xs text-slate-700 sm:grid-cols-2">
              <div><span className="font-semibold">Execução:</span> {e.executaTexto}</div>
              <div><span className="font-semibold">Aprovação:</span> {e.aprovaTexto}</div>
            </div>
          </>
        )}
      </div>
      {acao && <div className="shrink-0 self-center">{acao}</div>}
    </li>
  )
}
