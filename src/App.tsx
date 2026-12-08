// ===========================
// App root — hash routing, modal orchestration, toasts, API init
// ===========================

import { useCallback, useEffect, useState, useMemo } from 'react';
import SidebarLayout from './components/SidebarLayout';
import Dashboard from './components/Dashboard';
import OrdersPage from './components/OrdersPage';
import CustomersPage from './components/CustomersPage';
import InventoryPage from './components/InventoryPage';
import NewOrderModal from './components/orders/NewOrderModal';
import { ToastProvider, useToast } from './lib/toast';
import { init, resetState, getState } from './store';

export type Page = 'dashboard' | 'orders' | 'customers' | 'inventory';

const PAGE_IDS: Page[] = ['dashboard', 'orders', 'customers', 'inventory'];

function pageFromHash(): Page {
  const hash = window.location.hash.replace(/^#\/?/, '');
  return (PAGE_IDS as string[]).includes(hash) ? (hash as Page) : 'dashboard';
}

function useHashRouter(): [Page, (page: Page) => void] {
  const [page, setPage] = useState<Page>(pageFromHash);

  useEffect(() => {
    const onHashChange = () => setPage(pageFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: Page) => {
    if (window.location.hash !== `#/${next}`) {
      window.location.hash = `#/${next}`;
    }
    setPage(next);
  }, []);

  return [page, navigate];
}

function AppShell() {
  const [currentPage, navigate] = useHashRouter();
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const toast = useToast();
  const state = useMemo(() => getState(), []);

  useEffect(() => {
    void init();
  }, []);

  const openNewOrder = useCallback(() => setNewOrderOpen(true), []);

  const handleReset = useCallback(() => {
    resetState();
    toast.info('Data refreshed', 'Showing the latest data from the server.');
  }, [toast]);

  return (
    <SidebarLayout
      currentPage={currentPage}
      onPageChange={navigate}
      onNewOrder={openNewOrder}
      onReset={handleReset}
    >
      <div className="workspace-content">
        {currentPage === 'dashboard' && (
          <Dashboard
            onTrackOrder={() => {}}
            onViewBill={() => {}}
            onNewOrder={openNewOrder}
          />
        )}
        {currentPage === 'orders' && (
          <OrdersPage
            onTrackOrder={() => {}}
            onViewBill={() => {}}
          />
        )}
        {currentPage === 'customers' && <CustomersPage state={state} />}
        {currentPage === 'inventory' && <InventoryPage state={state} />}
      </div>

      {newOrderOpen && <NewOrderModal onClose={() => setNewOrderOpen(false)} />}
    </SidebarLayout>
  );
}

function App() {
  return (
    <ToastProvider>
      <AppShell />
    </ToastProvider>
  );
}

export default App;