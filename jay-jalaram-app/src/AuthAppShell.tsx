// ===========================
// Auth-enabled App Shell — Clerk-dependent components
// ===========================

import { useCallback, useEffect, useState } from 'react';
import { useAuth, useUser, SignedIn, SignedOut, SignInButton } from '@clerk/clerk-react';
import SidebarLayout from './components/SidebarLayout';
import Dashboard from './components/Dashboard';
import OrdersPage from './components/OrdersPage';
import CustomersPage from './components/CustomersPage';
import InventoryPage from './components/InventoryPage';
import NewOrderModal from './components/orders/NewOrderModal';
import OrderTrackingModal from './components/orders/OrderTrackingModal';
import OrderBillModal from './components/orders/OrderBillModal';
import { ToastProvider, useToast } from './lib/toast';
import { init, resetState, setAuthToken, clearAuthToken } from './store';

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

export function AuthAppShell() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user } = useUser();
  const toast = useToast();

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      getToken().then((token) => {
        if (token) setAuthToken(token);
      });
    } else if (isLoaded && !isSignedIn) {
      clearAuthToken();
    }
  }, [isLoaded, isSignedIn, getToken]);

  useEffect(() => {
    void init();
  }, []);

  const [currentPage, navigate] = useHashRouter();
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);
  const [billOrderId, setBillOrderId] = useState<string | null>(null);

  const openNewOrder = useCallback(() => setNewOrderOpen(true), []);
  const trackOrder = useCallback((orderId: string) => setTrackingOrderId(orderId), []);
  const viewBill = useCallback((orderId: string) => setBillOrderId(orderId), []);

  const handleReset = useCallback(async () => {
    await resetState();
    toast.info('Data refreshed', 'Showing the latest data from the server.');
  }, [toast]);

  if (!isLoaded) {
    return (
      <div className="app-layout">
        <div className="loading-screen">Loading...</div>
      </div>
    );
  }

  return (
    <ToastProvider>
      <SignedIn>
        <SidebarLayout
          currentPage={currentPage}
          onPageChange={navigate}
          onNewOrder={openNewOrder}
          onReset={handleReset}
          user={user ? { fullName: user.fullName ?? undefined, firstName: user.firstName ?? undefined, imageUrl: user.imageUrl ?? undefined } : undefined}
          isSignedIn={true}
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
      </SignedIn>
      <SignedOut>
        <div className="app-layout">
          <div className="auth-screen">
            <div className="auth-card">
              <div className="auth-brand">
                <div className="auth-logo">JJ</div>
                <h1>Jay Jalaram Rentals</h1>
                <p className="auth-subtitle">Sign in to manage your inventory</p>
              </div>
              <SignInButton mode="modal">
                <button className="btn btn-primary btn-lg w-full">
                  <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
                  </svg>
                  Sign In
                </button>
              </SignInButton>
            </div>
          </div>
        </div>
      </SignedOut>
    </ToastProvider>
  );
}