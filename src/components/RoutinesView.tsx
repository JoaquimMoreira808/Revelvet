import { useEffect, useState } from 'react';
import { Timer, Plus, Trash2, Power, X, Loader2 } from 'lucide-react';
import { useConfirm } from './ConfirmDialog';

interface Routine {
  id: number;
  name: string;
  prompt: string;
  schedule: 'daily' | 'weekly' | 'monthly';
  active: number;
  last_run_at: string | null;
  next_run_at: string | null;
  created_at: string;
}

const SCHEDULE_LABELS: Record<string, string> = {
  daily: 'Diária',
  weekly: 'Semanal',
  monthly: 'Mensal',
};

const SCHEDULE_COLORS: Record<string, string> = {
  daily: '#a85d08',
  weekly: 'var(--primary)',
  monthly: '#8b5cf6',
};

function formatDate(d: string | null) {
  if (!d) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(d));
}

export function RoutinesView() {
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const confirm = useConfirm();

  const load = () =>
    fetch('/api/routines')
      .then(r => r.json())
      .then(d => setRoutines(d.routines ?? []))
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const handleToggle = async (r: Routine) => {
    await fetch(`/api/routines/${r.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: r.active ? 0 : 1 }),
    });
    setRoutines(prev => prev.map(x => x.id === r.id ? { ...x, active: x.active ? 0 : 1 } : x));
  };

  const handleDelete = async (id: number) => {
    const ok = await confirm({
      title: 'Remover rotina',
      message: 'Esta rotina será removida e não será mais executada. Deseja continuar?',
      confirmLabel: 'Remover',
    });
    if (!ok) return;
    await fetch(`/api/routines/${id}`, { method: 'DELETE' });
    setRoutines(prev => prev.filter(r => r.id !== id));
  };

  const handleCreate = async (data: { name: string; prompt: string; schedule: string }) => {
    const res = await fetch('/api/routines', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (json.routine) setRoutines(prev => [json.routine, ...prev]);
    setShowModal(false);
  };

  return (
    <div className="agents-view">
      <div className="agents-header">
        <div className="agents-title-group">
          <div className="agents-icon-wrapper">
            <Timer className="agents-icon" size={24} />
          </div>
          <div>
            <h1 className="agents-title">Rotinas</h1>
            <p className="agents-subtitle">
              Análises agendadas executadas automaticamente pelo Orquestrador.
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowModal(true)}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.625rem 1.25rem',
            background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-hover) 100%)',
            color: '#fff', border: 'none', borderRadius: 'var(--radius-md)',
            fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer',
            transition: 'all var(--transition-normal)',
          }}
          onMouseOver={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.filter = 'brightness(1.1)'; }}
          onMouseOut={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.filter = ''; }}
        >
          <Plus size={16} /> Nova Rotina
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {[1, 2].map(i => (
            <div key={i} style={{
              height: '100px', borderRadius: '14px',
              background: 'linear-gradient(90deg, var(--surface-container-lowest) 25%, var(--surface-container-low) 50%, var(--surface-container-lowest) 75%)',
              backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite',
            }} />
          ))}
        </div>
      ) : routines.length === 0 ? (
        <div style={{
          padding: '3rem 2rem', textAlign: 'center',
          backgroundColor: 'var(--surface-container-lowest)',
          borderRadius: '14px', border: '1px solid var(--outline-variant)',
        }}>
          <Timer size={40} color="var(--on-surface-variant)" style={{ marginBottom: '1rem', opacity: 0.4 }} />
          <p style={{ color: 'var(--text-inverse)', fontWeight: 600 }}>Nenhuma rotina criada.</p>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem', marginTop: '0.5rem' }}>
            Crie uma rotina para automatizar análises recorrentes.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {routines.map(r => (
            <div key={r.id} style={{
              backgroundColor: 'var(--surface-container-lowest)',
              borderRadius: '14px', border: '1px solid var(--outline-variant)',
              overflow: 'hidden', opacity: r.active ? 1 : 0.55,
              transition: 'opacity var(--transition-normal)',
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid var(--outline-variant)',
                background: 'linear-gradient(135deg, rgba(251,54,64,0.06) 0%, transparent 60%)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
                  <span style={{
                    padding: '0.25rem 0.75rem', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700,
                    backgroundColor: `${SCHEDULE_COLORS[r.schedule]}20`,
                    color: SCHEDULE_COLORS[r.schedule],
                    border: `1px solid ${SCHEDULE_COLORS[r.schedule]}40`,
                  }}>
                    {SCHEDULE_LABELS[r.schedule] ?? r.schedule}
                  </span>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--text-inverse)' }}>
                    {r.name}
                  </h3>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={() => handleToggle(r)} title={r.active ? 'Desativar' : 'Ativar'} style={{
                    background: 'none', border: '1px solid var(--outline-variant)',
                    borderRadius: '8px', padding: '0.3rem 0.5rem', cursor: 'pointer',
                    color: r.active ? 'var(--primary)' : 'var(--on-surface-variant)',
                    display: 'flex', alignItems: 'center', transition: 'color 150ms',
                  }}>
                    <Power size={14} />
                  </button>
                  <button onClick={() => handleDelete(r.id)} title="Remover" style={{
                    background: 'none', border: '1px solid var(--outline-variant)',
                    borderRadius: '8px', padding: '0.3rem 0.5rem', cursor: 'pointer',
                    color: 'var(--on-surface-variant)', display: 'flex', alignItems: 'center', transition: 'color 150ms',
                  }}
                    onMouseOver={e => (e.currentTarget.style.color = 'var(--primary)')}
                    onMouseOut={e => (e.currentTarget.style.color = 'var(--on-surface-variant)')}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <div style={{ padding: '1rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <p style={{ margin: 0, color: 'var(--on-surface-variant)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                  {r.prompt}
                </p>
                <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.8rem', color: 'var(--on-surface-variant)' }}>
                  <span>Última execução: <strong style={{ color: 'var(--text-inverse)' }}>{formatDate(r.last_run_at)}</strong></span>
                  <span>Próxima execução: <strong style={{ color: 'var(--text-inverse)' }}>{formatDate(r.next_run_at)}</strong></span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && <CreateModal onClose={() => setShowModal(false)} onCreate={handleCreate} />}
    </div>
  );
}

function CreateModal({ onClose, onCreate }: {
  onClose: () => void;
  onCreate: (data: { name: string; prompt: string; schedule: string }) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [prompt, setPrompt] = useState('');
  const [schedule, setSchedule] = useState('weekly');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !prompt.trim()) return;
    setSaving(true);
    await onCreate({ name, prompt, schedule });
    setSaving(false);
  };

  const inputStyle: React.CSSProperties = {
    background: 'var(--surface-container-lowest)', color: 'var(--text-inverse)',
    border: '1px solid var(--outline-variant)', borderRadius: 'var(--radius-md)',
    padding: '0.75rem 1rem', fontSize: '0.9375rem',
    fontFamily: 'var(--font-body)', outline: 'none', width: '100%', boxSizing: 'border-box',
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)',
      backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center',
      justifyContent: 'center', zIndex: 1000,
    }} onClick={onClose}>
      <div style={{
        background: 'var(--bg-card)', color: 'var(--on-surface)', borderRadius: '16px', padding: '2rem',
        width: '100%', maxWidth: '520px', boxShadow: 'var(--shadow-lg), 0 0 80px rgba(251,54,64,0.06)',
        display: 'flex', flexDirection: 'column', gap: '1.25rem',
      }} onClick={e => e.stopPropagation()}>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-inverse)' }}>
            Nova Rotina
          </h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--on-surface-variant)', display: 'flex' }}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Nome
            </label>
            <input style={inputStyle} value={name} onChange={e => setName(e.target.value)} placeholder="Ex: Relatório de Inadimplência" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Frequência
            </label>
            <select style={{ ...inputStyle, cursor: 'pointer' }} value={schedule} onChange={e => setSchedule(e.target.value)}>
              <option value="daily">Diária (todo dia às 08:00)</option>
              <option value="weekly">Semanal (toda segunda às 08:00)</option>
              <option value="monthly">Mensal (dia 1 às 08:00)</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Pergunta para o Orquestrador
            </label>
            <textarea
              style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6 }}
              rows={4}
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              placeholder="Ex: Liste os clientes com pagamentos falhados e cruze com reuniões agendadas para esta semana."
            />
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--on-surface-variant)', opacity: 0.7 }}>
              Escreva como se estivesse perguntando no chat do Cérebro.
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button type="button" onClick={onClose} style={{
              padding: '0.625rem 1.25rem', background: 'var(--surface-container-lowest)',
              border: '1px solid var(--outline-variant)', borderRadius: 'var(--radius-md)',
              color: 'var(--on-surface-variant)', cursor: 'pointer', fontWeight: 600, fontSize: '0.875rem',
            }}>
              Cancelar
            </button>
            <button type="submit" disabled={saving || !name.trim() || !prompt.trim()} style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.625rem 1.25rem',
              background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-hover) 100%)',
              color: '#fff', border: 'none', borderRadius: 'var(--radius-md)',
              fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer',
              opacity: saving || !name.trim() || !prompt.trim() ? 0.5 : 1,
            }}>
              {saving ? <><Loader2 size={15} className="spin" /> Criando...</> : 'Criar Rotina'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
