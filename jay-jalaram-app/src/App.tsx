// ===========================
// App root — hash routing, modal orchestration, toasts, API init
// ===========================

import { useCallback, useEffect, useState, lazy, Suspense } from 'react';
import SidebarLayout from './components/SidebarLayout';
import Dashboard from './components/Dashboard';
import OrdersPage from './components/OrdersPage';
import CustomersPage from './components/CustomersPage';
import InventoryPage from './components/InventoryPage';
import NewOrderModal from './components/orders/NewOrderModal';
import OrderTrackingModal from './components/orders/OrderTrackingModal';
import OrderBillModal from './components/orders/OrderBillModal';
import { useToast, ToastProvider } from './lib/toast';
import { init, resetState } from './store';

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

// Non-auth app shell (no Clerk dependencies)
function AppShell() {
  const [currentPage, navigate] = useHashRouter();
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);
  const [billOrderId, setBillOrderId] = useState<string | null>(null);
  const toast = useToast();

  useEffect(() => {
    void init();
  }, []);

  const openNewOrder = useCallback(() => setNewOrderOpen(true), []);
  const trackOrder = useCallback((orderId: string) => setTrackingOrderId(orderId), []);
  const viewBill = useCallback((orderId: string) => setBillOrderId(orderId), []);

  const handleReset = useCallback(async () => {
    await resetState();
    toast.info('Data refreshed', 'Showing the latest data from the server.');
  }, [toast]);

  return (
    <SidebarLayout
      currentPage={currentPage}
      onPageChange={navigate}
      onNewOrder={openNewOrder}
      onReset={handleReset}
      isSignedIn={false}
    >
      <div className="workspace-content">
        {currentPage === 'dashboard' && (
          <Dashboard
            onTrackOrder={trackOrder}
            onViewBill={viewBill}
            onNewOrder={openNewOrder}
          />
        )}
        {currentPage === 'orders' && (
          <OrdersPage onTrackOrder={trackOrder} onViewBill={viewBill} />
        )}
        {currentPage === 'customers' && <CustomersPage />}
        {currentPage === 'inventory' && <InventoryPage />}
      </div>

      {newOrderOpen && <NewOrderModal onClose={() => setNewOrderOpen(false)} />}

      {trackingOrderId && (
        <OrderTrackingModal
          orderId={trackingOrderId}
          onClose={() => setTrackingOrderId(null)}
          onViewBill={viewBill}
        />
      )}

      {billOrderId && (
        <OrderBillModal orderId={billOrderId} onClose={() => setBillOrderId(null)} />
      )}
    </SidebarLayout>
  );
}

// Auth app shell (lazy loaded to avoid Clerk imports when not needed)
const AuthAppShell = lazy(() =>
  import('./AuthAppShell').then((mod) => ({ default: mod.AuthAppShell }))
);

function App({ clerkConfigured }: { clerkConfigured: boolean }) {
  if (clerkConfigured) {
    return (
      <Suspense fallback={<div className="app-layout"><div className="loading-screen">Loading...</div></div>}>
        <AuthAppShell />
      </Suspense>
    );
  }
  return (
    <ToastProvider>
      <AppShell />
    </ToastProvider>
  );
}

export default App;