// ===========================
// App root — hash routing, modal orchestration, toasts, API init
// ===========================

"use client";

import { useCallback, useEffect, useState } from 'react';
import SidebarLayout from './components/SidebarLayout';
import Dashboard from './components/Dashboard';
import OrdersPage from './components/OrdersPage';
import CustomersPage from './components/CustomersPage';
import InventoryPage from './components/InventoryPage';
import NewOrderModal from './components/orders/NewOrderModal';
import OrderTrackingModal from './components/orders/OrderTrackingModal';
import OrderBillModal from './components/orders/OrderBillModal';
import { ToastProvider } from './lib/toast';
import { useToast } from './lib/useToast';
import { init, resetState } from './store';
import { initRealtime, disconnectRealtime } from './lib/realtime';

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
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);
  const [billOrderId, setBillOrderId] = useState<string | null>(null);
  const toast = useToast();

  useEffect(() => {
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

  return (
    <SidebarLayout
      currentPage={currentPage}
      onPageChange={navigate}
      onNewOrder={openNewOrder}
      onReset={handleReset}
    >
      {currentPage === 'dashboard' && (
        <Dashboard onTrackOrder={trackOrder} onViewBill={viewBill} />
      )}
      {currentPage === 'orders' && (
        <OrdersPage onTrackOrder={trackOrder} onViewBill={viewBill} />
      )}
      {currentPage === 'customers' && <CustomersPage />}
      {currentPage === 'inventory' && <InventoryPage />}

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

function App() {
  return (
    <ToastProvider>
      <AppShell />
    </ToastProvider>
  );
}

export default App;