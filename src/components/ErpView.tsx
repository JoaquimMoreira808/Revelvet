import { useState, useEffect, useCallback } from 'react';
import { Users, CreditCard, AlertCircle } from 'lucide-react';
import { createColumnHelper } from '@tanstack/react-table';
import { DataTable } from './DataTable';
import { DataStats, type DataMetric } from './DataStats';

type Tab = 'customers' | 'payments';

interface GenericCustomer {
  id: string;
  name: string;
  email: string;
  description: string;
  balance: number;
  createdate: number;
}

interface GenericPayment {
  id: string;
  amount: number;
  currency: string;
  status: string;
  description: string;
  createdate: number;
}

function formatStripeDate(timestamp: number) {
  if (!timestamp) return '—';
  try {
    return new Date(timestamp * 1000).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return String(timestamp);
  }
}

function formatCurrency(amount: number, currency: string = 'brl') {
  if (amount == null) return '—';
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: currency.toUpperCase() });
}

// --- TanStack Column Definitions ---
const customerHelper = createColumnHelper<GenericCustomer>();
const customerColumns = [
  customerHelper.display({
    id: 'name',
    header: 'Cliente',
    cell: ({ row }) => {
      const display = row.original.name || row.original.email || 'Cliente Sem Nome';
      return (
        <span className="data-table__name">
          <span className="data-table__avatar">
            {display[0].toUpperCase()}
          </span>
          {display}
        </span>
      );
    },
  }),
  customerHelper.accessor('email', { header: 'Email', cell: info => info.getValue() || '—' }),
  customerHelper.accessor('id', { header: 'ID (Stripe)', cell: info => <span style={{ fontFamily: 'monospace', color: '#71717a' }}>{info.getValue()}</span> }),
  customerHelper.accessor('balance', {
    header: 'Saldo',
    cell: info => {
      const bal = info.getValue() || 0;
      // Saldo is returned in cents by the backend, so we divide by 100 here.
      return <span className="data-table__currency" style={{ color: bal > 0 ? '#ef4444' : bal < 0 ? '#15803d' : 'inherit' }}>{formatCurrency(bal / 100)}</span>;
    },
  }),
  customerHelper.accessor('createdate', {
    header: 'Criado em',
    cell: info => formatStripeDate(info.getValue()),
  }),
];

const paymentHelper = createColumnHelper<GenericPayment>();
const paymentColumns = [
  paymentHelper.accessor('id', {
    header: 'Transação',
    cell: info => <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{info.getValue()}</span>,
  }),
  paymentHelper.accessor('amount', {
    header: 'Valor',
    cell: ({ row }) => <span className="data-table__currency">{formatCurrency(row.original.amount, row.original.currency)}</span>,
  }),
  paymentHelper.accessor('status', {
    header: 'Status',
    cell: info => {
      const status = info.getValue();
      const color = status === 'succeeded' ? '#15803d' : status === 'pending' ? '#a85d08' : '#ef4444';
      return (
        <span className="data-table__badge" style={{ '--badge-color': color } as React.CSSProperties}>
          {status}
        </span>
      );
    },
  }),
  paymentHelper.accessor('description', {
    header: 'Descrição',
    cell: info => info.getValue() || '—',
  }),
  paymentHelper.accessor('createdate', {
    header: 'Data',
    cell: info => formatStripeDate(info.getValue()),
  }),
];

export function ErpView({ refreshTrigger }: { refreshTrigger: number }) {
  const [activeTab, setActiveTab] = useState<Tab>('customers');
  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState<GenericCustomer[]>([]);
  const [payments, setPayments] = useState<GenericPayment[]>([]);
  const [error, setError] = useState<Record<Tab, string>>({ customers: '', payments: '' });

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError({ customers: '', payments: '' });

    const fetchers: { key: Tab; url: string; setter: (data: any[]) => void }[] = [
      {
        key: 'customers',
        url: '/api/generic/erp_customers',
        setter: (data) => setCustomers(data as GenericCustomer[]),
      },
      {
        key: 'payments',
        url: '/api/generic/erp_payments',
        setter: (data) => setPayments(data as GenericPayment[]),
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

  const revenueValue = payments.reduce((sum, p) => sum + (p.status === 'succeeded' ? p.amount : 0), 0);

  const metrics: DataMetric[] = [
    { label: 'Clientes', value: customers.length, icon: Users, color: 'var(--primary)' },
    { label: 'Pagamentos', value: payments.length, icon: CreditCard, color: 'var(--tertiary)' },
    {
      label: 'Faturamento',
      value: revenueValue,
      icon: CreditCard, // Using CreditCard since TrendingUp isn't imported
      color: '#15803d',
      format: (v: number) =>
        v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 }),
    },
  ];

  const tabs: { id: Tab; label: string; icon: typeof Users }[] = [
    { id: 'customers', label: 'Clientes', icon: Users },
    { id: 'payments', label: 'Pagamentos', icon: CreditCard },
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
                {tab.id === 'customers' ? customers.length : payments.length}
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
        {activeTab === 'customers' && (
          <DataTable
            columns={customerColumns}
            data={customers}
            loading={loading}
            searchPlaceholder="Buscar clientes..."
            emptyMessage="Nenhum cliente encontrado."
            emptyIcon={<Users size={40} strokeWidth={1.2} />}
          />
        )}
        {activeTab === 'payments' && (
          <DataTable
            columns={paymentColumns}
            data={payments}
            loading={loading}
            searchPlaceholder="Buscar pagamentos..."
            emptyMessage="Nenhum pagamento encontrado."
            emptyIcon={<CreditCard size={40} strokeWidth={1.2} />}
          />
        )}
      </div>
    </>
  );
}
