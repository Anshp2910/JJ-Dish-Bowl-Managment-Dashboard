// ===========================
// App shell — 240px collapsible sidebar + 64px sticky header
// ===========================

import { useState, useCallback } from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  Users,
  Package,
  ChevronLeft,
  ChevronRight,
  Plus,
  Menu,
  CloudOff,
  RefreshCw,
  LogOut,
} from 'lucide-react';
import ConfirmDialog from './ui/ConfirmDialog';
import { useConnectionStatus } from '../store';
import type { Page } from '../App';

interface SidebarLayoutProps {
  children: React.ReactNode;
  currentPage: Page;
  onPageChange: (page: Page) => void;
  onNewOrder: () => void;
  onReset: () => void;
  user?: { fullName?: string | null; firstName?: string | null; imageUrl?: string };
  isSignedIn: boolean;
}

const navItems: Array<{ id: Page; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'inventory', label: 'Inventory', icon: Package },
];

export default function SidebarLayout({
  children,
  currentPage,
  onPageChange,
  onNewOrder,
  onReset,
  isSignedIn,
  user,
}: SidebarLayoutProps) {
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('jj-sidebar-collapsed') === 'true',
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const connection = useConnectionStatus();
  
  // Use passed user instead of Clerk hooks to avoid needing ClerkProvider
  const clerkUser = isSignedIn && user ? user : null;
  const signOut = useCallback(() => {
    // Sign out is handled at the parent level when using AppShell with Clerk
    // This is a no-op when not using Clerk auth
  }, []);

  const toggleCollapse = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem('jj-sidebar-collapsed', String(next));
  };

  const goToPage = (page: Page) => {
    onPageChange(page);
    setMobileOpen(false);
  };

  return (
    <div className="app-layout">
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-logo" aria-hidden="true">JJ</div>
          <div className="sidebar-brand-text">
            <div>Jay Jalaram</div>
            <div className="sidebar-brand-sub">Rentals</div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <div className="sidebar-section-title">Main Menu</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`sidebar-link ${active ? 'active' : ''}`}
                onClick={() => goToPage(item.id)}
                title={collapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={20} strokeWidth={1.75} />
                <span className="sidebar-link-text">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="sidebar-toggle" onClick={toggleCollapse} title="Toggle sidebar">
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            {!collapsed && <span className="sidebar-toggle-text">Collapse</span>}
          </button>
          <button
            type="button"
            className="btn btn-tertiary btn-sm w-full mt-2"
            onClick={() => setResetOpen(true)}
          >
            <RefreshCw size={14} />
            <span className="sidebar-link-text">Refresh Data</span>
          </button>
        </div>
      </aside>

      {mobileOpen && <div className="sidebar-scrim" onClick={() => setMobileOpen(false)} />}

      <div className={`main-content ${collapsed ? 'expanded' : ''}`}>
        <header className="sticky-header">
          <div className="header-left">
            <button
              type="button"
              className="btn btn-ghost btn-sm btn-icon mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <nav className="header-breadcrumb" aria-label="Breadcrumb">
              <span>Home</span>
              <span className="header-breadcrumb-separator">/</span>
              <span className="header-breadcrumb-current">
                {navItems.find((n) => n.id === currentPage)?.label || 'Dashboard'}
              </span>
            </nav>
          </div>

          <div className="header-right">
            {connection === 'offline' && (
              <span className="connection-pill offline" title="API server unreachable — showing local sample data; changes are disabled">
                <CloudOff size={13} />
                Offline
              </span>
            )}
            <span className="header-date-chip">
              {new Date().toLocaleDateString('en-IN', {
                weekday: 'short',
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </span>
            <button type="button" className="btn btn-primary btn-sm" onClick={onNewOrder}>
              <Plus size={14} />
              <span className="hide-xs">New Order</span>
            </button>
            {isSignedIn && clerkUser ? (
              <div className="header-user">
                <div className="header-avatar" aria-hidden="true">
                  {clerkUser.imageUrl ? (
                    <img src={clerkUser.imageUrl} alt="" className="avatar-img" />
                  ) : (
                    clerkUser.firstName?.[0] || 'U'
                  )}
                </div>
                <div className="header-user-info">
                  <span className="header-user-name">{clerkUser.fullName || 'User'}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm btn-icon"
                  onClick={() => signOut()}
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <div className="header-user">
                <div className="header-avatar" aria-hidden="true">JJ</div>
                <div className="header-user-info">
                  <span className="header-user-name">Guest</span>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="workspace">{children}</main>
      </div>

      {resetOpen && (
        <ConfirmDialog
          title="Refresh data?"
          tone="primary"
          confirmLabel="Refresh"
          message="This re-reads the latest orders, customers and inventory from the server. Any unsaved local changes stay saved in the database."
          onCancel={() => setResetOpen(false)}
          onConfirm={() => {
            setResetOpen(false);
            void onReset();
          }}
        />
      )}
    </div>
  );
}