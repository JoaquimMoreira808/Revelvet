import { useState, useEffect, useCallback } from 'react';
import { Calendar, AlertCircle } from 'lucide-react';
import { createColumnHelper } from '@tanstack/react-table';
import { DataTable } from './DataTable';
import { DataStats, type DataMetric } from './DataStats';

interface GenericEvent {
  id: string | number;
  title: string;
  start_time: string;
  end_time: string;
  status: string;
}

function formatDate(dateStr: string) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return dateStr;
  }
}

const eventHelper = createColumnHelper<GenericEvent>();
const eventColumns = [
  eventHelper.accessor('title', {
    header: 'Título',
    cell: info => <strong>{info.getValue() || '—'}</strong>,
  }),
  eventHelper.accessor('start_time', {
    header: 'Início',
    cell: info => formatDate(info.getValue()),
  }),
  eventHelper.accessor('end_time', {
    header: 'Fim',
    cell: info => formatDate(info.getValue()),
  }),
  eventHelper.accessor('status', {
    header: 'Status',
    cell: info => {
      const status = info.getValue() || '—';
      const color = status.toLowerCase() === 'accepted' ? '#15803d' : 'var(--primary)';
      return (
        <span
          className="data-table__badge"
          style={{ '--badge-color': color } as React.CSSProperties}
        >
          {status}
        </span>
      );
    },
  }),
];

export function AgendaView({ refreshTrigger }: { refreshTrigger: number }) {
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<GenericEvent[]>([]);
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/generic/agenda_events');
      const data = await res.json();
      if (data.error) {
        setError(data.error);
        setEvents([]);
      } else {
        setEvents(data.data || []);
      }
    } catch (e: any) {
      setError(e.message);
      setEvents([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData, refreshTrigger]);

  const metrics: DataMetric[] = [
    { label: 'Eventos Agendados', value: events.length, icon: Calendar, color: 'var(--primary)' },
  ];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', width: '100%' }}>
        <DataStats metrics={metrics} loading={loading} />
      </div>

      {error && (
        <div className="integracoes__error" style={{ marginBottom: '1rem' }}>
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="integracoes__table-area">
        <DataTable
          columns={eventColumns}
          data={events}
          loading={loading}
          searchPlaceholder="Buscar eventos..."
          emptyMessage="Nenhum evento encontrado na agenda."
          emptyIcon={<Calendar size={40} strokeWidth={1.2} />}
        />
      </div>
    </>
  );
}
