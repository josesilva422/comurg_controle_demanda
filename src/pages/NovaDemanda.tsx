import { AlertTriangle, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Plus, RotateCcw, Trash2, X } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { AVISO_SEGREDOS, ETAPAS, ETAPAS_CONSOLIDADAS, RISCOS, SELO_TEXTO, TIPOS_DEMANDA, etapaDef, nomeFase, nomePessoa, tipoDemanda } from '../config/pdss'
import { CabecalhoPagina, Pessoa, Selo, TrilhaCodigos } from '../components/comuns'
import FluxoModal, { type EdicaoFluxo } from '../components/FluxoModal'
import CadastroDemandaModal, { type CadastroEscolhido } from '../components/CadastroDemandaModal'
import type { Demanda, ModeloDemanda, NovaDemandaInput, TipoPersonalizado } from '../data/types'
import { codigoEtapa, criarDemanda, nomeEtapa, nomeTipoDemanda, podeCriarModelo, regraDef, resolverAprovador, trilhaIgual, validarTrilha } from '../lib/fluxo'
import { useStore } from '../store/useStore'

const PASSOS = ['Dados básicos', 'Tipo de demanda', 'Risco', 'Prévia da trilha', 'Confirmar']

export default function NovaDemanda() {
  const usuario = useStore((s) => s.usuarioAtual)
  const criar = useStore((s) => s.criar)
  const navegar = useNavigate()
  const [passo, setPasso] = useState(0)
  const [f, setF] = useState<NovaDemandaInput>({
    titulo: '', sistema: '', areaSolicitante: '', solicitanteNome: '',
    descricao: '', natureza: 'negocio', tipo: 'sistema_novo', risco: 'medio', consolidado: false, dadosPessoais: false,
  })
  const set = <K extends keyof NovaDemandaInput>(k: K, v: NovaDemandaInput[K]) => setF((x) => ({ ...x, [k]: v }))

  // Trilha editável: null = trilha padrão do tipo.
  const [trilhaEditada, setTrilhaEditada] = useState<string[] | null>(null)
  const padrao = tipoDemanda(f.tipo).trilha
  const trilha = trilhaEditada ?? padrao
  const personalizada = !trilhaIgual(trilha, padrao)
  const validacao = validarTrilha(f.tipo, trilha)
  // Tipo personalizado: de um modelo recorrente salvo ou montado agora (pontual).
  const [tipoPers, setTipoPers] = useState<TipoPersonalizado | null>(null)
  const modelos = useStore((s) => s.modelos) ?? []
  const excluirModelo = useStore((s) => s.excluirModelo)
  const [fluxoAberto, setFluxoAberto] = useState<{ titulo: string; descricao?: string; trilha: string[]; regularizacao?: string[]; modelo?: ModeloDemanda; edicao?: EdicaoFluxo } | null>(null)
  // Cadastro completo em janela: 'novo' (tipo próprio) ou um modelo recorrente salvo.
  const [cadastro, setCadastro] = useState<null | { modelo?: ModeloDemanda }>(null)
  const escolherTipo = (t: NovaDemandaInput['tipo']) => { set('tipo', t); setTrilhaEditada(null); setTipoPers(null) }
  const usarTipo = (base: NovaDemandaInput['tipo'], trilhaTipo: string[], tipo: TipoPersonalizado) => {
    set('tipo', base)
    setTrilhaEditada(trilhaTipo)
    setTipoPers(tipo)
  }
  const aplicarCadastro = (c: CadastroEscolhido) => {
    setF((x) => ({ ...x, ...c.dados }))
    usarTipo(c.base, c.trilha, c.tipo)
    setCadastro(null)
    setPasso(3) // vai direto para a prévia da trilha
  }

  const entrada: NovaDemandaInput = { ...f, consolidado: f.consolidado && f.risco === 'baixo', trilhaPersonalizada: personalizada ? trilha : undefined, tipoPersonalizado: tipoPers ?? undefined }
  const previa = useMemo(
    () => (trilha.length ? criarDemanda(entrada, 'PRÉVIA', usuario, new Date().toISOString()) : null),
    [JSON.stringify(entrada), usuario],
  )

  const valido = [
    f.titulo.trim() && f.sistema.trim() && f.areaSolicitante.trim() && f.descricao.trim(),
    true,
    true,
    validacao.erros.length === 0,
    validacao.erros.length === 0,
  ][passo]

  const confirmar = () => {
    const d = criar({ ...entrada, solicitanteNome: f.solicitanteNome || `Solicitante — ${f.areaSolicitante}` })
    navegar(`/demandas/${d.id}/etapas/${d.etapas.find((e) => e.status !== 'nao_iniciada')!.id}`)
  }

  return (
    <div className="mx-auto max-w-4xl">
      <CabecalhoPagina titulo="Nova demanda" subtitulo={`Registrando como ${nomePessoa(usuario)}. O tipo define as etapas que a demanda vai percorrer.`} />

      <ol className="mb-6 flex flex-wrap gap-2">
        {PASSOS.map((p, i) => (
          <li key={p} className={`flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${i === passo ? 'bg-verde text-white' : i < passo ? 'bg-verde-10 text-verde-escuro' : 'bg-slate-100 text-slate-500'}`}>
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/30">{i < passo ? <Check className="h-3 w-3" /> : i + 1}</span>
            {p}
          </li>
        ))}
      </ol>

      <div className="cartao p-4 sm:p-6">
        {passo === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Título da demanda *" className="sm:col-span-2"><input className="campo" value={f.titulo} onChange={(e) => set('titulo', e.target.value)} placeholder="Ex.: Incluir filtro por período no relatório de ordens de serviço" />
              <span className="mt-1 block text-xs text-slate-500">Outros exemplos: melhoria na página de serviços do site; alteração no formulário de cadastro de veículos; incluir função de exportar para Excel; corrigir erro no login do portal.</span>
            </Campo>
            <Campo rotulo="Sistema *"><input className="campo" value={f.sistema} onChange={(e) => set('sistema', e.target.value)} placeholder="Ex.: Portal de Serviços" /></Campo>
            <Campo rotulo="Área solicitante *"><input className="campo" value={f.areaSolicitante} onChange={(e) => set('areaSolicitante', e.target.value)} placeholder="Ex.: Assessoria de Comunicação" /></Campo>
            <Campo rotulo="Solicitante (opcional)"><input className="campo" value={f.solicitanteNome} onChange={(e) => set('solicitanteNome', e.target.value)} placeholder="Ex.: Gerência de Manutenção Urbana" /></Campo>
            <Campo rotulo="Natureza (define o aprovador das etapas 01 e 02)">
              <select className="campo" value={f.natureza} onChange={(e) => set('natureza', e.target.value as NovaDemandaInput['natureza'])}>
                <option value="negocio">Área de negócio — aprova Regilson</option>
                <option value="tecnica">Técnica / executiva (GTE) — aprova Rafael</option>
              </select>
            </Campo>
            <Campo rotulo="Problema atual *" className="sm:col-span-2"><textarea className="campo" rows={3} value={f.descricao} onChange={(e) => set('descricao', e.target.value)} placeholder="Ex.: Hoje o relatório não permite filtrar por período e a equipe exporta tudo para planilha. Queremos incluir o filtro e a opção de exportar o resultado." /></Campo>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" className="accent-verde" checked={f.dadosPessoais} onChange={(e) => set('dadosPessoais', e.target.checked)} />
              Envolve dados pessoais
            </label>
            <p className="text-xs text-amber-800 sm:col-span-2">{AVISO_SEGREDOS}</p>
          </div>
        )}

        {passo === 1 && (
          <div>
            <p className="mb-3 text-sm text-slate-600">
              Os números de cada tipo são o <strong>fluxo</strong>: as etapas do PDSS (documentos) por onde a demanda passa, na ordem. Use <strong>Ver fluxo</strong> para ver o nome de cada etapa, quem executa e quem aprova — e, se precisar, retirar etapas só desta demanda.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {TIPOS_DEMANDA.map((t) => {
                const ativo = f.tipo === t.id && !tipoPers
                const ajustado = ativo && personalizada
                const retiradas = t.trilha.filter((c) => !trilha.includes(c))
                return (
                  <Escolha
                    key={t.id}
                    ativo={ativo}
                    onClick={() => { if (!ativo) escolherTipo(t.id) }}
                    titulo={t.nome}
                    acao={
                      <BotaoVerFluxo
                        onClick={() => setFluxoAberto({
                          titulo: t.nome, descricao: t.descricao, trilha: t.trilha, regularizacao: t.regularizacao,
                          edicao: {
                            base: t.id,
                            trilhaAtual: ativo ? trilha : t.trilha,
                            onAplicar: (nova) => {
                              set('tipo', t.id)
                              setTipoPers(null)
                              setTrilhaEditada(trilhaIgual(nova, t.trilha) ? null : nova)
                              setFluxoAberto(null)
                            },
                          },
                        })}
                      />
                    }
                  >
                    <p>{t.descricao}</p>
                    <p className="mt-2 font-mono text-[11px] text-slate-500"><TrilhaCodigos trilha={ajustado ? trilha : t.trilha} regularizacao={t.regularizacao} /></p>
                    {ajustado && (
                      <p className="mt-1.5 rounded bg-amber-50 px-1.5 py-1 text-[11px] font-semibold text-amber-800">
                        Ajustado só para esta demanda{retiradas.length > 0 && <> — sem {retiradas.map((c) => `PDSS-${c}`).join(', ')}</>}
                      </p>
                    )}
                  </Escolha>
                )
              })}
              {modelos.map((m) => (
                <Escolha
                  key={m.id}
                  ativo={tipoPers?.modeloId === m.id}
                  onClick={() => setCadastro({ modelo: m })}
                  titulo={m.nome}
                  acao={<BotaoVerFluxo onClick={() => setFluxoAberto({ titulo: m.nome, descricao: m.descricao, trilha: m.trilha, regularizacao: tipoDemanda(m.base).regularizacao, modelo: m })} />}
                >
                  <p className="mb-1"><span className="rounded border border-azul/40 bg-azul/10 px-1.5 py-0.5 text-[11px] font-bold text-azul">Modelo recorrente</span> <span className="text-xs text-slate-500">abre o cadastro preenchido · sobre {tipoDemanda(m.base).nome} · por {nomePessoa(m.criadoPor)}</span></p>
                  <p>{m.descricao}</p>
                  <p className="mt-2 font-mono text-[11px] text-slate-500"><TrilhaCodigos trilha={m.trilha} regularizacao={tipoDemanda(m.base).regularizacao} /></p>
                </Escolha>
              ))}
              {tipoPers && !tipoPers.recorrente && (
                <Escolha
                  ativo
                  onClick={() => undefined}
                  titulo={tipoPers.nome}
                  acao={<BotaoVerFluxo onClick={() => setFluxoAberto({
                    titulo: tipoPers.nome, descricao: tipoPers.descricao, trilha, regularizacao: tipoDemanda(f.tipo).regularizacao,
                    edicao: { base: f.tipo, trilhaAtual: trilha, onAplicar: (nova) => { setTrilhaEditada(nova); setFluxoAberto(null) } },
                  })} />}
                >
                  <p className="mb-1"><span className="rounded border border-ouro bg-amber-50 px-1.5 py-0.5 text-[11px] font-bold text-amber-800">Pontual — só esta demanda</span> <span className="text-xs text-slate-500">sobre {tipoDemanda(f.tipo).nome}</span></p>
                  {tipoPers.descricao && <p>{tipoPers.descricao}</p>}
                  <p className="mt-2 font-mono text-[11px] text-slate-500"><TrilhaCodigos trilha={trilha} regularizacao={tipoDemanda(f.tipo).regularizacao} /></p>
                </Escolha>
              )}
              <button
                type="button"
                onClick={() => setCadastro({})}
                className="flex min-h-32 flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-slate-300 p-4 text-sm text-slate-600 transition hover:border-verde hover:bg-verde-10 hover:text-verde-escuro"
              >
                <Plus className="h-6 w-6" />
                <span className="font-bold">Criar demanda com tipo próprio</span>
                <span className="text-center text-xs">Abre o cadastro completo — dados, nome do tipo, fluxo e risco. Recorrente (salva como modelo) ou pontual (só esta solicitação).</span>
              </button>
            </div>
            {fluxoAberto && (
              <FluxoModal
                titulo={fluxoAberto.titulo}
                descricao={fluxoAberto.descricao}
                trilha={fluxoAberto.trilha}
                regularizacao={fluxoAberto.regularizacao}
                edicao={fluxoAberto.edicao}
                onFechar={() => setFluxoAberto(null)}
                rodape={fluxoAberto.modelo && podeCriarModelo(usuario) && (
                  <button
                    className="btn-secundario mr-auto text-red-700"
                    onClick={() => {
                      if (tipoPers?.modeloId === fluxoAberto.modelo!.id) escolherTipo(fluxoAberto.modelo!.base)
                      excluirModelo(fluxoAberto.modelo!.id)
                      setFluxoAberto(null)
                    }}
                  >
                    <Trash2 className="h-4 w-4" /> Excluir modelo
                  </button>
                )}
              />
            )}
            {cadastro && (
              <CadastroDemandaModal
                modelo={cadastro.modelo}
                inicial={{
                  titulo: f.titulo, sistema: f.sistema, areaSolicitante: f.areaSolicitante, solicitanteNome: f.solicitanteNome,
                  descricao: f.descricao, natureza: f.natureza, risco: f.risco, consolidado: f.consolidado, dadosPessoais: f.dadosPessoais,
                }}
                onFechar={() => setCadastro(null)}
                onUsar={aplicarCadastro}
              />
            )}
          </div>
        )}

        {passo === 2 && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {RISCOS.map((r) => (
                <Escolha key={r.id} ativo={f.risco === r.id} onClick={() => set('risco', r.id)} titulo={`Risco ${r.nome}`}>
                  {r.id === 'alto' ? 'Mudança de criticidade alta (PDSS-17) sobe para Rafael/Regilson.' : r.id === 'baixo' ? 'Permite o modo "Registro consolidado".' : 'Rito padrão.'}
                </Escolha>
              ))}
            </div>
            <label className={`flex items-start gap-2 rounded-md border p-3 text-sm ${f.risco === 'baixo' ? 'border-slate-300' : 'border-slate-200 opacity-50'}`}>
              <input type="checkbox" className="mt-0.5 accent-verde" disabled={f.risco !== 'baixo'} checked={f.consolidado && f.risco === 'baixo'} onChange={(e) => set('consolidado', e.target.checked)} />
              <span><strong>Registro consolidado</strong> — as etapas 03, 06, 07 e 08 aparecem agrupadas num único formulário, preservando requisitos, teste, revisão, autorização e versão. Disponível só para risco Baixo.</span>
            </label>
            <p className="flex items-center gap-2 text-xs text-slate-500"><Selo>Decisão pendente</Selo> Os critérios da classificação de risco ainda não estão definidos no PDSS.</p>
          </div>
        )}

        {passo === 3 && (
          <EditorTrilha
            tipoNome={nomeTipoDemanda({ tipo: f.tipo, tipoPersonalizado: tipoPers ?? undefined })}
            trilha={trilha}
            padrao={padrao}
            personalizada={personalizada}
            consolidado={entrada.consolidado}
            regularizacao={tipoDemanda(f.tipo).regularizacao ?? []}
            previa={previa}
            erros={validacao.erros}
            avisos={validacao.avisos}
            onChange={setTrilhaEditada}
          />
        )}

        {passo === 4 && previa && (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <Resumo rotulo="Título">{f.titulo}</Resumo>
            <Resumo rotulo="Sistema">{f.sistema}</Resumo>
            <Resumo rotulo="Área solicitante">{f.areaSolicitante}</Resumo>
            <Resumo rotulo="Natureza">{f.natureza === 'negocio' ? 'Área de negócio (Regilson)' : 'Técnica / executiva (Rafael)'}</Resumo>
            <Resumo rotulo="Tipo">{nomeTipoDemanda({ tipo: f.tipo, tipoPersonalizado: tipoPers ?? undefined })}{tipoPers && ` (${tipoPers.recorrente ? 'modelo recorrente' : 'pontual'}, sobre ${tipoDemanda(f.tipo).nome})`}</Resumo>
            <Resumo rotulo="Risco">{RISCOS.find((r) => r.id === f.risco)!.nome}{previa.consolidado && ' — registro consolidado'}</Resumo>
            <Resumo rotulo="Dados pessoais">{f.dadosPessoais ? 'Sim' : 'Não'}</Resumo>
            <Resumo rotulo="Primeira etapa">PDSS-{codigoEtapa(previa.etapas[0])} {nomeEtapa(previa.etapas[0])} — com {nomePessoa(previa.etapas[0].responsavel)}</Resumo>
            <Resumo rotulo="Etapas na trilha">{previa.etapas.length}{personalizada && ' — trilha personalizada'}</Resumo>
          </dl>
        )}

        <div className="mt-6 flex justify-between border-t border-slate-100 pt-4">
          <button className="btn-secundario" disabled={passo === 0} onClick={() => setPasso((p) => p - 1)}><ArrowLeft className="h-4 w-4" /> Voltar</button>
          {passo < PASSOS.length - 1 ? (
            <button className="btn-primario" disabled={!valido} onClick={() => setPasso((p) => p + 1)}>Continuar <ArrowRight className="h-4 w-4" /></button>
          ) : (
            <button className="btn-primario" onClick={confirmar}><Check className="h-4 w-4" /> Confirmar e abrir a primeira etapa</button>
          )}
        </div>
      </div>
    </div>
  )
}

function Campo({ rotulo, children, className = '' }: { rotulo: string; children: ReactNode; className?: string }) {
  return <label className={`block text-sm ${className}`}><span className="mb-1 block font-semibold text-slate-700">{rotulo}</span>{children}</label>
}

function Escolha({ ativo, onClick, titulo, children, acao }: { ativo: boolean; onClick: () => void; titulo: string; children: ReactNode; acao?: ReactNode }) {
  return (
    <div className="relative">
      <button type="button" onClick={onClick} className={`h-full w-full rounded-lg border-2 p-4 text-left text-sm text-slate-600 transition ${ativo ? 'border-verde bg-verde-10' : 'border-slate-200 hover:border-slate-300'}`}>
        <div className={`mb-1 flex items-center gap-2 font-bold text-slate-900 ${acao ? 'pr-20' : ''}`}>{ativo && <Check className="h-4 w-4 shrink-0 text-verde" />}{titulo}</div>
        {children}
      </button>
      {acao && <div className="absolute right-2 top-2">{acao}</div>}
    </div>
  )
}

function BotaoVerFluxo({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="rounded px-1.5 py-0.5 text-xs font-semibold text-verde-escuro underline decoration-dotted underline-offset-2 hover:bg-verde-10">
      Ver fluxo
    </button>
  )
}

function Resumo({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return <div className="rounded-md bg-slate-50 p-3"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{rotulo}</dt><dd className="mt-0.5 text-slate-900">{children}</dd></div>
}

function EditorTrilha({ tipoNome, trilha, padrao, personalizada, consolidado, regularizacao, previa, erros, avisos, onChange }: {
  tipoNome: string
  trilha: string[]
  padrao: string[]
  personalizada: boolean
  consolidado: boolean
  regularizacao: string[]
  previa: Demanda | null
  erros: string[]
  avisos: string[]
  onChange: (t: string[] | null) => void
}) {
  const [nova, setNova] = useState('')
  const disponiveis = ETAPAS.filter((e) => !trilha.includes(e.codigo))
  const mover = (i: number, d: -1 | 1) => {
    const t = [...trilha]
    ;[t[i], t[i + d]] = [t[i + d], t[i]]
    onChange(t)
  }
  const retirar = (i: number) => onChange(trilha.filter((_, k) => k !== i))
  const incluir = () => {
    if (!nova) return
    onChange([...trilha, nova])
    setNova('')
  }
  const instancia = (c: string) => previa?.etapas.find((e) => e.codigos.includes(c) && !e.regularizacao)

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">
          Trilha para <strong>{tipoNome}</strong>: {trilha.length} etapas{consolidado && ' (03, 06, 07 e 08 serão agrupadas no registro consolidado)'}.
          {personalizada && <span className="ml-2 rounded border border-ouro bg-amber-50 px-1.5 py-0.5 text-xs font-semibold text-amber-800">Trilha personalizada</span>}
        </p>
        {personalizada && (
          <button className="btn-secundario py-1.5 text-xs" onClick={() => onChange(null)}><RotateCcw className="h-3.5 w-3.5" /> Restaurar trilha padrão</button>
        )}
      </div>

      {/* Celular: cartões com os mesmos botões; a partir de sm: tabela. */}
      <ol className="space-y-2 sm:hidden">
        {trilha.map((c, i) => {
          const def = etapaDef(c)
          const inst = instancia(c)
          const r = inst && previa ? resolverAprovador(previa, inst) : undefined
          const incluida = !padrao.includes(c)
          return (
            <li key={c} className={`rounded-md border p-2.5 ${incluida ? 'border-verde bg-verde-10/60' : 'border-slate-200'}`}>
              <div className="flex items-start gap-2">
                <span className="mt-0.5 w-5 shrink-0 text-right text-xs text-slate-400">{i + 1}</span>
                <div className="min-w-0 flex-1 text-sm">
                  <span className="font-semibold text-verde-escuro">PDSS-{c}</span> {def.nome}
                  {incluida && <span className="ml-1 text-xs font-semibold text-verde-escuro">(incluída)</span>}
                  {consolidado && ETAPAS_CONSOLIDADAS.includes(c) && <span className="ml-1 text-xs font-semibold text-azul">(consolidado)</span>}
                  {!def.dispensavel && <span className="ml-1 rounded bg-red-50 px-1 text-[10px] font-bold text-red-800">Obrigatória</span>}
                  <div className="text-xs text-slate-500">{nomeFase(def.fase)}</div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-600">
                    {inst && <span>Executa: {nomePessoa(inst.responsavel)}</span>}
                    {r && <span>Aprova: {nomePessoa(r.aprovador)}</span>}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col">
                  <button className="rounded p-1 text-slate-500 disabled:opacity-30" disabled={i === 0} onClick={() => mover(i, -1)} aria-label={`Mover PDSS-${c} para cima`}><ArrowUp className="h-4 w-4" /></button>
                  <button className="rounded p-1 text-slate-500 disabled:opacity-30" disabled={i === trilha.length - 1} onClick={() => mover(i, 1)} aria-label={`Mover PDSS-${c} para baixo`}><ArrowDown className="h-4 w-4" /></button>
                  <button className="rounded p-1 text-slate-500 hover:text-red-700" onClick={() => retirar(i)} aria-label={`Retirar PDSS-${c}`}><X className="h-4 w-4" /></button>
                </div>
              </div>
            </li>
          )
        })}
        {regularizacao.map((c) => (
          <li key={`reg-${c}`} className="rounded-md border border-dashed border-laranja bg-orange-50/50 p-2.5 text-sm">
            <span className="font-semibold text-verde-escuro">PDSS-{c}</span> {etapaDef(c).nome} <span className="text-xs font-semibold text-orange-700">(regularização retroativa, fixa)</span>
          </li>
        ))}
      </ol>
      <div className="hidden overflow-x-auto rounded-md border border-slate-200 sm:block">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-3 py-2">#</th><th className="px-3 py-2">Etapa</th><th className="px-3 py-2">Fase</th><th className="px-3 py-2">Execução</th><th className="px-3 py-2">Aprovação</th><th className="px-3 py-2 text-right">Editar</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {trilha.map((c, i) => {
              const def = etapaDef(c)
              const inst = instancia(c)
              const r = inst && previa ? resolverAprovador(previa, inst) : undefined
              const selos = [...new Set(def.selos.map((x) => SELO_TEXTO[x]))]
              const incluida = !padrao.includes(c)
              return (
                <tr key={c} className={incluida ? 'bg-verde-10/60' : ''}>
                  <td className="px-3 py-2 text-slate-500">{i + 1}</td>
                  <td className="px-3 py-2">
                    <span className="font-semibold text-verde-escuro">PDSS-{c}</span> {def.nome}
                    {incluida && <span className="ml-1 text-xs font-semibold text-verde-escuro">(incluída)</span>}
                    {consolidado && ETAPAS_CONSOLIDADAS.includes(c) && <span className="ml-1 text-xs font-semibold text-azul">(registro consolidado)</span>}
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      {selos.map((x) => <Selo key={x}>{x}</Selo>)}
                      {!def.dispensavel && <span className="rounded bg-red-50 px-1.5 py-0.5 text-[11px] font-bold text-red-800">Obrigatória</span>}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-xs text-slate-600">{nomeFase(def.fase)}</td>
                  <td className="px-3 py-2 text-xs">
                    <div className="text-slate-700">{(inst ? regraDef(inst) : def).executaTexto}</div>
                    {inst && <div className="mt-0.5 text-slate-500">Padrão: {nomePessoa(inst.responsavel)}</div>}
                  </td>
                  <td className="px-3 py-2 text-xs">
                    <div className="text-slate-700">{(inst ? regraDef(inst) : def).aprovaTexto}</div>
                    {r && <div className="mt-0.5"><Pessoa id={r.aprovador} /></div>}
                  </td>
                  <td className="whitespace-nowrap px-2 py-2 text-right">
                    <button className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30" disabled={i === 0} onClick={() => mover(i, -1)} title="Mover para cima" aria-label={`Mover PDSS-${c} para cima`}><ArrowUp className="h-4 w-4" /></button>
                    <button className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30" disabled={i === trilha.length - 1} onClick={() => mover(i, 1)} title="Mover para baixo" aria-label={`Mover PDSS-${c} para baixo`}><ArrowDown className="h-4 w-4" /></button>
                    <button className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700" onClick={() => retirar(i)} title="Retirar da trilha" aria-label={`Retirar PDSS-${c}`}><X className="h-4 w-4" /></button>
                  </td>
                </tr>
              )
            })}
            {regularizacao.map((c) => (
              <tr key={`reg-${c}`} className="bg-orange-50/50">
                <td className="px-3 py-2 text-slate-400">—</td>
                <td className="px-3 py-2"><span className="font-semibold text-verde-escuro">PDSS-{c}</span> {etapaDef(c).nome} <span className="ml-1 text-xs font-semibold text-orange-700">(regularização retroativa)</span></td>
                <td className="px-3 py-2 text-xs text-slate-600">{nomeFase(etapaDef(c).fase)}</td>
                <td className="px-3 py-2 text-xs text-slate-700">{etapaDef(c).executaTexto}</td>
                <td className="px-3 py-2 text-xs text-slate-700">{etapaDef(c).aprovaTexto}</td>
                <td className="px-3 py-2 text-right text-xs text-slate-400">fixa</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select className="campo w-auto min-w-72" value={nova} onChange={(e) => setNova(e.target.value)} aria-label="Etapa para incluir">
          <option value="">Incluir etapa…</option>
          {disponiveis.map((e) => <option key={e.codigo} value={e.codigo}>PDSS-{e.codigo} · {e.nome}</option>)}
        </select>
        <button className="btn-secundario" disabled={!nova} onClick={incluir}><Plus className="h-4 w-4" /> Incluir no fim</button>
        <span className="text-xs text-slate-500">Use as setas para mudar a ordem.</span>
      </div>

      {erros.length > 0 && (
        <div className="mt-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">
          {erros.map((x) => <div key={x} className="flex items-start gap-1.5"><X className="mt-0.5 h-4 w-4 shrink-0" />{x}</div>)}
        </div>
      )}
      {avisos.length > 0 && (
        <div className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {avisos.map((x) => <div key={x} className="flex items-start gap-1.5"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{x}</div>)}
        </div>
      )}
      <p className="mt-2 text-xs text-slate-500">
        A alteração da trilha fica registrada na auditoria da demanda. O aprovador final é recalculado quando cada etapa é enviada (regra de segregação: ninguém aprova o próprio registro).
      </p>
    </div>
  )
}
