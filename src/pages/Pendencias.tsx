import { ArrowRight, BellRing, Check, FilePen, Stamp } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { DIAS_PARADA, nomePessoa, pessoa } from '../config/pdss'
import { CabecalhoPagina, StatusEtapaBadge, Vazio } from '../components/comuns'
import { diasDesde, resolverAprovador, rotuloEtapa, situacaoPrazo, statusVisual } from '../lib/fluxo'
import { usePendencias, type Pendencia } from '../lib/pendencias'
import { data, dataHora, plural } from '../lib/ui'
import { useStore } from '../store/useStore'

export default function Pendencias() {
  const usuario = useStore((s) => s.usuarioAtual)
  const { preencher, aprovar, alertas } = usePendencias(usuario)
  const marcarLido = useStore((s) => s.marcarAlertaLido)
  const p = pessoa(usuario)

  return (
    <div className="mx-auto max-w-5xl">
      <CabecalhoPagina titulo="Minhas pendências" subtitulo={<>Visualizando como <strong>{p.nome}</strong> — {p.papel}. Troque a pessoa no seletor do topo.</>} />

      {alertas.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 flex items-center gap-2 font-bold text-slate-900"><BellRing className="h-5 w-5 text-laranja" /> Alertas recebidos <span className="text-sm font-normal text-slate-500">({alertas.length})</span></h2>
          <div className="space-y-2">
            {alertas.map(({ demanda: d, alerta: a }) => (
              <div key={a.id} className="cartao border-l-4 border-l-laranja p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-bold text-verde-escuro">{d.id}</span>
                  <span>de <strong className="text-slate-700">{nomePessoa(a.por)}</strong> em {dataHora(a.em)}</span>
                  {a.etapa && <span>· {a.etapa}</span>}
                </div>
                <p className="mt-1 text-sm text-slate-800">{a.mensagem}</p>
                <div className="mt-2 flex flex-wrap justify-end gap-2">
                  <button className="btn-secundario py-1.5" onClick={() => marcarLido(d.id, a.id)}><Check className="h-4 w-4" /> Marcar como lido</button>
                  <Link to={`/demandas/${d.id}`} className="btn-primario py-1.5">Abrir demanda <ArrowRight className="h-4 w-4" /></Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <Bloco titulo="Para aprovar" icone={<Stamp className="h-5 w-5 text-amber-600" />} itens={aprovar} acao="Decidir" vazio="Nenhuma etapa aguardando sua aprovação." />
      <Bloco titulo="Para preencher" icone={<FilePen className="h-5 w-5 text-azul" />} itens={preencher} acao="Preencher" vazio="Nenhuma etapa para você preencher agora." />
    </div>
  )
}

function Bloco({ titulo, icone, itens, acao, vazio }: { titulo: ReactNode; icone: ReactNode; itens: Pendencia[]; acao: string; vazio: string }) {
  return (
    <section className="mb-6">
      <h2 className="mb-2 flex items-center gap-2 font-bold text-slate-900">{icone} {titulo} <span className="text-sm font-normal text-slate-500">({itens.length})</span></h2>
      {itens.length === 0 ? (
        <Vazio>{vazio}</Vazio>
      ) : (
        <div className="space-y-2">
          {itens.map(({ demanda: d, etapa: e }) => {
            const dias = diasDesde(e.atualizadaEm ?? e.iniciadaEm)
            const r = resolverAprovador(d, e)
            return (
              <Link key={e.id} to={`/demandas/${d.id}/etapas/${e.id}`} className="cartao flex flex-wrap items-center gap-x-4 gap-y-2 p-3 transition hover:border-verde sm:p-4">
                <div className="min-w-0 flex-1 basis-full sm:basis-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-verde-escuro">{d.id}</span>
                    <StatusEtapaBadge status={statusVisual(d, e)} />
                    {e.regularizacao && e.prazo && (() => {
                      const sp = situacaoPrazo(e.prazo)
                      return <span className={`font-semibold ${sp.estado === 'no_prazo' ? 'text-orange-700' : 'rounded bg-red-50 px-1 text-red-700'}`}>Regularização — prazo {data(e.prazo)} · {sp.texto}</span>
                    })()}
                    {r.substituicao && e.status === 'aguardando_aprovacao' && <span className="font-semibold text-amber-700">Você aprova por segregação (no lugar de {pessoa(r.substituicao.original).nome})</span>}
                  </div>
                  <div className="mt-1 font-semibold text-slate-900">{rotuloEtapa(e)}</div>
                  <div className="text-sm text-slate-600">{d.titulo}</div>
                  {e.status === 'devolvida' && e.motivoDevolucao && <div className="mt-1 text-sm text-red-700">Devolvida: {e.motivoDevolucao}</div>}
                </div>
                <div className={`text-sm sm:text-right ${dias > DIAS_PARADA ? 'font-bold text-red-700' : 'text-slate-500'}`}>há {plural(dias, 'dia', 'dias')}</div>
                <span className="btn-primario ml-auto">{acao} <ArrowRight className="h-4 w-4" /></span>
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )
}
