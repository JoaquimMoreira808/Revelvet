import { useEffect, useState } from 'react';
import { Bot, Lightbulb, Clock, CheckCircle } from 'lucide-react';

interface Insight {
  id: number;
  name: string;
  description: string;
  created_at: string;
}

export function InsightsView() {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/insights')
      .then(res => res.json())
      .then(data => {
        if (data.insights) {
          setInsights(data.insights);
        } else {
          setError('Falha ao carregar os insights.');
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(d);
  };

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
              Relatórios executivos e análises profundas geradas de forma autônoma pelo Orquestrador.
            </p>
          </div>
        </div>
      </div>



      <div style={{ marginTop: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-inverse)', marginBottom: '1rem' }}>
          Histórico de Análises
        </h2>

        {loading ? (
          <p style={{ color: 'var(--on-surface-variant)' }}>Carregando insights...</p>
        ) : error ? (
          <p style={{ color: 'var(--primary)' }}>{error}</p>
        ) : insights.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: 'var(--surface-container-lowest)', borderRadius: '12px', border: '1px solid var(--outline-variant)' }}>
            <p style={{ color: 'var(--text-inverse)' }}>Nenhum insight foi gerado ainda.</p>
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem', marginTop: '0.5rem' }}>
              Faça perguntas analíticas no chat para gerar relatórios detalhados.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {insights.map(insight => (
              <div key={insight.id} style={{ 
                backgroundColor: 'var(--surface)', 
                borderRadius: '12px', 
                border: '1px solid var(--outline-variant)',
                padding: '1.5rem',
                boxShadow: 'var(--shadow-md)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                  <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-inverse)' }}>
                    {insight.name}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>
                    <Clock size={14} />
                    <span>{formatDate(insight.created_at)}</span>
                  </div>
                </div>
                
                <div style={{ 
                  color: 'var(--on-surface-variant)', 
                  fontSize: '0.9375rem', 
                  lineHeight: '1.6',
                  whiteSpace: 'pre-wrap',
                  backgroundColor: 'var(--surface-container-lowest)',
                  padding: '1rem',
                  borderRadius: '8px',
                  border: '1px solid var(--outline-variant)',
                  fontFamily: 'monospace'
                }}>
                  {insight.description}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
