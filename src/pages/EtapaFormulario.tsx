import { AlertTriangle, ArrowLeft, Ban, CheckCircle2, Lock, Printer, Send, Undo2, UserCheck, Users } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AVISO_SEGREDOS, SELO_TEXTO, nomeFase, nomePessoa, raciAlteradaDe, raciDe, type EtapaDef } from '../config/pdss'
import Anexos from '../components/Anexos'
import { Modal, Pessoa, Selo, StatusEtapaBadge, Vazio } from '../components/comuns'
import Rastreabilidade from '../components/Rastreabilidade'
import type { Demanda, EtapaInstancia } from '../data/types'
import {
  camposDoRegistro, camposVazios, codigoEtapa, defsDaEtapa, etapaFinalizada, situacaoPrazo, dispensavel, ehConsolidada, executoresPermitidos, nomeEtapa, podeDecidir,
  podeMarcarNA, podePreencher, regraDef, requisitosPendentes, resolverAprovador, statusVisual,
} from '../lib/fluxo'
import { data, dataHora } from '../lib/ui'
import { useStore } from '../store/useStore'

export default function EtapaFormulario() {
  const { id, etapaId } = useParams()
  const d = useStore((s) => s.demandas.find((x) => x.id === id))
  const e = d?.etapas.find((x) => x.id === etapaId)
  if (!d || !e) return <Vazio>Etapa não encontrada. <Link className="text-verde-escuro underline" to="/demandas">Voltar</Link></Vazio>
  // A chave reinicia o formulário quando a etapa muda de estado ou versão.
  return <Formulario key={`${e.id}-${e.status}-${e.versao}`} d={d} e={e} />
}

function Formulario({ d, e }: { d: Demanda; e: EtapaInstancia }) {
  const usuario = useStore((s) => s.usuarioAtual)
  const st = useStore()
  const [valores, setValores] = useState<Record<string, string>>(e.valores)
  const [comentario, setComentario] = useState('')
  const [modal, setModal] = useState<null | 'devolver' | 'na'>(null)
  const [texto, setTexto] = useState('')
  const [confirmarEnvio, setConfirmarEnvio] = useState(false)

  const defs = defsDaEtapa(e)
  const regra = regraDef(e)
  const status = statusVisual(d, e)
  const editavel = podePreencher(d, e, usuario)
  const decide = podeDecidir(d, e, usuario)
  const podeNA = podeMarcarNA(d, e, usuario)
  const naPermitido = dispensavel(e)
  const executores = executoresPermitidos(d, e)
  const aprov = resolverAprovador(d, e)
  const pendentes = requisitosPendentes(d, e)
  const liberada = e.status !== 'nao_iniciada'
  const selos = [...new Set(defs.flatMap((x) => x.selos.map((s) => SELO_TEXTO[s])))]
  const alterar = (k: string, v: string) => setValores((x) => ({ ...x, [k]: v }))
  const totalCampos = camposDoRegistro(e).length
  const vaziosAgora = camposVazios(d, e, valores)
  const vaziosEnviados = camposVazios(d, e)

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Link to={`/demandas/${d.id}`} className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"><ArrowLeft className="h-4 w-4" /> {d.id} — {d.titulo}</Link>
        <a href={`${import.meta.env.BASE_URL}demandas/${d.id}/etapas/${e.id}/imprimir`} target="_blank" rel="noreferrer" className="btn-secundario"><Printer className="h-4 w-4" /> Imprimir / gerar PDF</a>
      </div>

      {/* Avisos de estado */}
      <div className="space-y-2">
        {e.status === 'devolvida' && e.motivoDevolucao && (
          <Faixa cor="vermelho" icone={<Undo2 className="h-4 w-4" />}>
            <strong>Devolvida por {nomePessoa(e.decisao?.por)} em {dataHora(e.decisao?.em)}.</strong> Motivo: {e.motivoDevolucao}
          </Faixa>
        )}
        {pendentes.length > 0 && (
          <Faixa cor="vermelho" icone={<Lock className="h-4 w-4" />}>
            <strong>Etapa bloqueada.</strong> Só é liberada depois da aprovação de {pendentes.map((c) => `PDSS-${c}`).join(', ')} (autorização de publicação).
          </Faixa>
        )}
        {!liberada && pendentes.length === 0 && <Faixa cor="cinza" icone={<Lock className="h-4 w-4" />}>Etapa ainda não liberada: aguarda a conclusão das etapas anteriores da trilha.</Faixa>}
        {aprov.substituicao && liberada && (
          <Faixa cor="ambar" icone={<Users className="h-4 w-4" />}>
            <strong>Segregação de funções:</strong> {aprov.substituicao.motivo} A aprovação passou de {nomePessoa(aprov.substituicao.original)} para <strong>{nomePessoa(aprov.aprovador)}</strong>.
          </Faixa>
        )}
        {ehConsolidada(e) && (
          <Faixa cor="azul" icone={<CheckCircle2 className="h-4 w-4" />}>
            <strong>Registro consolidado</strong> (risco baixo): requisitos, plano, revisão e testes num único formulário, preservando requisitos, teste, revisão, autorização e versão.
          </Faixa>
        )}
        {d.cancelamento && (
          <Faixa cor="cinza" icone={<Ban className="h-4 w-4" />}>
            <strong>Demanda cancelada</strong> por {nomePessoa(d.cancelamento.por)} em {dataHora(d.cancelamento.em)}. Justificativa: {d.cancelamento.justificativa} Nenhuma etapa pode ser preenchida ou decidida.
          </Faixa>
        )}
        {e.regularizacao && e.prazo && !etapaFinalizada(e) && (() => {
          const sp = situacaoPrazo(e.prazo)
          return (
            <Faixa cor={sp.estado === 'vencido' ? 'vermelho' : 'laranja'} icone={<AlertTriangle className="h-4 w-4" />}>
              <strong>Regularização retroativa de emergência</strong> — prazo até {data(e.prazo)}. <strong>{sp.texto}.</strong> <Selo>Proposta: 5 dias úteis</Selo>
            </Faixa>
          )
        })()}
      </div>

      {/* Documento */}
      <article className="cartao mt-4 overflow-hidden">
        <div className="faixa-comurg" />
        <header className="border-b border-slate-200 px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-verde-escuro">COMURG / Engenharia de Software / Proposta · {nomeFase(regra.fase)}</div>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">PDSS-{codigoEtapa(e)} | {nomeEtapa(e)}</h1>
              {ehConsolidada(e) && <div className="mt-0.5 text-sm text-slate-600">{defs.map((x) => `PDSS-${x.codigo} ${x.nome}`).join(' · ')}</div>}
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <StatusEtapaBadge status={status} />
              <div className="flex flex-wrap justify-end gap-1">{selos.map((s) => <Selo key={s}>{s}</Selo>)}</div>
            </div>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3 rounded-md bg-slate-50 p-3 text-sm sm:grid-cols-4">
            <Cab rotulo="Demanda / sistema">{d.id} · {d.sistema}</Cab>
            <Cab rotulo="Versão do registro">{e.versao ? `v${e.versao}` : 'Rascunho'}</Cab>
            <Cab rotulo="Data">{dataHora(e.atualizadaEm ?? e.iniciadaEm)}</Cab>
            <Cab rotulo="Responsável pelo registro"><Pessoa id={liberada ? e.executor ?? e.responsavel : undefined} vazio="a liberar" /></Cab>
          </dl>

          <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-md border border-slate-200 p-3">
              <div className="titulo-secao">Execução</div>
              <div className="mt-1 text-slate-800">{regra.executaTexto}</div>
              <div className="mt-2 flex flex-wrap gap-2 text-xs">{executores.map((p) => <span key={p} className={p === e.responsavel ? 'font-bold' : ''}><Pessoa id={p} /></span>)}</div>
              {regra.codigo === '07' && !ehConsolidada(e) && <div className="mt-1 text-xs text-slate-500">Revisor independente: quem executou a PDSS-06 não pode revisar.</div>}
            </div>
            <div className="rounded-md border border-slate-200 p-3">
              <div className="titulo-secao">Aprovação</div>
              <div className="mt-1 text-slate-800">{regra.aprovaTexto}</div>
              {regra.notaMvp && <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-amber-800"><Selo>Regra do MVP</Selo> {regra.notaMvp}</div>}
              <div className="mt-2 text-xs"><Pessoa id={aprov.aprovador} /> {liberada ? '' : <span className="text-slate-500">(previsto)</span>}</div>
            </div>
          </div>
          {(() => {
            // Papéis da Matriz RACI em vigor para esta etapa (editável na tela Matriz RACI).
            const r = raciDe(regra.codigo)
            const alterada = !!raciAlteradaDe(regra.codigo)
            return (
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-700">
                <span className="font-bold uppercase tracking-wide text-slate-500">Matriz RACI</span>
                {alterada && <Selo titulo="A gestão alterou a RACI desta etapa">Alterada pela gestão</Selo>}
                {(['R', 'A', 'C', 'I'] as const).map((l) => (
                  <span key={l} className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold">{{ R: 'Responsáveis', A: 'Aprovadores', C: 'Consultados', I: 'Informados' }[l]}:</span>
                    {(r[l] ?? []).length ? (r[l] ?? []).map((p) => <Pessoa key={p} id={p} />) : <span className="text-slate-400">—</span>}
                  </span>
                ))}
              </div>
            )
          })()}

          <div className="mt-3 rounded-md border-l-4 border-verde bg-verde-10 px-4 py-3">
            <div className="text-xs font-bold uppercase tracking-wide text-verde-escuro">Critério de conclusão</div>
            <div className="mt-0.5 font-semibold text-slate-900">{defs.map((x) => x.criterio).join(' · ')}</div>
          </div>
        </header>

        <div className="space-y-6 px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> <span><strong>Atenção:</strong> {AVISO_SEGREDOS}</span>
          </div>

          <h2 className="titulo-secao">Registro e evidências</h2>
          {defs.map((def) => (
            <Secao key={def.codigo} def={def} mostrarTitulo={ehConsolidada(e)} d={d} e={e} valores={valores} editavel={editavel} alterar={alterar} />
          ))}

          <div>
            <h3 className="titulo-secao mb-2">Justificativa / evidências vinculadas</h3>
            <Anexos d={d} etapaId={e.id} podeAnexar={editavel || decide} />
          </div>

          {editavel && (
            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
              <button className="btn-secundario" onClick={() => st.salvarRascunho(d.id, e.id, valores)}>Salvar rascunho</button>
              <button
                className="btn-primario"
                disabled={vaziosAgora.length === totalCampos}
                title={vaziosAgora.length === totalCampos ? 'Preencha ao menos um campo do registro' : undefined}
                onClick={() => (vaziosAgora.length ? setConfirmarEnvio(true) : st.enviar(d.id, e.id, valores))}
              >
                <Send className="h-4 w-4" /> Enviar para aprovação
              </button>
            </div>
          )}
          {!editavel && liberada && (e.status === 'em_preenchimento' || e.status === 'devolvida') && executores.includes(usuario) && e.responsavel !== usuario && pendentes.length === 0 && (
            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4 text-sm text-slate-600">
              Responsável atual: {nomePessoa(e.responsavel)}.
              <button className="btn-secundario" onClick={() => st.assumir(d.id, e.id)}><UserCheck className="h-4 w-4" /> Assumir etapa</button>
            </div>
          )}
        </div>

        {/* Área de decisão */}
        <section className="border-t-2 border-slate-200 bg-slate-50 px-4 py-4 sm:px-6 sm:py-5">
          <h2 className="titulo-secao">Decisão</h2>
          {e.decisao && e.status !== 'devolvida' ? (
            <div className="mt-2 grid gap-3 text-sm sm:grid-cols-3">
              <Cab rotulo="Resultado">
                <span className={`font-bold ${e.decisao.tipo === 'aprovado' ? 'text-verde-escuro' : e.decisao.tipo === 'devolvido' ? 'text-red-700' : 'text-slate-600'}`}>
                  {e.decisao.tipo === 'aprovado' ? 'Aprovado' : e.decisao.tipo === 'devolvido' ? 'Devolvido' : 'Não aplicável'}
                </span>
              </Cab>
              <Cab rotulo="Aprovador"><Pessoa id={e.decisao.por} /></Cab>
              <Cab rotulo="Data">{dataHora(e.decisao.em)}</Cab>
              {e.decisao.comentario && <div className="sm:col-span-3"><Cab rotulo={e.decisao.tipo === 'nao_aplicavel' ? 'Justificativa' : 'Comentário'}>{e.decisao.comentario}</Cab></div>}
            </div>
          ) : (
            <>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <Opcao rotulo="Aprovado" ativo={decide} icone={<CheckCircle2 className="h-4 w-4" />} cor="verde"
                  onClick={() => st.aprovar(d.id, e.id, comentario || undefined)} />
                <Opcao rotulo="Devolvido" ativo={decide} icone={<Undo2 className="h-4 w-4" />} cor="vermelho" onClick={() => { setTexto(''); setModal('devolver') }} />
                <Opcao rotulo="Não aplicável" ativo={podeNA && naPermitido} icone={<Ban className="h-4 w-4" />} cor="cinza" onClick={() => { setTexto(''); setModal('na') }}
                  titulo={!naPermitido ? 'Etapa obrigatória — não pode ser dispensada' : undefined} />
              </div>
              {!naPermitido && <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-red-700"><Lock className="h-3.5 w-3.5" /> “Não aplicável” indisponível: etapa obrigatória — não pode ser dispensada. <Selo>Proposta de ajuste à minuta</Selo></p>}
              {decide && vaziosEnviados.length > 0 && (
                <div className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  <AlertTriangle className="mr-1 inline h-4 w-4" /> O registro foi enviado com {vaziosEnviados.length} de {totalCampos} campo(s) vazio(s): {vaziosEnviados.map((c) => c.rotulo).join('; ')}.
                </div>
              )}
              {decide && (
                <label className="mt-3 block text-sm">
                  <span className="text-slate-600">Comentário da aprovação (opcional)</span>
                  <textarea className="campo mt-1" rows={2} value={comentario} onChange={(ev) => setComentario(ev.target.value)} />
                </label>
              )}
              <p className="mt-3 text-xs text-slate-500">
                {decide
                  ? 'Você é o aprovador desta etapa.'
                  : e.status === 'aguardando_aprovacao'
                    ? `Aguardando decisão de ${nomePessoa(aprov.aprovador)}. Visualizando como ${nomePessoa(usuario)}.`
                    : liberada
                      ? `A decisão fica disponível para ${nomePessoa(aprov.aprovador)} depois que o executor enviar o registro.${podeNA && naPermitido ? ' Como aprovador, você já pode dispensá-la com justificativa.' : ''}`
                      : 'Etapa ainda não liberada.'}
              </p>
            </>
          )}
        </section>
      </article>

      <Modal
        titulo="Enviar com campos vazios?"
        aberto={confirmarEnvio}
        onFechar={() => setConfirmarEnvio(false)}
        rodape={
          <>
            <button className="btn-secundario" onClick={() => setConfirmarEnvio(false)}>Voltar e preencher</button>
            <button className="btn-primario" onClick={() => { if (st.enviar(d.id, e.id, valores)) setConfirmarEnvio(false) }}>Enviar assim mesmo</button>
          </>
        }
      >
        <p className="text-sm text-slate-700">{vaziosAgora.length} de {totalCampos} campo(s) do registro estão vazios:</p>
        <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-slate-800">
          {vaziosAgora.map((c) => <li key={c.id}>{c.rotulo}</li>)}
        </ul>
        <p className="mt-3 text-xs text-slate-500">O aprovador verá quais campos ficaram vazios. Se um campo não se aplica, escreva o motivo nele em vez de deixá-lo em branco.</p>
      </Modal>

      <Modal
        titulo={modal === 'devolver' ? 'Devolver etapa' : 'Marcar como não aplicável'}
        aberto={modal !== null}
        onFechar={() => setModal(null)}
        rodape={
          <>
            <button className="btn-secundario" onClick={() => setModal(null)}>Cancelar</button>
            <button
              className={modal === 'devolver' ? 'btn-perigo' : 'btn-primario'}
              disabled={!texto.trim()}
              onClick={() => {
                const ok = modal === 'devolver' ? st.devolver(d.id, e.id, texto) : st.naoAplicavel(d.id, e.id, texto)
                if (ok) setModal(null)
              }}
            >
              Confirmar
            </button>
          </>
        }
      >
        <label className="block text-sm">
          <span className="font-semibold text-slate-700">{modal === 'devolver' ? 'Motivo da devolução (obrigatório)' : 'Justificativa (obrigatória)'}</span>
          <textarea autoFocus className="campo mt-1" rows={4} value={texto} onChange={(ev) => setTexto(ev.target.value)} />
        </label>
        <p className="mt-2 text-xs text-slate-500">{modal === 'devolver' ? 'A etapa volta para preenchimento com este motivo visível no topo.' : 'A etapa é dispensada e a próxima etapa da trilha é liberada.'}</p>
      </Modal>
    </div>
  )
}

function Secao({ def, mostrarTitulo, d, e, valores, editavel, alterar }: {
  def: EtapaDef; mostrarTitulo: boolean; d: Demanda; e: EtapaInstancia; valores: Record<string, string>; editavel: boolean; alterar: (k: string, v: string) => void
}) {
  return (
    <div>
      {mostrarTitulo && <h3 className="mb-3 border-b border-slate-200 pb-1 text-sm font-extrabold text-verde-escuro">PDSS-{def.codigo} · {def.nome}</h3>}
      <div className="grid gap-4 md:grid-cols-2">
        {def.campos.map((c) => (
          <div key={c.id} className={c.tipo === 'tabela' || c.tipo === 'simnao' ? 'md:col-span-2' : ''}>
            <label className="mb-1 block text-sm font-semibold text-slate-800" htmlFor={c.id}>{c.rotulo}{c.doSistema && <span className="ml-2 align-middle"><Selo titulo="Não consta no modelo do documento; usado pelo sistema">Campo do sistema</Selo></span>}</label>
            {c.tipo === 'tabela' ? (
              <Rastreabilidade d={d} editavel={editavel} />
            ) : c.tipo === 'simnao' ? (
              <div className="flex gap-4 text-sm">
                {['sim', 'nao'].map((v) => (
                  <label key={v} className="flex items-center gap-1.5">
                    <input type="radio" className="accent-verde" name={c.id} disabled={!editavel} checked={(valores[c.id] ?? 'nao') === v} onChange={() => alterar(c.id, v)} />
                    {v === 'sim' ? 'Sim' : 'Não'}
                  </label>
                ))}
              </div>
            ) : editavel ? (
              <textarea id={c.id} className="campo" rows={3} value={valores[c.id] ?? ''} onChange={(ev) => alterar(c.id, ev.target.value)} />
            ) : (
              <div className="min-h-[2.5rem] whitespace-pre-wrap rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800">
                {e.valores[c.id] || <span className="text-slate-400">Não preenchido</span>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function Faixa({ cor, icone, children }: { cor: 'vermelho' | 'ambar' | 'azul' | 'cinza' | 'laranja'; icone: ReactNode; children: ReactNode }) {
  const c = {
    vermelho: 'border-red-300 bg-red-50 text-red-900',
    ambar: 'border-amber-300 bg-amber-50 text-amber-900',
    azul: 'border-azul/30 bg-azul/5 text-azul',
    cinza: 'border-slate-300 bg-slate-50 text-slate-700',
    laranja: 'border-laranja bg-orange-50 text-orange-900',
  }[cor]
  return <div className={`flex flex-wrap items-start gap-2 rounded-md border px-3 py-2 text-sm ${c}`}><span className="mt-0.5">{icone}</span><div className="flex-1">{children}</div></div>
}

function Cab({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{rotulo}</dt>
      <dd className="mt-0.5 text-slate-800">{children}</dd>
    </div>
  )
}

function Opcao({ rotulo, ativo, icone, cor, onClick, titulo }: { rotulo: string; ativo: boolean; icone: ReactNode; cor: 'verde' | 'vermelho' | 'cinza'; onClick: () => void; titulo?: string }) {
  const c = { verde: 'bg-verde text-white hover:bg-verde-escuro', vermelho: 'bg-red-700 text-white hover:bg-red-800', cinza: 'border border-dashed border-slate-400 bg-white text-slate-700 hover:bg-slate-100' }[cor]
  return (
    <button className={`btn py-2.5 ${c}`} disabled={!ativo} onClick={onClick} title={titulo}>
      {icone} {rotulo}
    </button>
  )
}
