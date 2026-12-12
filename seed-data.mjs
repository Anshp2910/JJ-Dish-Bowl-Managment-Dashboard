import { Pool } from 'pg';

const pool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_dYWTpBItZ3H0@ep-late-band-bdxi9g8y-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require',
  max: 1,
});

const customers = [
  'Rajesh Kumar', 'Priya Sharma', 'Amit Patel', 'Sunita Singh',
  'Vijay Agarwal', 'Kavya Menon', 'Sanjay Desai', 'Meena Iyer',
  'Rohit Bhosale', 'Pooja Nair', 'Suresh Warrier', 'Anil Joshi'
];
const phones = ['9876501234','9876501235','9876501236','9876501237','9876501238','9876501239','9876502001','9876502002','9876502003','9876502004','9876502005','9876502006'];

const invCodes = ['DSH-01','DSH-02','DSH-03','DSH-04','DSH-05','DSH-06','DSH-07','DSH-08','BWL-01','BWL-02','BWL-03','BWL-04'];
const invNames = ['Steel Thali','Brass Thali','Copper Thali','Silver Thali','Gold Thali','Bronze Thali','Iron Thali','Titanium Thali','Steel Bowl','Ceramic Bowl','Glass Bowl','Plastic Bowl'];

function runQuery(sql, params) {
  return new Promise((resolve, reject) => {
    pool.query(sql, params, (err, res) => {
      if (err) reject(err);
      else resolve(res);
    });
  });
}

async function seed() {
  // Skip table creation - tables already exist with correct schema
  
  // Insert customers
  for (let i = 0; i < 12; i++) {
    await runQuery(
      "INSERT INTO customers (id, name, phone, address, created_at, updated_at) VALUES (gen_random_uuid(), $1, $2, $3, now(), now())",
      [customers[i], phones[i], `Address ${i + 1}`]
    );
  }
  console.log('12 customers inserted');
  
  // Insert inventory
  for (let i = 0; i < 12; i++) {
    await runQuery(
      "INSERT INTO inventory (id, code, name, total_qty, available_qty, rented_price, missing_charge, created_at, updated_at) VALUES (gen_random_uuid(), $1, $2, 50, 50, 100, 50, now(), now())",
      [invCodes[i], invNames[i]]
    );
  }
  console.log('12 inventory items inserted');
  
  // Insert 12 orders
  for (let o = 1; o <= 12; o++) {
    const cIdx = (o - 1) % 12;
    const invIdx = (o - 1) % 12;
    const rentedQty = Math.min(3, 50);
    const orderNo = `ORD-${String(o).padStart(4, '0')}`;
    
    // Insert order
    await runQuery(
      `INSERT INTO orders (id, order_no, customer_id, customer_name, customer_phone, customer_address, order_date, return_date, duration_days, status, base_rental_total, missing_damage_total, grand_total, advance_paid, balance_due, settled_at, created_at, updated_at) VALUES (gen_random_uuid(), $1, (SELECT id FROM customers WHERE name = $2), $2, (SELECT phone FROM customers WHERE name = $2), 'Address ' || $2, current_date - 5, current_date + 5, 5, 'BOOKED', 300, 0, 300, 50, 250, NULL, current_date, current_date)`,
      [orderNo, customers[cIdx]]
    );
    
    // Insert order item
    await runQuery(
      `INSERT INTO order_items (order_id, inventory_id, inventory_code, inventory_name, rented_qty, returned_good_qty, missing_qty, missing_charge_rate, added_missing_charge, rented_price) VALUES (gen_random_uuid(), gen_random_uuid(), $1, $2, $3, $3, 0, 50, 0, 100)`,
      [invCodes[invIdx], invNames[invIdx], rentedQty]
    );
    
    // Update inventory available qty
    await runQuery(
      "UPDATE inventory SET available_qty = GREATEST(0, available_qty - $1), updated_at = now() WHERE code = $2",
      [rentedQty, invCodes[invIdx]]
    );
  }
  console.log('12 orders inserted with items');
  
  pool.end();
  console.log('Seed data inserted successfully!');
}

seed().catch(e => console.error('Error seeding:', e));