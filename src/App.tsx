import { Routes, Route, useLocation } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { Dashboard } from './components/Dashboard';
import { Integracoes } from './components/Integracoes';
import { IntegrationsList } from './components/IntegrationsList';
import { AgentsView } from './components/AgentsView';
import { CompanyView } from './components/CompanyView';
import { InsightsView } from './components/InsightsView';
import { RoutinesView } from './components/RoutinesView';
import { ToastProvider } from './components/ToastContext';
import { ConfirmProvider } from './components/ConfirmDialog';
import { DataProvider } from './components/DataContext';

export default function App() {
  const location = useLocation();

  // Determine active item based on current path for the Sidebar
  const activePage = location.pathname.startsWith('/integracoes')
    ? 'integracoes'
    : location.pathname.startsWith('/agentes')
    ? 'agentes'
    : location.pathname.startsWith('/empresa')
    ? 'empresa'
    : location.pathname.startsWith('/insights')
    ? 'insights'
    : location.pathname.startsWith('/rotinas')
    ? 'rotinas'
    : 'dashboard';

  return (
    <DataProvider>
    <ConfirmProvider>
    <ToastProvider>
      <div className="panel-layout">
        <Topbar />
        <div className="panel-layout__body">
          <Sidebar activeItem={activePage} />
          <main className="panel-layout__content">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/integracoes" element={<IntegrationsList />} />
              <Route path="/integracoes/:id" element={<Integracoes />} />
              <Route path="/agentes" element={<AgentsView />} />
              <Route path="/empresa" element={<CompanyView />} />
              <Route path="/insights" element={<InsightsView />} />
              <Route path="/rotinas" element={<RoutinesView />} />
            </Routes>
          </main>
        </div>
      </div>
    </ToastProvider>
    </ConfirmProvider>
    </DataProvider>
  );
}
