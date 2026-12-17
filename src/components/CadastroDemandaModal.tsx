import { AlertTriangle, ArrowDown, ArrowUp, Plus, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { AVISO_SEGREDOS, ETAPAS, PODEM_CRIAR_MODELO, RISCOS, TIPOS_DEMANDA, etapaDef, nomePessoa, tipoDemanda, type Natureza, type Risco, type TipoDemandaId } from '../config/pdss'
import type { DadosModelo, ModeloDemanda, TipoPersonalizado } from '../data/types'
import { podeCriarModelo, validarTrilha } from '../lib/fluxo'
import { useStore } from '../store/useStore'
import { Modal, Selo } from './comuns'

export interface CadastroEscolhido {
  dados: DadosModelo
  base: TipoDemandaId
  trilha: string[]
  tipo: TipoPersonalizado
}

/**
 * Cadastro completo de uma demanda com tipo próprio: dados da demanda, nome do tipo,
 * fluxo e risco. Recorrente salva tudo como modelo (a demanda que se repete);
 * pontual vale só para esta demanda.
 */
export default function CadastroDemandaModal({ inicial, modelo, onFechar, onUsar }: {
  /** Dados já digitados no passo "Dados básicos" (usados quando não há modelo). */
  inicial: DadosModelo
  /** Modelo recorrente escolhido: preenche tudo com os dados salvos. */
  modelo?: ModeloDemanda
  onFechar: () => void
  onUsar: (c: CadastroEscolhido) => void
}) {
  const usuario = useStore((s) => s.usuarioAtual)
  const salvarModelo = useStore((s) => s.salvarModelo)
  const podeSalvar = podeCriarModelo(usuario)

  const [dados, setDados] = useState<DadosModelo>(modelo?.dados ?? inicial)
  const [nomeTipo, setNomeTipo] = useState(modelo?.nome ?? '')
  const [descTipo, setDescTipo] = useState(modelo?.descricao ?? '')
  const [base, setBase] = useState<TipoDemandaId>(modelo?.base ?? 'evolucao')
  const [trilha, setTrilha] = useState<string[]>(modelo?.trilha ?? tipoDemanda('evolucao').trilha)
  const [uso, setUso] = useState<'pontual' | 'recorrente'>(modelo ? 'recorrente' : 'pontual')
  const [nova, setNova] = useState('')

  const set = <K extends keyof DadosModelo>(k: K, v: DadosModelo[K]) => setDados((x) => ({ ...x, [k]: v }))
  const validacao = validarTrilha(base, trilha)
  const regularizacao = tipoDemanda(base).regularizacao ?? []
  const dadosOk = dados.titulo.trim() && dados.sistema.trim() && dados.areaSolicitante.trim() && dados.descricao.trim()
  const valido = dadosOk && nomeTipo.trim() && validacao.erros.length === 0
  // Usar um modelo já salvo não cria outro; "recorrente" só salva quando é um tipo novo.
  const salvaNovo = uso === 'recorrente' && !modelo

  const trocarBase = (b: TipoDemandaId) => { setBase(b); setTrilha(tipoDemanda(b).trilha) }
  const mover = (i: number, d: -1 | 1) => { const t = [...trilha]; [t[i], t[i + d]] = [t[i + d], t[i]]; setTrilha(t) }

  const usar = () => {
    const limpos = { ...dados, consolidado: dados.consolidado && dados.risco === 'baixo' }
    if (salvaNovo) {
      const m = salvarModelo({ nome: nomeTipo, descricao: descTipo, base, trilha, dados: limpos })
      if (!m) return
      onUsar({ dados: limpos, base, trilha, tipo: { nome: m.nome, descricao: m.descricao, recorrente: true, modeloId: m.id } })
    } else {
      onUsar({ dados: limpos, base, trilha, tipo: { nome: nomeTipo.trim(), descricao: descTipo.trim(), recorrente: uso === 'recorrente', modeloId: modelo?.id } })
    }
  }

  return (
    <Modal
      largo
      aberto
      titulo={modelo ? `Demanda recorrente — ${modelo.nome}` : 'Nova demanda com tipo próprio'}
      onFechar={onFechar}
      rodape={
        <>
          <button className="btn-secundario" onClick={onFechar}>Cancelar</button>
          <button className="btn-primario" disabled={!valido} onClick={usar}>{salvaNovo ? 'Salvar modelo e continuar' : 'Continuar com esta demanda'}</button>
        </>
      }
    >
      {modelo && (
        <p className="mb-3 rounded-md border border-azul/30 bg-azul/5 px-3 py-2 text-sm text-azul">
          Preenchido com o modelo salvo por {nomePessoa(modelo.criadoPor)}. Ajuste o que for diferente nesta solicitação; o modelo não é alterado.
        </p>
      )}

      <Secao numero={1} titulo="Dados da demanda">
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="Título da demanda *" className="sm:col-span-2"><input className="campo" value={dados.titulo} onChange={(e) => set('titulo', e.target.value)} placeholder="Ex.: Incluir função de exportar para Excel no relatório" /></Campo>
          <Campo rotulo="Sistema *"><input className="campo" value={dados.sistema} onChange={(e) => set('sistema', e.target.value)} placeholder="Ex.: Portal de Serviços" /></Campo>
          <Campo rotulo="Área solicitante *"><input className="campo" value={dados.areaSolicitante} onChange={(e) => set('areaSolicitante', e.target.value)} placeholder="Ex.: Assessoria de Comunicação" /></Campo>
          <Campo rotulo="Solicitante (opcional)"><input className="campo" value={dados.solicitanteNome} onChange={(e) => set('solicitanteNome', e.target.value)} placeholder="Ex.: Gerência de Manutenção Urbana" /></Campo>
          <Campo rotulo="Natureza (aprovador das etapas 01 e 02)">
            <select className="campo" value={dados.natureza} onChange={(e) => set('natureza', e.target.value as Natureza)}>
              <option value="negocio">Área de negócio — aprova Regilson</option>
              <option value="tecnica">Técnica / executiva (GTE) — aprova Rafael</option>
            </select>
          </Campo>
          <Campo rotulo="Problema atual *" className="sm:col-span-2"><textarea className="campo" rows={2} value={dados.descricao} onChange={(e) => set('descricao', e.target.value)} placeholder="Ex.: Hoje o relatório não permite exportar os dados; a equipe copia manualmente." /></Campo>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" className="accent-verde" checked={dados.dadosPessoais} onChange={(e) => set('dadosPessoais', e.target.checked)} /> Envolve dados pessoais
          </label>
        </div>
        <p className="mt-1 text-xs text-amber-800">{AVISO_SEGREDOS}</p>
      </Secao>

      <Secao numero={2} titulo="Tipo e fluxo">
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="Nome do tipo *"><input className="campo" value={nomeTipo} onChange={(e) => setNomeTipo(e.target.value)} placeholder="Ex.: Melhoria no site, Inclusão de função" /></Campo>
          <Campo rotulo="Descrição do tipo"><input className="campo" value={descTipo} onChange={(e) => setDescTipo(e.target.value)} placeholder="Ex.: Nova função em sistema em produção" /></Campo>
          <Campo rotulo="Começar do fluxo de" className="sm:col-span-2">
            <select className="campo" value={base} onChange={(e) => trocarBase(e.target.value as TipoDemandaId)}>
              {TIPOS_DEMANDA.map((t) => <option key={t.id} value={t.id}>{t.nome} ({t.trilha.join(' → ')})</option>)}
            </select>
          </Campo>
        </div>
        <ol className="mt-3 divide-y divide-slate-100 rounded-md border border-slate-200">
          {trilha.map((c, i) => {
            const e = etapaDef(c)
            return (
              <li key={c} className="flex items-center gap-1.5 px-2 py-1.5 text-sm sm:gap-2">
                <span className="w-5 text-right text-xs text-slate-400">{i + 1}</span>
                <span className="font-semibold text-verde-escuro">PDSS-{c}</span>
                <span className="min-w-0 flex-1 text-xs leading-tight text-slate-800 sm:truncate sm:text-sm">{e.nome}</span>
                {!e.dispensavel && <span className="rounded bg-red-50 px-1.5 text-[11px] font-bold text-red-800" title="Obrigatória"><span className="sm:hidden">Obrig.</span><span className="hidden sm:inline">Obrigatória</span></span>}
                <button className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30" disabled={i === 0} onClick={() => mover(i, -1)} aria-label={`Mover PDSS-${c} para cima`}><ArrowUp className="h-4 w-4" /></button>
                <button className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30" disabled={i === trilha.length - 1} onClick={() => mover(i, 1)} aria-label={`Mover PDSS-${c} para baixo`}><ArrowDown className="h-4 w-4" /></button>
                <button className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-700" onClick={() => setTrilha(trilha.filter((_, k) => k !== i))} aria-label={`Retirar PDSS-${c}`}><X className="h-4 w-4" /></button>
              </li>
            )
          })}
        </ol>
        {regularizacao.length > 0 && <p className="mt-1 text-xs text-orange-800">+ regularização retroativa: {regularizacao.map((c) => `PDSS-${c}`).join(', ')} (fixa)</p>}
        <div className="mt-2 flex flex-wrap gap-2">
          <select className="campo w-auto min-w-64 py-1.5" value={nova} onChange={(e) => setNova(e.target.value)} aria-label="Etapa para incluir">
            <option value="">Incluir etapa…</option>
            {ETAPAS.filter((e) => !trilha.includes(e.codigo)).map((e) => <option key={e.codigo} value={e.codigo}>PDSS-{e.codigo} · {e.nome}</option>)}
          </select>
          <button className="btn-secundario py-1.5" disabled={!nova} onClick={() => { setTrilha([...trilha, nova]); setNova('') }}><Plus className="h-4 w-4" /> Incluir no fim</button>
        </div>
        {validacao.erros.length > 0 && (
          <div className="mt-2 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">
            {validacao.erros.map((x) => <div key={x} className="flex items-start gap-1.5"><X className="mt-0.5 h-4 w-4 shrink-0" />{x}</div>)}
          </div>
        )}
        {validacao.avisos.length > 0 && (
          <div className="mt-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {validacao.avisos.map((x) => <div key={x} className="flex items-start gap-1.5"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{x}</div>)}
          </div>
        )}
      </Secao>

      <Secao numero={3} titulo="Risco">
        <div className="flex flex-wrap gap-2">
          {RISCOS.map((r) => (
            <label key={r.id} className={`flex cursor-pointer items-center gap-1.5 rounded-md border-2 px-3 py-1.5 text-sm ${dados.risco === r.id ? 'border-verde bg-verde-10' : 'border-slate-200'}`}>
              <input type="radio" className="accent-verde" checked={dados.risco === r.id} onChange={() => set('risco', r.id as Risco)} /> {r.nome}
            </label>
          ))}
          <label className={`flex items-center gap-1.5 text-sm ${dados.risco === 'baixo' ? '' : 'opacity-50'}`}>
            <input type="checkbox" className="accent-verde" disabled={dados.risco !== 'baixo'} checked={dados.consolidado && dados.risco === 'baixo'} onChange={(e) => set('consolidado', e.target.checked)} />
            Registro consolidado (03, 06, 07 e 08 num formulário só)
          </label>
        </div>
      </Secao>

      <Secao numero={4} titulo="Esta demanda se repete?">
        <div className="grid gap-2 sm:grid-cols-2">
          <label className={`flex cursor-pointer gap-2 rounded-md border-2 p-3 text-sm ${uso === 'pontual' ? 'border-verde bg-verde-10' : 'border-slate-200'}`}>
            <input type="radio" className="mt-0.5 accent-verde" checked={uso === 'pontual'} onChange={() => setUso('pontual')} />
            <span><strong>Pontual</strong> — só esta solicitação. Nada fica salvo para as próximas.</span>
          </label>
          <label className={`flex gap-2 rounded-md border-2 p-3 text-sm ${!podeSalvar && !modelo ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'} ${uso === 'recorrente' ? 'border-verde bg-verde-10' : 'border-slate-200'}`}>
            <input type="radio" className="mt-0.5 accent-verde" disabled={!podeSalvar && !modelo} checked={uso === 'recorrente'} onChange={() => setUso('recorrente')} />
            <span>
              <strong>Recorrente</strong> — {modelo ? 'usa o modelo salvo; o modelo continua igual.' : 'salva este cadastro como modelo. Na próxima vez, a demanda já abre preenchida.'}
              {!podeSalvar && !modelo && <span className="mt-1 block text-xs text-slate-600">Só {PODEM_CRIAR_MODELO.map((p) => nomePessoa(p)).join(', ')} podem salvar demandas recorrentes.</span>}
            </span>
          </label>
        </div>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500"><Selo titulo="Não previsto no Kit PDSS">Proposta</Selo> Ao continuar, você vai para a prévia da trilha para conferir e confirmar. O tipo e o fluxo usados ficam na auditoria.</p>
      </Secao>
    </Modal>
  )
}

function Secao({ numero, titulo, children }: { numero: number; titulo: string; children: ReactNode }) {
  return (
    <section className="mb-4 border-b border-slate-100 pb-4 last:mb-0 last:border-0 last:pb-0">
      <h4 className="mb-2 flex items-center gap-2 font-bold text-slate-900">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-verde text-xs text-white">{numero}</span> {titulo}
      </h4>
      {children}
    </section>
  )
}

function Campo({ rotulo, children, className = '' }: { rotulo: string; children: ReactNode; className?: string }) {
  return <label className={`block text-sm ${className}`}><span className="mb-1 block font-semibold text-slate-700">{rotulo}</span>{children}</label>
}
