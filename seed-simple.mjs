import { Pool } from 'pg';

const pool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_dYWTpBItZ3H0@ep-late-band-bdxi9g8y-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require',
  max: 1,
});

// Step 1: Create tables
const tablesSql = [
  "CREATE TABLE IF NOT EXISTS public.inventory (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), code VARCHAR(20) NOT NULL UNIQUE, name VARCHAR(255) NOT NULL, totalQty INTEGER NOT NULL DEFAULT 0, rentedPrice INTEGER NOT NULL DEFAULT 0, missingCharge INTEGER NOT NULL DEFAULT 0, createdAt TIMESTAMP WITH TIME ZONE DEFAULT now(), updatedAt TIMESTAMP WITH TIME ZONE DEFAULT now())",
  "CREATE TABLE IF NOT EXISTS public.customers (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name VARCHAR(255) NOT NULL, phone VARCHAR(20) NOT NULL UNIQUE, address TEXT, createdAt TIMESTAMP WITH TIME ZONE DEFAULT now(), updatedAt TIMESTAMP WITH TIME ZONE DEFAULT now())",
  "CREATE TABLE IF NOT EXISTS public.orders (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), orderNo VARCHAR(20) NOT NULL UNIQUE, customerId UUID NOT NULL REFERENCES public.customers(id), customerName VARCHAR(255) NOT NULL, customerPhone VARCHAR(20) NOT NULL, orderDate TIMESTAMP WITH TIME ZONE NOT NULL, returnDate TIMESTAMP WITH TIME ZONE, durationDays INTEGER NOT NULL, status VARCHAR(50) NOT NULL, items JSONB NOT NULL DEFAULT '[]'::jsonb, baseRentalTotal INTEGER NOT NULL DEFAULT 0, missingDamageTotal INTEGER NOT NULL DEFAULT 0, grandTotal INTEGER NOT NULL DEFAULT 0, advancePaid INTEGER NOT NULL DEFAULT 0, balanceDue INTEGER NOT NULL DEFAULT 0, settledAt TIMESTAMP WITH TIME ZONE, createdAt TIMESTAMP WITH TIME ZONE DEFAULT now(), updatedAt TIMESTAMP WITH TIME ZONE DEFAULT now())",
  "CREATE TABLE IF NOT EXISTS public.loss_log (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), orderId UUID NOT NULL REFERENCES public.orders(id), orderNo VARCHAR(20) NOT NULL, customerId UUID NOT NULL REFERENCES public.customers(id), customerName VARCHAR(255) NOT NULL, itemCode VARCHAR(20) NOT NULL, itemName VARCHAR(255) NOT NULL, missingQty INTEGER NOT NULL DEFAULT 0, missingChargeRate INTEGER NOT NULL DEFAULT 0, totalLossAmount INTEGER NOT NULL DEFAULT 0, recordedAt TIMESTAMP WITH TIME ZONE DEFAULT now())",
  "CREATE INDEX IF NOT EXISTS idx_orders_customerId ON public.orders(customerId)",
  "CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status)",
  "CREATE INDEX IF NOT EXISTS idx_orders_orderNo ON public.orders(orderNo)",
  "CREATE INDEX IF NOT EXISTS idx_loss_log_orderId ON public.loss_log(orderId)",
  "CREATE INDEX IF NOT EXISTS idx_loss_log_itemCode ON public.loss_log(itemCode)",
  "CREATE INDEX IF NOT EXISTS idx_inventory_code ON public.inventory(code)"
];

console.log('Creating tables...');
pool.query(tablesSql.join(' '), (err, res) => {
  if (err) console.error('Error creating tables:', err.message);
  else console.log('Tables created:', res.command || 'done');

  // Step 2: Insert 12 customers
  const customers = [
    'Rajesh Kumar', 'Priya Sharma', 'Amit Patel', 'Sunita Singh',
    'Vijay Agarwal', 'Kavya Menon', 'Sanjay Desai', 'Meena Iyer',
    'Rohit Bhosale', 'Pooja Nair', 'Suresh Warrier', 'Anil Joshi'
  ];
  const phones = ['9876501234','9876501235','9876501236','9876501237','9876501238','9876501239','9876502001','9876502002','9876502003','9876502004','9876502005','9876502006'];

  console.log('Inserting customers...');
  for (let i = 0; i < 12; i++) {
    pool.query(
      "INSERT INTO customers (id, name, phone, address, created_at, updated_at) VALUES (gen_random_uuid(), $1, $2, $3, now(), now())",
      [customers[i], phones[i], `Address ${i + 1}`],
      (err, res) => {
        if (err) console.error('Error inserting customer:', err.message);
        else console.log(`Customer ${customers[i]} inserted`);
        
        // After all customers are done, insert inventory and orders
        if (i === 11) {
          insertInventoryAndOrders();
        }
      }
    );
  }
});

function insertInventoryAndOrders() {
  const invCodes = ['DSH-01','DSH-02','DSH-03','DSH-04','DSH-05','DSH-06','DSH-07','DSH-08','BWL-01','BWL-02','BWL-03','BWL-04'];
  const invNames = ['Steel Thali','Brass Thali','Copper Thali','Silver Thali','Gold Thali','Bronze Thali','Iron Thali','Titanium Thali','Steel Bowl','Ceramic Bowl','Glass Bowl','Plastic Bowl'];

  console.log('Inserting inventory...');
  let invIndex = 0;
  function insertNextInventory() {
    if (invIndex >= 12) {
      console.log('All inventory inserted, inserting orders...');
      insertOrders();
      return;
    }
    pool.query(
      "INSERT INTO inventory (id, code, name, total_qty, available_qty, rented_price, missing_charge, created_at, updated_at) VALUES (gen_random_uuid(), $1, $2, 50, 50, 100, 50, now(), now())",
      [invCodes[invIndex], invNames[invIndex]],
      (err, res) => {
        if (err) console.error('Error inserting inventory:', err.message);
        else {
          console.log(`Inventory ${invCodes[invIndex]} inserted`);
          invIndex++;
          insertNextInventory();
        }
      }
    );
  }
  insertNextInventory();
}

function insertOrders() {
  console.log('Inserting orders...');
  const ordersData = [];
  
  for (let o = 1; o <= 12; o++) {
    const cIdx = (o - 1) % 12;
    const invIdx = (o - 1) % 12;
    const rentedQty = Math.min(3, 50);
    const orderNo = `ORD-${String(o).padStart(4, '0')}`;
    
    pool.query(
      `INSERT INTO orders (id, order_no, customer_id, customer_name, customer_phone, customer_address, order_date, return_date, duration_days, status, base_rental_total, missing_damage_total, grand_total, advance_paid, balance_due, settled_at, created_at, updated_at) VALUES (gen_random_uuid(), $1, (SELECT id FROM customers WHERE name = $2), $2, (SELECT phone FROM customers WHERE name = $2), 'Address ' || $2, current_date - 5, current_date + 5, 5, 'BOOKED', 300, 0, 300, 50, 250, NULL, current_date, current_date)`,
      [orderNo, customers[cIdx]],
      (err, res) => {
        if (err) console.error('Error inserting order:', err.message);
        else console.log(`Order ${orderNo} inserted`);
        
        ordersData.push({ orderNo, customer: customers[cIdx] });
        
        // After all orders done, insert items and update inventory
        if (ordersData.length === 12) {
          insertOrderItemsAndUpdateInventory();
        }
      }
    );
  }
}

function insertOrderItemsAndUpdateInventory() {
  const invCodes = ['DSH-01','DSH-02','DSH-03','DSH-04','DSH-05','DSH-06','DSH-07','DSH-08','BWL-01','BWL-02','BWL-03','BWL-04'];
  const invNames = ['Steel Thali','Brass Thali','Copper Thali','Silver Thali','Gold Thali','Bronze Thali','Iron Thali','Titanium Thali','Steel Bowl','Ceramic Bowl','Glass Bowl','Plastic Bowl'];
  
  let orderIdx = 0;
  function insertNextItem() {
    if (orderIdx >= 12) {
      console.log('All items inserted, updating inventory...');
      updateInventory();
      return;
    }
    
    const order = ordersData[orderIdx];
    const invIdx = orderIdx % 12;
    const rentedQty = Math.min(3, 50);
    const invCode = invCodes[invIdx];
    const invName = invNames[invIdx];
    
    pool.query(
      `INSERT INTO order_items (order_id, inventory_id, inventory_code, inventory_name, rented_qty, returned_good_qty, missing_qty, missing_charge_rate, added_missing_charge, rented_price) VALUES (gen_random_uuid(), gen_random_uuid(), $1, $2, $3, $3, 0, 50, 0, 100)`,
      [invCode, invName, rentedQty],
      (err, res) => {
        if (err) console.error('Error inserting order item:', err.message);
        else {
          console.log(`Order item for ${order.orderNo} inserted`);
          orderIdx++;
          insertNextItem();
        }
      }
    );
  }
  
  function updateInventory() {
    // Update inventory for each of the 12 items
    let updateIdx = 0;
    function updateNext() {
      if (updateIdx >= 12) {
        console.log('Inventory updated, querying database...');
        queryData();
        return;
      }
      const invCode = invCodes[updateIdx];
      pool.query(
        "UPDATE inventory SET available_qty = GREATEST(0, available_qty - 3), updated_at = now() WHERE code = $1",
        [invCode],
        (err, res) => {
          if (err) console.error('Error updating inventory:', err.message);
          else {
            console.log(`Inventory ${invCode} updated`);
            updateIdx++;
            updateNext();
          }
        }
      );
    }
    updateNext();
  }
  
  function queryData() {
    pool.query("SELECT COUNT(*) as cnt FROM orders", (err, res) => {
      console.log('Orders count:', err ? err.message : res.rows[0].cnt);
      pool.query("SELECT COUNT(*) as cnt FROM customers", (err2, res2) => {
        console.log('Customers count:', err2 ? err2.message : res2.rows[0].cnt);
        pool.query("SELECT COUNT(*) as cnt FROM inventory", (err3, res3) => {
          console.log('Inventory count:', err3 ? err3.message : res3.rows[0].cnt);
          pool.end();
          console.log('Database seeding complete!');
        });
      });
    });
  }
  
  insertOrderItemsAndUpdateInventory();
}