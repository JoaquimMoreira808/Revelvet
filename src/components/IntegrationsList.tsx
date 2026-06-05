import { useState, useEffect, useCallback } from 'react';
import { Cable, ChevronRight, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface IntegrationData {
  id: number;
  name: string;
  slug: string;
  active: number;
}

export function IntegrationsList() {
  const navigate = useNavigate();
  const [integrations, setIntegrations] = useState<IntegrationData[]>([]);
  const [globalStatus, setGlobalStatus] = useState<{ connected: boolean, integration: string } | null>(null);

  const fetchData = useCallback(async () => {
    try {
      // Fetch available integrations
      const res = await fetch('/api/admin/integrations');
      const data = await res.json();
      setIntegrations(data.integrations || []);
      
      // Fetch active connection status
      const statusRes = await fetch('/api/integrations/status');
      const statusData = await statusRes.json();
      setGlobalStatus(statusData);
    } catch (e) {
      console.error('Error fetching integrations', e);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <section className="integrations-list-page" id="integrations-list">
      <div className="integrations-list__header">
        <div>
          <h1 className="integrations-list__title">
            <Cable size={28} strokeWidth={1.8} />
            Central de Integrações
          </h1>
          <p className="integrations-list__subtitle">
            Conecte suas ferramentas favoritas e mantenha seus dados sincronizados em tempo real.
          </p>
        </div>
        <button className="integrations-list__btn-primary">
          <Plus size={18} strokeWidth={2} />
          Nova Integração
        </button>
      </div>

      <div className="integrations-list__grid">
        {integrations.map((integration) => {
          // If this integration is the active one, use the global connection status
          const isActive = integration.active === 1;
          const isConnected = isActive && globalStatus ? globalStatus.connected : false;
          
          return (
            <div 
              key={integration.id} 
              className="integration-card"
              onClick={() => navigate(`/integracoes/${integration.id}`)}
            >
              <div className="integration-card__header">
                <div 
                  className="integration-card__icon-wrapper"
                  style={{ backgroundColor: `#ad282f15`, color: '#ad282f' }}
                >
                  <Cable size={24} strokeWidth={2} />
                </div>
                <div className={`integration-card__status ${
                  isConnected ? 'integration-card__status--connected' : 'integration-card__status--disconnected'
                }`}>
                  <span className="integration-card__status-dot" />
                  {isConnected ? 'Conectado' : 'Desconectado'}
                </div>
              </div>
              
              <h3 className="integration-card__name">{integration.name}</h3>
              <p className="integration-card__description">Sincronize contatos, empresas e negócios automaticamente com o {integration.name}.</p>
              
              <div className="integration-card__footer">
                <span className="integration-card__action-text">
                  {isConnected ? 'Gerenciar dados' : 'Conectar agora'}
                </span>
                <div className="integration-card__arrow">
                  <ChevronRight size={18} strokeWidth={2} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
