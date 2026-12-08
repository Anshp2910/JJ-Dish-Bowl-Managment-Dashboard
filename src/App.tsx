import React, { useState, useMemo, Suspense } from 'react';
import SidebarLayout from './components/SidebarLayout';
import Dashboard from './components/Dashboard';
import {
  getOrderListViewItems,
  getDashboardKPIs,
  getTopRentedItems,
  getMonthlyRevenue,
  getState,
  resetState,
} from './store';

export type Page = 'dashboard' | 'customers' | 'inventory' | 'orders';

const CustomersPage = React.lazy(
  () => import('./components/CustomersPage'),
);
const InventoryPage = React.lazy(
  () => import('./components/InventoryPage'),
);
const OrdersPage = React.lazy(
  () => import('./components/OrdersPage'),
);

function LoadingPane() {
  return (
    <div className="workspace-content">
      <div
        className="card"
        style={{ padding: 40, textAlign: 'center' }}
      >
        <div className="text-caption">Loading</div>
      </div>
    </div>
  );
}

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');

  const kpiData = useMemo(() => getDashboardKPIs(), []);
  const orderList = useMemo(() => getOrderListViewItems(), []);
  const topRented = useMemo(() => getTopRentedItems(), []);
  const monthlyRevenue = useMemo(() => getMonthlyRevenue(), []);
  const state = useMemo(() => getState(), []);

  return (
    <SidebarLayout
      currentPage={currentPage}
      onPageChange={setCurrentPage}
      onReset={() => {
        resetState();
      }}
    >
      <div className="workspace-content">
        {currentPage === 'dashboard' && (
          <Dashboard
            kpiData={kpiData}
            orderList={orderList}
            topRented={topRented}
            monthlyRevenue={monthlyRevenue}
          />
        )}
        {currentPage === 'customers' && (
          <Suspense fallback={<LoadingPane />}>
            <CustomersPage state={state} />
          </Suspense>
        )}
        {currentPage === 'inventory' && (
          <Suspense fallback={<LoadingPane />}>
            <InventoryPage state={state} />
          </Suspense>
        )}
        {currentPage === 'orders' && (
          <Suspense fallback={<LoadingPane />}>
            <OrdersPage />
          </Suspense>
        )}
      </div>
    </SidebarLayout>
  );
}

export default App;
