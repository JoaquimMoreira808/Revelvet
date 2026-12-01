import { createContext, useContext, useState, useCallback } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn>(async () => false);

export function useConfirm() {
  return useContext(ConfirmContext);
}

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);

  const confirm: ConfirmFn = useCallback((options) => {
    return new Promise((resolve) => {
      setState({ ...options, resolve });
    });
  }, []);

  const handle = (value: boolean) => {
    state?.resolve(value);
    setState(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state && (
        <div
          onClick={() => handle(false)}
          style={{
            position: 'fixed', inset: 0,
            backgroundColor: 'rgba(0,0,0,0.55)',
            backdropFilter: 'blur(6px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 2000, animation: 'fadeIn 150ms ease both',
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: 'var(--bg-card)', color: 'var(--on-surface)',
              borderRadius: '16px',
              padding: '2rem',
              width: '100%', maxWidth: '420px',
              boxShadow: 'var(--shadow-lg), 0 0 80px rgba(0,0,0,0.2)',
              display: 'flex', flexDirection: 'column', gap: '1.25rem',
              animation: 'fadeInUp 200ms cubic-bezier(0.175,0.885,0.32,1.275) both',
            }}
          >
            {/* Icon + Title */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0,
                  background: state.danger !== false ? 'rgba(251,54,64,0.12)' : 'rgba(251,54,64,0.08)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <AlertTriangle size={20} color="var(--primary)" />
                </div>
                <h3 style={{ margin: 0, fontSize: '1.0625rem', fontWeight: 700, color: 'var(--text-inverse)' }}>
                  {state.title}
                </h3>
              </div>
              <button
                onClick={() => handle(false)}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: 'var(--on-surface-variant)', display: 'flex', flexShrink: 0,
                  padding: '2px',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Message */}
            <p style={{
              margin: 0, fontSize: '0.9375rem', lineHeight: 1.6,
              color: 'var(--on-surface-variant)',
            }}>
              {state.message}
            </p>

            {/* Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                onClick={() => handle(false)}
                style={{
                  padding: '0.625rem 1.25rem',
                  background: 'var(--surface-container-lowest)',
                  border: '1px solid var(--outline-variant)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--on-surface-variant)',
                  cursor: 'pointer', fontWeight: 600, fontSize: '0.875rem',
                  transition: 'all var(--transition-fast)',
                }}
                onMouseOver={e => e.currentTarget.style.color = 'var(--text-inverse)'}
                onMouseOut={e => e.currentTarget.style.color = 'var(--on-surface-variant)'}
              >
                Cancelar
              </button>
              <button
                onClick={() => handle(true)}
                style={{
                  padding: '0.625rem 1.25rem',
                  background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-hover) 100%)',
                  border: 'none', borderRadius: 'var(--radius-md)',
                  color: '#fff', cursor: 'pointer', fontWeight: 600, fontSize: '0.875rem',
                  transition: 'all var(--transition-fast)',
                  boxShadow: '0 4px 12px rgba(251,54,64,0.25)',
                }}
                onMouseOver={e => { e.currentTarget.style.filter = 'brightness(1.1)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                onMouseOut={e => { e.currentTarget.style.filter = ''; e.currentTarget.style.transform = ''; }}
              >
                {state.confirmLabel ?? 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}
