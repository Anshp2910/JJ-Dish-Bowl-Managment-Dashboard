import { useState, useMemo } from 'react';
import SidebarLayout from './components/SidebarLayout';
import Dashboard from './components/Dashboard';
import CustomersPage from './components/CustomersPage';
import InventoryPage from './components/InventoryPage';
import { getOrderListViewItems, getDashboardKPIs, getTopRentedItems, getMonthlyRevenue, getState, resetState } from './store';
import OrdersPage from './components/OrdersPage';

export type Page = 'dashboard' | 'customers' | 'inventory' | 'orders';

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
          <CustomersPage state={state} />
        )}
        {currentPage === 'inventory' && (
          <InventoryPage state={state} />
        )}
        {currentPage === 'orders' && (
          <OrdersPage />
        )}
      </div>
    </SidebarLayout>
  );
}

export default App;
