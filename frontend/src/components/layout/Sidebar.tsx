import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  open: boolean;
}

interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
}

const navItems: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { label: 'Wallet', to: '/wallet', icon: <Wallet className="w-4 h-4" /> },
  { label: 'Transactions', to: '/transactions', icon: <ArrowLeftRight className="w-4 h-4" /> },
  { label: 'Admin', to: '/admin', icon: <ShieldCheck className="w-4 h-4" />, adminOnly: true },
];

export function Sidebar({ open }: SidebarProps) {
  const { user } = useAuth();
  const visibleItems = navItems.filter((item) => !item.adminOnly || user?.role === 'ADMIN');

  return (
    <>
      {/* Overlay on mobile */}
      {open && (
        <div
          className="fixed inset-0 z-30 sm:hidden"
          style={{ background: 'rgba(0,0,0,0.5)' }}
        />
      )}

      <aside
        className="fixed left-0 top-14 bottom-0 z-40 flex flex-col transition-all duration-300 overflow-hidden"
        style={{
          width: open ? '220px' : '0px',
          background: 'var(--sp-surface)',
          borderRight: open ? '1px solid var(--sp-border)' : 'none',
        }}
      >
        <nav className="flex-1 py-4 px-2 flex flex-col gap-0.5 overflow-hidden">
          <div
            className="px-3 py-2 mb-2 text-xs font-semibold uppercase tracking-widest whitespace-nowrap overflow-hidden"
            style={{ color: 'var(--sp-muted)' }}
          >
            Navigation
          </div>

          {visibleItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap overflow-hidden group ${
                  isActive ? 'active-nav-link' : ''
                }`
              }
              style={({ isActive }) => ({
                color: isActive ? 'var(--sp-accent)' : 'var(--sp-muted)',
                background: isActive ? 'var(--sp-accent-glow)' : 'transparent',
                border: isActive ? '1px solid rgba(59,130,246,0.2)' : '1px solid transparent',
              })}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLAnchorElement;
                if (!el.classList.contains('active-nav-link')) {
                  el.style.color = 'var(--sp-text)';
                  el.style.background = 'var(--sp-surface-2)';
                }
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLAnchorElement;
                if (!el.classList.contains('active-nav-link')) {
                  el.style.color = 'var(--sp-muted)';
                  el.style.background = 'transparent';
                }
              }}
            >
              {item.icon}
              <span className="flex-1">{item.label}</span>
              <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-50 transition-opacity" />
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div
          className="px-4 py-4 text-xs whitespace-nowrap overflow-hidden"
          style={{
            color: 'var(--sp-muted)',
            borderTop: '1px solid var(--sp-border)',
          }}
        >
          <span style={{ fontFamily: 'var(--font-mono, DM Mono, monospace)' }}>
            v1.0.0 · SterlingPay
          </span>
        </div>
      </aside>
    </>
  );
}
