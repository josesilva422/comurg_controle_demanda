import { AlertTriangle, ArrowDown, ArrowUp, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { ETAPAS, PODEM_CRIAR_MODELO, TIPOS_DEMANDA, etapaDef, nomePessoa, tipoDemanda, type TipoDemandaId } from '../config/pdss'
import type { ModeloDemanda, TipoPersonalizado } from '../data/types'
import { podeCriarModelo, validarTrilha } from '../lib/fluxo'
import { useStore } from '../store/useStore'
import { Modal, Selo } from './comuns'

export interface TipoEscolhido {
  base: TipoDemandaId
  trilha: string[]
  tipo: TipoPersonalizado
}

/**
 * Cadastro de um tipo de demanda novo, a partir de um fluxo do PDSS.
 * Recorrente: salva como modelo para as próximas demandas. Pontual: vale só para esta.
 */
export default function NovoTipoModal({ onFechar, onUsar }: { onFechar: () => void; onUsar: (t: TipoEscolhido) => void }) {
  const usuario = useStore((s) => s.usuarioAtual)
  const salvarModelo = useStore((s) => s.salvarModelo)
  const podeSalvar = podeCriarModelo(usuario)
  const [nome, setNome] = useState('')
  const [descricao, setDescricao] = useState('')
  const [base, setBase] = useState<TipoDemandaId>('evolucao')
  const [trilha, setTrilha] = useState<string[]>(tipoDemanda('evolucao').trilha)
  const [uso, setUso] = useState<'pontual' | 'recorrente'>('pontual')
  const [nova, setNova] = useState('')

  const validacao = validarTrilha(base, trilha)
  const regularizacao = tipoDemanda(base).regularizacao ?? []
  const valido = nome.trim() && validacao.erros.length === 0

  const trocarBase = (b: TipoDemandaId) => { setBase(b); setTrilha(tipoDemanda(b).trilha) }
  const mover = (i: number, d: -1 | 1) => { const t = [...trilha]; [t[i], t[i + d]] = [t[i + d], t[i]]; setTrilha(t) }

  const usar = () => {
    if (uso === 'recorrente') {
      const m: ModeloDemanda | null = salvarModelo({ nome, descricao, base, trilha })
      if (!m) return
      onUsar({ base, trilha, tipo: { nome: m.nome, descricao: m.descricao, recorrente: true, modeloId: m.id } })
    } else {
      onUsar({ base, trilha, tipo: { nome: nome.trim(), descricao: descricao.trim(), recorrente: false } })
    }
  }

  return (
    <Modal
      largo
      aberto
      titulo="Novo tipo de demanda"
      onFechar={onFechar}
      rodape={
        <>
          <button className="btn-secundario" onClick={onFechar}>Cancelar</button>
          <button className="btn-primario" disabled={!valido} onClick={usar}>{uso === 'recorrente' ? 'Salvar modelo e usar' : 'Usar nesta demanda'}</button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm sm:col-span-2">
          <span className="mb-1 block font-semibold text-slate-700">Nome do tipo *</span>
          <input autoFocus className="campo" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Melhoria no site, Inclusão de função, Alteração de relatório" />
        </label>
        <label className="block text-sm sm:col-span-2">
          <span className="mb-1 block font-semibold text-slate-700">Descrição</span>
          <input className="campo" value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Ex.: Nova função em sistema já em produção, com teste e publicação" />
        </label>
        <label className="block text-sm sm:col-span-2">
          <span className="mb-1 block font-semibold text-slate-700">Começar do fluxo de</span>
          <select className="campo" value={base} onChange={(e) => trocarBase(e.target.value as TipoDemandaId)}>
            {TIPOS_DEMANDA.map((t) => <option key={t.id} value={t.id}>{t.nome} ({t.trilha.join(' → ')})</option>)}
          </select>
          <span className="mt-1 block text-xs text-slate-500">As regras do tipo escolhido continuam valendo (ex.: etapas obrigatórias, regularização da emergência). Ajuste as etapas abaixo.</span>
        </label>
      </div>

      <h4 className="titulo-secao mt-4">Etapas do fluxo ({trilha.length})</h4>
      <ol className="mt-2 divide-y divide-slate-100 rounded-md border border-slate-200">
        {trilha.map((c, i) => {
          const e = etapaDef(c)
          return (
            <li key={c} className="flex items-center gap-2 px-2 py-1.5 text-sm">
              <span className="w-5 text-right text-xs text-slate-400">{i + 1}</span>
              <span className="font-semibold text-verde-escuro">PDSS-{c}</span>
              <span className="flex-1 truncate text-slate-800">{e.nome}</span>
              {!e.dispensavel && <span className="rounded bg-red-50 px-1.5 text-[11px] font-bold text-red-800">Obrigatória</span>}
              <button className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30" disabled={i === 0} onClick={() => mover(i, -1)} aria-label={`Mover PDSS-${c} para cima`}><ArrowUp className="h-4 w-4" /></button>
              <button className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30" disabled={i === trilha.length - 1} onClick={() => mover(i, 1)} aria-label={`Mover PDSS-${c} para baixo`}><ArrowDown className="h-4 w-4" /></button>
              <button className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-700" onClick={() => setTrilha(trilha.filter((_, k) => k !== i))} aria-label={`Retirar PDSS-${c}`}><X className="h-4 w-4" /></button>
            </li>
          )
        })}
      </ol>
      {regularizacao.length > 0 && <p className="mt-1 text-xs text-orange-800">+ regularização retroativa: {regularizacao.map((c) => `PDSS-${c}`).join(', ')} (fixa)</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        <select className="campo w-auto min-w-64 py-1.5" value={nova} onChange={(e) => setNova(e.target.value)} aria-label="Etapa para incluir">
          <option value="">Incluir etapa…</option>
          {ETAPAS.filter((e) => !trilha.includes(e.codigo)).map((e) => <option key={e.codigo} value={e.codigo}>PDSS-{e.codigo} · {e.nome}</option>)}
        </select>
        <button className="btn-secundario py-1.5" disabled={!nova} onClick={() => { setTrilha([...trilha, nova]); setNova('') }}><Plus className="h-4 w-4" /> Incluir no fim</button>
      </div>
      {validacao.erros.length > 0 && (
        <div className="mt-2 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">
          {validacao.erros.map((x) => <div key={x} className="flex items-start gap-1.5"><X className="mt-0.5 h-4 w-4 shrink-0" />{x}</div>)}
        </div>
      )}
      {validacao.avisos.length > 0 && (
        <div className="mt-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {validacao.avisos.map((x) => <div key={x} className="flex items-start gap-1.5"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{x}</div>)}
        </div>
      )}

      <h4 className="titulo-secao mt-4">Como usar este tipo</h4>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <label className={`flex cursor-pointer gap-2 rounded-md border-2 p-3 text-sm ${uso === 'pontual' ? 'border-verde bg-verde-10' : 'border-slate-200'}`}>
          <input type="radio" className="mt-0.5 accent-verde" checked={uso === 'pontual'} onChange={() => setUso('pontual')} />
          <span><strong>Pontual</strong> — vale só para esta demanda. O tipo não fica salvo para as próximas.</span>
        </label>
        <label className={`flex gap-2 rounded-md border-2 p-3 text-sm ${!podeSalvar ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'} ${uso === 'recorrente' ? 'border-verde bg-verde-10' : 'border-slate-200'}`}>
          <input type="radio" className="mt-0.5 accent-verde" disabled={!podeSalvar} checked={uso === 'recorrente'} onChange={() => setUso('recorrente')} />
          <span>
            <strong>Recorrente</strong> — salva como modelo, que aparece na lista de tipos para as próximas demandas.
            {!podeSalvar && <span className="mt-1 block text-xs text-slate-600">Só {PODEM_CRIAR_MODELO.map((p) => nomePessoa(p)).join(', ')} podem salvar tipos recorrentes.</span>}
          </span>
        </label>
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500"><Selo titulo="Não previsto no Kit PDSS">Proposta</Selo> O tipo e o fluxo usados ficam registrados na auditoria da demanda.</p>
    </Modal>
  )
}
