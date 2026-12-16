import { KanbanSquare, Plus, Search, Table2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { DIAS_PARADA, nomePessoa, FASES, PESSOAS, RISCOS, TIPOS_DEMANDA, tipoDemanda, type PessoaId } from '../config/pdss'
import { Avatar, CabecalhoPagina, Pessoa, StatusDemandaBadge, TagRisco, Vazio } from '../components/comuns'
import type { Demanda, StatusDemanda } from '../data/types'
import { demandaEnvolve, diasParada, estaAtiva, estaParada, etapaAtual, faseDemanda, principais, responsavelAtual, rotuloEtapa, statusDemanda } from '../lib/fluxo'
import { STATUS_DEMANDA, plural } from '../lib/ui'
import { useStore } from '../store/useStore'

export default function Demandas() {
  const demandas = useStore((s) => s.demandas)
  const usuario = useStore((s) => s.usuarioAtual)
  const [params, setParams] = useSearchParams()
  const [busca, setBusca] = useState('')
  const vista = params.get('vista') === 'kanban' ? 'kanban' : 'tabela'
  const f = {
    tipo: params.get('tipo') ?? '',
    fase: params.get('fase') ?? '',
    status: params.get('status') ?? '',
    risco: params.get('risco') ?? '',
    resp: params.get('resp') ?? '',
    parada: params.get('parada') === '1',
    minhas: params.get('minhas') === '1',
  }
  const setF = (k: string, v: string) => {
    const p = new URLSearchParams(params)
    if (v) p.set(k, v)
    else p.delete(k)
    setParams(p, { replace: true })
  }

  const filtradas = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return [...demandas].sort((a, b) => b.id.localeCompare(a.id)).filter((d) => {
      if (q && !`${d.id} ${d.titulo} ${d.sistema} ${d.areaSolicitante}`.toLowerCase().includes(q)) return false
      if (f.tipo && d.tipo !== f.tipo) return false
      if (f.fase && String(faseDemanda(d)) !== f.fase) return false
      if (f.status && statusDemanda(d) !== f.status) return false
      if (f.risco && d.risco !== f.risco) return false
      if (f.resp && responsavelAtual(d) !== f.resp) return false
      if (f.parada && !estaParada(d)) return false
      if (f.minhas && !demandaEnvolve(d, usuario)) return false
      return true
    })
  }, [demandas, busca, f.tipo, f.fase, f.status, f.risco, f.resp, f.parada, f.minhas, usuario])

  const temFiltro = Object.values(f).some(Boolean) || busca

  return (
    <div>
      <CabecalhoPagina
        titulo="Demandas"
        subtitulo={`${plural(filtradas.length, 'demanda', 'demandas')}${temFiltro ? ' (filtradas)' : ''}`}
        acoes={
          <>
            <div className="flex rounded-md border border-slate-300 bg-white p-0.5">
              <button onClick={() => setF('vista', '')} className={`btn px-2.5 py-1.5 ${vista === 'tabela' ? 'bg-verde-10 text-verde-escuro' : 'text-slate-600'}`}><Table2 className="h-4 w-4" /> Tabela</button>
              <button onClick={() => setF('vista', 'kanban')} className={`btn px-2.5 py-1.5 ${vista === 'kanban' ? 'bg-verde-10 text-verde-escuro' : 'text-slate-600'}`}><KanbanSquare className="h-4 w-4" /> Quadro</button>
            </div>
            <Link to="/nova" className="btn-primario"><Plus className="h-4 w-4" /> Nova demanda</Link>
          </>
        }
      />

      <div className="cartao mb-4 grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
        <label className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <input className="campo pl-8" placeholder="Buscar por ID, título, sistema…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </label>
        <Filtro rotulo="Tipo" valor={f.tipo} onChange={(v) => setF('tipo', v)} opcoes={TIPOS_DEMANDA.map((t) => [t.id, t.nome])} />
        <Filtro rotulo="Fase" valor={f.fase} onChange={(v) => setF('fase', v)} opcoes={FASES.map((x) => [String(x.id), `${x.id}. ${x.nome}`])} />
        <Filtro rotulo="Status" valor={f.status} onChange={(v) => setF('status', v)} opcoes={Object.entries(STATUS_DEMANDA).map(([k, v]) => [k, v.rotulo])} />
        <Filtro rotulo="Risco" valor={f.risco} onChange={(v) => setF('risco', v)} opcoes={RISCOS.map((r) => [r.id, r.nome])} />
        <Filtro rotulo="Responsável atual" valor={f.resp} onChange={(v) => setF('resp', v)} opcoes={PESSOAS.map((p) => [p.id, p.nome])} />
        {(temFiltro) && (
          <button className="btn-secundario sm:col-span-2 lg:col-span-1" onClick={() => { setBusca(''); setParams(vista === 'kanban' ? { vista } : {}, { replace: true }) }}>Limpar filtros</button>
        )}
        {f.parada && <div className="self-center text-xs font-semibold text-laranja">Somente paradas há mais de {DIAS_PARADA} dias</div>}
        {f.minhas && <div className="self-center text-xs font-semibold text-verde-escuro">Somente demandas de {nomePessoa(usuario)}</div>}
      </div>

      {vista === 'tabela' ? <Tabela demandas={filtradas} /> : <Kanban demandas={filtradas} />}
    </div>
  )
}

function Filtro({ rotulo, valor, onChange, opcoes }: { rotulo: string; valor: string; onChange: (v: string) => void; opcoes: string[][] }) {
  return (
    <select aria-label={rotulo} className={`campo ${valor ? 'border-verde bg-verde-10' : ''}`} value={valor} onChange={(e) => onChange(e.target.value)}>
      <option value="">{rotulo}: todos</option>
      {opcoes.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
    </select>
  )
}

function Tabela({ demandas }: { demandas: Demanda[] }) {
  if (!demandas.length) return <Vazio>Nenhuma demanda encontrada com estes filtros.</Vazio>
  return (
    <div className="cartao overflow-x-auto">
      <table className="w-full min-w-[1000px] text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-2.5">ID / Título</th>
            <th className="px-3 py-2.5">Tipo</th>
            <th className="px-3 py-2.5">Risco</th>
            <th className="px-3 py-2.5">Etapa atual</th>
            <th className="px-3 py-2.5">Status</th>
            <th className="px-3 py-2.5">Responsável atual</th>
            <th className="px-4 py-2.5 text-right">Progresso</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {demandas.map((d) => {
            const e = etapaAtual(d)
            const st = statusDemanda(d)
            const pr = principais(d)
            const feitas = pr.filter((x) => x.status === 'aprovada' || x.status === 'nao_aplicavel').length
            const dias = diasParada(d)
            return (
              <tr key={d.id} className="hover:bg-slate-50">
                <td className="px-4 py-2.5">
                  <Link to={`/demandas/${d.id}`} className="font-semibold text-verde-escuro hover:underline">{d.id}</Link>
                  <div className="max-w-xs truncate text-xs text-slate-600" title={d.titulo}>{d.titulo}</div>
                </td>
                <td className="px-3 py-2.5 text-slate-700">{tipoDemanda(d.tipo).nome}</td>
                <td className="px-3 py-2.5"><TagRisco risco={d.risco} /></td>
                <td className="px-3 py-2.5 text-xs text-slate-700">{e ? rotuloEtapa(e) : '—'}</td>
                <td className="px-3 py-2.5">
                  <StatusDemandaBadge status={st} />
                  {estaAtiva(d) && dias > DIAS_PARADA && <div className="mt-0.5 text-[11px] font-semibold text-red-700">parada há {dias} dias</div>}
                </td>
                <td className="px-3 py-2.5"><Pessoa id={responsavelAtual(d)} /></td>
                <td className="px-4 py-2.5 text-right">
                  <div className="ml-auto h-1.5 w-24 rounded bg-slate-100"><div className="h-1.5 rounded bg-verde" style={{ width: `${(feitas / pr.length) * 100}%` }} /></div>
                  <div className="mt-1 text-xs text-slate-500">{feitas}/{pr.length} etapas</div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Kanban({ demandas }: { demandas: Demanda[] }) {
  const [mostrarConcluidas, setMostrar] = useState(false)
  const visiveis = demandas.filter((d) => mostrarConcluidas || estaAtiva(d))
  return (
    <div>
      <label className="mb-3 flex items-center gap-2 text-sm text-slate-600">
        <input type="checkbox" checked={mostrarConcluidas} onChange={(e) => setMostrar(e.target.checked)} className="accent-verde" />
        Mostrar concluídas e canceladas (na fase onde pararam)
      </label>
      <div className="grid auto-cols-[minmax(220px,1fr)] grid-flow-col gap-3 overflow-x-auto pb-3">
        {FASES.map((fase) => {
          const col = visiveis.filter((d) => faseDemanda(d) === fase.id)
          return (
            <div key={fase.id} className="flex min-h-64 flex-col rounded-lg bg-slate-100 p-2">
              <div className="mb-2 flex items-center justify-between px-1">
                <div className="text-xs font-bold uppercase tracking-wide text-slate-600">{fase.id}. {fase.nome}</div>
                <span className="rounded-full bg-white px-2 text-xs font-bold text-slate-600">{col.length}</span>
              </div>
              <div className="space-y-2">
                {col.map((d) => <CartaoKanban key={d.id} d={d} />)}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function CartaoKanban({ d }: { d: Demanda }) {
  const e = etapaAtual(d)
  const st: StatusDemanda = statusDemanda(d)
  const dias = diasParada(d)
  return (
    <Link to={`/demandas/${d.id}`} className="cartao block p-3 transition hover:border-verde">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-verde-escuro">{d.id}</span>
        <TagRisco risco={d.risco} />
      </div>
      <div className="mt-1 text-sm font-semibold leading-snug text-slate-900">{d.titulo}</div>
      <div className="mt-1 text-xs text-slate-500">{tipoDemanda(d.tipo).nome}</div>
      {e && <div className="mt-2 text-xs text-slate-700">{rotuloEtapa(e)}</div>}
      <div className="mt-2 flex items-center justify-between gap-2">
        <StatusDemandaBadge status={st} />
        {responsavelAtual(d) && <Avatar id={responsavelAtual(d) as PessoaId} />}
      </div>
      {estaAtiva(d) && dias > DIAS_PARADA && <div className="mt-1.5 text-[11px] font-semibold text-red-700">Parada há {dias} dias</div>}
    </Link>
  )
}
