// ===========================
// App shell — 240px collapsible sidebar + 64px sticky header
// ===========================

"use client";

import { useState, useMemo, useEffect } from 'react';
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
import type { Page } from '../App';
import ConfirmDialog from './ui/ConfirmDialog';
import { useConnectionStatus } from '../store';
import { getRealtimeStatus } from '../lib/realtime';
import { Wifi, WifiOff, Loader2 } from 'lucide-react';

// Pure date formatter - no side effects
function formatToday(): string {
  const now = new Date();
  return now.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

interface SidebarLayoutProps {
  children: React.ReactNode;
  currentPage: Page;
  onPageChange: (page: Page) => void;
  onNewOrder: () => void;
  onReset: () => void;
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
}: SidebarLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [realtimeStatus, setRealtimeStatus] = useState<ReturnType<typeof getRealtimeStatus>>("disconnected");
  const connection = useConnectionStatus();

  // Poll realtime status every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setRealtimeStatus(getRealtimeStatus());
    }, 5000);
    setRealtimeStatus(getRealtimeStatus());
    return () => clearInterval(interval);
  }, []);

  // Auto-collapse on mobile/tablet
  useEffect(() => {
    const handleResize = () => {
      const shouldCollapse = window.innerWidth < 1024;
      setCollapsed(shouldCollapse);
      if (shouldCollapse) setMobileOpen(false);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const todayStr = useMemo(() => formatToday(), []);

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

        <div className="sidebar-cta-wrap">
          <button
            type="button"
            className="sidebar-cta"
            onClick={onNewOrder}
            title="New rental order"
          >
            <Plus size={16} />
            <span className="sidebar-link-text">New Rental</span>
          </button>
        </div>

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
            <span
              className={`connection-pill ${realtimeStatus === "connected" ? "online" : realtimeStatus === "connecting" ? "connecting" : realtimeStatus === "configured" ? "connecting" : "offline"}`}
              title={
                realtimeStatus === "connected"
                  ? "Realtime active — fast polling (2s)"
                  : realtimeStatus === "connecting" || realtimeStatus === "configured"
                  ? "Realtime configured — starting..."
                  : "Realtime not configured — manual refresh needed"
              }
            >
              {realtimeStatus === "connected" && <Wifi size={13} />}
              {(realtimeStatus === "connecting" || realtimeStatus === "configured") && <Loader2 size={13} className="animate-spin" />}
              {realtimeStatus === "disconnected" && <WifiOff size={13} />}
              <span className="hide-xs">
                {realtimeStatus === "connected"
                  ? "Live"
                  : realtimeStatus === "connecting" || realtimeStatus === "configured"
                  ? "Connecting..."
                  : "Offline"}
              </span>
            </span>
            {connection === 'offline' && (
              <span className="connection-pill offline" title="API server unreachable — showing local sample data; changes are disabled">
                <CloudOff size={13} />
                Offline
              </span>
            )}
            <span className="header-date-chip">
              {todayStr}
            </span>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onNewOrder}
              aria-label="New rental order"
            >
              <Plus size={14} />
              <span className="hide-xs">New Rental</span>
            </button>
            <div className="header-user">
              <div className="header-avatar" aria-hidden="true">JJ</div>
              <div className="header-user-info">
                <span className="header-user-name">Jay Jalaram Admin</span>
                <span className="header-user-role">Principal Manager</span>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-icon ml-2"
                onClick={() => {
                  document.cookie = 'auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
                  document.cookie = 'user_email=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
                  window.location.href = '/login';
                }}
                title="Logout"
                aria-label="Log out"
              >
                <LogOut size={18} />
              </button>
            </div>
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