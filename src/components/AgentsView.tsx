import { useState, useRef, useEffect } from 'react';
import { Bot, Network, Lightbulb, Send, Loader2, User, Trash2 } from 'lucide-react';
import { useToast } from './ToastContext';
import { useConfirm } from './ConfirmDialog';

interface ChatMessage {
  id: string;
  role: 'user' | 'agent';
  content: string;
}

export function AgentsView() {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem('faceless_chat_history');
    return saved ? JSON.parse(saved) : [];
  });
  const [input, setInput] = useState('');
  const [activeAgent, setActiveAgent] = useState<'idle' | 'leader' | 'worker' | 'scholar'>('idle');
  const [agentStatusText, setAgentStatusText] = useState('');
  const [loading, setLoading] = useState(false);
  const endOfMessagesRef = useRef<HTMLDivElement>(null);
  const { showToast } = useToast();
  const confirm = useConfirm();

  const scrollToBottom = () => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
    localStorage.setItem('faceless_chat_history', JSON.stringify(messages));
  }, [messages]);

  const handleClearChat = async () => {
    const ok = await confirm({
      title: 'Limpar histórico',
      message: 'Todas as mensagens serão removidas permanentemente. Deseja continuar?',
      confirmLabel: 'Limpar',
    });
    if (!ok) return;
    setMessages([]);
    localStorage.removeItem('faceless_chat_history');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', content: userMessage }]);
    setLoading(true);
    setActiveAgent('leader');
    setAgentStatusText('Iniciando orquestração...');

    try {
      const eventSource = new EventSource(`/api/agents/chat?prompt=${encodeURIComponent(userMessage)}`);

      eventSource.addEventListener('status', (e: MessageEvent) => {
        const data = JSON.parse(e.data);
        if (data.status === 'done') {
          setActiveAgent('idle');
          setAgentStatusText('');
        } else {
          setAgentStatusText(data.message || '');
          if (data.status.includes('worker')) setActiveAgent('worker');
          else if (data.status.includes('scholar')) setActiveAgent('scholar');
          else setActiveAgent('leader');
        }
      });

      eventSource.addEventListener('result', (e: MessageEvent) => {
        const data = JSON.parse(e.data);
        setMessages(prev => [...prev, { id: Date.now().toString(), role: 'agent', content: data.text }]);
        if (data.text && data.text.includes('insight')) {
          showToast('Novo insight salvo em Insights de Negócio.', 'insight');
        }
        eventSource.close();
        setLoading(false);
      });

      eventSource.addEventListener('error', (e: MessageEvent) => {
        const data = JSON.parse(e.data);
        setMessages(prev => [...prev, { id: Date.now().toString(), role: 'agent', content: `**Erro:** ${data.message}` }]);
        setActiveAgent('idle');
        setAgentStatusText('');
        eventSource.close();
        setLoading(false);
      });

    } catch (err) {
      console.error(err);
      setLoading(false);
      setActiveAgent('idle');
    }
  };

  return (
    <section className="agents-view" id="agents-page">
      <div className="integracoes__header">
        <h1 className="integracoes__title">
          <Bot size={28} strokeWidth={1.8} />
          Cérebro Central
        </h1>
      </div>

      <div className="agents-cards-container">
        <div className={`agent-card ${activeAgent === 'leader' ? 'agent-card--active' : ''}`}>
          {activeAgent === 'leader' && agentStatusText && (
            <div className="agent-speech-bubble">
              {agentStatusText}
            </div>
          )}
          <Bot size={24} className="agent-card__icon" />
          <div className="agent-card__info">
            <h3>Leader</h3>
            <p>Orquestrador</p>
          </div>
        </div>
        <div className="agent-card-connector"></div>
        <div className={`agent-card ${activeAgent === 'worker' ? 'agent-card--active' : ''}`}>
          {activeAgent === 'worker' && agentStatusText && (
            <div className="agent-speech-bubble">
              {agentStatusText}
            </div>
          )}
          <Network size={24} className="agent-card__icon" />
          <div className="agent-card__info">
            <h3>Worker</h3>
            <p>Extrator de Dados</p>
          </div>
        </div>
        <div className="agent-card-connector"></div>
        <div className={`agent-card ${activeAgent === 'scholar' ? 'agent-card--active' : ''}`}>
          {activeAgent === 'scholar' && agentStatusText && (
            <div className="agent-speech-bubble">
              {agentStatusText}
            </div>
          )}
          <Lightbulb size={24} className="agent-card__icon" />
          <div className="agent-card__info">
            <h3>Scholar</h3>
            <p>Especialista (LLM)</p>
          </div>
        </div>
      </div>

      {agentStatusText && (
        <div className="agent-status-bar">
          <Loader2 size={16} className="spin" />
          <span>{agentStatusText}</span>
        </div>
      )}

      <div className="agents-chat-container" style={{ position: 'relative' }}>
        {messages.length > 0 && (
          <button 
            onClick={handleClearChat} 
            title="Limpar Chat"
            style={{ position: 'absolute', top: '16px', right: '16px', background: 'var(--bg-card)', border: '1px solid var(--outline-variant)', borderRadius: '6px', padding: '6px 10px', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: 'var(--on-surface-variant)', fontSize: '12px', zIndex: 10, transition: 'all 0.2s' }}
            onMouseOver={(e) => e.currentTarget.style.color = 'var(--text)'}
            onMouseOut={(e) => e.currentTarget.style.color = 'var(--on-surface-variant)'}
          >
            <Trash2 size={14} /> Limpar Histórico
          </button>
        )}
        <div className="agents-chat-history">
          {messages.length === 0 ? (
            <div className="agents-chat-empty">
              <Bot size={48} strokeWidth={1} />
              <p>Envie uma pergunta para o ecossistema e deixe os agentes trabalharem.</p>
            </div>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className={`chat-message chat-message--${msg.role}`}>
                <div className="chat-message__avatar">
                  {msg.role === 'agent' ? <Bot size={20} /> : <User size={20} />}
                </div>
                <div className="chat-message__bubble">
                  {msg.role === 'agent' ? (
                    <div dangerouslySetInnerHTML={{ __html: msg.content.replace(/\n/g, '<br />') }} />
                  ) : (
                    msg.content
                  )}
                </div>
              </div>
            ))
          )}
          <div ref={endOfMessagesRef} />
        </div>

        <form className="agents-chat-input" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Ex: Quais clientes do ERP têm maior potencial de venda no CRM?"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
          />
          <button type="submit" disabled={loading || !input.trim()} className="agents-chat-send">
            <Send size={18} />
          </button>
        </form>
      </div>
    </section>
  );
}
