import { useState } from 'react';
import { LayoutDashboard, Cable, Bot, Building2, Lightbulb, Timer, ChevronLeft, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useData } from './DataContext';

interface SidebarProps {
  activeItem?: string;
}

export function Sidebar({ activeItem = 'dashboard' }: SidebarProps) {
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);
  const { statusMap, statusLoaded } = useData();

  const allConnected = statusLoaded && Object.values(statusMap).length > 0 && Object.values(statusMap).every(Boolean);
  const anyConnected = statusLoaded && Object.values(statusMap).some(Boolean);
  const dotColor = allConnected ? '#22c55e' : anyConnected ? '#f59e0b' : '#ef4444';

  const navItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard', path: '/' },
    { id: 'integracoes', icon: Cable, label: 'Integrações', path: '/integracoes', showDot: true },
    { id: 'empresa', icon: Building2, label: 'Empresa', path: '/empresa' },
    { id: 'agentes', icon: Bot, label: 'Cérebro', path: '/agentes' },
    { id: 'insights', icon: Lightbulb, label: 'Insights', path: '/insights' },
    { id: 'rotinas', icon: Timer, label: 'Rotinas', path: '/rotinas' },
  ];

  return (
    <aside className={`sidebar ${expanded ? 'sidebar--expanded' : ''}`}>
      <div className="sidebar__header">
        {expanded && <span className="sidebar__heading">Menu</span>}
      <button
        type="button"
        className="sidebar__toggle"
        aria-label={expanded ? 'Recolher menu lateral' : 'Expandir menu lateral'}
        title={expanded ? 'Recolher menu lateral' : 'Expandir menu lateral'}
        aria-expanded={expanded}
        aria-controls="sidebar-navigation"
        onClick={() => setExpanded(value => !value)}
      >
        {expanded ? <ChevronLeft size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}
      </button>
      </div>
      <nav className="sidebar__nav" id="sidebar-navigation" aria-label="Menu principal">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`sidebar__item ${activeItem === item.id ? 'sidebar__item--active' : ''}`}
            id={`sidebar-${item.id}`}
            type="button"
            aria-label={item.label}
            aria-current={activeItem === item.id ? 'page' : undefined}
            onClick={() => navigate(item.path)}
            style={{ position: 'relative' }}
          >
            <item.icon size={22} strokeWidth={1.8} />
            {item.showDot && statusLoaded && (
              <span style={{
                position: 'absolute', top: '8px', right: '8px',
                width: '7px', height: '7px', borderRadius: '50%',
                backgroundColor: dotColor,
                boxShadow: `0 0 6px ${dotColor}`,
              }} />
            )}
            {expanded && <span className="sidebar__label">{item.label}</span>}
            {!expanded && <span className="sidebar__tooltip" aria-hidden="true">{item.label}</span>}
          </button>
        ))}
      </nav>
    </aside>
  );
}
