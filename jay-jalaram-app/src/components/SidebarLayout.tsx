import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  Package,
  ShoppingCart,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import type { Page } from '../App';

interface SidebarLayoutProps {
  children: React.ReactNode;
  currentPage: Page;
  onPageChange: (page: Page) => void;
  onReset: () => void;
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'inventory', label: 'Inventory', icon: Package },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
];

export default function SidebarLayout({
  children,
  currentPage,
  onPageChange,
  onReset,
}: SidebarLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('jj-sidebar-collapsed');
    if (saved === 'true') setCollapsed(true);
  }, []);

  const toggleCollapse = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem('jj-sidebar-collapsed', String(next));
  };

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
        {/* Brand */}
        <div className="sidebar-brand">
          <div className="sidebar-logo">JJ</div>
          <div className="sidebar-brand-text">
            <div>Jay Jalaram</div>
            <div className="sidebar-brand-sub">Rentals</div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          <div className="sidebar-section-title">Main Menu</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                className={`sidebar-link ${active ? 'active' : ''}`}
                onClick={() => onPageChange(item.id as Page)}
                title={collapsed ? item.label : undefined}
              >
                <Icon size={20} strokeWidth={1.75} />
                <span className="sidebar-link-text">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="sidebar-footer">
          <button className="sidebar-toggle" onClick={toggleCollapse} title="Toggle sidebar">
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            {!collapsed && (
              <span style={{ marginLeft: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
                Collapse
              </span>
            )}
          </button>
          <button className="btn btn-tertiary btn-sm w-full mt-2" onClick={onReset}>
            <RefreshCw size={14} />
            Reset Sample Data
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className={`main-content ${collapsed ? 'expanded' : ''}`}>
        {/* Sticky Header */}
        <header className="sticky-header">
          <div className="header-left">
            <nav className="header-breadcrumb">
              <span>Home</span>
              <span className="header-breadcrumb-separator">/</span>
              <span className="header-breadcrumb-current">
                {navItems.find((n) => n.id === currentPage)?.label || 'Dashboard'}
              </span>
            </nav>
          </div>
          <div className="header-right">
            <div className="header-user">
              <div className="header-avatar">JJ</div>
              <div className="header-user-info">
                <span className="header-user-name">Jay Jalaram Admin</span>
                <span className="header-user-role">Principal Manager</span>
              </div>
            </div>
          </div>
        </header>

        {/* Workspace */}
        <main className="workspace">{children}</main>
      </div>
    </div>
  );
}
