import { ArrowRight, Ban, Link2, ShieldAlert, Siren } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { nomeFase, nomePessoa, tipoDemanda } from '../config/pdss'
import Anexos from '../components/Anexos'
import { Modal, Pessoa, Selo, StatusDemandaBadge, StatusEtapaBadge, TagRisco, Vazio } from '../components/comuns'
import LinhaDoTempo from '../components/LinhaDoTempo'
import Rastreabilidade from '../components/Rastreabilidade'
import { codigoEtapa, deRegularizacao, estaAtiva, etapaAtual, nomeEtapa, nomeTipoDemanda, podePreencher, prazoRegularizacao, primeiraAberta, quemPodeCancelar, regraDef, resolverAprovador, responsavelAtual, situacaoRegularizacao, statusDemanda, statusVisual } from '../lib/fluxo'
import { data, dataHora } from '../lib/ui'
import { useStore } from '../store/useStore'

const ABAS = ['Etapas', 'Rastreabilidade', 'Anexos', 'Auditoria'] as const

export default function DemandaDetalhe() {
  const { id } = useParams()
  const d = useStore((s) => s.demandas.find((x) => x.id === id))
  const usuario = useStore((s) => s.usuarioAtual)
  const todas = useStore((s) => s.demandas)
  const [aba, setAba] = useState<(typeof ABAS)[number]>('Etapas')
  const [cancelando, setCancelando] = useState(false)
  const [justificativa, setJustificativa] = useState('')
  const cancelar = useStore((s) => s.cancelar)

  if (!d) return <Vazio>Demanda {id} não encontrada. <Link className="text-verde-escuro underline" to="/demandas">Voltar</Link></Vazio>

  const atual = etapaAtual(d)
  const st = statusDemanda(d)
  const prazo = prazoRegularizacao(d)
  const vinculadas = todas.filter((x) => x.vinculadaA === d.id)
  const e19 = d.etapas.find((e) => e.codigos.includes('19'))
  const sp = situacaoRegularizacao(d)
  const podeCancelar = quemPodeCancelar(d)
  const parouEm = primeiraAberta(d)

  return (
    <div>
      <div className="mb-2 text-sm text-slate-500"><Link to="/demandas" className="hover:underline">Demandas</Link> / {d.id}</div>

      <section className="cartao p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-verde-escuro">{d.id}</span>
              <StatusDemandaBadge status={st} />
              <TagRisco risco={d.risco} />
              {d.tipoPersonalizado && <span title={`Sobre o fluxo de ${tipoDemanda(d.tipo).nome}`} className="rounded border border-azul/40 bg-azul/10 px-1.5 py-0.5 text-xs font-semibold text-azul">{d.tipoPersonalizado.recorrente ? 'Modelo recorrente' : 'Tipo pontual'}</span>}
              {d.trilhaPersonalizada && <span title={`Padrão do tipo: ${tipoDemanda(d.tipo).trilha.join(' → ')}`} className="rounded border border-ouro bg-amber-50 px-1.5 py-0.5 text-xs font-semibold text-amber-800">Trilha personalizada</span>}
              {d.consolidado && <span className="rounded border border-azul/40 bg-azul/10 px-1.5 py-0.5 text-xs font-semibold text-azul">Registro consolidado</span>}
              {d.tipo === 'emergencia' && <span className="inline-flex items-center gap-1 rounded border border-red-300 bg-red-50 px-1.5 py-0.5 text-xs font-bold text-red-800"><Siren className="h-3 w-3" /> Emergência</span>}
              {d.dadosPessoais && <span className="inline-flex items-center gap-1 rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 text-xs font-semibold text-slate-700"><ShieldAlert className="h-3 w-3" /> Dados pessoais</span>}
            </div>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">{d.titulo}</h1>
            <p className="mt-1 max-w-3xl text-sm text-slate-600">{d.descricao}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {podeCancelar.includes(usuario) && (
              <button className="btn-secundario" onClick={() => { setJustificativa(''); setCancelando(true) }}><Ban className="h-4 w-4" /> Cancelar demanda</button>
            )}
            {atual && atual.status !== 'nao_iniciada' && (
              <Link to={`/demandas/${d.id}/etapas/${atual.id}`} className="btn-primario">
                {podePreencher(d, atual, usuario) ? 'Preencher etapa atual' : 'Abrir etapa atual'} <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-6">
          <Item rotulo="Tipo">{nomeTipoDemanda(d)}</Item>
          <Item rotulo="Sistema">{d.sistema}</Item>
          <Item rotulo="Área solicitante">{d.areaSolicitante}</Item>
          <Item rotulo="Etapa atual">{atual ? `PDSS-${codigoEtapa(atual)} · ${nomeEtapa(atual)}` : d.cancelamento ? (parouEm ? `Cancelada na PDSS-${codigoEtapa(parouEm)}` : 'Cancelada') : 'Concluída'}</Item>
          <Item rotulo="Responsável atual"><Pessoa id={responsavelAtual(d)} /></Item>
        </dl>

        {(d.vinculadaA || vinculadas.length > 0) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <Link2 className="h-4 w-4 text-slate-500" />
            {d.vinculadaA && <>Aberta a partir de <Link className="font-semibold text-verde-escuro hover:underline" to={`/demandas/${d.vinculadaA}`}>{d.vinculadaA}</Link></>}
            {vinculadas.map((v) => <span key={v.id}>Gerou a correção <Link className="font-semibold text-verde-escuro hover:underline" to={`/demandas/${v.id}`}>{v.id}</Link></span>)}
          </div>
        )}

        {d.cancelamento && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800">
            <Ban className="h-4 w-4" />
            <strong>Demanda cancelada</strong> por {nomePessoa(d.cancelamento.por)} em {dataHora(d.cancelamento.em)}. Justificativa: {d.cancelamento.justificativa}
          </div>
        )}

        {prazo && sp && (
          <div className={`mt-3 flex flex-wrap items-center gap-2 rounded-md border px-3 py-2 text-sm ${sp.estado === 'vencido' ? 'border-red-300 bg-red-50 text-red-900' : 'border-laranja bg-orange-50 text-orange-900'}`}>
            <Siren className="h-4 w-4" />
            <strong>Regularização pendente:</strong> etapas {deRegularizacao(d).map((e) => codigoEtapa(e)).join(', ')} retroativas com prazo até {data(prazo)}
            <span className={`font-bold ${sp.estado === 'no_prazo' ? '' : 'text-red-700'}`}>({sp.texto})</span>
            <Selo titulo="O prazo ainda não está definido no PDSS">Proposta: 5 dias úteis</Selo>
          </div>
        )}
      </section>

      <section className="cartao mt-4 p-5">
        <h2 className="titulo-secao mb-3">Trilha — {nomeTipoDemanda(d)}</h2>
        <LinhaDoTempo d={d} atualId={atual?.id} />
      </section>

      <div className="mt-6 border-b border-slate-200">
        <nav className="-mb-px flex gap-1 overflow-x-auto">
          {ABAS.map((a) => (
            <button key={a} onClick={() => setAba(a)} className={`shrink-0 whitespace-nowrap border-b-2 px-3 py-2 text-sm font-semibold sm:px-4 ${aba === a ? 'border-verde text-verde-escuro' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
              {a}
              {a === 'Anexos' && <span className="ml-1.5 text-xs text-slate-400">{d.anexos.length}</span>}
              {a === 'Auditoria' && <span className="ml-1.5 text-xs text-slate-400">{d.auditoria.length}</span>}
            </button>
          ))}
        </nav>
      </div>

      <div className="mt-4">
        {aba === 'Etapas' && (
          <>
          {/* Celular: cartões; a partir de sm: tabela. */}
          <ul className="space-y-2 sm:hidden">
            {d.etapas.map((e) => {
              const r = resolverAprovador(d, e)
              const liberada = e.status !== 'nao_iniciada'
              return (
                <li key={e.id}>
                  <Link to={`/demandas/${d.id}/etapas/${e.id}`} className={`cartao block p-3 ${e.id === atual?.id ? 'border-verde' : ''}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-sm"><span className="font-semibold text-verde-escuro">PDSS-{codigoEtapa(e)}</span> <span className="text-slate-800">{nomeEtapa(e)}</span>{e.regularizacao && <span className="ml-1 text-xs font-semibold text-orange-700">Retroativa</span>}</div>
                      <StatusEtapaBadge status={statusVisual(d, e)} />
                    </div>
                    <div className="mt-1 text-xs text-slate-500">{nomeFase(regraDef(e).fase)}</div>
                    {liberada && (
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span>Executa: <Pessoa id={e.executor ?? e.responsavel} /></span>
                        <span>Aprova: <Pessoa id={r.aprovador} /></span>
                      </div>
                    )}
                    {e.decisao && <div className="mt-1 text-[11px] text-slate-500">Decisão em {dataHora(e.decisao.em)}</div>}
                  </Link>
                </li>
              )
            })}
          </ul>
          <div className="cartao hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[900px] text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2">Etapa</th>
                  <th className="px-3 py-2">Fase</th>
                  <th className="px-3 py-2">Executa</th>
                  <th className="px-3 py-2">Aprova</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Decisão</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {d.etapas.map((e) => {
                  const r = resolverAprovador(d, e)
                  return (
                    <tr key={e.id} className={e.id === atual?.id ? 'bg-verde-10/50' : 'hover:bg-slate-50'}>
                      <td className="px-4 py-2.5">
                        <Link to={`/demandas/${d.id}/etapas/${e.id}`} className="font-semibold text-verde-escuro hover:underline">PDSS-{codigoEtapa(e)}</Link>{' '}
                        <span className="text-slate-800">{nomeEtapa(e)}</span>
                        {e.regularizacao && <span className="ml-2 text-xs font-semibold text-orange-700">Retroativa</span>}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-600">{nomeFase(regraDef(e).fase)}</td>
                      <td className="px-3 py-2.5"><Pessoa id={e.executor ?? (e.status === 'nao_iniciada' ? undefined : e.responsavel)} vazio="a liberar" /></td>
                      <td className="px-3 py-2.5">
                        <Pessoa id={e.status === 'nao_iniciada' ? undefined : r.aprovador} vazio="a liberar" />
                        {r.substituicao && e.status !== 'nao_iniciada' && <div className="text-[11px] font-semibold text-amber-700">substitui {nomePessoa(r.substituicao.original)}</div>}
                      </td>
                      <td className="px-3 py-2.5"><StatusEtapaBadge status={statusVisual(d, e)} /></td>
                      <td className="px-3 py-2.5 text-xs text-slate-600">{e.decisao ? `${dataHora(e.decisao.em)}` : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          </>
        )}

        {aba === 'Rastreabilidade' && (
          <div className="cartao p-5">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h2 className="font-bold text-slate-900">Matriz de rastreabilidade (PDSS-19)</h2>
              {!e19 && <span className="text-xs text-slate-500">— esta trilha não inclui a PDSS-19; a matriz é informativa.</span>}
            </div>
            <Rastreabilidade d={d} editavel={!!e19 && podePreencher(d, e19, usuario)} />
            {e19 && !podePreencher(d, e19, usuario) && <p className="mt-2 text-xs text-slate-500">Edição disponível para o executor da PDSS-19 quando a etapa estiver em preenchimento.</p>}
          </div>
        )}

        {aba === 'Anexos' && <div className="cartao p-5"><Anexos d={d} etapaId={undefined} podeAnexar={estaAtiva(d)} /></div>}

        {aba === 'Auditoria' && (
          <div className="cartao p-5">
            <p className="mb-3 text-xs text-slate-500">Trilha de auditoria: os eventos só são acrescentados, nunca editados ou excluídos.</p>
            <ol className="relative space-y-3 border-l-2 border-slate-200 pl-5">
              {[...d.auditoria].reverse().map((ev) => (
                <li key={ev.id} className="relative">
                  <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-verde" />
                  <div className="flex flex-wrap items-center gap-x-2 text-sm">
                    <span className="font-semibold text-slate-900">{ev.acao}</span>
                    {ev.etapa && <span className="text-slate-600">· {ev.etapa}</span>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500"><Pessoa id={ev.por} /> {dataHora(ev.em)}</div>
                  {ev.comentario && <div className="mt-1 rounded bg-slate-50 px-2 py-1 text-sm text-slate-700">{ev.comentario}</div>}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
      <Modal
        titulo={`Cancelar ${d.id}`}
        aberto={cancelando}
        onFechar={() => setCancelando(false)}
        rodape={
          <>
            <button className="btn-secundario" onClick={() => setCancelando(false)}>Voltar</button>
            <button className="btn-perigo" disabled={!justificativa.trim()} onClick={() => { if (cancelar(d.id, justificativa)) setCancelando(false) }}>Cancelar demanda</button>
          </>
        }
      >
        <p className="text-sm text-slate-700">A demanda deixa de seguir a trilha: nenhuma etapa poderá ser preenchida ou decidida. O histórico e a auditoria são mantidos.</p>
        <label className="mt-3 block text-sm">
          <span className="font-semibold text-slate-700">Justificativa (obrigatória)</span>
          <textarea autoFocus className="campo mt-1" rows={4} value={justificativa} onChange={(ev) => setJustificativa(ev.target.value)} placeholder="Ex.: melhoria já atendida na versão 2.4 do portal; função substituída por outro sistema; não priorizada neste ano." />
        </label>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500"><Selo titulo="O kit PDSS não prevê cancelamento">Proposta</Selo> Pode cancelar: o patrocinador da demanda (aprovador das etapas 01 e 02).</p>
      </Modal>
    </div>
  )
}

function Item({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{rotulo}</dt>
      <dd className="mt-0.5 text-slate-800">{children}</dd>
    </div>
  )
}
