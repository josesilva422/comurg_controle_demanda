import { BookOpen, ClipboardList, Download, Grid3x3, Inbox, LayoutDashboard, PlusCircle, RotateCcw, Upload, UserCircle2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { PESSOAS, type PessoaId } from '../config/pdss'
import { usePendencias } from '../lib/pendencias'
import { useStore } from '../store/useStore'
import { Avisos, Modal } from './comuns'

const NAV = [
  { to: '/', rotulo: 'Painel', icone: LayoutDashboard, fim: true },
  { to: '/pendencias', rotulo: 'Minhas pendências', icone: Inbox, contador: true },
  { to: '/demandas', rotulo: 'Demandas', icone: ClipboardList },
  { to: '/nova', rotulo: 'Nova demanda', icone: PlusCircle },
  { to: '/processo', rotulo: 'Processo (PDSS-00)', icone: BookOpen },
  { to: '/raci', rotulo: 'Matriz RACI', icone: Grid3x3 },
]

export default function Layout() {
  const usuario = useStore((s) => s.usuarioAtual)
  const setUsuario = useStore((s) => s.setUsuario)
  const restaurar = useStore((s) => s.restaurarDemo)
  const pend = usePendencias(usuario)
  const [confirmar, setConfirmar] = useState(false)
  const exportar = useStore((s) => s.exportar)
  const importar = useStore((s) => s.importar)
  const avisar = useStore((s) => s.avisar)
  const arquivo = useRef<HTMLInputElement>(null)
  const [importacao, setImportacao] = useState<{ nome: string; texto: string } | null>(null)

  const baixarCopia = () => {
    const backup = exportar()
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `esteira-pdss-${backup.exportadoEm.slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    avisar('sucesso', `Cópia exportada: ${backup.demandas.length} demanda(s).`)
  }
  const total = pend.preencher.length + pend.aprovar.length + pend.alertas.length

  return (
    <div className="flex min-h-screen flex-col">
      <div className="faixa-comurg nao-imprimir" />
      <div className="flex flex-1">
        <aside className="nao-imprimir sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
          <div className="border-b border-slate-200 px-5 py-4">
            <img src={`${import.meta.env.BASE_URL}logos/horizontal.svg`} alt="COMURG — Companhia de Urbanização de Goiânia" className="h-12 w-auto" />
            <div className="mt-3 text-[11px] font-bold uppercase tracking-wider text-verde-escuro">Esteira PDSS</div>
            <div className="text-xs text-slate-500">Desenvolvimento e Sustentação de Software</div>
          </div>
          <nav className="flex-1 space-y-0.5 p-3">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.fim}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-verde-10 text-verde-escuro' : 'text-slate-700 hover:bg-slate-100'}`
                }
              >
                <n.icone className="h-4 w-4" />
                <span className="flex-1">{n.rotulo}</span>
                {n.contador && total > 0 && <span className="rounded-full bg-laranja px-1.5 text-xs font-bold text-white">{total}</span>}
              </NavLink>
            ))}
          </nav>
          <div className="space-y-0.5 border-t border-slate-200 p-3">
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Dados deste navegador</div>
            <button onClick={baixarCopia} className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100">
              <Download className="h-3.5 w-3.5" /> Exportar dados
            </button>
            <button onClick={() => arquivo.current?.click()} className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100">
              <Upload className="h-3.5 w-3.5" /> Importar dados
            </button>
            <input
              ref={arquivo}
              type="file"
              accept="application/json,.json"
              className="hidden"
              aria-label="Arquivo de dados para importar"
              onChange={async (ev) => {
                const f = ev.target.files?.[0]
                ev.target.value = ''
                if (f) setImportacao({ nome: f.name, texto: await f.text() })
              }}
            />
            <button onClick={() => setConfirmar(true)} className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100">
              <RotateCcw className="h-3.5 w-3.5" /> Restaurar dados de demonstração
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="nao-imprimir sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-6 py-3 backdrop-blur">
            <nav className="flex gap-1 overflow-x-auto md:hidden">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} end={n.fim} title={n.rotulo} className={({ isActive }) => `rounded p-2 ${isActive ? 'bg-verde-10 text-verde-escuro' : 'text-slate-600'}`}>
                  <n.icone className="h-4 w-4" />
                </NavLink>
              ))}
            </nav>
            <div className="hidden text-sm text-slate-500 md:block">COMURG / Engenharia de Software</div>
            <label className="flex items-center gap-2 text-sm">
              <UserCircle2 className="h-5 w-5 text-verde" />
              <span className="font-semibold text-slate-700">Visualizar como:</span>
              <select className="campo w-auto py-1.5 font-medium" value={usuario} onChange={(e) => setUsuario(e.target.value as PessoaId)}>
                {PESSOAS.map((p) => (
                  <option key={p.id} value={p.id}>{p.nome} — {p.papel.split(';')[0]}</option>
                ))}
              </select>
            </label>
          </header>

          <main className="flex-1 px-6 py-6">
            <Outlet />
          </main>

          <footer className="nao-imprimir border-t border-slate-200 bg-white px-6 py-3 text-center text-xs text-slate-500">
            MVP de demonstração — dados fictícios — PDSS v0.1 (minuta para validação)
          </footer>
        </div>
      </div>
      <Avisos />
      <Modal
        titulo="Importar dados"
        aberto={importacao !== null}
        onFechar={() => setImportacao(null)}
        rodape={
          <>
            <button className="btn-secundario" onClick={() => setImportacao(null)}>Cancelar</button>
            <button className="btn-primario" onClick={() => { if (importacao && importar(importacao.texto)) setImportacao(null) }}>Importar e substituir</button>
          </>
        }
      >
        <p className="text-sm text-slate-700">Arquivo: <strong>{importacao?.nome}</strong></p>
        <p className="mt-2 text-sm text-slate-700">Os dados atuais deste navegador serão <strong>substituídos</strong> pelos do arquivo. Se quiser guardar os atuais, exporte antes.</p>
      </Modal>
      <Modal
        titulo="Restaurar dados de demonstração"
        aberto={confirmar}
        onFechar={() => setConfirmar(false)}
        rodape={
          <>
            <button className="btn-secundario" onClick={() => setConfirmar(false)}>Cancelar</button>
            <button className="btn-primario" onClick={() => { restaurar(); setConfirmar(false) }}>Restaurar</button>
          </>
        }
      >
        <p className="text-sm text-slate-700">Todas as alterações feitas nesta demonstração serão descartadas e as demandas de exemplo voltarão ao estado inicial.</p>
      </Modal>
    </div>
  )
}
