import { History, Pencil, RotateCcw, Save, X } from 'lucide-react'
import { Fragment, useMemo, useState } from 'react'
import { ETAPAS, PESSOAS, PODEM_EDITAR_RACI, SELO_TEXTO, nomeFase, nomePessoa, raciAlteradaDe, raciDe, type PessoaId, type RaciEtapa } from '../config/pdss'
import { CabecalhoPagina, Modal, Selo } from '../components/comuns'
import { validarRaci } from '../lib/fluxo'
import { dataHora } from '../lib/ui'
import { useStore } from '../store/useStore'

type Letra = 'R' | 'A' | 'C' | 'I'
const LETRAS: Letra[] = ['R', 'A', 'C', 'I']
const COR: Record<Letra, string> = {
  R: 'bg-azul text-white',
  A: 'bg-verde-escuro text-white',
  C: 'bg-ouro text-slate-900',
  I: 'bg-slate-200 text-slate-700',
}
const NOME: Record<Letra, string> = { R: 'Responsável (executa)', A: 'Aprovador (presta contas)', C: 'Consultado', I: 'Informado' }
const LIMITE_A = 8

const copiar = (r: RaciEtapa): RaciEtapa => ({ R: [...r.R], A: [...r.A], C: [...(r.C ?? [])], I: [...(r.I ?? [])] })
const matrizEmVigor = () => Object.fromEntries(ETAPAS.map((e) => [e.codigo, copiar(raciDe(e.codigo))])) as Record<string, RaciEtapa>

/**
 * Matriz RACI. A matriz em vigor é a que o sistema usa: R define quem pode preencher a
 * etapa, A quem aprova (a regra do processo escolhe entre os A e a segregação continua
 * valendo), C e I aparecem na etapa. A gestão pode editá-la aqui.
 */
export default function Raci() {
  const usuario = useStore((s) => s.usuarioAtual)
  // Recalcula a matriz em vigor quando ela é salva ou restaurada.
  const alteracoes = useStore((s) => s.raci)
  const historico = useStore((s) => s.historicoRaci) ?? []
  const salvarRaci = useStore((s) => s.salvarRaci)
  const restaurarPadrao = useStore((s) => s.restaurarRaciPadrao)
  const podeEditar = PODEM_EDITAR_RACI.includes(usuario)

  const [editando, setEditando] = useState(false)
  const [rascunho, setRascunho] = useState<Record<string, RaciEtapa>>(matrizEmVigor)
  const [confirmarPadrao, setConfirmarPadrao] = useState(false)
  const emVigor = useMemo(matrizEmVigor, [alteracoes])
  const matriz = editando ? rascunho : emVigor
  const erros = editando ? validarRaci(rascunho) : []
  const qtdAlteradas = Object.keys(alteracoes ?? {}).length

  const papel = (codigo: string, p: PessoaId): Letra[] => LETRAS.filter((l) => matriz[codigo][l]?.includes(p))
  const totalA = Object.fromEntries(PESSOAS.map((p) => [p.id, ETAPAS.filter((e) => matriz[e.codigo].A.includes(p.id)).length])) as Record<PessoaId, number>
  const totalR = Object.fromEntries(PESSOAS.map((p) => [p.id, ETAPAS.filter((e) => matriz[e.codigo].R.includes(p.id)).length])) as Record<PessoaId, number>

  const alternar = (codigo: string, p: PessoaId, l: Letra) =>
    setRascunho((m) => {
      const r = copiar(m[codigo])
      const lista = r[l] ?? []
      r[l] = lista.includes(p) ? lista.filter((x) => x !== p) : [...lista, p]
      return { ...m, [codigo]: r }
    })
  const difereDoPadrao = (codigo: string, p: PessoaId) => {
    const padrao = ETAPAS.find((e) => e.codigo === codigo)!.raci
    return LETRAS.some((l) => (padrao[l] ?? []).includes(p) !== (matriz[codigo][l] ?? []).includes(p))
  }

  const comecar = () => { setRascunho(matrizEmVigor()); setEditando(true) }
  const salvar = () => { if (salvarRaci(rascunho)) setEditando(false) }

  return (
    <div>
      <CabecalhoPagina
        titulo="Matriz RACI"
        subtitulo="Etapas × pessoas. É a matriz que o sistema usa: R define quem preenche cada etapa, A quem aprova, C e I aparecem na etapa como consultados e informados."
        acoes={
          editando ? (
            <>
              <button className="btn-secundario" onClick={() => setEditando(false)}><X className="h-4 w-4" /> Cancelar</button>
              <button className="btn-primario" disabled={erros.length > 0} onClick={salvar}><Save className="h-4 w-4" /> Salvar alterações</button>
            </>
          ) : (
            <>
              {qtdAlteradas > 0 && podeEditar && (
                <button className="btn-secundario" onClick={() => setConfirmarPadrao(true)}><RotateCcw className="h-4 w-4" /> Restaurar padrão do Kit</button>
              )}
              <button className="btn-primario" disabled={!podeEditar} onClick={comecar} title={podeEditar ? undefined : `Só ${PODEM_EDITAR_RACI.map((p) => nomePessoa(p)).join(', ')} podem editar a matriz`}>
                <Pencil className="h-4 w-4" /> Editar matriz
              </button>
            </>
          )
        }
      />

      {!podeEditar && !editando && (
        <p className="mb-3 text-xs text-slate-500">Só {PODEM_EDITAR_RACI.map((p) => nomePessoa(p)).join(', ')} podem editar a matriz <Selo titulo="Proposta do MVP">Proposta</Selo></p>
      )}
      {qtdAlteradas > 0 && !editando && (
        <div className="mb-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          A matriz em vigor tem <strong>{qtdAlteradas} etapa(s) alterada(s)</strong> em relação ao Kit PDSS (marcadas como "Alterada"). As células em amarelo diferem do padrão.
        </div>
      )}
      {editando && (
        <div className="mb-3 rounded-md border border-azul/30 bg-azul/5 px-3 py-2 text-sm text-azul">
          <strong>Editando:</strong> clique nas letras para ligar ou desligar o papel de cada pessoa. Cada etapa precisa de ao menos um R e um A. Ao salvar, vale para todas as demandas — inclusive as em andamento — e fica no histórico. Ninguém aprova o próprio registro: se o único A também executar, o substituto assume.
        </div>
      )}
      {erros.length > 0 && (
        <div className="mb-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">
          {erros.map((x) => <div key={x}>{x}</div>)}
        </div>
      )}

      <div className="mb-3 flex flex-wrap gap-3 text-xs">
        {LETRAS.map((l) => (
          <span key={l} className="flex items-center gap-1.5">
            <span className={`inline-flex h-5 w-5 items-center justify-center rounded text-[11px] font-bold ${COR[l]}`}>{l}</span>
            {NOME[l]}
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
                    {!editando && raciAlteradaDe(e.codigo) && <span className="ml-1.5 rounded bg-amber-100 px-1 text-[10px] font-bold uppercase text-amber-800">Alterada</span>}
                    {e.selos.length > 0 && <span className="ml-1.5 hidden sm:inline">{[...new Set(e.selos.map((s) => SELO_TEXTO[s]))].map((s) => <Selo key={s}>{s}</Selo>)}</span>}
                  </td>
                  {PESSOAS.map((p) => (
                    <td key={p.id} className={`px-1 py-1.5 text-center ${difereDoPadrao(e.codigo, p.id) ? 'bg-amber-50' : totalA[p.id] >= LIMITE_A ? 'bg-orange-50' : ''}`}>
                      {editando ? (
                        <div className="flex justify-center gap-0.5" role="group" aria-label={`PDSS-${e.codigo} · ${p.nome}`}>
                          {LETRAS.map((l) => {
                            const ativo = (matriz[e.codigo][l] ?? []).includes(p.id)
                            return (
                              <button
                                key={l}
                                type="button"
                                aria-pressed={ativo}
                                aria-label={`${NOME[l]}: ${p.nome} na PDSS-${e.codigo}`}
                                onClick={() => alternar(e.codigo, p.id, l)}
                                className={`inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold transition ${ativo ? COR[l] : 'border border-dashed border-slate-300 text-slate-300 hover:border-slate-500 hover:text-slate-500'}`}
                              >
                                {l}
                              </button>
                            )
                          })}
                        </div>
                      ) : (
                        <div className="flex justify-center gap-0.5">
                          {papel(e.codigo, p.id).map((l) => (
                            <span key={l} className={`inline-flex h-5 w-5 items-center justify-center rounded text-[11px] font-bold ${COR[l]}`}>{l}</span>
                          ))}
                        </div>
                      )}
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
        Colunas em laranja: pessoa com {LIMITE_A} ou mais aprovações — concentração de decisões e risco de gargalo.
      </p>
      <p className="mt-1 text-xs text-slate-500">
        Como o sistema usa a matriz: quem tem <strong>R</strong> pode preencher a etapa; entre os <strong>A</strong>, a regra do processo escolhe o aprovador (ex.: Rafael para demanda técnica, Regilson para negócio). Ninguém aprova o próprio registro e o autor do código não revisa a si mesmo (PDSS-07). <strong>C</strong> e <strong>I</strong> aparecem no formulário da etapa.
      </p>

      <section className="cartao mt-5 p-4">
        <h2 className="flex items-center gap-2 font-bold text-slate-900"><History className="h-4 w-4 text-slate-500" /> Histórico de alterações da matriz</h2>
        {historico.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Nenhuma alteração: a matriz em vigor é a do Kit PDSS v0.1.</p>
        ) : (
          <ol className="mt-2 space-y-2">
            {[...historico].reverse().map((h) => (
              <li key={h.id} className="rounded-md border border-slate-200 p-2.5 text-sm">
                <div className="text-xs text-slate-500">{dataHora(h.em)} · {nomePessoa(h.por)}</div>
                <ul className="mt-1 list-disc pl-5 text-slate-800">{h.mudancas.map((m) => <li key={m}>{m}</li>)}</ul>
              </li>
            ))}
          </ol>
        )}
      </section>

      <Modal
        titulo="Restaurar a matriz do Kit PDSS"
        aberto={confirmarPadrao}
        onFechar={() => setConfirmarPadrao(false)}
        rodape={
          <>
            <button className="btn-secundario" onClick={() => setConfirmarPadrao(false)}>Cancelar</button>
            <button className="btn-primario" onClick={() => { restaurarPadrao(); setConfirmarPadrao(false) }}>Restaurar</button>
          </>
        }
      >
        <p className="text-sm text-slate-700">As {qtdAlteradas} etapa(s) alteradas voltam ao padrão do Kit PDSS v0.1. A restauração fica registrada no histórico.</p>
      </Modal>
    </div>
  )
}
