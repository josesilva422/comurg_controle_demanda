import { BellRing, ExternalLink } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { INTERVALO_MINIMO_ALERTA_HORAS, nomePessoa, tipoDemanda } from '../config/pdss'
import type { Demanda } from '../data/types'
import { diasParada, etapaAtual, mensagemAlertaPadrao, prazoRegularizacao, regraAlerta, responsavelAtual, rotuloEtapa, situacaoRegularizacao, statusDemanda } from '../lib/fluxo'
import { data, dataHora, plural } from '../lib/ui'
import { useStore } from '../store/useStore'
import { Modal, Pessoa, Selo, StatusDemandaBadge, TagRisco } from './comuns'

/** Janela com o resumo de uma demanda parada e o envio de alerta ao responsável. */
export default function ResumoDemanda({ d, onFechar }: { d: Demanda; onFechar: () => void }) {
  const usuario = useStore((s) => s.usuarioAtual)
  const alertar = useStore((s) => s.alertar)
  const [mensagem, setMensagem] = useState(() => mensagemAlertaPadrao(d))
  const e = etapaAtual(d)
  const regra = regraAlerta(d, usuario)
  const dias = diasParada(d)
  const prazo = prazoRegularizacao(d)
  const sp = situacaoRegularizacao(d)
  const movimentos = [...d.auditoria].reverse().slice(0, 4)
  const alertas = [...(d.alertas ?? [])].reverse()

  return (
    <Modal
      largo
      titulo={`${d.id} — resumo`}
      aberto
      onFechar={onFechar}
      rodape={
        <>
          <Link to={`/demandas/${d.id}`} className="btn-secundario"><ExternalLink className="h-4 w-4" /> Abrir demanda</Link>
          <button className="btn-secundario" onClick={onFechar}>Fechar</button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <StatusDemandaBadge status={statusDemanda(d)} />
        <TagRisco risco={d.risco} />
        <span className="text-xs text-slate-500">{tipoDemanda(d.tipo).nome}</span>
      </div>
      <h3 className="mt-1.5 text-lg font-extrabold leading-snug text-slate-900">{d.titulo}</h3>
      <p className="text-sm text-slate-600">{d.sistema} · {d.areaSolicitante}</p>

      <dl className="mt-4 grid gap-3 rounded-md bg-slate-50 p-3 text-sm sm:grid-cols-2">
        <Item rotulo="Etapa atual">{e ? rotuloEtapa(e) : '—'}</Item>
        <Item rotulo="Com quem está"><Pessoa id={responsavelAtual(d)} /> {e?.status === 'aguardando_aprovacao' && <span className="text-xs text-slate-500">(aprovar)</span>}</Item>
        <Item rotulo="Parada há"><span className={regra.razao?.includes('parada') ? 'font-bold text-red-700' : ''}>{plural(dias, 'dia', 'dias')}</span> <span className="text-xs text-slate-500">desde {dataHora(e?.atualizadaEm ?? e?.iniciadaEm)}</span></Item>
        <Item rotulo="Prazo">
          {prazo && sp ? <span className={sp.estado === 'no_prazo' ? '' : 'font-bold text-red-700'}>{data(prazo)} · {sp.texto}</span> : <span className="text-slate-400">Sem prazo definido</span>}
        </Item>
      </dl>

      <h4 className="titulo-secao mt-4">Últimas movimentações</h4>
      <ul className="mt-1.5 space-y-1 text-sm">
        {movimentos.map((ev) => (
          <li key={ev.id} className="flex flex-wrap gap-x-2">
            <span className="text-xs text-slate-500">{dataHora(ev.em)}</span>
            <span className="font-semibold text-slate-800">{ev.acao}</span>
            <span className="text-slate-600">— {nomePessoa(ev.por)}</span>
          </li>
        ))}
      </ul>

      <section className="mt-4 rounded-md border border-slate-200 p-3">
        <h4 className="flex items-center gap-2 font-bold text-slate-900"><BellRing className="h-4 w-4 text-laranja" /> Alerta ao responsável <Selo titulo="Proposta do MVP">Proposta</Selo></h4>
        {regra.pode ? (
          <>
            <p className="mt-1 text-sm text-slate-700">Para <strong>{nomePessoa(regra.para)}</strong> — {regra.razao}.</p>
            <label className="mt-2 block text-sm">
              <span className="font-semibold text-slate-700">Mensagem</span>
              <textarea className="campo mt-1" rows={4} value={mensagem} onChange={(ev) => setMensagem(ev.target.value)} />
            </label>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-500">O alerta aparece em “Minhas pendências” de {nomePessoa(regra.para)} e fica na auditoria. E-mail só na versão com backend.</span>
              <button className="btn-primario" disabled={!mensagem.trim()} onClick={() => { if (alertar(d.id, mensagem)) onFechar() }}>
                <BellRing className="h-4 w-4" /> Enviar alerta
              </button>
            </div>
          </>
        ) : (
          <p className="mt-1 text-sm text-slate-600">{regra.motivo}</p>
        )}
        {alertas.length > 0 && (
          <div className="mt-3 border-t border-slate-100 pt-2">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Alertas já enviados</div>
            <ul className="mt-1 space-y-1 text-sm">
              {alertas.map((a) => (
                <li key={a.id} className="text-slate-700">
                  {dataHora(a.em)} — {nomePessoa(a.por)} → {nomePessoa(a.para)}{' '}
                  <span className={a.lidoEm ? 'text-verde-escuro' : 'text-amber-700'}>({a.lidoEm ? `lido em ${dataHora(a.lidoEm)}` : 'não lido'})</span>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-slate-500">Intervalo mínimo entre alertas para a mesma pessoa: {INTERVALO_MINIMO_ALERTA_HORAS} horas.</p>
          </div>
        )}
      </section>
    </Modal>
  )
}

function Item({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{rotulo}</dt>
      <dd className="mt-0.5 text-slate-800">{children}</dd>
    </div>
  )
}
