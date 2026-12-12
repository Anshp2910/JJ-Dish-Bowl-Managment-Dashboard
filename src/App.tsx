// ===========================
// App root — hash routing, modal orchestration, toasts, API init
// ===========================

"use client";

import { useCallback, useEffect, useState, Suspense, lazy } from 'react';
import SidebarLayout from './components/SidebarLayout';
import { ToastProvider } from './lib/toast';
import { useToast } from './lib/useToast';
import { init, resetState } from './store';
import { initRealtime, disconnectRealtime } from './lib/realtime';
import { ErrorBoundary, setupGlobalErrorHandlers } from './components/ErrorBoundary';
import { PageLoader } from './components/PageLoader';

export type Page = 'dashboard' | 'orders' | 'customers' | 'inventory';

const PAGE_IDS: Page[] = ['dashboard', 'orders', 'customers', 'inventory'];

// Lazy-load heavy pages for better initial bundle size
const Dashboard = lazy(() => import('./components/Dashboard').then(m => ({ default: m.default })));
const OrdersPage = lazy(() => import('./components/OrdersPage').then(m => ({ default: m.default })));
const CustomersPage = lazy(() => import('./components/CustomersPage').then(m => ({ default: m.default })));
const InventoryPage = lazy(() => import('./components/InventoryPage').then(m => ({ default: m.default })));
const NewOrderModal = lazy(() => import('./components/orders/NewOrderModal').then(m => ({ default: m.default })));
const OrderTrackingModal = lazy(() => import('./components/orders/OrderTrackingModal').then(m => ({ default: m.default })));
const OrderBillModal = lazy(() => import('./components/orders/OrderBillModal').then(m => ({ default: m.default })));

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
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);
  const [billOrderId, setBillOrderId] = useState<string | null>(null);
  const toast = useToast();

  useEffect(() => {
    setupGlobalErrorHandlers();
    void init();
    void initRealtime();
    return () => {
      disconnectRealtime();
    };
  }, []);

  // Wide tables scroll horizontally inside their card. Tag each wrapper with its
  // overflow state so the stylesheet can fade the clipped edge instead of letting
  // a column appear chopped mid-word.
  useEffect(() => {
    const update = (el: HTMLElement) => {
      const max = el.scrollWidth - el.clientWidth;
      const state =
        max <= 1
          ? 'none'
          : el.scrollLeft <= 1
            ? 'end'
            : el.scrollLeft >= max - 1
              ? 'start'
              : 'both';
      if (el.dataset.overflow !== state) el.dataset.overflow = state;
    };

    const onScroll = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.classList.contains('table-wrapper')) {
        update(target);
      }
    };

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) update(entry.target as HTMLElement);
    });

    const scan = () => {
      document.querySelectorAll<HTMLElement>('.table-wrapper').forEach((el) => {
        ro.observe(el);
        update(el);
      });
    };

    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true });
      mo.disconnect();
      ro.disconnect();
    };
  }, [currentPage]);

  const openNewOrder = useCallback(() => setNewOrderOpen(true), []);
  const trackOrder = useCallback((orderId: string) => setTrackingOrderId(orderId), []);
  const viewBill = useCallback((orderId: string) => setBillOrderId(orderId), []);

  const handleReset = useCallback(async () => {
    await resetState();
    toast.info('Data refreshed', 'Showing the latest data from the server.');
  }, [toast]);

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard onTrackOrder={trackOrder} onViewBill={viewBill} onNewOrder={openNewOrder} />;
      case 'orders':
        return <OrdersPage onTrackOrder={trackOrder} onViewBill={viewBill} />;
      case 'customers':
        return <CustomersPage />;
      case 'inventory':
        return <InventoryPage />;
      default:
        return null;
    }
  };

  return (
    <ErrorBoundary>
      <SidebarLayout
        currentPage={currentPage}
        onPageChange={navigate}
        onNewOrder={openNewOrder}
        onReset={handleReset}
      >
        <Suspense fallback={<PageLoader />}>
          {renderPage()}
        </Suspense>

        {newOrderOpen && (
          <Suspense fallback={<PageLoader />}>
            <NewOrderModal onClose={() => setNewOrderOpen(false)} />
          </Suspense>
        )}

        {trackingOrderId && (
          <Suspense fallback={<PageLoader />}>
            <OrderTrackingModal
              orderId={trackingOrderId}
              onClose={() => setTrackingOrderId(null)}
              onViewBill={viewBill}
            />
          </Suspense>
        )}

        {billOrderId && (
          <Suspense fallback={<PageLoader />}>
            <OrderBillModal orderId={billOrderId} onClose={() => setBillOrderId(null)} />
          </Suspense>
        )}
      </SidebarLayout>
    </ErrorBoundary>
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