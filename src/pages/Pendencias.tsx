import { ArrowRight, FilePen, Stamp } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { DIAS_PARADA, pessoa } from '../config/pdss'
import { CabecalhoPagina, StatusEtapaBadge, Vazio } from '../components/comuns'
import { diasDesde, resolverAprovador, rotuloEtapa, situacaoPrazo, statusVisual } from '../lib/fluxo'
import { usePendencias, type Pendencia } from '../lib/pendencias'
import { data, plural } from '../lib/ui'
import { useStore } from '../store/useStore'

export default function Pendencias() {
  const usuario = useStore((s) => s.usuarioAtual)
  const { preencher, aprovar } = usePendencias(usuario)
  const p = pessoa(usuario)

  return (
    <div className="mx-auto max-w-5xl">
      <CabecalhoPagina titulo="Minhas pendências" subtitulo={<>Visualizando como <strong>{p.nome}</strong> — {p.papel}. Troque a pessoa no seletor do topo.</>} />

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
              <Link key={e.id} to={`/demandas/${d.id}/etapas/${e.id}`} className="cartao flex flex-wrap items-center gap-4 p-4 transition hover:border-verde">
                <div className="min-w-0 flex-1">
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
                <div className={`text-right text-sm ${dias > DIAS_PARADA ? 'font-bold text-red-700' : 'text-slate-500'}`}>há {plural(dias, 'dia', 'dias')}</div>
                <span className="btn-primario">{acao} <ArrowRight className="h-4 w-4" /></span>
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )
}
