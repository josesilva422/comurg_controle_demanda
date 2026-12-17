import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ETAPAS, FASES, PESSOAS, PRAZO_REGULARIZACAO_DIAS_UTEIS, SELO_TEXTO, TIPOS_DEMANDA, nomeFase, tipoDemanda } from '../config/pdss'
import { useStore } from '../store/useStore'
import { CabecalhoPagina, Selo, TrilhaCodigos } from '../components/comuns'

const DECISOES_PENDENTES: { tema: string; situacao: string }[] = [
  { tema: 'Aceite do solicitante', situacao: 'Na PDSS-09, a manifestação do solicitante é proposta. Definir se é obrigatória e se tem efeito de aprovação.' },
  { tema: 'Revisor independente', situacao: 'Na PDSS-07, quem revisa ainda é proposta. O MVP impede que o autor da PDSS-06 revise o próprio código.' },
  { tema: 'Instrutor da publicação', situacao: 'Na PDSS-11, o responsável por instruir a autorização está "a definir". O MVP permite Abner ou Rodrigo.' },
  { tema: 'Papéis de arquitetura e mudanças', situacao: 'PDSS-04, 12, 17 e 19 têm executor e aprovador propostos. Confirmar com a gestão.' },
  { tema: 'Classificação de risco', situacao: 'Critérios objetivos de Baixo / Médio / Alto ainda não definidos. Hoje a escolha é de quem registra.' },
  { tema: 'SLA', situacao: 'PDSS-14 pede o SLA acordado, mas não há SLA padrão por tipo de sistema.' },
  { tema: 'RPO / RTO', situacao: 'PDSS-15 e 16 comparam com RPO/RTO acordados; os valores de referência não estão definidos.' },
  { tema: 'Retenção', situacao: 'Prazo de retenção de backups e registros não definido.' },
  { tema: 'Prazos de exceção', situacao: `Regularização de emergência: o MVP usa ${PRAZO_REGULARIZACAO_DIAS_UTEIS} dias úteis como proposta.` },
  { tema: 'Dispensa das etapas 10 e 11', situacao: 'Proposta de ajuste: Segurança e Autorização de publicação não podem ser marcadas como "Não aplicável".' },
  { tema: 'Tipos de demanda criados pela equipe', situacao: 'Proposta do MVP: a gestão salva tipos recorrentes (nome e fluxo próprios, sobre um tipo do PDSS); qualquer pessoa monta um tipo pontual só para a demanda que registra. Etapas 10 e 11 continuam obrigatórias.' },
  { tema: 'Cancelamento de demanda', situacao: 'O kit não prevê encerrar uma demanda recusada. Proposta do MVP: o patrocinador (aprovador da 01/02) cancela com justificativa, registrada na auditoria.' },
  { tema: 'Substitutos além de Vitor → Rodrigo', situacao: 'O MVP propõe Rodrigo → Vitor, TI Comurg → Vitor e Rafael ↔ Regilson para a segregação.' },
]

export default function Processo() {
  const modelos = useStore((s) => s.modelos) ?? []
  return (
    <div className="mx-auto max-w-5xl">
      <CabecalhoPagina titulo="PDSS-00 — Processo de Desenvolvimento e Sustentação de Software" subtitulo="Página de referência. PDSS v0.1 — minuta para validação." />

      <Bloco titulo="Objetivo">
        <p>Estabelecer um ciclo rastreável para novos sistemas, evoluções, correções e integrações, da demanda à operação.</p>
        <p className="mt-2 text-slate-600">No sistema, os 20 documentos do PDSS são etapas de registro e aprovação; o tipo de demanda define por quais etapas ela passa.</p>
      </Bloco>

      <Bloco titulo="Regras de governança">
        <ul className="list-disc space-y-1.5 pl-5">
          <li><strong>R</strong> executa; <strong>A</strong> aprova; <strong>C</strong> é consultado; <strong>I</strong> é informado. Veja a <Link to="/raci" className="font-semibold text-verde-escuro underline">Matriz RACI</Link>.</li>
          <li>Rafael aprova demandas técnicas/executivas da GTE; Regilson, demandas da área de negócio correspondente. Vitor lidera a operação.</li>
          <li>Quando Vitor desenvolve, Rodrigo assume a aprovação técnica do desenvolvimento e da publicação. A publicação é executada por Abner, sob responsabilidade de Vitor.</li>
          <li>Atividades novas e papéis marcados como propostos dependem de validação institucional.</li>
          <li>Decisões possíveis: <strong>Aprovado</strong>, <strong>Devolvido</strong> (com motivo) ou <strong>Não aplicável</strong> (com justificativa).</li>
          <li><strong>Segregação de funções:</strong> ninguém aprova o próprio registro. Se Vitor executar, Rodrigo aprova.</li>
          <li>A publicação (PDSS-13) só ocorre após a <strong>autorização explícita</strong> (PDSS-11).</li>
          <li>Toda ação gera evento na <strong>trilha de auditoria</strong>, que só recebe acréscimos.</li>
          <li>Manter evidências em repositório institucional com controle de acesso, histórico e vínculo por ID de demanda. Não registrar senhas ou tokens nos documentos.</li>
        </ul>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {PESSOAS.map((p) => (
            <div key={p.id} className="rounded-md border border-slate-200 px-3 py-2 text-sm">
              <span className="font-semibold">{p.nome}</span> {p.proposta && <Selo>Proposta</Selo>}
              <div className="text-xs text-slate-600">{p.papel}</div>
            </div>
          ))}
        </div>
      </Bloco>

      <Bloco titulo="As 7 fases">
        <ol className="grid gap-2 sm:grid-cols-2">
          {FASES.map((f) => (
            <li key={f.id} className="flex gap-3 rounded-md border border-slate-200 p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-verde text-sm font-bold text-white">{f.id}</span>
              <div><div className="font-semibold text-slate-900">{f.nome}</div><div className="text-xs text-slate-600">{f.descricao}</div></div>
            </li>
          ))}
          <li className="flex gap-3 rounded-md border border-dashed border-slate-300 p-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-500 text-sm font-bold text-white">T</span>
            <div><div className="font-semibold text-slate-900">Transversais</div><div className="text-xs text-slate-600">Mudança, incidentes, rastreabilidade e infraestrutura/DNS — usadas em qualquer fase.</div></div>
          </li>
        </ol>
      </Bloco>

      <Bloco titulo="Proporcionalidade e exceções">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>O <strong>tipo de demanda</strong> define a trilha: nem toda demanda passa pelas 20 etapas.</li>
          <li><strong>Registro consolidado:</strong> demandas simples podem consolidar registros em um chamado, preservando requisitos, teste, revisão, autorização e versão. No MVP, “simples” = risco Baixo, e as etapas 03, 06, 07 e 08 viram um único formulário.</li>
          <li>Demandas complexas ou de alto risco exigem documentação detalhada aplicável.</li>
          <li><strong>Emergência:</strong> deve registrar justificativa, autorização, teste possível, rollback e revisão posterior (PDSS-17 → 10 → 11 → 13). A revisão posterior regulariza as etapas 08, 09 e 12; prazo de regularização a definir — o MVP usa {PRAZO_REGULARIZACAO_DIAS_UTEIS} dias úteis <Selo>Proposta</Selo>.</li>
          <li>Nenhuma exceção elimina a rastreabilidade.</li>
          <li><strong>Trilha personalizada:</strong> ao registrar a demanda, a trilha padrão do tipo pode ser ajustada (incluir, retirar ou reordenar etapas). Segurança (10) e autorização (11) não podem ser retiradas, e a autorização vem antes da publicação (13). A alteração fica registrada na auditoria.</li>
          <li><strong>Incidente</strong> que exige correção abre automaticamente uma demanda de Correção vinculada.</li>
        </ul>
        <div className="mt-3 overflow-x-auto rounded-md border border-slate-200">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-2">Tipo</th><th className="px-3 py-2">Trilha</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {TIPOS_DEMANDA.map((t) => (
                <tr key={t.id}>
                  <td className="px-3 py-2 font-semibold">{t.nome}</td>
                  <td className="px-3 py-2 font-mono text-xs"><TrilhaCodigos trilha={t.trilha} regularizacao={t.regularizacao} classeRegularizacao="text-orange-700" /></td>
                </tr>
              ))}
              {modelos.map((m) => (
                <tr key={m.id} className="bg-azul/5">
                  <td className="px-3 py-2 font-semibold">{m.nome} <span className="ml-1 rounded border border-azul/40 bg-white px-1 text-[10px] font-bold text-azul">MODELO RECORRENTE</span><div className="text-xs font-normal text-slate-500">sobre {tipoDemanda(m.base).nome}</div></td>
                  <td className="px-3 py-2 font-mono text-xs"><TrilhaCodigos trilha={m.trilha} regularizacao={tipoDemanda(m.base).regularizacao} classeRegularizacao="text-orange-700" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Bloco>

      <Bloco titulo="Catálogo dos 20 documentos">
        <div className="overflow-x-auto rounded-md border border-slate-200">
          <table className="w-full min-w-[800px] text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr><th className="px-3 py-2">Cód.</th><th className="px-3 py-2">Documento</th><th className="px-3 py-2">Fase</th><th className="px-3 py-2">Executa</th><th className="px-3 py-2">Aprova</th><th className="px-3 py-2">Critério de conclusão</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ETAPAS.map((e) => (
                <tr key={e.codigo} className="align-top">
                  <td className="px-3 py-2 font-bold text-verde-escuro">{e.codigo}</td>
                  <td className="px-3 py-2">
                    <div className="font-semibold">{e.nome}</div>
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      {[...new Set(e.selos.map((s) => SELO_TEXTO[s]))].map((s) => <Selo key={s}>{s}</Selo>)}
                      {!e.dispensavel && <span className="rounded bg-red-50 px-1.5 py-0.5 text-[11px] font-bold text-red-800">Não dispensável</span>}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-xs text-slate-600">{nomeFase(e.fase)}</td>
                  <td className="px-3 py-2 text-xs">{e.executaTexto}</td>
                  <td className="px-3 py-2 text-xs">{e.aprovaTexto}</td>
                  <td className="px-3 py-2 text-xs text-slate-700">{e.criterio}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Bloco>

      <Bloco titulo="Decisões pendentes" destaque>
        <p className="mb-3">Lacunas da minuta que a gestão ainda precisa decidir. No sistema, aparecem com selos amarelos.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {DECISOES_PENDENTES.map((x) => (
            <div key={x.tema} className="rounded-md border border-amber-300 bg-white p-3">
              <div className="font-bold text-slate-900">{x.tema}</div>
              <div className="mt-0.5 text-sm text-slate-700">{x.situacao}</div>
            </div>
          ))}
        </div>
      </Bloco>
    </div>
  )
}

function Bloco({ titulo, children, destaque }: { titulo: string; children: ReactNode; destaque?: boolean }) {
  return (
    <section className={`mb-5 rounded-lg border p-5 text-sm leading-relaxed text-slate-700 ${destaque ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-white'}`}>
      <h2 className="mb-3 text-lg font-extrabold text-slate-900">{titulo}</h2>
      {children}
    </section>
  )
}
