import { AlertTriangle, ArrowRight, CheckCircle2, ExternalLink, Send, Undo2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AVISO_SEGREDOS, nomeFase, nomePessoa, type FaseId } from '../config/pdss'
import type { Demanda } from '../data/types'
import {
  acaoNoQuadro, camposDoRegistro, camposVazios, defsDaEtapa, etapaAtual, faseDemanda, movimentoQuadro, regraDef,
  requisitosPendentes, resolverAprovador, responsavelAtual, rotuloEtapa,
} from '../lib/fluxo'
import { useStore } from '../store/useStore'
import { Modal, Pessoa, StatusEtapaBadge } from './comuns'

/**
 * Janela aberta ao soltar uma demanda em outra coluna do quadro. Não pula o processo:
 * mostra a etapa atual para quem pode agir — o executor completa e envia; o aprovador
 * aprova (ou devolve). A demanda muda de coluna quando a etapa é aprovada.
 */
export default function MoverDemandaModal({ d, destino, onFechar }: { d: Demanda; destino: FaseId; onFechar: () => void }) {
  const usuario = useStore((s) => s.usuarioAtual)
  const enviar = useStore((s) => s.enviar)
  const aprovar = useStore((s) => s.aprovar)
  const devolver = useStore((s) => s.devolver)
  const e = etapaAtual(d)!
  const movimento = movimentoQuadro(d, destino)
  const acao = acaoNoQuadro(d, usuario)
  const [valores, setValores] = useState<Record<string, string>>(e.valores)
  const [comentario, setComentario] = useState('')
  const [motivo, setMotivo] = useState('')
  const [confirmarVazios, setConfirmarVazios] = useState(false)

  const campos = camposDoRegistro(e).filter((c) => c.tipo !== 'tabela')
  const temTabela = camposDoRegistro(e).some((c) => c.tipo === 'tabela')
  const vazios = camposVazios(d, e, valores)
  const total = camposDoRegistro(e).length
  const aprovador = resolverAprovador(d, e).aprovador
  const bloqueio = requisitosPendentes(d, e)
  const origem = nomeFase(faseDemanda(d))

  const fechar = (ok: boolean) => { if (ok) onFechar() }

  let corpo: ReactNode
  let rodape: ReactNode = null

  if (bloqueio.length) {
    corpo = <Aviso>Esta etapa está bloqueada: aguarda a aprovação de {bloqueio.map((c) => `PDSS-${c}`).join(', ')}.</Aviso>
  } else if (movimento === 'voltar') {
    if (acao === 'aprovar') {
      corpo = (
        <>
          <p className="text-sm text-slate-700">Arrastar para trás <strong>devolve</strong> a etapa ao executor ({nomePessoa(e.executor ?? e.responsavel)}), que corrige e reenvia. A demanda continua na mesma fase.</p>
          <label className="mt-3 block text-sm">
            <span className="font-semibold text-slate-700">Motivo da devolução (obrigatório)</span>
            <textarea autoFocus className="campo mt-1" rows={3} value={motivo} onChange={(ev) => setMotivo(ev.target.value)} />
          </label>
        </>
      )
      rodape = <button className="btn-perigo" disabled={!motivo.trim()} onClick={() => fechar(devolver(d.id, e.id, motivo))}><Undo2 className="h-4 w-4" /> Devolver etapa</button>
    } else {
      corpo = <Aviso>A demanda não volta de fase arrastando: o processo só anda para trás quando o aprovador <strong>devolve</strong> a etapa. {e.status === 'aguardando_aprovacao' ? `Quem pode devolver agora é ${nomePessoa(aprovador)}.` : 'A etapa ainda está em preenchimento.'}</Aviso>
    }
  } else if (acao === 'preencher') {
    corpo = (
      <>
        <p className="text-sm text-slate-700">Complete o registro e envie para aprovação de <strong>{nomePessoa(aprovador)}</strong>. A demanda segue para <strong>{nomeFase(destino)}</strong> conforme as etapas forem aprovadas.</p>
        {e.status === 'devolvida' && e.motivoDevolucao && <Aviso>Devolvida: {e.motivoDevolucao}</Aviso>}
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {campos.map((c) => (
            <label key={c.id} className="block text-sm">
              <span className="mb-1 block font-semibold text-slate-700">{c.rotulo}</span>
              <textarea className="campo" rows={2} value={valores[c.id] ?? ''} onChange={(ev) => { setValores((x) => ({ ...x, [c.id]: ev.target.value })); setConfirmarVazios(false) }} />
            </label>
          ))}
        </div>
        {temTabela && <p className="mt-2 text-xs text-slate-500">A matriz de rastreabilidade é preenchida na tela da etapa.</p>}
        <p className="mt-2 text-xs text-amber-800">{AVISO_SEGREDOS}</p>
        {confirmarVazios && (
          <Aviso>{vazios.length} de {total} campo(s) estão vazios: {vazios.map((c) => c.rotulo).join('; ')}. Clique de novo para enviar assim mesmo.</Aviso>
        )}
      </>
    )
    rodape = (
      <button
        className="btn-primario"
        disabled={vazios.length === total}
        title={vazios.length === total ? 'Preencha ao menos um campo do registro' : undefined}
        onClick={() => (vazios.length && !confirmarVazios ? setConfirmarVazios(true) : fechar(enviar(d.id, e.id, valores)))}
      >
        <Send className="h-4 w-4" /> {confirmarVazios ? 'Enviar com campos vazios' : 'Enviar para aprovação'}
      </button>
    )
  } else if (acao === 'aprovar') {
    const preenchidos = camposDoRegistro(e).filter((c) => c.tipo !== 'tabela' && (e.valores[c.id] ?? '').trim())
    corpo = (
      <>
        <p className="text-sm text-slate-700">Você é o aprovador. Ao aprovar, a próxima etapa é liberada e a demanda segue para <strong>{nomeFase(destino)}</strong> conforme o fluxo.</p>
        <div className="mt-3 max-h-56 space-y-1.5 overflow-y-auto rounded-md bg-slate-50 p-3 text-sm">
          {preenchidos.length === 0 && <span className="text-slate-500">Nenhum campo preenchido.</span>}
          {preenchidos.map((c) => <div key={c.id}><span className="font-semibold text-slate-700">{c.rotulo}:</span> {e.valores[c.id]}</div>)}
        </div>
        {camposVazios(d, e).length > 0 && <Aviso>Enviado com {camposVazios(d, e).length} de {total} campo(s) vazio(s).</Aviso>}
        <label className="mt-3 block text-sm">
          <span className="text-slate-600">Comentário (opcional)</span>
          <textarea className="campo mt-1" rows={2} value={comentario} onChange={(ev) => setComentario(ev.target.value)} />
        </label>
        <label className="mt-2 block text-sm">
          <span className="text-slate-600">Ou devolva com motivo</span>
          <input className="campo mt-1" value={motivo} onChange={(ev) => setMotivo(ev.target.value)} placeholder="Motivo da devolução" />
        </label>
      </>
    )
    rodape = (
      <>
        <button className="btn-perigo" disabled={!motivo.trim()} onClick={() => fechar(devolver(d.id, e.id, motivo))}><Undo2 className="h-4 w-4" /> Devolver</button>
        <button className="btn-primario" onClick={() => fechar(aprovar(d.id, e.id, comentario || undefined))}><CheckCircle2 className="h-4 w-4" /> Aprovar</button>
      </>
    )
  } else {
    const quem = responsavelAtual(d)
    corpo = (
      <Aviso>
        Esta etapa está com <strong>{nomePessoa(quem)}</strong> ({e.status === 'aguardando_aprovacao' ? 'aprovar' : 'preencher'}). Você está como {nomePessoa(usuario)} — troque em "Visualizar como" para {nomePessoa(quem)} para dar andamento.
      </Aviso>
    )
  }

  return (
    <Modal
      largo
      aberto
      titulo={`${movimento === 'voltar' ? 'Voltar' : 'Avançar'} ${d.id}`}
      onFechar={onFechar}
      rodape={
        <>
          <Link to={`/demandas/${d.id}/etapas/${e.id}`} className="btn-secundario mr-auto"><ExternalLink className="h-4 w-4" /> Abrir etapa</Link>
          <button className="btn-secundario" onClick={onFechar}>Cancelar</button>
          {rodape}
        </>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold text-slate-900">{d.titulo}</span>
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
        <span>{origem}</span> <ArrowRight className="h-3.5 w-3.5" /> <span className="font-semibold text-slate-800">{nomeFase(destino)}</span>
      </div>
      <div className="mb-3 rounded-md border border-slate-200 p-3 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-verde-escuro">{rotuloEtapa(e)}</span>
          <StatusEtapaBadge status={e.status} />
        </div>
        <div className="mt-1.5 grid gap-1 text-xs text-slate-600 sm:grid-cols-2">
          <div>Execução: <Pessoa id={e.executor ?? e.responsavel} /> <span className="text-slate-400">({regraDef(e).executaTexto})</span></div>
          <div>Aprovação: <Pessoa id={aprovador} /></div>
        </div>
        <div className="mt-1 text-xs text-slate-500">Critério de conclusão: {defsDaEtapa(e).map((x) => x.criterio).join(' · ')}</div>
      </div>
      {corpo}
    </Modal>
  )
}

function Aviso({ children }: { children: ReactNode }) {
  return <div className="mt-3 flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><span>{children}</span></div>
}
