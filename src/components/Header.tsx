import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  LayoutGrid,
  LogOut,
  Map as MapIcon,
  MapPin,
  UserRound,
} from 'lucide-react';
import { Brand, initials } from './UI';
import {
  protocol,
  shortDate,
  statusLabels,
  type Citizen,
  type Page,
  type Report,
} from '../lib/types';

interface Props {
  user: Citizen;
  page: Page;
  reports: Report[];
  navigate: (page: Page) => void;
  onProfile: () => void;
  onHelp: () => void;
  onLogout: () => void;
  onSelect: (r: Report) => void;
}
export function Header({
  user,
  page,
  reports,
  navigate,
  onProfile,
  onHelp,
  onLogout,
  onSelect,
}: Props) {
  const [menu, setMenu] = useState<'profile' | 'notifications' | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [readAt, setReadAt] = useState(() =>
    Number(localStorage.getItem(`urbancheck:read:${user.id}`) || 0),
  );
  const activity = [...reports]
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 4);
  const unread = activity.some((r) => new Date(r.updated_at).getTime() > readAt);
  useEffect(() => {
    if (!menu) return;
    const outside = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(null);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', key);
    };
  }, [menu]);
  const action = (cb: () => void) => {
    setMenu(null);
    cb();
  };
  const markRead = () => {
    const now = Date.now();
    setReadAt(now);
    localStorage.setItem(`urbancheck:read:${user.id}`, String(now));
  };
  return (
    <header className="topbar">
      <div className="shell header-inner">
        <a
          href="#/inicio"
          className="brand-link"
          aria-label="UrbanCheck, página inicial"
          onClick={(e) => {
            e.preventDefault();
            navigate('inicio');
          }}
        >
          <Brand />
        </a>
        <nav className="main-nav" aria-label="Navegação principal">
          {(
            [
              { id: 'inicio', label: 'Visão geral', icon: LayoutGrid },
              { id: 'ocorrencias', label: 'Ocorrências', icon: ClipboardList },
              { id: 'mapa', label: 'Mapa', icon: MapIcon },
            ] as const
          ).map((item) => (
            <a
              key={item.id}
              className={`nav-link ${page === item.id ? 'active' : ''}`}
              href={`#/${item.id}`}
              aria-current={page === item.id ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                setMenu(null);
                navigate(item.id);
              }}
            >
              <item.icon size={17} />
              {item.label}
            </a>
          ))}
        </nav>
        <div className="header-account" ref={menuRef}>
          <button
            className={`bell-button icon-button ${menu === 'notifications' ? 'is-open' : ''}`}
            aria-label={unread ? 'Notificações, há novidades' : 'Notificações'}
            aria-expanded={menu === 'notifications'}
            onClick={() => setMenu(menu === 'notifications' ? null : 'notifications')}
          >
            <Bell size={20} />
            {unread && <i className="unread-dot" />}
          </button>
          <span className="header-divider" />
          <button
            className="profile-button"
            aria-label="Abrir menu do perfil"
            aria-expanded={menu === 'profile'}
            onClick={() => setMenu(menu === 'profile' ? null : 'profile')}
          >
            <span className="avatar">{initials(user.name)}</span>
            <span className="profile-copy">
              <strong>{user.name}</strong>
              <small>Perfil cidadão</small>
            </span>
            <ChevronDown size={15} className="profile-chevron" />
          </button>
          {menu === 'profile' && (
            <div className="popover profile-popover">
              <div className="popover-user">
                <strong>{user.name}</strong>
                <small>{user.mode === 'demo' ? 'Conta de demonstração' : user.email}</small>
              </div>
              <button onClick={() => action(onProfile)}>
                <UserRound size={16} />
                Meu perfil
              </button>
              <button onClick={() => action(onHelp)}>
                <CircleHelp size={16} />
                Ajuda e conexão
              </button>
              <div className="menu-rule" />
              <button onClick={() => action(onLogout)}>
                <LogOut size={16} />
                Sair da conta
              </button>
            </div>
          )}
          {menu === 'notifications' && (
            <section className="popover notifications-popover" aria-label="Painel de notificações">
              <div className="popover-heading">
                <h3>Notificações</h3>
                <Bell size={17} />
              </div>
              <p className="muted text-xs">Atividade recente das suas ocorrências.</p>
              {activity.length ? (
                activity.map((r) => (
                  <button
                    className="notification-item"
                    key={r.id}
                    onClick={() => action(() => onSelect(r))}
                  >
                    <span className="notification-icon">
                      <MapPin size={17} />
                    </span>
                    <span>
                      <strong>{r.title}</strong>
                      <small>
                        {protocol(r)} · {statusLabels[r.status]}
                      </small>
                      <time>{shortDate(r.updated_at)}</time>
                    </span>
                    <ChevronRight size={14} />
                  </button>
                ))
              ) : (
                <p className="empty-note">Seus próximos registros aparecerão aqui.</p>
              )}
              <button className="read-button" onClick={markRead} disabled={!unread}>
                <CheckCheck size={16} />
                {unread ? 'Marcar todas como lidas' : 'Todas as notificações lidas'}
              </button>
            </section>
          )}
        </div>
      </div>
    </header>
  );
}
