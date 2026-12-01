import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Building2, Save, Loader2, Check, Wallet, Sparkles, Pencil } from 'lucide-react';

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
  name: '', industry: '', description: '', mainProducts: '',
  targetMarket: '', teamSize: '', annualRevenue: '', strategicGoals: '',
  revenueModel: '', paymentRecurrence: '', averageTicket: '', about: '', pricingNotes: '',
};

type TabId = 'geral' | 'receita';

function Field({
  label, hint, children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)', letterSpacing: '0.01em' }}>
        {label}
        <Pencil size={14} strokeWidth={1.6} aria-hidden="true" style={{ color: 'var(--text-page-muted)', flexShrink: 0 }} />
      </label>
      {children}
      {hint && (
        <p style={{ fontSize: '0.8125rem', color: 'var(--text-page-muted)', margin: 0, lineHeight: 1.5 }}>
          {hint}
        </p>
      )}
    </div>
  );
}

function Input({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      style={{
        background: 'var(--bg-card)', color: 'var(--text-inverse)',
        border: '1px solid var(--bg-card)', borderRadius: 'var(--radius-md)',
        padding: '0.875rem 1.125rem', fontSize: '1rem', minHeight: '52px',
        fontFamily: 'var(--font-body)', outline: 'none', width: '100%',
        boxSizing: 'border-box',
        transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
      }}
      onFocus={e => { e.target.style.borderColor = 'var(--primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(251,54,64,0.12)'; }}
      onBlur={e => { e.target.style.borderColor = 'var(--bg-card)'; e.target.style.boxShadow = 'none'; }}
    />
  );
}

function Textarea({ value, onChange, placeholder, rows = 4 }: { value: string; onChange: (v: string) => void; placeholder?: string; rows?: number }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const field = ref.current;
    if (!field) return;
    const resize = () => {
      field.style.height = 'auto';
      field.style.height = `${Math.max(200, field.scrollHeight + 2)}px`;
    };
    resize();
    // Observe the parent width so growing the textarea does not trigger a loop.
    let width = field.parentElement?.clientWidth;
    const widthObserver = new ResizeObserver(() => {
      const next = field.parentElement?.clientWidth;
      if (next !== width) { width = next; resize(); }
    });
    if (field.parentElement) widthObserver.observe(field.parentElement);
    return () => widthObserver.disconnect();
  }, [value]);

  return (
    <textarea
      ref={ref}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      style={{
        background: 'var(--bg-card)', color: 'var(--text-inverse)',
        border: '1px solid var(--bg-card)', borderRadius: 'var(--radius-md)',
        padding: '0.875rem 1.125rem', fontSize: '1rem', minHeight: '52px',
        fontFamily: 'var(--font-body)', outline: 'none', width: '100%',
        boxSizing: 'border-box', resize: 'none', overflow: 'hidden', lineHeight: 1.7,
        transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
      }}
      onFocus={e => { e.target.style.borderColor = 'var(--primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(251,54,64,0.12)'; }}
      onBlur={e => { e.target.style.borderColor = 'var(--bg-card)'; e.target.style.boxShadow = 'none'; }}
    />
  );
}

function Select({ value, onChange, children }: { value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      style={{
        appearance: 'none',
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2362626d' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`,
        backgroundRepeat: 'no-repeat', backgroundPosition: 'right 1rem center',
        background: 'var(--bg-card)', color: 'var(--text-inverse)',
        border: '1px solid var(--bg-card)', borderRadius: 'var(--radius-md)',
        padding: '0.875rem 2.5rem 0.875rem 1.125rem', fontSize: '1rem', minHeight: '52px',
        fontFamily: 'var(--font-body)', outline: 'none', width: '100%',
        boxSizing: 'border-box', cursor: 'pointer',
        transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
      }}
      onFocus={e => { e.target.style.borderColor = 'var(--primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(251,54,64,0.12)'; }}
      onBlur={e => { e.target.style.borderColor = 'var(--bg-card)'; e.target.style.boxShadow = 'none'; }}
    >
      {children}
    </select>
  );
}

export function CompanyView() {
  const [profile, setProfile] = useState<CompanyProfile>(EMPTY_PROFILE);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [snapshot, setSnapshot] = useState(JSON.stringify(EMPTY_PROFILE));
  const [saveError, setSaveError] = useState('');
  const dirty = JSON.stringify(profile) !== snapshot;
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('geral');

  useEffect(() => {
    fetch('/api/company')
      .then(res => res.json())
      .then(data => { if (data?.name !== undefined) { const loaded = { ...EMPTY_PROFILE, ...data }; setProfile(loaded); setSnapshot(JSON.stringify(loaded)); } })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const set = (field: keyof CompanyProfile) => (value: string) => {
    setProfile(prev => ({ ...prev, [field]: value }));
    setSaved(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    const submitted = JSON.stringify(profile);
    try {
      const response = await fetch('/api/company', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: submitted,
      });
      if (!response.ok) throw new Error('Não foi possível salvar. Tente novamente.');
      setSnapshot(submitted);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Não foi possível salvar.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <section className="company-view">
        <div className="company-loading"><Loader2 size={32} className="spin" /></div>
      </section>
    );
  }

  const tabs: { id: TabId; label: string; icon: typeof Building2 }[] = [
    { id: 'geral', label: 'Perfil da Empresa', icon: Building2 },
    { id: 'receita', label: 'Sobre & Modelo de Receita', icon: Wallet },
  ];

  return (
    <section className="company-view" id="company-page">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h1 className="integracoes__title" style={{ marginBottom: '0.5rem' }}>
            <Building2 size={28} strokeWidth={1.8} />
            Contexto da Empresa
          </h1>
          <p className="company-subtitle">
            Estas informações são injetadas nos agentes de IA para contextualizar as análises ao seu negócio.
          </p>
        </div>
      </div>

      <div className="company-editor">
      <p className="company-guidance"><Sparkles size={18} /> Descreva seu negócio e suas prioridades para receber análises mais relevantes.</p>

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

        {activeTab === 'geral' && (
          <div className="company-tab-content">
            <h2 className="company-section-title">Identificação e contexto</h2>

            <div className="company-form__grid">
              <Field label="Nome da Empresa">
                <Input value={profile.name} onChange={set('name')} placeholder="Ex: Revelvet Technologies" />
              </Field>
              <Field label="Setor / Indústria">
                <Input value={profile.industry} onChange={set('industry')} placeholder="Ex: SaaS B2B, Varejo, Consultoria" />
              </Field>
              <Field label="Tamanho da Equipe">
                <Input value={profile.teamSize} onChange={set('teamSize')} placeholder="Ex: 25 colaboradores" />
              </Field>
              <Field label="Faturamento Anual Estimado">
                <Input value={profile.annualRevenue} onChange={set('annualRevenue')} placeholder="Ex: R$ 5M, US$ 2M" />
              </Field>
            </div>

            <Field
              label="Descrição do Negócio"
              hint="Descreva o que a empresa faz, seu modelo de negócio e diferenciais competitivos. Esta é a principal fonte de contexto para os agentes."
            >
              <Textarea
                value={profile.description}
                onChange={set('description')}
                placeholder="Ex: Somos uma plataforma SaaS B2B que automatiza a gestão de contratos para empresas de médio porte. Nosso diferencial é a integração nativa com ERPs e CRMs, reduzindo o tempo de fechamento de contratos em 60%..."
                rows={5}
              />
            </Field>

            <Field
              label="Principais Produtos / Serviços"
              hint="Liste os produtos ou serviços com uma breve descrição de cada. Isso ajuda os agentes a correlacionar receita com ofertas específicas."
            >
              <Textarea
                value={profile.mainProducts}
                onChange={set('mainProducts')}
                placeholder="Ex:&#10;- Plano Starter: gestão de até 50 contratos/mês&#10;- Plano Business: contratos ilimitados + assinatura digital&#10;- Implementação: serviço de onboarding e customização"
                rows={5}
              />
            </Field>

            <Field
              label="Mercado-Alvo"
              hint="Descreva o perfil do cliente ideal (ICP): porte, setor, região, cargo do decisor."
            >
              <Textarea
                value={profile.targetMarket}
                onChange={set('targetMarket')}
                placeholder="Ex: PMEs de tecnologia e serviços no Brasil com 20–200 funcionários. Decisor: CFO ou Head Jurídico. Ticket médio acima de R$ 2k/mês."
                rows={3}
              />
            </Field>

            <Field
              label="Objetivos Estratégicos Atuais"
              hint="Metas do trimestre ou ano. Os agentes usam isso para priorizar recomendações e alertas."
            >
              <Textarea
                value={profile.strategicGoals}
                onChange={set('strategicGoals')}
                placeholder="Ex:&#10;- Crescer MRR em 30% até dezembro&#10;- Reduzir churn mensal para menos de 3%&#10;- Expandir para o mercado colombiano no Q3&#10;- Aumentar NPS de 42 para 60"
                rows={5}
              />
            </Field>

          </div>
        )}

        {activeTab === 'receita' && (
          <div className="company-tab-content">
            <h2 className="company-section-title">História e modelo de receita</h2>

            <Field
              label="Sobre a Empresa"
              hint="História, missão, visão e valores. Contexto cultural que ajuda os agentes a calibrar o tom dos relatórios."
            >
              <Textarea
                value={profile.about}
                onChange={set('about')}
                placeholder="Ex: Fundada em 2019 em São Paulo, a Revelvet nasceu da frustração com processos contratuais lentos em empresas de médio porte. Nossa missão é eliminar a burocracia jurídica do dia a dia das equipes comerciais..."
                rows={6}
              />
            </Field>

            <div className="company-form__grid">
              <Field
                label="Modelo de Receita"
                hint="Como a empresa monetiza seus produtos ou serviços."
              >
                <Select value={profile.revenueModel} onChange={set('revenueModel')}>
                  <option value="">Selecione...</option>
                  <option value="recorrente">Recorrente (Assinatura)</option>
                  <option value="one-time">Venda Única (One-time)</option>
                  <option value="hibrido">Híbrido (Recorrente + One-time)</option>
                  <option value="consumo">Baseado em Consumo (Pay-as-you-go)</option>
                  <option value="freemium">Freemium</option>
                  <option value="licenciamento">Licenciamento</option>
                  <option value="comissao">Comissão / Marketplace</option>
                  <option value="servicos">Prestação de Serviços</option>
                </Select>
              </Field>

              <Field
                label="Recorrência de Pagamento"
                hint="Ciclo de cobrança predominante."
              >
                <Select value={profile.paymentRecurrence} onChange={set('paymentRecurrence')}>
                  <option value="">Selecione...</option>
                  <option value="mensal">Mensal</option>
                  <option value="trimestral">Trimestral</option>
                  <option value="semestral">Semestral</option>
                  <option value="anual">Anual</option>
                  <option value="sob-demanda">Sob Demanda</option>
                  <option value="por-projeto">Por Projeto</option>
                  <option value="nao-recorrente">Não Recorrente</option>
                </Select>
              </Field>
            </div>

            <Field
              label="Ticket Médio"
              hint="Valor médio por cliente ou contrato. Usado pelos agentes para calcular receita em risco e priorizar contas."
            >
              <Input
                value={profile.averageTicket}
                onChange={set('averageTicket')}
                placeholder="Ex: R$ 2.500/mês, US$ 15.000/contrato anual"
              />
            </Field>

            <Field
              label="Observações sobre Precificação"
              hint="Planos, faixas de preço, descontos por volume, política de reajuste, etc. Quanto mais detalhe, melhor a análise de rentabilidade."
            >
              <Textarea
                value={profile.pricingNotes}
                onChange={set('pricingNotes')}
                placeholder="Ex:&#10;- Plano Starter: R$ 990/mês (até 3 usuários)&#10;- Plano Business: R$ 2.490/mês (usuários ilimitados)&#10;- Desconto de 20% para contratos anuais&#10;- Implementação cobrada à parte: R$ 5.000 (único)"
                rows={6}
              />
            </Field>

          </div>
        )}

        <div className="company-form__actions">
          <button
            type="submit"
            className="company-form__save-btn"
            disabled={saving || !dirty || !profile.name.trim()}
          >
            {saving ? (
              <><Loader2 size={18} className="spin" /> Salvando...</>
            ) : saved ? (
              <><Check size={18} /> Salvo</>
            ) : (
              <><Save size={18} /> Salvar Contexto</>
            )}
          </button>
          <span className="company-save-status" role="status">{saveError || (dirty ? 'Alterações não salvas' : saved ? 'Alterações salvas' : 'Tudo atualizado')}</span>
          {saved && (
            <span className="company-form__saved-text">
              Contexto atualizado. Os agentes já estão usando estas informações.
            </span>
          )}
        </div>
      </form>
      </div>
    </section>
  );
}
