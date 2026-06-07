import { useState, useEffect } from 'react';
import { Building2, Save, Loader2, Check, Wallet } from 'lucide-react';

interface CompanyProfile {
  name: string;
  industry: string;
  description: string;
  mainProducts: string;
  targetMarket: string;
  teamSize: string;
  annualRevenue: string;
  strategicGoals: string;
  revenueModel: string;
  paymentRecurrence: string;
  averageTicket: string;
  about: string;
  pricingNotes: string;
}

const EMPTY_PROFILE: CompanyProfile = {
  name: '',
  industry: '',
  description: '',
  mainProducts: '',
  targetMarket: '',
  teamSize: '',
  annualRevenue: '',
  strategicGoals: '',
  revenueModel: '',
  paymentRecurrence: '',
  averageTicket: '',
  about: '',
  pricingNotes: '',
};

type TabId = 'geral' | 'receita';

export function CompanyView() {
  const [profile, setProfile] = useState<CompanyProfile>(EMPTY_PROFILE);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('geral');

  useEffect(() => {
    fetch('/api/company')
      .then(res => res.json())
      .then(data => {
        if (data && data.name !== undefined) {
          setProfile(prev => ({ ...prev, ...data }));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (field: keyof CompanyProfile, value: string) => {
    setProfile(prev => ({ ...prev, [field]: value }));
    setSaved(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch('/api/company', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error('Erro ao salvar perfil:', err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <section className="company-view" id="company-page">
        <div className="company-loading">
          <Loader2 size={32} className="spin" />
        </div>
      </section>
    );
  }

  const tabs: { id: TabId; label: string; icon: typeof Building2 }[] = [
    { id: 'geral', label: 'Perfil da Empresa', icon: Building2 },
    { id: 'receita', label: 'Sobre & Modelo de Receita', icon: Wallet },
  ];

  return (
    <section className="company-view" id="company-page">
      <div className="integracoes__header">
        <h1 className="integracoes__title">
          <Building2 size={28} strokeWidth={1.8} />
          Contexto da Empresa
        </h1>
      </div>

      <p className="company-subtitle">
        Estas informacoes sao injetadas nos agentes de IA para que as analises sejam
        contextualizadas ao seu negocio. Quanto mais detalhado, melhores os insights.
      </p>

      {/* Tabs */}
      <div className="company-tabs">
        {tabs.map(tab => (
          <button
            key={tab.id}
            type="button"
            className={`company-tabs__item ${activeTab === tab.id ? 'company-tabs__item--active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <tab.icon size={16} />
            {tab.label}
          </button>
        ))}
      </div>

      <form className="company-form" onSubmit={handleSave}>

        {/* Tab: Perfil Geral */}
        {activeTab === 'geral' && (
          <div className="company-tab-content">
            <div className="company-form__grid">
              <div className="company-field">
                <label className="company-field__label" htmlFor="company-name">Nome da Empresa</label>
                <input
                  id="company-name"
                  type="text"
                  className="company-field__input"
                  placeholder="Ex: Revelvet Technologies"
                  value={profile.name}
                  onChange={e => handleChange('name', e.target.value)}
                />
              </div>

              <div className="company-field">
                <label className="company-field__label" htmlFor="company-industry">Setor / Industria</label>
                <input
                  id="company-industry"
                  type="text"
                  className="company-field__input"
                  placeholder="Ex: SaaS B2B, Varejo, Consultoria"
                  value={profile.industry}
                  onChange={e => handleChange('industry', e.target.value)}
                />
              </div>

              <div className="company-field">
                <label className="company-field__label" htmlFor="company-team">Tamanho da Equipe</label>
                <input
                  id="company-team"
                  type="text"
                  className="company-field__input"
                  placeholder="Ex: 25 colaboradores"
                  value={profile.teamSize}
                  onChange={e => handleChange('teamSize', e.target.value)}
                />
              </div>

              <div className="company-field">
                <label className="company-field__label" htmlFor="company-revenue">Faturamento Anual Estimado</label>
                <input
                  id="company-revenue"
                  type="text"
                  className="company-field__input"
                  placeholder="Ex: R$ 5M, US$ 2M"
                  value={profile.annualRevenue}
                  onChange={e => handleChange('annualRevenue', e.target.value)}
                />
              </div>
            </div>

            <div className="company-field company-field--full">
              <label className="company-field__label" htmlFor="company-description">Descricao do Negocio</label>
              <textarea
                id="company-description"
                className="company-field__textarea"
                placeholder="Descreva o que a empresa faz, seu modelo de negocio, e diferenciais competitivos..."
                rows={3}
                value={profile.description}
                onChange={e => handleChange('description', e.target.value)}
              />
            </div>

            <div className="company-field company-field--full">
              <label className="company-field__label" htmlFor="company-products">Principais Produtos / Servicos</label>
              <textarea
                id="company-products"
                className="company-field__textarea"
                placeholder="Liste os principais produtos ou servicos oferecidos..."
                rows={2}
                value={profile.mainProducts}
                onChange={e => handleChange('mainProducts', e.target.value)}
              />
            </div>

            <div className="company-field company-field--full">
              <label className="company-field__label" htmlFor="company-target">Mercado-Alvo</label>
              <input
                id="company-target"
                type="text"
                className="company-field__input"
                placeholder="Ex: PMEs de tecnologia no Brasil, Enterprise na America Latina"
                value={profile.targetMarket}
                onChange={e => handleChange('targetMarket', e.target.value)}
              />
            </div>

            <div className="company-field company-field--full">
              <label className="company-field__label" htmlFor="company-goals">Objetivos Estrategicos Atuais</label>
              <textarea
                id="company-goals"
                className="company-field__textarea"
                placeholder="Ex: Aumentar receita em 30%, reduzir churn para menos de 5%, expandir para o mercado europeu..."
                rows={3}
                value={profile.strategicGoals}
                onChange={e => handleChange('strategicGoals', e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Tab: Sobre & Modelo de Receita */}
        {activeTab === 'receita' && (
          <div className="company-tab-content">
            <div className="company-field company-field--full">
              <label className="company-field__label" htmlFor="company-about">Sobre a Empresa</label>
              <textarea
                id="company-about"
                className="company-field__textarea"
                placeholder="Conte a historia da empresa, missao, visao, valores, diferenciais no mercado..."
                rows={4}
                value={profile.about}
                onChange={e => handleChange('about', e.target.value)}
              />
            </div>

            <div className="company-form__grid">
              <div className="company-field">
                <label className="company-field__label" htmlFor="company-revenue-model">Modelo de Receita</label>
                <select
                  id="company-revenue-model"
                  className="company-field__input company-field__select"
                  value={profile.revenueModel}
                  onChange={e => handleChange('revenueModel', e.target.value)}
                >
                  <option value="">Selecione...</option>
                  <option value="recorrente">Recorrente (Assinatura)</option>
                  <option value="one-time">Venda Unica (One-time)</option>
                  <option value="hibrido">Hibrido (Recorrente + One-time)</option>
                  <option value="consumo">Baseado em Consumo (Pay-as-you-go)</option>
                  <option value="freemium">Freemium</option>
                  <option value="licenciamento">Licenciamento</option>
                  <option value="comissao">Comissao / Marketplace</option>
                  <option value="servicos">Prestacao de Servicos</option>
                </select>
              </div>

              <div className="company-field">
                <label className="company-field__label" htmlFor="company-recurrence">Recorrencia de Pagamento</label>
                <select
                  id="company-recurrence"
                  className="company-field__input company-field__select"
                  value={profile.paymentRecurrence}
                  onChange={e => handleChange('paymentRecurrence', e.target.value)}
                >
                  <option value="">Selecione...</option>
                  <option value="mensal">Mensal</option>
                  <option value="trimestral">Trimestral</option>
                  <option value="semestral">Semestral</option>
                  <option value="anual">Anual</option>
                  <option value="sob-demanda">Sob Demanda</option>
                  <option value="por-projeto">Por Projeto</option>
                  <option value="nao-recorrente">Nao Recorrente</option>
                </select>
              </div>

              <div className="company-field">
                <label className="company-field__label" htmlFor="company-ticket">Ticket Medio</label>
                <input
                  id="company-ticket"
                  type="text"
                  className="company-field__input"
                  placeholder="Ex: R$ 2.500/mes, US$ 15.000/contrato"
                  value={profile.averageTicket}
                  onChange={e => handleChange('averageTicket', e.target.value)}
                />
              </div>
            </div>

            <div className="company-field company-field--full">
              <label className="company-field__label" htmlFor="company-pricing">Observacoes sobre Precificacao</label>
              <textarea
                id="company-pricing"
                className="company-field__textarea"
                placeholder="Descreva detalhes relevantes: planos oferecidos, faixas de preco, descontos por volume, politica de cobranca, etc."
                rows={3}
                value={profile.pricingNotes}
                onChange={e => handleChange('pricingNotes', e.target.value)}
              />
            </div>
          </div>
        )}

        <div className="company-form__actions">
          <button
            type="submit"
            className="company-form__save-btn"
            disabled={saving || !profile.name.trim()}
          >
            {saving ? (
              <><Loader2 size={18} className="spin" /> Salvando...</>
            ) : saved ? (
              <><Check size={18} /> Salvo</>
            ) : (
              <><Save size={18} /> Salvar Contexto</>
            )}
          </button>
          {saved && (
            <span className="company-form__saved-text">
              Contexto atualizado. Os agentes ja estao usando estas informacoes.
            </span>
          )}
        </div>
      </form>
    </section>
  );
}
