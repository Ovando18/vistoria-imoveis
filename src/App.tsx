import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './ui/Layout';
import { Painel } from './ui/paginas/Painel';
import { MenuCadastros } from './ui/paginas/MenuCadastros';
import { ListaCadastro } from './ui/paginas/ListaCadastro';
import { FormularioCadastro } from './ui/paginas/FormularioCadastro';
import { Configuracoes } from './ui/paginas/Configuracoes';
import { NovaVistoria } from './ui/paginas/NovaVistoria';
import { ExecucaoVistoria } from './ui/paginas/ExecucaoVistoria';
import { AmbienteVistoria } from './ui/paginas/AmbienteVistoria';
import { RevisaoVistoria } from './ui/paginas/RevisaoVistoria';
import { Historico } from './ui/paginas/Historico';
import { DetalheContrato } from './ui/paginas/DetalheContrato';

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Painel />} />
          <Route path="cadastros" element={<MenuCadastros />} />
          <Route path="cadastros/:tipo" element={<ListaCadastro />} />
          <Route path="cadastros/:tipo/:id" element={<FormularioCadastro />} />
          <Route path="contratos/:id" element={<DetalheContrato />} />
          <Route path="vistorias/nova" element={<NovaVistoria />} />
          <Route path="vistorias/:id" element={<ExecucaoVistoria />} />
          <Route path="vistorias/:id/ambientes/:ambienteId" element={<AmbienteVistoria />} />
          <Route path="vistorias/:id/revisao" element={<RevisaoVistoria />} />
          <Route path="laudos" element={<Historico />} />
          <Route path="configuracoes" element={<Configuracoes />} />
          <Route path="*" element={<Painel />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
