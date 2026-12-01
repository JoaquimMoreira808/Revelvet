import { useData } from './DataContext';
import {
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Users, DollarSign, Briefcase, CreditCard, TrendingUp, Target, AlertCircle, CheckCircle } from 'lucide-react';

const STAGE_LABELS: Record<string, string> = {
  closedwon: 'Fechado',
  closedlost: 'Perdido',
  presentationscheduled: 'Apresentação',
  appointmentscheduled: 'Reunião',
  contractsent: 'Contrato Enviado',
  qualifiedtobuy: 'Qualificado',
  decisionmakerboughtin: 'Decisor Engajado',
  unknown: 'Desconhecido',
};

const STATUS_LABELS: Record<string, string> = {
  succeeded: 'Aprovado',
  pending: 'Pendente',
  failed: 'Falhou',
  canceled: 'Cancelado',
  requires_action: 'Ação Necessária',
  requires_payment_method: 'Sem Método',
  unknown: 'Desconhecido',
};

const PIE_COLORS = ['#238345', '#438f5e', '#659f7a', '#86af96', '#a5bfae'];
const NEGATIVE_COLOR = '#d98f95';
const MONTHS_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

const translate = (map: Record<string, string>, key: string) =>
  map[key] ?? key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

const fmtCurrency = (n: number) =>
  n >= 1_000_000 ? `R$ ${(n / 1_000_000).toFixed(1)}M`
  : n >= 1000 ? `R$ ${(n / 1000).toFixed(1)}k`
  : `R$ ${n.toFixed(0)}`;

const cardStyle = {
  background: 'var(--bg-card)',
  color: 'var(--text-inverse)',
  padding: '1.5rem',
  borderRadius: 'var(--radius-md)',
};

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 style={{ fontSize: 'var(--title-md)', fontWeight: 600, marginBottom: '1.5rem', fontFamily: 'var(--font-display)' }}>
      {children}
    </h3>
  );
}

export function Dashboard() {
  const { contacts, deals, payments, loading } = useData();

  // ── Derived metrics ──────────────────────────────────────────────────
  const wonDeals = deals.filter(d => d.dealstage === 'closedwon');
  const lostDeals = deals.filter(d => d.dealstage === 'closedlost');
  const revenue = payments.filter(p => p.status === 'succeeded').reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const lostRevenue = payments.filter(p => p.status === 'failed' || p.status === 'canceled').reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const conversionRate = deals.length > 0 ? Math.round((wonDeals.length / deals.length) * 100) : 0;
  const avgTicket = wonDeals.length > 0
    ? wonDeals.reduce((s, d) => s + (Number(d.amount) || 0), 0) / wonDeals.length
    : 0;
  const approvedPayments = payments.filter(p => p.status === 'succeeded').length;
  const approvalRate = payments.length > 0 ? Math.round((approvedPayments / payments.length) * 100) : 0;

  // ── Charts data ──────────────────────────────────────────────────────

  // Deals por estágio (bar)
  const stageMap: Record<string, number> = {};
  deals.forEach(d => {
    const s = d.dealstage || 'unknown';
    stageMap[s] = (stageMap[s] || 0) + 1;
  });
  const dealChart = Object.entries(stageMap).map(([name, value]) => ({ name: translate(STAGE_LABELS, name), value, negative: name === 'closedlost' }));

  // Pagamentos por status (bar)
  const statusMap: Record<string, number> = {};
  payments.forEach(p => {
    const s = p.status || 'unknown';
    statusMap[s] = (statusMap[s] || 0) + 1;
  });
  const paymentChart = Object.entries(statusMap).map(([name, calls]) => ({ name: translate(STATUS_LABELS, name), calls, negative: name === 'failed' || name === 'canceled' }));

  // Receita por mês (line)
  const revenueByMonth: Record<string, number> = {};
  payments.filter(p => p.status === 'succeeded').forEach(p => {
    const ts = Number(p.createdate);
    const d = ts > 1e10 ? new Date(ts * 1000) : new Date(ts);
    if (isNaN(d.getTime())) return;
    const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
    revenueByMonth[key] = (revenueByMonth[key] || 0) + (Number(p.amount) || 0);
  });
  const revenueChart = Object.entries(revenueByMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-8)
    .map(([key, value]) => {
      const [, m] = key.split('-');
      return { name: MONTHS_PT[Number(m)], value };
    });

  // Deals por pipeline (pie)
  const pipelineMap: Record<string, number> = {};
  deals.forEach(d => {
    const p = d.pipeline || 'default';
    pipelineMap[p] = (pipelineMap[p] || 0) + 1;
  });
  const pipelineChart = Object.entries(pipelineMap).map(([name, value]) => ({ name, value }));

  // Top 5 deals por valor
  const topDeals = [...deals]
    .filter(d => Number(d.amount) > 0)
    .sort((a, b) => Number(b.amount) - Number(a.amount))
    .slice(0, 5);

  // ── Stat cards ───────────────────────────────────────────────────────
  const statCards = [
    { label: 'Contatos CRM', value: contacts.length, icon: Users, format: String, color: '#238345' },
    { label: 'Negócios Ativos', value: deals.length, icon: Briefcase, format: String, color: '#238345' },
    { label: 'Receita Confirmada', value: revenue, icon: DollarSign, format: fmtCurrency, color: '#238345' },
    { label: 'Transações', value: payments.length, icon: CreditCard, format: String, color: '#238345' },
    { label: 'Deals Fechados', value: wonDeals.length, icon: CheckCircle, format: String, color: '#238345' },
    { label: 'Taxa de Conversão', value: conversionRate, icon: Target, format: (v: number) => `${v}%`, color: '#238345' },
    { label: 'Ticket Médio', value: avgTicket, icon: TrendingUp, format: fmtCurrency, color: '#238345' },
    { label: 'Receita Perdida', value: lostRevenue, icon: AlertCircle, format: fmtCurrency, color: NEGATIVE_COLOR },
  ];

  const tooltipStyle = {
    contentStyle: {
      backgroundColor: 'var(--surface-container-high)',
      border: 'none',
      borderRadius: 'var(--radius-sm)',
      color: 'var(--text-inverse)',
    },
    cursor: { fill: 'var(--hover-card)' },
  };

  return (
    <section className="dashboard" id="dashboard-page">
      <h1 className="dashboard__greeting">
        Bem vindo,{' '}
        <span className="dashboard__greeting-name">Revelvet</span>.
      </h1>
      <p className="dashboard__subtitle" style={{ marginBottom: '2rem' }}>
        Dados em tempo real das suas integrações.
      </p>

      {/* Stats Grid — 4 cols */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        {statCards.map((stat) => (
          <div key={stat.label} style={{ ...cardStyle, display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ backgroundColor: `${stat.color}1a`, color: stat.color, padding: '0.75rem', borderRadius: 'var(--radius-sm)', flexShrink: 0 }}>
              <stat.icon size={22} />
            </div>
            <div>
              <div style={{ fontSize: 'var(--label-md)', color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 500 }}>
                {stat.label}
              </div>
              <div style={{ fontSize: 'var(--headline-md)', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
                {loading ? '—' : stat.format(stat.value)}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Row 1: Receita por mês + Deals por estágio */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
        <div style={cardStyle}>
          <SectionTitle>Receita por Mês</SectionTitle>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenueChart} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--hover-card)" vertical={false} />
                <XAxis dataKey="name" stroke="var(--on-surface-variant)" fontSize={13} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--on-surface-variant)" fontSize={13} tickLine={false} axisLine={false} tickFormatter={v => fmtCurrency(v)} width={88} />
                <RechartsTooltip {...tooltipStyle} formatter={(v: any) => [fmtCurrency(Number(v)), 'Receita']} />
                <Line type="monotone" dataKey="value" stroke="#238345" strokeWidth={2.5} dot={{ fill: '#238345', r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div style={cardStyle}>
          <SectionTitle>Negócios por Estágio</SectionTitle>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dealChart} margin={{ top: 5, right: 20, bottom: 40, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--hover-card)" vertical={false} />
                <XAxis dataKey="name" stroke="var(--on-surface-variant)" fontSize={13} tickLine={false} axisLine={false} angle={-30} textAnchor="end" />
                <YAxis stroke="var(--on-surface-variant)" fontSize={13} tickLine={false} axisLine={false} allowDecimals={false} />
                <RechartsTooltip {...tooltipStyle} />
                <Bar dataKey="value" fill="#238345" radius={[4, 4, 0, 0]}>
                  {dealChart.map(item => <Cell key={item.name} fill={item.negative ? NEGATIVE_COLOR : '#238345'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Pagamentos por status + Pipeline pie + Taxa de aprovação */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
        <div style={cardStyle}>
          <SectionTitle>Pagamentos por Status</SectionTitle>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={paymentChart} margin={{ top: 5, right: 20, bottom: 20, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--hover-card)" vertical={false} />
                <XAxis dataKey="name" stroke="var(--on-surface-variant)" fontSize={13} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--on-surface-variant)" fontSize={13} tickLine={false} axisLine={false} allowDecimals={false} />
                <RechartsTooltip {...tooltipStyle} />
                <Bar dataKey="calls" fill="#238345" radius={[4, 4, 0, 0]}>
                  {paymentChart.map(item => <Cell key={item.name} fill={item.negative ? NEGATIVE_COLOR : '#238345'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div style={cardStyle}>
          <SectionTitle>Deals por Pipeline</SectionTitle>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pipelineChart} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3} stroke="var(--bg-card)" dataKey="value">
                  {pipelineChart.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip contentStyle={{ backgroundColor: 'var(--surface-container-high)', border: 'none', borderRadius: 'var(--radius-sm)', color: 'var(--text-inverse)' }} />
                <Legend wrapperStyle={{ fontSize: 13, color: 'var(--on-surface-variant)' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div style={cardStyle}>
          <SectionTitle>Saúde Financeira</SectionTitle>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Approval rate */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                <span style={{ fontSize: 'var(--label-md)', color: 'var(--on-surface-variant)' }}>Taxa de Aprovação</span>
                <span style={{ fontWeight: 700, color: '#238345' }}>{loading ? '—' : `${approvalRate}%`}</span>
              </div>
              <div style={{ height: 8, background: 'var(--hover-card)', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${approvalRate}%`, background: '#238345', borderRadius: 4, transition: 'width 0.6s ease' }} />
              </div>
            </div>
            {/* Conversion rate */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                <span style={{ fontSize: 'var(--label-md)', color: 'var(--on-surface-variant)' }}>Conversão de Deals</span>
                <span style={{ fontWeight: 700, color: '#238345' }}>{loading ? '—' : `${conversionRate}%`}</span>
              </div>
              <div style={{ height: 8, background: 'var(--hover-card)', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${conversionRate}%`, background: '#238345', borderRadius: 4, transition: 'width 0.6s ease' }} />
              </div>
            </div>
            {/* Won vs Lost */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.25rem' }}>
              <div style={{ background: 'rgba(102,187,106,0.1)', borderRadius: 'var(--radius-sm)', padding: '0.75rem', textAlign: 'center' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#238345', fontFamily: 'var(--font-display)' }}>{loading ? '—' : wonDeals.length}</div>
                <div style={{ fontSize: 'var(--label-sm)', color: 'var(--on-surface-variant)' }}>Ganhos</div>
              </div>
              <div style={{ background: '#f1e2e4', borderRadius: 'var(--radius-sm)', padding: '0.75rem', textAlign: 'center' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#87545a', fontFamily: 'var(--font-display)' }}>{loading ? '—' : lostDeals.length}</div>
                <div style={{ fontSize: 'var(--label-sm)', color: 'var(--on-surface-variant)' }}>Perdidos</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Top deals */}
      <div style={cardStyle}>
        <SectionTitle>Top 5 Negócios por Valor</SectionTitle>
        {loading ? (
          <p style={{ color: 'var(--on-surface-variant)' }}>Carregando...</p>
        ) : topDeals.length === 0 ? (
          <p style={{ color: 'var(--on-surface-variant)' }}>Nenhum negócio com valor registrado.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--hover-card)' }}>
                {['#', 'Negócio', 'Estágio', 'Valor', 'Fechamento'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '0.5rem 0.75rem', fontSize: 'var(--label-sm)', color: 'var(--on-surface-variant)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {topDeals.map((d, i) => (
                <tr key={i} style={{ borderBottom: '1px solid var(--hover-card)' }}>
                  <td style={{ padding: '0.75rem', color: 'var(--on-surface-variant)', fontSize: 'var(--label-md)' }}>{i + 1}</td>
                  <td style={{ padding: '0.75rem', fontWeight: 500 }}>{d.dealname || '—'}</td>
                  <td style={{ padding: '0.75rem' }}>
                    <span style={{
                      fontSize: 'var(--label-sm)', padding: '0.2rem 0.6rem', borderRadius: 999,
                      background: d.dealstage === 'closedlost' ? '#f1e2e4' : 'rgba(35,131,69,0.1)',
                      color: d.dealstage === 'closedlost' ? '#87545a' : '#238345',
                    }}>
                      {translate(STAGE_LABELS, d.dealstage || 'unknown')}
                    </span>
                  </td>
                  <td style={{ padding: '0.75rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>{fmtCurrency(Number(d.amount))}</td>
                  <td style={{ padding: '0.75rem', color: 'var(--on-surface-variant)', fontSize: 'var(--label-md)' }}>
                    {d.closedate ? new Date(d.closedate).toLocaleDateString('pt-BR') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
