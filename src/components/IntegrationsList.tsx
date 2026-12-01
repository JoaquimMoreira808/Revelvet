import { Cable, ChevronRight, Plus, Send, MessageCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useData } from './DataContext';

const META: Record<string, { icon: React.ReactNode; description: string; color: string }> = {
  hubspot: {
    icon: <Cable size={24} strokeWidth={2} />,
    description: 'Sincronize contatos, empresas e negócios do seu CRM em tempo real.',
    color: '#ff7a59',
  },
  stripe: {
    icon: <Cable size={24} strokeWidth={2} />,
    description: 'Acompanhe pagamentos, clientes e transações financeiras.',
    color: '#635bff',
  },
  calcom: {
    icon: <Cable size={24} strokeWidth={2} />,
    description: 'Integre sua agenda e gerencie reuniões e bookings.',
    color: '#111827',
  },
};

const CHANNEL_CARDS = [
  {
    slug: 'telegram',
    name: 'Telegram',
    description: 'Converse com o Cérebro Central diretamente pelo Telegram. Faça perguntas e receba análises executivas em tempo real.',
    color: '#229ED9',
    icon: <Send size={24} strokeWidth={2} />,
    connected: true,
    badge: 'Ativo',
  },
  {
    slug: 'whatsapp',
    name: 'WhatsApp',
    description: 'Em breve: integração com WhatsApp Business para análises e alertas diretamente no seu número.',
    color: '#25D366',
    icon: <MessageCircle size={24} strokeWidth={2} />,
    connected: false,
    disabled: true,
  },
];

function IntegrationCard({
  name, description, color, icon, connected, badge, disabled = false, statusLoading = false, onClick,
}: {
  name: string; description: string; color: string; icon: React.ReactNode;
  connected: boolean; badge?: string; disabled?: boolean; statusLoading?: boolean; onClick?: () => void;
}) {
  const statusLabel = statusLoading ? 'Verificando…' : badge ?? (connected ? 'Conectado' : 'Desconectado');
  const dotClass = statusLoading
    ? 'integration-card__status--loading'
    : connected ? 'integration-card__status--connected' : 'integration-card__status--disconnected';

  return (
    <div
      className="integration-card"
      onClick={disabled ? undefined : onClick}
      style={{ cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.6 : 1 }}
    >
      <div className="integration-card__header">
        <div className="integration-card__icon-wrapper" style={{ backgroundColor: `${color}18`, color }}>
          {icon}
        </div>
        <div className={`integration-card__status ${dotClass}`}>
          <span className="integration-card__status-dot" />
          {statusLabel}
        </div>
      </div>
      <h3 className="integration-card__name">{name}</h3>
      <p className="integration-card__description">{description}</p>
      <div className="integration-card__footer">
        <span className="integration-card__action-text">
          {disabled ? 'Em desenvolvimento' : connected ? 'Gerenciar' : 'Conectar'}
        </span>
        <div className="integration-card__arrow">
          <ChevronRight size={18} strokeWidth={2} />
        </div>
      </div>
    </div>
  );
}

function SectionLabel({ label }: { label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
      <span style={{
        fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase',
        letterSpacing: '0.08em', color: 'var(--text-page-muted)',
      }}>
        {label}
      </span>
      <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.16)' }} />
    </div>
  );
}

export function IntegrationsList() {
  const navigate = useNavigate();
  const { integrations, statusMap, statusLoaded, integrationsLoading, integrationsError } = useData();

  return (
    <section className="integrations-list-page" id="integrations-list">
      <div className="integrations-list__header">
        <div>
          <h1 className="integrations-list__title">
            <Cable size={28} strokeWidth={1.8} />
            Central de Integrações
          </h1>
          <p className="integrations-list__subtitle">
            Conecte suas ferramentas e mantenha seus dados sincronizados em tempo real.
          </p>
        </div>
        <button className="integrations-list__btn-primary">
          <Plus size={18} strokeWidth={2} />
          Nova Integração
        </button>
      </div>

      <div>
        <SectionLabel label="Dados & Produtividade" />
        {integrationsLoading && <p role="status">Carregando integrações…</p>}
        {integrationsError && <p role="alert">{integrationsError}</p>}
        {!integrationsLoading && !integrationsError && integrations.length === 0 && (
          <p>Nenhuma integração cadastrada.</p>
        )}
        <div className="integrations-list__grid">
          {integrations.map(integration => {
            const meta = META[integration.slug];
            return (
              <IntegrationCard
                key={integration.id}
                name={integration.name}
                description={meta?.description ?? `Integração com ${integration.name}.`}
                color={meta?.color ?? '#ad282f'}
                icon={meta?.icon ?? <Cable size={24} />}
                connected={statusMap[integration.slug] ?? false}
                statusLoading={!statusLoaded}
                onClick={() => navigate(`/integracoes/${integration.id}`)}
              />
            );
          })}
        </div>
      </div>

      <div>
        <SectionLabel label="Canais de Comunicação" />
        <div className="integrations-list__grid">
          {CHANNEL_CARDS.map(card => (
            <IntegrationCard
              key={card.slug}
              name={card.name}
              description={card.description}
              color={card.color}
              icon={card.icon}
              connected={card.connected}
              badge={card.badge}
              disabled={card.disabled}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
