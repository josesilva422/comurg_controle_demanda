import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import DemandaDetalhe from './pages/DemandaDetalhe'
import Demandas from './pages/Demandas'
import EtapaFormulario from './pages/EtapaFormulario'
import EtapaImpressao from './pages/EtapaImpressao'
import NovaDemanda from './pages/NovaDemanda'
import Painel from './pages/Painel'
import Pendencias from './pages/Pendencias'
import Processo from './pages/Processo'
import Raci from './pages/Raci'

export default function App() {
  return (
    <Routes>
      <Route path="/demandas/:id/etapas/:etapaId/imprimir" element={<EtapaImpressao />} />
      <Route element={<Layout />}>
        <Route index element={<Painel />} />
        <Route path="pendencias" element={<Pendencias />} />
        <Route path="demandas" element={<Demandas />} />
        <Route path="demandas/:id" element={<DemandaDetalhe />} />
        <Route path="demandas/:id/etapas/:etapaId" element={<EtapaFormulario />} />
        <Route path="nova" element={<NovaDemanda />} />
        <Route path="processo" element={<Processo />} />
        <Route path="raci" element={<Raci />} />
        <Route path="*" element={<div className="text-slate-600">Página não encontrada.</div>} />
      </Route>
    </Routes>
  )
}
