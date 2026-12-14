import { ArrowLeft, Printer } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { COLUNAS_RASTREABILIDADE, VERSAO_PDSS, nomePessoa, tipoDemanda } from '../config/pdss'
import { codigoEtapa, defsDaEtapa, nomeEtapa, regraDef, resolverAprovador, statusVisual } from '../lib/fluxo'
import { STATUS_ETAPA, dataHora } from '../lib/ui'
import { useStore } from '../store/useStore'

/** Versão de impressão no layout do documento PDSS (use "Salvar como PDF" do navegador). */
export default function EtapaImpressao() {
  const { id, etapaId } = useParams()
  const d = useStore((s) => s.demandas.find((x) => x.id === id))
  const e = d?.etapas.find((x) => x.id === etapaId)
  if (!d || !e) return <div className="p-8">Etapa não encontrada.</div>

  const cod = codigoEtapa(e)
  const regra = regraDef(e)
  const aprov = resolverAprovador(d, e)
  const decisao = e.decisao && e.status !== 'devolvida' ? e.decisao : undefined
  const anexos = d.anexos.filter((a) => a.etapaId === e.id)

  return (
    <div className="min-h-screen bg-slate-200 py-6 print:bg-white print:py-0">
      <div className="nao-imprimir mx-auto mb-4 flex max-w-[210mm] items-center justify-between">
        <Link to={`/demandas/${d.id}/etapas/${e.id}`} className="btn-secundario"><ArrowLeft className="h-4 w-4" /> Voltar à etapa</Link>
        <button className="btn-primario" onClick={() => window.print()}><Printer className="h-4 w-4" /> Imprimir / salvar em PDF</button>
      </div>

      <div className="documento mx-auto max-w-[210mm] bg-white px-[16mm] pb-[22mm] pt-[12mm] text-[10.5pt] leading-snug text-black shadow-lg">
        <header className="mb-5">
          <div className="flex items-center justify-between border-b-2 border-verde pb-3">
            <img src={`${import.meta.env.BASE_URL}logos/horizontal.svg`} alt="COMURG — Companhia de Urbanização de Goiânia" className="h-12" />
            <div className="text-right text-[9pt] font-bold uppercase tracking-wider text-verde-escuro">COMURG / Engenharia de Software / Proposta</div>
          </div>
          <div className="faixa-comurg mt-1" />
          <h1 className="mt-5 text-[16pt] font-black uppercase text-slate-900">PDSS-{cod} | {nomeEtapa(e)}</h1>
          <div className="text-[9pt] text-slate-600">Processo de Desenvolvimento e Sustentação de Software</div>
        </header>

        <Tabela>
          <Linha rotulo="Demanda / sistema">{d.id} — {d.titulo} ({d.sistema})</Linha>
          <Linha rotulo="Tipo de demanda">{tipoDemanda(d.tipo).nome} · Risco: {d.risco}{d.trilhaPersonalizada ? ' · Trilha personalizada' : ''}</Linha>
          <Linha rotulo="Versão">{e.versao ? `v${e.versao}` : 'Rascunho'}</Linha>
          <Linha rotulo="Data">{dataHora(e.atualizadaEm ?? e.iniciadaEm)}</Linha>
          <Linha rotulo="Responsável pelo registro">{nomePessoa(e.executor ?? e.responsavel)}</Linha>
          <Linha rotulo="Execução">{regra.executaTexto}</Linha>
          <Linha rotulo="Aprovação">{regra.aprovaTexto}</Linha>
          <Linha rotulo="Situação">{STATUS_ETAPA[statusVisual(d, e)].rotulo}</Linha>
        </Tabela>

        <h2 className="mt-5 text-[11pt] font-extrabold uppercase text-slate-900">Registro e evidências</h2>
        {defsDaEtapa(e).map((def) => (
          <section key={def.codigo} className="mt-2">
            {defsDaEtapa(e).length > 1 && <h2 className="mb-1.5 text-[11pt] font-extrabold uppercase text-verde-escuro">PDSS-{def.codigo} · {def.nome}</h2>}
            <Tabela>
              {def.campos.filter((c) => !c.doSistema).map((c, i) =>
                c.tipo === 'tabela' ? (
                  <tr key={c.id} className="quebra-evitar">
                    <td colSpan={2} className="border border-slate-400 p-0">
                      <table className="w-full text-[8.5pt]">
                        <thead><tr>{COLUNAS_RASTREABILIDADE.map((col) => <th key={col.id} className="border border-slate-400 bg-slate-100 px-1.5 py-1 text-left">{col.rotulo}</th>)}</tr></thead>
                        <tbody>
                          {d.rastreabilidade.length === 0 && <tr><td colSpan={7} className="px-1.5 py-1 text-slate-500">Sem linhas.</td></tr>}
                          {d.rastreabilidade.map((l) => <tr key={l.id}>{COLUNAS_RASTREABILIDADE.map((col) => <td key={col.id} className="border border-slate-300 px-1.5 py-1">{l[col.id]}</td>)}</tr>)}
                        </tbody>
                      </table>
                    </td>
                  </tr>
                ) : (
                  <Linha key={c.id} rotulo={`${i + 1}. ${c.rotulo}`}>
                    {c.tipo === 'simnao' ? (e.valores[c.id] === 'sim' ? 'Sim' : 'Não') : e.valores[c.id] || <span className="text-slate-400">—</span>}
                  </Linha>
                ),
              )}
            </Tabela>
            <div className="quebra-evitar mt-2 border-l-4 border-verde bg-verde-10 px-3 py-1.5 text-[9.5pt]"><strong>Critério de conclusão:</strong> {def.criterio}</div>
          </section>
        ))}

        <section className="quebra-evitar mt-5">
          <h2 className="mb-1.5 text-[11pt] font-extrabold uppercase text-slate-900">Decisão</h2>
          <Tabela>
            <Linha rotulo="Decisão">
              {(['aprovado', 'devolvido', 'nao_aplicavel'] as const).map((t) => (
                <span key={t} className="mr-5 inline-flex items-center gap-1.5">
                  <span className="inline-block h-3 w-3 border border-black text-center text-[8pt] leading-[10px]">{decisao?.tipo === t ? 'X' : ''}</span>
                  {t === 'aprovado' ? 'Aprovado' : t === 'devolvido' ? 'Devolvido' : 'Não aplicável (justificar)'}
                </span>
              ))}
            </Linha>
            <Linha rotulo="Justificativa / evidências vinculadas">{[decisao?.comentario, anexos.length ? `Evidências: ${anexos.map((a) => a.nome).join('; ')}` : ''].filter(Boolean).join('\n') || '—'}</Linha>
            <Linha rotulo="Aprovador / data">{decisao ? `${nomePessoa(decisao.por)} — ${dataHora(decisao.em)}` : `${nomePessoa(aprov.aprovador)} — pendente`}</Linha>
          </Tabela>
          <p className="mt-2 text-[8.5pt] text-slate-600">Assinatura eletrônica no SEI. Não registre senhas, tokens ou chaves neste documento.</p>
        </section>

        <footer className="rodape-impressao mt-8 flex justify-between border-t border-slate-400 pt-1.5 text-[8.5pt] text-slate-600 print:px-[14mm] print:pb-[6mm]">
          <span>PDSS-{cod} • {VERSAO_PDSS} | Minuta para validação</span>
          <span>MVP de demonstração — dados fictícios</span>
        </footer>
      </div>
    </div>
  )
}

function Tabela({ children }: { children: ReactNode }) {
  return <table className="w-full border-collapse"><tbody>{children}</tbody></table>
}

function Linha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <tr className="quebra-evitar">
      <th className="w-[32%] border border-slate-400 bg-slate-100 px-2 py-1.5 text-left align-top text-[9.5pt] font-bold">{rotulo}</th>
      <td className="whitespace-pre-wrap border border-slate-400 px-2 py-1.5 align-top">{children}</td>
    </tr>
  )
}
