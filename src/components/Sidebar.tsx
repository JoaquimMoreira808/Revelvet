import { LayoutDashboard, Cable, Bot, Building2, Lightbulb } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface SidebarProps {
  activeItem?: string;
}

export function Sidebar({ activeItem = 'dashboard' }: SidebarProps) {
  const navigate = useNavigate();

  const navItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard', path: '/' },
    { id: 'integracoes', icon: Cable, label: 'Integrações', path: '/integracoes' },
    { id: 'empresa', icon: Building2, label: 'Empresa', path: '/empresa' },
    { id: 'agentes', icon: Bot, label: 'Cérebro', path: '/agentes' },
    { id: 'insights', icon: Lightbulb, label: 'Insights', path: '/insights' },
  ];

  return (
    <aside className="sidebar">
      <nav className="sidebar__nav">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`sidebar__item ${
              activeItem === item.id ? 'sidebar__item--active' : ''
            }`}
            id={`sidebar-${item.id}`}
            onClick={() => navigate(item.path)}
          >
            <item.icon size={22} strokeWidth={1.8} />
            <span className="sidebar__tooltip">{item.label}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}
