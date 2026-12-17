import { AlertTriangle, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Plus, RotateCcw, X } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { AVISO_SEGREDOS, ETAPAS, ETAPAS_CONSOLIDADAS, RISCOS, SELO_TEXTO, TIPOS_DEMANDA, etapaDef, nomeFase, nomePessoa, tipoDemanda } from '../config/pdss'
import { CabecalhoPagina, Pessoa, Selo, TrilhaCodigos } from '../components/comuns'
import type { Demanda, NovaDemandaInput } from '../data/types'
import { codigoEtapa, criarDemanda, nomeEtapa, regraDef, resolverAprovador, trilhaIgual, validarTrilha } from '../lib/fluxo'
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
  const escolherTipo = (t: NovaDemandaInput['tipo']) => { set('tipo', t); setTrilhaEditada(null) }

  const entrada: NovaDemandaInput = { ...f, consolidado: f.consolidado && f.risco === 'baixo', trilhaPersonalizada: personalizada ? trilha : undefined }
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

      <div className="cartao p-6">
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
          <div className="grid gap-3 sm:grid-cols-2">
            {TIPOS_DEMANDA.map((t) => (
              <Escolha key={t.id} ativo={f.tipo === t.id} onClick={() => escolherTipo(t.id)} titulo={t.nome}>
                <p>{t.descricao}</p>
                <p className="mt-2 font-mono text-[11px] text-slate-500"><TrilhaCodigos trilha={t.trilha} regularizacao={t.regularizacao} /></p>
              </Escolha>
            ))}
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
            tipoNome={tipoDemanda(f.tipo).nome}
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
            <Resumo rotulo="Tipo">{tipoDemanda(f.tipo).nome}</Resumo>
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

function Escolha({ ativo, onClick, titulo, children }: { ativo: boolean; onClick: () => void; titulo: string; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={`rounded-lg border-2 p-4 text-left text-sm text-slate-600 transition ${ativo ? 'border-verde bg-verde-10' : 'border-slate-200 hover:border-slate-300'}`}>
      <div className="mb-1 flex items-center justify-between font-bold text-slate-900">{titulo}{ativo && <Check className="h-4 w-4 text-verde" />}</div>
      {children}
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

      <div className="overflow-x-auto rounded-md border border-slate-200">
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
