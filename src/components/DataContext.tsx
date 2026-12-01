import { createContext, useContext, useEffect, useState, useCallback } from 'react';

interface IntegrationStatus { slug: string; name: string; connected: boolean; }
interface IntegrationData { id: number; name: string; slug: string; active: number; }

interface DataState {
  contacts: any[];
  deals: any[];
  payments: any[];
  integrations: IntegrationData[];
  statusMap: Record<string, boolean>;
  statusLoaded: boolean;
  loading: boolean;
  integrationsLoading: boolean;
  integrationsError: string;
}

interface DataContextValue extends DataState {
  refreshStatuses: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DataState>({
    contacts: [], deals: [], payments: [],
    integrations: [], statusMap: {}, statusLoaded: false, loading: true,
    integrationsLoading: true, integrationsError: '',
  });

  const fetchStatuses = useCallback(() => {
    fetch('/api/integrations/status')
      .then(r => r.json())
      .then((data: IntegrationStatus[]) => {
        const map: Record<string, boolean> = {};
        data.forEach(s => { map[s.slug] = s.connected; });
        setState(prev => ({ ...prev, statusMap: map, statusLoaded: true }));
      })
      .catch(() => setState(prev => ({ ...prev, statusLoaded: true })));
  }, []);

  useEffect(() => {
    let cancelled = false;
    // O catálogo local não depende das chamadas aos serviços externos.
    fetch('/api/admin/integrations')
      .then(response => {
        if (!response.ok) throw new Error('Não foi possível carregar as integrações.');
        return response.json();
      })
      .then(data => {
        if (!cancelled) setState(prev => ({
          ...prev, integrations: data.integrations ?? [], integrationsLoading: false,
        }));
      })
      .catch(() => {
        if (!cancelled) setState(prev => ({
          ...prev, integrationsLoading: false,
          integrationsError: 'Não foi possível carregar as integrações. Verifique se o backend está disponível e recarregue a página.',
        }));
      });

    Promise.all([
      fetch('/api/generic/crm_contacts').then(r => r.json()),
      fetch('/api/generic/crm_deals').then(r => r.json()),
      fetch('/api/generic/erp_payments').then(r => r.json()),
    ]).then(([c, d, p]) => {
      setState(prev => ({
        ...prev,
        contacts: c.data ?? [],
        deals: d.data ?? [],
        payments: p.data ?? [],
        loading: false,
      }));
    }).catch(() => setState(prev => ({ ...prev, loading: false })));

    fetchStatuses();
    const interval = setInterval(fetchStatuses, 30_000);
    return () => { cancelled = true; clearInterval(interval); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <DataContext.Provider value={{ ...state, refreshStatuses: fetchStatuses }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
