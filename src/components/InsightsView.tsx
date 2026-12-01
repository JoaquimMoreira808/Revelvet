import { useEffect, useState } from 'react';
import { Lightbulb, Clock, FileText, TrendingUp, Search, Trash2, ChevronDown, ChevronUp, Download } from 'lucide-react';
import { useConfirm } from './ConfirmDialog';

interface Insight {
  id: number;
  name: string;
  description: string;
  created_at: string;
}

type DateFilter = 'all' | 'today' | 'week' | 'month';

const DATE_FILTERS: { value: DateFilter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'today', label: 'Hoje' },
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mês' },
];

function isWithin(dateStr: string, filter: DateFilter): boolean {
  if (filter === 'all') return true;
  const d = new Date(dateStr);
  const now = new Date();
  if (filter === 'today') return d.toDateString() === now.toDateString();
  if (filter === 'week') return (now.getTime() - d.getTime()) <= 7 * 86400000;
  if (filter === 'month') return (now.getTime() - d.getTime()) <= 30 * 86400000;
  return true;
}

export function InsightsView() {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  const confirm = useConfirm();

  useEffect(() => {
    fetch('/api/insights')
      .then(res => res.json())
      .then(data => {
        if (data.insights) setInsights(data.insights);
        else setError('Falha ao carregar os insights.');
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const formatDate = (dateStr: string) => {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    }).format(new Date(dateStr));
  };

  const handleDelete = async (id: number) => {
    const ok = await confirm({
      title: 'Remover insight',
      message: 'Este insight será removido permanentemente. Deseja continuar?',
      confirmLabel: 'Remover',
    });
    if (!ok) return;
    await fetch(`/api/insights/${id}`, { method: 'DELETE' });
    setInsights(prev => prev.filter(i => i.id !== id));
  };

  const handleExport = (insight: Insight) => {
    const blob = new Blob([`${insight.name}\n${'─'.repeat(60)}\n${insight.description}\n\nGerado em: ${formatDate(insight.created_at)}`], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `insight-${insight.id}-${insight.name.replace(/\s+/g, '-').toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleExpand = (id: number) => {
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const filtered = insights.filter(i =>
    isWithin(i.created_at, dateFilter) &&
    (i.name.toLowerCase().includes(query.toLowerCase()) ||
      i.description.toLowerCase().includes(query.toLowerCase()))
  );

  return (
    <div className="agents-view">
      <div className="agents-header">
        <div className="agents-title-group">
          <div className="agents-icon-wrapper">
            <Lightbulb className="agents-icon" size={24} />
          </div>
          <div>
            <h1 className="agents-title">Insights de Negócio</h1>
            <p className="agents-subtitle">
              Relatórios executivos gerados autonomamente pelo Orquestrador via Pirâmide de Minto.
            </p>
          </div>
        </div>
        {!loading && !error && insights.length > 0 && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            backgroundColor: 'rgba(251,54,64,0.12)',
            border: '1px solid rgba(251,54,64,0.25)',
            borderRadius: '8px', padding: '0.5rem 1rem',
          }}>
            <TrendingUp size={16} color="var(--primary)" />
            <span style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '0.875rem' }}>
              {insights.length} {insights.length === 1 ? 'análise' : 'análises'}
            </span>
          </div>
        )}
      </div>

      {!loading && !error && insights.length > 0 && (
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          {/* Search */}
          <div style={{ position: 'relative', flex: 1, minWidth: '200px' }}>
            <Search size={16} style={{
              position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)',
              color: 'var(--on-surface-variant)', pointerEvents: 'none',
            }} />
            <input
              type="text"
              placeholder="Pesquisar insights..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              style={{
                width: '100%', boxSizing: 'border-box',
                padding: '0.75rem 1rem 0.75rem 2.75rem',
                backgroundColor: 'var(--surface-container-lowest)',
                border: '1px solid var(--outline-variant)',
                borderRadius: '10px', color: 'var(--text-inverse)',
                fontSize: '0.9375rem', outline: 'none',
                transition: 'border-color 250ms cubic-bezier(0.4,0,0.2,1)',
              }}
              onFocus={e => e.target.style.borderColor = 'var(--primary)'}
              onBlur={e => e.target.style.borderColor = 'var(--outline-variant)'}
            />
          </div>

          {/* Date filter pills */}
          <div style={{ display: 'flex', gap: '0.375rem', alignItems: 'center' }}>
            {DATE_FILTERS.map(f => (
              <button
                key={f.value}
                onClick={() => setDateFilter(f.value)}
                style={{
                  padding: '0.5rem 1rem', borderRadius: '20px', border: 'none',
                  cursor: 'pointer', fontSize: '0.8125rem', fontWeight: 600,
                  transition: 'all 250ms cubic-bezier(0.4,0,0.2,1)',
                  backgroundColor: dateFilter === f.value ? 'var(--primary)' : 'var(--surface-container-lowest)',
                  color: dateFilter === f.value ? '#fff' : 'var(--on-surface-variant)',
                  outline: dateFilter === f.value ? 'none' : '1px solid var(--outline-variant)',
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {[1, 2, 3].map(i => (
              <div key={i} style={{
                height: '160px', borderRadius: '14px',
                background: 'linear-gradient(90deg, var(--surface-container-lowest) 25%, var(--surface-container-low) 50%, var(--surface-container-lowest) 75%)',
                backgroundSize: '200% 100%',
                animation: 'shimmer 1.5s infinite',
              }} />
            ))}
          </div>
        ) : error ? (
          <p style={{ color: 'var(--primary)' }}>{error}</p>
        ) : insights.length === 0 ? (
          <div style={{
            padding: '3rem 2rem', textAlign: 'center',
            backgroundColor: 'var(--surface-container-lowest)',
            borderRadius: '14px', border: '1px solid var(--outline-variant)',
          }}>
            <FileText size={40} color="var(--on-surface-variant)" style={{ marginBottom: '1rem', opacity: 0.5 }} />
            <p style={{ color: 'var(--text-inverse)', fontWeight: 600 }}>Nenhum insight gerado ainda.</p>
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem', marginTop: '0.5rem' }}>
              Faça perguntas analíticas no chat para gerar relatórios detalhados.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{
            padding: '3rem 2rem', textAlign: 'center',
            backgroundColor: 'var(--surface-container-lowest)',
            borderRadius: '14px', border: '1px solid var(--outline-variant)',
          }}>
            <Search size={36} color="var(--on-surface-variant)" style={{ marginBottom: '1rem', opacity: 0.4 }} />
            <p style={{ color: 'var(--text-inverse)', fontWeight: 600 }}>Nenhum resultado encontrado.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {filtered.map((insight, idx) => {
              const isOpen = expanded.has(insight.id);
              const preview = insight.description.slice(0, 280);
              const needsExpand = insight.description.length > 280;
              return (
                <div key={insight.id} style={{
                  backgroundColor: 'var(--surface-container-lowest)',
                  borderRadius: '14px',
                  border: '1px solid var(--outline-variant)',
                  overflow: 'hidden',
                  boxShadow: 'var(--shadow-md)',
                }}>
                  {/* Header */}
                  <div style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '1.25rem 1.5rem',
                    borderBottom: '1px solid var(--outline-variant)',
                    background: 'linear-gradient(135deg, rgba(251,54,64,0.08) 0%, transparent 60%)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{
                        width: '32px', height: '32px', borderRadius: '8px',
                        background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-hover) 100%)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        flexShrink: 0,
                      }}>
                        <span style={{ color: '#fff', fontSize: '0.75rem', fontWeight: 700 }}>#{insights.length - idx}</span>
                      </div>
                      <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-inverse)', margin: 0 }}>
                        {insight.name}
                      </h3>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{
                        display: 'flex', alignItems: 'center', gap: '0.4rem',
                        color: 'var(--on-surface-variant)', fontSize: '0.8rem',
                        backgroundColor: 'var(--surface-container-low)',
                        padding: '0.3rem 0.75rem', borderRadius: '20px',
                        border: '1px solid var(--outline-variant)',
                      }}>
                        <Clock size={12} />
                        <span>{formatDate(insight.created_at)}</span>
                      </div>
                      <button onClick={() => handleExport(insight)} title="Exportar" style={{
                        background: 'none', border: '1px solid var(--outline-variant)',
                        borderRadius: '8px', padding: '0.3rem 0.5rem',
                        cursor: 'pointer', color: 'var(--on-surface-variant)',
                        display: 'flex', alignItems: 'center', transition: 'color 150ms',
                      }}
                        onMouseOver={e => (e.currentTarget.style.color = 'var(--text-inverse)')}
                        onMouseOut={e => (e.currentTarget.style.color = 'var(--on-surface-variant)')}
                      >
                        <Download size={14} />
                      </button>
                      <button onClick={() => handleDelete(insight.id)} title="Deletar" style={{
                        background: 'none', border: '1px solid var(--outline-variant)',
                        borderRadius: '8px', padding: '0.3rem 0.5rem',
                        cursor: 'pointer', color: 'var(--on-surface-variant)',
                        display: 'flex', alignItems: 'center', transition: 'color 150ms',
                      }}
                        onMouseOver={e => (e.currentTarget.style.color = 'var(--primary)')}
                        onMouseOut={e => (e.currentTarget.style.color = 'var(--on-surface-variant)')}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Body */}
                  <div style={{ padding: '1.5rem' }}>
                    <p style={{
                      color: 'var(--on-surface-variant)',
                      fontSize: '0.9375rem', lineHeight: '1.75',
                      margin: 0, whiteSpace: 'pre-wrap',
                    }}>
                      {isOpen || !needsExpand ? insight.description : `${preview}…`}
                    </p>
                    {needsExpand && (
                      <button onClick={() => toggleExpand(insight.id)} style={{
                        marginTop: '0.75rem', background: 'none', border: 'none',
                        cursor: 'pointer', color: 'var(--primary)',
                        fontSize: '0.875rem', fontWeight: 600,
                        display: 'flex', alignItems: 'center', gap: '0.25rem', padding: 0,
                      }}>
                        {isOpen ? <><ChevronUp size={14} /> Ver menos</> : <><ChevronDown size={14} /> Ver mais</>}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}