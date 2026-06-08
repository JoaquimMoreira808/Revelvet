import { useState, useEffect, useCallback } from 'react';
import { Cable, RefreshCw, ArrowLeft, DollarSign, Calendar } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { CrmView } from './CrmView';
import { ErpView } from './ErpView';
import { AgendaView } from './AgendaView';

interface IntegrationInfo {
  id: number;
  name: string;
  slug: string;
  base_url: string;
  active: number;
}

export function Integracoes() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [integration, setIntegration] = useState<IntegrationInfo | null>(null);
  const [loadingInfo, setLoadingInfo] = useState(true);
  const [errorInfo, setErrorInfo] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const fetchIntegrationInfo = useCallback(async () => {
    if (!id) return;
    setLoadingInfo(true);
    setErrorInfo('');
    try {
      const res = await fetch(`/api/admin/integrations/${id}`);
      if (!res.ok) {
        throw new Error('Integração não encontrada');
      }
      const data = await res.json();
      setIntegration(data);
    } catch (e: any) {
      setErrorInfo(e.message);
    } finally {
      setLoadingInfo(false);
    }
  }, [id]);

  useEffect(() => {
    fetchIntegrationInfo();
  }, [fetchIntegrationInfo]);

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  if (loadingInfo) {
    return (
      <section className="integracoes" id="integracoes-page">
        <div className="integracoes__header">Carregando integração...</div>
      </section>
    );
  }

  if (errorInfo || !integration) {
    return (
      <section className="integracoes" id="integracoes-page">
        <div className="integracoes__header">
          <button className="integracoes__back-btn" onClick={() => navigate('/integracoes')}>
            <ArrowLeft size={20} strokeWidth={2} />
          </button>
          <h2>Erro: {errorInfo}</h2>
        </div>
      </section>
    );
  }

  const isERP = integration.slug === 'stripe';
  const isAgenda = integration.slug === 'calcom';
  const Icon = isAgenda ? Calendar : (isERP ? DollarSign : Cable);

  return (
    <section className="integracoes" id="integracoes-page">
      {/* Header */}
      <div className="integracoes__header">
        <div className="integracoes__header-left">
          <button className="integracoes__back-btn" onClick={() => navigate('/integracoes')}>
            <ArrowLeft size={20} strokeWidth={2} />
          </button>
          <h1 className="integracoes__title">
            <Icon size={28} strokeWidth={1.8} />
            {integration.name} {isAgenda ? 'Agenda' : (isERP ? 'ERP' : 'CRM')}
          </h1>
          <div className={`integracoes__status ${integration.active === 1 ? 'integracoes__status--connected' : 'integracoes__status--disconnected'}`}>
            <span className="integracoes__status-dot" />
            {integration.active === 1 ? 'Conectado' : 'Desconectado'}
          </div>
        </div>
        <div className="integracoes__header-actions">
          <button className="integracoes__btn integracoes__btn--secondary" onClick={handleRefresh}>
            <RefreshCw size={16} />
            Atualizar
          </button>
        </div>
      </div>

      {/* Dynamic View Injection */}
      {isAgenda ? (
        <AgendaView refreshTrigger={refreshTrigger} />
      ) : isERP ? (
        <ErpView refreshTrigger={refreshTrigger} />
      ) : (
        <CrmView refreshTrigger={refreshTrigger} />
      )}
    </section>
  );
}
