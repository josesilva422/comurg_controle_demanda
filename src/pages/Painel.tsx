import { AlarmClock, CheckCircle2, Hourglass, PlayCircle, Siren, Undo2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { DIAS_PARADA, FASES, PERFIS_VISAO_GERAL, nomePessoa, type PessoaId } from '../config/pdss'
import ResumoDemanda from '../components/ResumoDemanda'
import { Avatar, CabecalhoPagina, Pessoa, StatusDemandaBadge, Vazio } from '../components/comuns'
import { demandaEnvolve, diasParada, estaAtiva, estaParada, etapaAtual, faseDemanda, prazoRegularizacao, responsavelAtual, rotuloEtapa, situacaoRegularizacao, statusDemanda } from '../lib/fluxo'
import { pendenciasPorPessoa } from '../lib/pendencias'
import { data, plural } from '../lib/ui'
import { useStore } from '../store/useStore'

export default function Painel() {
  const usuario = useStore((s) => s.usuarioAtual)
  // A visão volta ao padrão do perfil sempre que se troca de pessoa.
  return <PainelPorPerfil key={usuario} usuario={usuario} />
}

function PainelPorPerfil({ usuario }: { usuario: PessoaId }) {
  const todas = useStore((s) => s.demandas)
  const [visao, setVisao] = useState<'minhas' | 'todas'>(PERFIS_VISAO_GERAL.includes(usuario) ? 'todas' : 'minhas')
  const minhas = useMemo(() => todas.filter((d) => demandaEnvolve(d, usuario)), [todas, usuario])
  const demandas = visao === 'minhas' ? minhas : todas
  const sufixo = visao === 'minhas' ? '&minhas=1' : ''
  const [resumo, setResumo] = useState<string | null>(null)
  const demandaResumo = todas.find((d) => d.id === resumo)

  const n = useMemo(() => {
    const agora = new Date()
    const ativas = demandas.filter(estaAtiva)
    return {
      andamento: ativas.length,
      aguardando: demandas.filter((d) => statusDemanda(d) === 'aguardando_aprovacao').length,
      devolvidas: demandas.filter((d) => statusDemanda(d) === 'devolvida').length,
      paradas: demandas.filter((d) => estaParada(d)).length,
      concluidasMes: demandas.filter((d) => {
        if (statusDemanda(d) !== 'concluida' || !d.concluidaEm) return false
        const c = new Date(d.concluidaEm)
        return c.getMonth() === agora.getMonth() && c.getFullYear() === agora.getFullYear()
      }).length,
      emergencias: demandas.filter((d) => statusDemanda(d) === 'regularizacao_pendente').length,
      emergenciasVencidas: demandas.filter((d) => situacaoRegularizacao(d)?.estado === 'vencido').length,
      porFase: FASES.map((f) => ({ fase: f, total: ativas.filter((d) => faseDemanda(d) === f.id).length })),
      paradasLista: ativas
        .map((d) => ({ d, dias: diasParada(d) }))
        .sort((a, b) => b.dias - a.dias)
        .slice(0, 6),
      porPessoa: [...pendenciasPorPessoa(demandas).entries()]
        .map(([p, v]) => ({ p, ...v, total: v.preencher + v.aprovar }))
        .sort((a, b) => b.total - a.total),
    }
  }, [demandas])

  const maxFase = Math.max(1, ...n.porFase.map((x) => x.total))
  const totalPend = n.porPessoa.reduce((s, x) => s + x.total, 0)
  const maxPessoa = Math.max(1, ...n.porPessoa.map((x) => x.total))

  const cartoes = [
    { rotulo: 'Em andamento', valor: n.andamento, icone: PlayCircle, cor: 'text-azul', to: `/demandas?${sufixo.slice(1)}` },
    { rotulo: 'Aguardando aprovação', valor: n.aguardando, icone: Hourglass, cor: 'text-amber-600', to: `/demandas?status=aguardando_aprovacao${sufixo}` },
    { rotulo: 'Devolvidas', valor: n.devolvidas, icone: Undo2, cor: 'text-red-700', to: `/demandas?status=devolvida${sufixo}` },
    { rotulo: `Paradas há mais de ${DIAS_PARADA} dias`, valor: n.paradas, icone: AlarmClock, cor: 'text-laranja', to: `/demandas?parada=1${sufixo}` },
    { rotulo: 'Concluídas no mês', valor: n.concluidasMes, icone: CheckCircle2, cor: 'text-verde', to: `/demandas?status=concluida${sufixo}` },
    { rotulo: 'Emergências com regularização pendente', valor: n.emergencias, icone: Siren, cor: 'text-red-700', to: `/demandas?status=regularizacao_pendente${sufixo}`, alerta: n.emergenciasVencidas ? `${n.emergenciasVencidas} com prazo vencido` : undefined },
  ]

  return (
    <div>
      <CabecalhoPagina
        titulo="Painel"
        subtitulo={
          visao === 'minhas'
            ? <>Demandas em que <strong>{nomePessoa(usuario)}</strong> atua: registrou, já agiu, está com a pendência ou pode executar ou aprovar a etapa atual.</>
            : 'Onde cada demanda está e o que está parado com quem.'
        }
        acoes={
          <div className="flex rounded-md border border-slate-300 bg-white p-0.5" role="group" aria-label="Visão do painel">
            <button onClick={() => setVisao('minhas')} aria-pressed={visao === 'minhas'} className={`btn px-3 py-1.5 ${visao === 'minhas' ? 'bg-verde-10 text-verde-escuro' : 'text-slate-600'}`}>
              Minhas demandas <span className="text-xs opacity-70">{minhas.length}</span>
            </button>
            <button onClick={() => setVisao('todas')} aria-pressed={visao === 'todas'} className={`btn px-3 py-1.5 ${visao === 'todas' ? 'bg-verde-10 text-verde-escuro' : 'text-slate-600'}`}>
              Todas <span className="text-xs opacity-70">{todas.length}</span>
            </button>
          </div>
        }
      />
      {visao === 'minhas' && minhas.length === 0 && <div className="mb-4"><Vazio>{nomePessoa(usuario)} ainda não atua em nenhuma demanda. Use “Todas” para ver o conjunto.</Vazio></div>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {cartoes.map((c) => (
          <Link key={c.rotulo} to={c.to} className="cartao group p-4 transition hover:border-verde">
            <c.icone className={`h-5 w-5 ${c.cor}`} />
            <div className="mt-3 text-3xl font-extrabold text-slate-900">{c.valor}</div>
            <div className="mt-1 text-xs font-medium leading-snug text-slate-600">{c.rotulo}</div>
            {'alerta' in c && c.alerta && <div className="mt-1.5 rounded bg-red-50 px-1.5 py-0.5 text-[11px] font-bold text-red-700">{c.alerta}</div>}
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="cartao p-5">
          <h2 className="font-bold text-slate-900">Demandas ativas por fase</h2>
          <p className="text-xs text-slate-500">Fase da etapa atual de cada demanda (etapas transversais contam na fase de referência).</p>
          <div className="mt-4 space-y-2.5">
            {n.porFase.map(({ fase, total }) => (
              <div key={fase.id} className="flex items-center gap-3 text-sm">
                <div className="w-28 shrink-0 text-xs leading-tight text-slate-700 sm:w-44 sm:truncate sm:text-sm">{fase.id}. {fase.nome}</div>
                <div className="h-6 flex-1 rounded bg-slate-100">
                  {total > 0 && (
                    <div className="flex h-6 items-center justify-end rounded bg-verde pr-2 text-xs font-bold text-white" style={{ width: `${Math.max(8, (total / maxFase) * 100)}%` }}>
                      {total}
                    </div>
                  )}
                </div>
                {total === 0 && <span className="w-4 text-xs text-slate-400">0</span>}
              </div>
            ))}
          </div>
        </section>

        <section className="cartao p-5">
          <h2 className="font-bold text-slate-900">Pendências por pessoa</h2>
          <p className="text-xs text-slate-500">Quem está segurando as demandas agora. Concentração alta indica gargalo.</p>
          <div className="mt-3 flex gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-azul" /> Preencher</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-ouro" /> Aprovar</span>
          </div>
          <div className="mt-3 space-y-2.5">
            {n.porPessoa.length === 0 && <Vazio>Nenhuma pendência.</Vazio>}
            {n.porPessoa.map((x) => {
              const concentrado = totalPend >= 4 && x.total / totalPend >= 0.3
              return (
                <div key={x.p} className="flex items-center gap-3 text-sm">
                  <div className="flex w-24 shrink-0 items-center gap-2 truncate sm:w-44">
                    <Avatar id={x.p as PessoaId} />
                    <span className="truncate">{nomePessoa(x.p as PessoaId)}</span>
                  </div>
                  <div className="h-6 flex-1 rounded bg-slate-100">
                    <div className="flex h-6 overflow-hidden rounded" style={{ width: `${(x.total / maxPessoa) * 100}%` }}>
                      <div className="flex items-center justify-center bg-azul text-xs font-bold text-white" style={{ flex: x.preencher }}>{x.preencher || ''}</div>
                      <div className="flex items-center justify-center bg-ouro text-xs font-bold text-slate-900" style={{ flex: x.aprovar }}>{x.aprovar || ''}</div>
                    </div>
                  </div>
                  <span className={`w-11 shrink-0 text-right text-[11px] font-bold sm:w-24 ${concentrado ? 'rounded bg-orange-100 px-1.5 py-0.5 text-orange-800' : 'text-slate-400'}`}>{Math.round((x.total / totalPend) * 100)}%<span className="hidden sm:inline"> do total</span></span>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      <section className="cartao mt-6 overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3">
          <h2 className="font-bold text-slate-900">Paradas há mais tempo</h2>
          <p className="text-xs text-slate-500">Tempo desde a última movimentação da etapa atual. Clique na demanda para ver o resumo e enviar um alerta ao responsável.</p>
        </div>
        {/* Celular: lista em cartões; a partir de sm: tabela. */}
        <ul className="divide-y divide-slate-100 sm:hidden">
          {n.paradasLista.map(({ d, dias }) => {
            const sp = situacaoRegularizacao(d)
            return (
              <li key={d.id}>
                <button className="w-full px-4 py-3 text-left hover:bg-verde-10/50" onClick={() => setResumo(d.id)} aria-label={`Ver resumo de ${d.id}`}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-verde-escuro">{d.id}</span>
                    <span className={`shrink-0 text-sm font-bold ${dias > DIAS_PARADA ? 'text-red-700' : 'text-slate-700'}`}>{plural(dias, 'dia', 'dias')}</span>
                  </div>
                  <div className="text-xs text-slate-600">{d.titulo}</div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <StatusDemandaBadge status={statusDemanda(d)} />
                    <span className="text-xs text-slate-600"><Pessoa id={responsavelAtual(d)} /></span>
                  </div>
                  {sp && <div className={`mt-1 text-xs ${sp.estado === 'no_prazo' ? 'text-slate-600' : 'font-semibold text-red-700'}`}>Prazo · {sp.texto}</div>}
                </button>
              </li>
            )
          })}
        </ul>
        <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-2">Demanda</th>
              <th className="hidden px-3 py-2 sm:table-cell">Etapa atual</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Com quem está</th>
              <th className="px-5 py-2 text-right">Parada há</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {n.paradasLista.map(({ d, dias }) => {
              const e = etapaAtual(d)!
              const prazo = prazoRegularizacao(d)
              const sp = situacaoRegularizacao(d)
              return (
                <tr key={d.id} className="cursor-pointer hover:bg-verde-10/50" onClick={() => setResumo(d.id)}>
                  <td className="px-5 py-2.5">
                    <button className="text-left" onClick={(ev) => { ev.stopPropagation(); setResumo(d.id) }} aria-label={`Ver resumo de ${d.id}`}>
                      <span className="font-semibold text-verde-escuro hover:underline">{d.id}</span>
                      {(d.alertas ?? []).some((a) => !a.lidoEm) && <span className="ml-2 rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-orange-800">alerta enviado</span>}
                      <div className="text-xs text-slate-600">{d.titulo}</div>
                    </button>
                  </td>
                  <td className="hidden px-3 py-2.5 text-slate-700 sm:table-cell">{rotuloEtapa(e)}</td>
                  <td className="px-3 py-2.5">
                    <StatusDemandaBadge status={statusDemanda(d)} />
                    {prazo && sp && <div className={`mt-1 text-xs ${sp.estado === 'no_prazo' ? 'text-slate-600' : 'font-semibold text-red-700'}`}>Prazo {data(prazo)} · {sp.texto}</div>}
                  </td>
                  <td className="px-3 py-2.5"><Pessoa id={responsavelAtual(d)} /></td>
                  <td className={`px-5 py-2.5 text-right font-bold ${dias > DIAS_PARADA ? 'text-red-700' : 'text-slate-700'}`}>{plural(dias, 'dia', 'dias')}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        </div>
      </section>
      {demandaResumo && <ResumoDemanda key={demandaResumo.id} d={demandaResumo} onFechar={() => setResumo(null)} />}
    </div>
  )
}
