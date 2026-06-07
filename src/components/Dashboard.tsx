import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Activity, Server, Zap, Clock } from 'lucide-react';

const requestData = [
  { time: '00:00', reqs: 120, latency: 45 },
  { time: '04:00', reqs: 85, latency: 42 },
  { time: '08:00', reqs: 450, latency: 65 },
  { time: '12:00', reqs: 980, latency: 120 },
  { time: '16:00', reqs: 850, latency: 95 },
  { time: '20:00', reqs: 520, latency: 55 },
  { time: '24:00', reqs: 200, latency: 48 },
];

const integrationData = [
  { name: 'HubSpot', calls: 4500 },
  { name: 'Stripe', calls: 3200 },
  { name: 'Zendesk', calls: 1800 },
  { name: 'Slack', calls: 850 },
];

export function Dashboard() {
  return (
    <section className="dashboard" id="dashboard-page">
      <h1 className="dashboard__greeting">
        Bem vindo,{' '}
        <span className="dashboard__greeting-name">Revelvet</span>.
      </h1>
      <p className="dashboard__subtitle" style={{ marginBottom: '2rem' }}>
        Aqui está o resumo do seu painel. Tudo sob controle.
      </p>

      {/* Stats Grid */}
      <div className="dashboard__stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        {[
          { label: 'Total de Requisições', value: '12.4k', icon: Activity, color: '#ad282f' },
          { label: 'Latência Média', value: '64ms', icon: Clock, color: '#ad282f' },
          { label: 'Uso de API', value: '84%', icon: Zap, color: '#ad282f' },
          { label: 'Servidores Ativos', value: '4/4', icon: Server, color: '#ad282f' },
        ].map((stat, i) => (
          <div key={i} className="dashboard__stat-card" style={{ background: 'var(--bg-card)', color: 'var(--text-inverse)', padding: '1.5rem', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ backgroundColor: `${stat.color}15`, color: stat.color, padding: '0.75rem', borderRadius: 'var(--radius-sm)' }}>
              <stat.icon size={24} />
            </div>
            <div>
              <div style={{ fontSize: 'var(--label-md)', color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 500 }}>{stat.label}</div>
              <div style={{ fontSize: 'var(--headline-md)', fontWeight: 700, fontFamily: 'var(--font-display)' }}>{stat.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="dashboard__charts-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
        
        {/* Line Chart */}
        <div className="dashboard__chart-card" style={{ background: 'var(--bg-card)', color: 'var(--text-inverse)', padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <h3 style={{ fontSize: 'var(--title-md)', fontWeight: 600, marginBottom: '1.5rem', fontFamily: 'var(--font-display)' }}>Volume de Requisições (24h)</h3>
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={requestData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--hover-card)" vertical={false} />
                <XAxis dataKey="time" stroke="var(--on-surface-variant)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--on-surface-variant)" fontSize={12} tickLine={false} axisLine={false} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: 'var(--surface-container-high)', border: 'none', borderRadius: 'var(--radius-sm)', color: 'var(--text-inverse)' }}
                  itemStyle={{ color: 'var(--primary)' }}
                />
                <Line type="monotone" dataKey="reqs" stroke="var(--primary)" strokeWidth={3} dot={{ fill: 'var(--primary)', strokeWidth: 2, r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Chart */}
        <div className="dashboard__chart-card" style={{ background: 'var(--bg-card)', color: 'var(--text-inverse)', padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <h3 style={{ fontSize: 'var(--title-md)', fontWeight: 600, marginBottom: '1.5rem', fontFamily: 'var(--font-display)' }}>Consumo por Integração</h3>
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={integrationData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--hover-card)" vertical={false} />
                <XAxis dataKey="name" stroke="var(--on-surface-variant)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--on-surface-variant)" fontSize={12} tickLine={false} axisLine={false} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: 'var(--surface-container-high)', border: 'none', borderRadius: 'var(--radius-sm)', color: 'var(--text-inverse)' }}
                  cursor={{ fill: 'var(--hover-card)' }}
                />
                <Bar dataKey="calls" fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </section>
  );
}
