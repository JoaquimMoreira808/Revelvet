import { useState, useEffect, useCallback } from 'react';
import { Users, Building2, Handshake, AlertCircle } from 'lucide-react';
import { createColumnHelper } from '@tanstack/react-table';
import { DataTable } from './DataTable';
import { DataStats, type DataMetric } from './DataStats';

type Tab = 'contacts' | 'companies' | 'deals';

interface GenericContact {
  firstname: string;
  lastname: string;
  email: string;
  phone: string;
  company: string;
  createdate: string;
}

interface GenericCompany {
  name: string;
  domain: string;
  industry: string;
  city: string;
  phone: string;
  createdate: string;
}

interface GenericDeal {
  dealname: string;
  dealstage: string;
  amount: string;
  closedate: string;
  pipeline: string;
}

const STAGE_LABELS: Record<string, string> = {
  appointmentscheduled: 'Agendado',
  qualifiedtobuy: 'Qualificado',
  presentationscheduled: 'Apresentação',
  decisionmakerboughtin: 'Decisão',
  contractsent: 'Contrato Enviado',
  closedwon: 'Ganho',
  closedlost: 'Perdido',
};

const STAGE_COLORS: Record<string, string> = {
  appointmentscheduled: '#ad282f',
  qualifiedtobuy: '#ad282f',
  presentationscheduled: '#ad282f',
  decisionmakerboughtin: '#ad282f',
  contractsent: '#ad282f',
  closedwon: '#ad282f',
  closedlost: '#ad282f',
};

function formatDate(dateStr: string) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

function formatCurrency(value: string) {
  if (!value) return '—';
  const num = parseFloat(value);
  if (isNaN(num)) return value;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 });
}

// --- TanStack Column Definitions ---
const contactHelper = createColumnHelper<GenericContact>();
const contactColumns = [
  contactHelper.display({
    id: 'name',
    header: 'Nome',
    cell: ({ row }) => (
      <span className="data-table__name">
        <span className="data-table__avatar">
          {(row.original.firstname?.[0] || '?').toUpperCase()}
        </span>
        {row.original.firstname} {row.original.lastname}
      </span>
    ),
  }),
  contactHelper.accessor('email', { header: 'Email' }),
  contactHelper.accessor('phone', {
    header: 'Telefone',
    cell: info => info.getValue() || '—',
  }),
  contactHelper.accessor('company', {
    header: 'Empresa',
    cell: info => info.getValue() || '—',
  }),
  contactHelper.accessor('createdate', {
    header: 'Criado em',
    cell: info => formatDate(info.getValue()),
  }),
];

const companyHelper = createColumnHelper<GenericCompany>();
const companyColumns = [
  companyHelper.accessor('name', {
    header: 'Empresa',
    cell: info => <strong>{info.getValue() || '—'}</strong>,
  }),
  companyHelper.accessor('domain', { header: 'Domínio' }),
  companyHelper.accessor('industry', {
    header: 'Setor',
    cell: info => info.getValue() || '—',
  }),
  companyHelper.accessor('city', {
    header: 'Cidade',
    cell: info => info.getValue() || '—',
  }),
  companyHelper.accessor('createdate', {
    header: 'Criado em',
    cell: info => formatDate(info.getValue()),
  }),
];

const dealHelper = createColumnHelper<GenericDeal>();
const dealColumns = [
  dealHelper.accessor('dealname', {
    header: 'Negócio',
    cell: info => <strong>{info.getValue() || '—'}</strong>,
  }),
  dealHelper.accessor('dealstage', {
    header: 'Estágio',
    cell: info => {
      const stage = info.getValue() || '';
      return (
        <span
          className="data-table__badge"
          style={{ '--badge-color': STAGE_COLORS[stage] || '#ad282f' } as React.CSSProperties}
        >
          {STAGE_LABELS[stage] || stage}
        </span>
      );
    },
  }),
  dealHelper.accessor('amount', {
    header: 'Valor',
    cell: info => <span className="data-table__currency">{formatCurrency(info.getValue())}</span>,
  }),
  dealHelper.accessor('closedate', {
    header: 'Fechamento',
    cell: info => formatDate(info.getValue()),
  }),
];

export function CrmView({ refreshTrigger }: { refreshTrigger: number }) {
  const [activeTab, setActiveTab] = useState<Tab>('contacts');
  const [loading, setLoading] = useState(true);
  const [contacts, setContacts] = useState<GenericContact[]>([]);
  const [companies, setCompanies] = useState<GenericCompany[]>([]);
  const [deals, setDeals] = useState<GenericDeal[]>([]);
  const [error, setError] = useState<Record<Tab, string>>({ contacts: '', companies: '', deals: '' });

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError({ contacts: '', companies: '', deals: '' });

    const fetchers: { key: Tab; url: string; setter: (data: any[]) => void }[] = [
      {
        key: 'contacts',
        url: '/api/generic/crm_contacts',
        setter: (data) => setContacts(data as GenericContact[]),
      },
      {
        key: 'companies',
        url: '/api/generic/crm_companies',
        setter: (data) => setCompanies(data as GenericCompany[]),
      },
      {
        key: 'deals',
        url: '/api/generic/crm_deals',
        setter: (data) => setDeals(data as GenericDeal[]),
      },
    ];

    await Promise.all(
      fetchers.map(async ({ key, url, setter }) => {
        try {
          const res = await fetch(url);
          const data = await res.json();
          if (data.error) {
            setError(prev => ({ ...prev, [key]: data.error }));
            setter([]);
          } else {
            setter(data.data || []);
          }
        } catch (e: any) {
          setError(prev => ({ ...prev, [key]: e.message }));
          setter([]);
        }
      }),
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData, refreshTrigger]);

  const pipelineValue = deals.reduce((sum, d) => sum + (parseFloat(d.amount) || 0), 0);

  const metrics: DataMetric[] = [
    { label: 'Contatos', value: contacts.length, icon: Users, color: 'var(--primary)' },
    { label: 'Empresas', value: companies.length, icon: Building2, color: 'var(--tertiary)' },
    { label: 'Negócios', value: deals.length, icon: Handshake, color: '#ad282f' },
    {
      label: 'Pipeline',
      value: pipelineValue,
      icon: Handshake, // Note: Originally TrendingUp was used but not imported here
      color: '#ad282f',
      format: (v: number) =>
        v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 }),
    },
  ];

  const tabs: { id: Tab; label: string; icon: typeof Users }[] = [
    { id: 'contacts', label: 'Contatos', icon: Users },
    { id: 'companies', label: 'Empresas', icon: Building2 },
    { id: 'deals', label: 'Negócios', icon: Handshake },
  ];

  return (
    <>
      {/* Stats */}
      <DataStats metrics={metrics} loading={loading} />

      {/* Tabs */}
      <div className="integracoes__tabs">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`integracoes__tab ${activeTab === tab.id ? 'integracoes__tab--active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <tab.icon size={16} />
            {tab.label}
            {!loading && (
              <span className="integracoes__tab-count">
                {tab.id === 'contacts' ? contacts.length : tab.id === 'companies' ? companies.length : deals.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Error Banner */}
      {error[activeTab] && (
        <div className="integracoes__error">
          <AlertCircle size={16} />
          <span>{error[activeTab]}</span>
        </div>
      )}

      {/* Tables */}
      <div className="integracoes__table-area">
        {activeTab === 'contacts' && (
          <DataTable
            columns={contactColumns}
            data={contacts}
            loading={loading}
            searchPlaceholder="Buscar contatos..."
            emptyMessage="Nenhum contato encontrado."
            emptyIcon={<Users size={40} strokeWidth={1.2} />}
          />
        )}
        {activeTab === 'companies' && (
          <DataTable
            columns={companyColumns}
            data={companies}
            loading={loading}
            searchPlaceholder="Buscar empresas..."
            emptyMessage="Nenhuma empresa encontrada."
            emptyIcon={<Building2 size={40} strokeWidth={1.2} />}
          />
        )}
        {activeTab === 'deals' && (
          <DataTable
            columns={dealColumns}
            data={deals}
            loading={loading}
            searchPlaceholder="Buscar negócios..."
            emptyMessage="Nenhum negócio encontrado."
            emptyIcon={<Handshake size={40} strokeWidth={1.2} />}
          />
        )}
      </div>
    </>
  );
}
