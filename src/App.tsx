import React, { useState, useMemo, useEffect, Suspense } from 'react';
import SidebarLayout from './components/SidebarLayout';
import Dashboard from './components/Dashboard';
import {
  getOrderListViewItems,
  getDashboardKPIs,
  getTopRentedItems,
  getMonthlyRevenue,
  getState,
  resetState,
  init,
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
  const [kpiData, setKpiData] = useState<ReturnType<typeof getDashboardKPIs> extends Promise<infer T> ? T : never>();
  const [topRented, setTopRented] = useState<ReturnType<typeof getTopRentedItems> extends Promise<infer T> ? T : never>();
  const [monthlyRevenue, setMonthlyRevenue] = useState<ReturnType<typeof getMonthlyRevenue> extends Promise<infer T> ? T : never>();

  useEffect(() => {
    void init().then(() => {
      getDashboardKPIs().then(setKpiData).catch(() => {});
      getTopRentedItems().then(setTopRented).catch(() => {});
      getMonthlyRevenue().then(setMonthlyRevenue).catch(() => {});
    });
  }, []);

  const orderList = useMemo(() => getOrderListViewItems(), []);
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
