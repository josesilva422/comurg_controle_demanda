import { KanbanSquare, Plus, Search, SlidersHorizontal, Table2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { nomeFase, DIAS_PARADA, nomePessoa, FASES, PESSOAS, RISCOS, TIPOS_DEMANDA, type PessoaId, type FaseId } from '../config/pdss'
import MoverDemandaModal from '../components/MoverDemandaModal'
import { Avatar, CabecalhoPagina, Pessoa, StatusDemandaBadge, TagRisco, Vazio } from '../components/comuns'
import type { Demanda, StatusDemanda } from '../data/types'
import { caminhoAteFase, codigoEtapa, demandaEnvolve, diasParada, estaAtiva, estaParada, etapaAtual, faseDemanda, metaPendente, movimentoQuadro, nomeTipoDemanda, principais, responsavelAtual, rotuloEtapa, statusDemanda } from '../lib/fluxo'
import { STATUS_DEMANDA, plural } from '../lib/ui'
import { useStore } from '../store/useStore'

export default function Demandas() {
  const demandas = useStore((s) => s.demandas)
  const usuario = useStore((s) => s.usuarioAtual)
  const [params, setParams] = useSearchParams()
  const [busca, setBusca] = useState('')
  const [filtrosAbertos, setFiltrosAbertos] = useState(false)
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
  const filtrosAvancados = [f.tipo, f.fase, f.status, f.risco, f.resp].filter(Boolean).length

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
        <div className="flex gap-2 sm:col-span-2">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input className="campo pl-8" placeholder="Buscar por ID, título, sistema…" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </label>
          {/* No celular os filtros ficam recolhidos neste botão. */}
          <button className={`btn-secundario shrink-0 sm:hidden ${filtrosAvancados ? 'border-verde text-verde-escuro' : ''}`} onClick={() => setFiltrosAbertos((x) => !x)} aria-expanded={filtrosAbertos}>
            <SlidersHorizontal className="h-4 w-4" /> Filtros{filtrosAvancados > 0 && ` (${filtrosAvancados})`}
          </button>
        </div>
        <div className={`${filtrosAbertos ? 'grid' : 'hidden'} gap-2 sm:contents`}>
        <Filtro rotulo="Tipo" valor={f.tipo} onChange={(v) => setF('tipo', v)} opcoes={TIPOS_DEMANDA.map((t) => [t.id, t.nome])} />
        <Filtro rotulo="Fase" valor={f.fase} onChange={(v) => setF('fase', v)} opcoes={FASES.map((x) => [String(x.id), `${x.id}. ${x.nome}`])} />
        <Filtro rotulo="Status" valor={f.status} onChange={(v) => setF('status', v)} opcoes={Object.entries(STATUS_DEMANDA).map(([k, v]) => [k, v.rotulo])} />
        <Filtro rotulo="Risco" valor={f.risco} onChange={(v) => setF('risco', v)} opcoes={RISCOS.map((r) => [r.id, r.nome])} />
        <Filtro rotulo="Responsável atual" valor={f.resp} onChange={(v) => setF('resp', v)} opcoes={PESSOAS.map((p) => [p.id, p.nome])} />
        {(temFiltro) && (
          <button className="btn-secundario sm:col-span-2 lg:col-span-1" onClick={() => { setBusca(''); setParams(vista === 'kanban' ? { vista } : {}, { replace: true }) }}>Limpar filtros</button>
        )}
        {f.parada && <div className="self-center text-xs font-semibold text-laranja">Somente paradas há mais de {DIAS_PARADA} dias</div>}
        </div>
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
    <>
    {/* Celular: cartões; a partir de sm: tabela. */}
    <ul className="space-y-2 sm:hidden">
      {demandas.map((d) => {
        const e = etapaAtual(d)
        const st = statusDemanda(d)
        const pr = principais(d)
        const feitas = pr.filter((x) => x.status === 'aprovada' || x.status === 'nao_aplicavel').length
        const dias = diasParada(d)
        return (
          <li key={d.id}>
            <Link to={`/demandas/${d.id}`} className="cartao block p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-verde-escuro">{d.id}</span>
                <TagRisco risco={d.risco} />
              </div>
              <div className="mt-0.5 text-sm font-semibold leading-snug text-slate-900">{d.titulo}</div>
              <div className="text-xs text-slate-500">{nomeTipoDemanda(d)}</div>
              {e && <div className="mt-1.5 text-xs text-slate-700">{rotuloEtapa(e)}</div>}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <StatusDemandaBadge status={st} />
                <span className="text-xs text-slate-600"><Pessoa id={responsavelAtual(d)} /></span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div className="h-1.5 flex-1 rounded bg-slate-100"><div className="h-1.5 rounded bg-verde" style={{ width: `${(feitas / pr.length) * 100}%` }} /></div>
                <span className="text-[11px] text-slate-500">{feitas}/{pr.length}</span>
              </div>
              {estaAtiva(d) && dias > DIAS_PARADA && <div className="mt-1 text-[11px] font-semibold text-red-700">Parada há {dias} dias</div>}
            </Link>
          </li>
        )
      })}
    </ul>
    <div className="cartao hidden overflow-x-auto sm:block">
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
                <td className="px-3 py-2.5 text-slate-700">{nomeTipoDemanda(d)}</td>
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
    </>
  )
}

function Kanban({ demandas }: { demandas: Demanda[] }) {
  const [mostrarConcluidas, setMostrar] = useState(false)
  const visiveis = demandas.filter((d) => mostrarConcluidas || estaAtiva(d))
  const [arrastando, setArrastando] = useState<string | null>(null)
  const [sobre, setSobre] = useState<FaseId | null>(null)
  const [movimento, setMovimento] = useState<{ id: string; destino: FaseId } | null>(null)
  const demandaMovida = demandas.find((d) => d.id === movimento?.id)

  const soltar = (destino: FaseId, id: string | null) => {
    setSobre(null)
    setArrastando(null)
    const d = demandas.find((x) => x.id === id)
    if (!d || movimentoQuadro(d, destino) === 'mesma' || movimentoQuadro(d, destino) === 'bloqueado') return
    setMovimento({ id: d.id, destino })
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={mostrarConcluidas} onChange={(e) => setMostrar(e.target.checked)} className="accent-verde" />
          Mostrar concluídas e canceladas (na fase onde pararam)
        </label>
        <span className="text-xs text-slate-500"><span className="pointer-coarse:hidden">Arraste um card para outra fase para dar andamento à etapa atual.</span><span className="hidden pointer-coarse:inline">Toque em “Dar andamento” no card para tratar a etapa atual.</span></span>
      </div>
      <div className="grid snap-x snap-mandatory auto-cols-[85%] grid-flow-col gap-3 overflow-x-auto pb-3 sm:snap-none sm:auto-cols-[minmax(220px,1fr)]">
        {FASES.map((fase) => {
          const col = visiveis.filter((d) => faseDemanda(d) === fase.id)
          return (
            <div
              key={fase.id}
              className={`flex min-h-40 snap-start flex-col rounded-lg p-2 transition sm:min-h-64 ${sobre === fase.id ? 'bg-verde-10 ring-2 ring-verde/40' : 'bg-slate-100'}`}
              onDragOver={(ev) => { if (arrastando) { ev.preventDefault(); setSobre(fase.id) } }}
              onDragLeave={() => setSobre((s) => (s === fase.id ? null : s))}
              onDrop={(ev) => { ev.preventDefault(); soltar(fase.id, ev.dataTransfer.getData('text/plain') || arrastando) }}
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <div className="text-xs font-bold uppercase tracking-wide text-slate-600">{fase.id}. {fase.nome}</div>
                <span className="rounded-full bg-white px-2 text-xs font-bold text-slate-600">{col.length}</span>
              </div>
              <div className="space-y-2">
                {col.map((d) => (
                  <CartaoKanban
                    key={d.id}
                    d={d}
                    arrastavel={movimentoQuadro(d, faseDemanda(d)) !== 'bloqueado'}
                    onArrastar={() => setArrastando(d.id)}
                    onSoltar={() => { setArrastando(null); setSobre(null) }}
                    onAndamento={() => setMovimento({ id: d.id, destino: Math.min(7, faseDemanda(d) + 1) as FaseId })}
                  />
                ))}
              </div>
            </div>
          )
        })}
      </div>
      {demandaMovida && movimento && <MoverDemandaModal key={movimento.id + movimento.destino} d={demandaMovida} destino={movimento.destino} onFechar={() => setMovimento(null)} />}
    </div>
  )
}

function CartaoKanban({ d, arrastavel, onArrastar, onSoltar, onAndamento }: { d: Demanda; arrastavel: boolean; onArrastar: () => void; onSoltar: () => void; onAndamento: () => void }) {
  const e = etapaAtual(d)
  const st: StatusDemanda = statusDemanda(d)
  const dias = diasParada(d)
  const meta = metaPendente(d)
  const caminho = meta ? caminhoAteFase(d, meta.fase) : null
  const proximo = caminho?.passos[0]
  const faltam = caminho ? caminho.passos.filter((p) => !p.chegada).length : 0
  return (
    <div>
    <Link
      to={`/demandas/${d.id}`}
      draggable={arrastavel}
      onDragStart={(ev) => { ev.dataTransfer.setData('text/plain', d.id); ev.dataTransfer.effectAllowed = 'move'; onArrastar() }}
      onDragEnd={onSoltar}
      title={arrastavel ? 'Arraste para outra fase para dar andamento' : undefined}
      className={`cartao block p-3 transition hover:border-verde ${arrastavel ? 'cursor-grab active:cursor-grabbing' : ''}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-verde-escuro">{d.id}</span>
        <TagRisco risco={d.risco} />
      </div>
      <div className="mt-1 text-sm font-semibold leading-snug text-slate-900">{d.titulo}</div>
      <div className="mt-1 text-xs text-slate-500">{nomeTipoDemanda(d)}</div>
      {e && <div className="mt-2 text-xs text-slate-700">{rotuloEtapa(e)}</div>}
      <div className="mt-2 flex items-center justify-between gap-2">
        <StatusDemandaBadge status={st} />
        {responsavelAtual(d) && <Avatar id={responsavelAtual(d) as PessoaId} />}
      </div>
      {estaAtiva(d) && dias > DIAS_PARADA && <div className="mt-1.5 text-[11px] font-semibold text-red-700">Parada há {dias} dias</div>}
      {meta && proximo && (
        <div className="mt-2 rounded border border-azul/30 bg-azul/5 px-2 py-1 text-[11px] leading-snug text-azul">
          <span className="font-bold">→ A caminho de {nomeFase(meta.fase)}</span>
          <br />
          Agora: {proximo.acao === 'aprovar' ? 'aprovar' : 'preencher'} PDSS-{codigoEtapa(proximo.etapa)} com {nomePessoa(proximo.quem)}
          {faltam > 1 && <> · faltam {faltam} etapas</>}
        </div>
      )}
    </Link>
    {/* Telas de toque não têm arrastar: botão para abrir a mesma janela do quadro. */}
    {arrastavel && (
      <button onClick={onAndamento} className="btn-secundario mt-1 hidden w-full py-1.5 text-xs pointer-coarse:flex">
        Dar andamento
      </button>
    )}
    </div>
  )
}
