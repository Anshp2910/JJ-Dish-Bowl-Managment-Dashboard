import { Pool } from 'pg';

const pool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_dYWTpBItZ3H0@ep-late-band-bdxi9g8y-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require',
  max: 1,
});

async function run() {
  // Drop existing tables in reverse dependency order
  await new Promise((resolve, reject) => {
    pool.query('DROP TABLE IF EXISTS public.order_items, public.loss_log, public.orders, public.inventory, public.customers CASCADE', (err, res) => {
      if (err) reject(err);
      else resolve(res);
    });
  });
  
  // Create customers table with snake_case column names
  await new Promise((resolve, reject) => {
    pool.query(
      `CREATE TABLE public.customers (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        phone VARCHAR(20) NOT NULL UNIQUE,
        address TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      )`,
      (err, res) => {
        if (err) reject(err);
        else resolve(res);
      }
    );
  });
  
  // Create inventory table with snake_case column names
  await new Promise((resolve, reject) => {
    pool.query(
      `CREATE TABLE public.inventory (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        code VARCHAR(20) NOT NULL UNIQUE,
        name VARCHAR(255) NOT NULL,
        total_qty INTEGER NOT NULL DEFAULT 0,
        available_qty INTEGER NOT NULL DEFAULT 0,
        rented_price INTEGER NOT NULL DEFAULT 0,
        missing_charge INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      )`,
      (err, res) => {
        if (err) reject(err);
        else resolve(res);
      }
    );
  });
  
  // Create order_items table
  await new Promise((resolve, reject) => {
    pool.query(
      `CREATE TABLE public.order_items (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        order_id UUID NOT NULL,
        inventory_id UUID NOT NULL,
        inventory_code VARCHAR(20) NOT NULL,
        inventory_name VARCHAR(255) NOT NULL,
        rented_qty INTEGER NOT NULL DEFAULT 0,
        returned_good_qty INTEGER NOT NULL DEFAULT 0,
        missing_qty INTEGER NOT NULL DEFAULT 0,
        missing_charge_rate INTEGER NOT NULL DEFAULT 0,
        added_missing_charge INTEGER NOT NULL DEFAULT 0,
        rented_price INTEGER NOT NULL DEFAULT 0
      )`,
      (err, res) => {
        if (err) reject(err);
        else resolve(res);
      }
    );
  });
  
  // Create orders table with snake_case column names
  await new Promise((resolve, reject) => {
    pool.query(
      `CREATE TABLE public.orders (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        order_no VARCHAR(20) NOT NULL UNIQUE,
        customer_id UUID NOT NULL REFERENCES public.customers(id),
        customer_name VARCHAR(255) NOT NULL,
        customer_phone VARCHAR(20) NOT NULL,
        customer_address TEXT,
        order_date TIMESTAMP WITH TIME ZONE NOT NULL,
        return_date TIMESTAMP WITH TIME ZONE,
        duration_days INTEGER NOT NULL,
        status VARCHAR(50) NOT NULL,
        items JSONB NOT NULL DEFAULT '[]'::jsonb,
        base_rental_total INTEGER NOT NULL DEFAULT 0,
        missing_damage_total INTEGER NOT NULL DEFAULT 0,
        grand_total INTEGER NOT NULL DEFAULT 0,
        advance_paid INTEGER NOT NULL DEFAULT 0,
        balance_due INTEGER NOT NULL DEFAULT 0,
        settled_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      )`,
      (err, res) => {
        if (err) reject(err);
        else resolve(res);
      }
    );
  });
  
  // Create loss_log table with snake_case column names
  await new Promise((resolve, reject) => {
    pool.query(
      `CREATE TABLE public.loss_log (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        order_id UUID NOT NULL REFERENCES public.orders(id),
        order_no VARCHAR(20) NOT NULL,
        customer_id UUID NOT NULL REFERENCES public.customers(id),
        customer_name VARCHAR(255) NOT NULL,
        item_code VARCHAR(20) NOT NULL,
        item_name VARCHAR(255) NOT NULL,
        missing_qty INTEGER NOT NULL DEFAULT 0,
        missing_charge_rate INTEGER NOT NULL DEFAULT 0,
        total_loss_amount INTEGER NOT NULL DEFAULT 0,
        recorded_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      )`,
      (err, res) => {
        if (err) reject(err);
        else resolve(res);
      }
    );
  });
  
  // Create indexes
  await new Promise((resolve, reject) => {
    pool.query('CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id)', (err, res) => {
      if (err) reject(err);
      else resolve(res);
    });
  });
  
  await new Promise((resolve, reject) => {
    pool.query('CREATE INDEX IF NOT EXISTS idx_orders_customerId ON public.orders(customer_id)', (err, res) => {
      if (err) reject(err);
      else resolve(res);
    });
  });
  
  await new Promise((resolve, reject) => {
    pool.query('CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status)', (err, res) => {
      if (err) reject(err);
      else resolve(res);
    });
  });
  
  await new Promise((resolve, reject) => {
    pool.query('CREATE INDEX IF NOT EXISTS idx_orders_orderNo ON public.orders(order_no)', (err, res) => {
      if (err) reject(err);
      else resolve(res);
    });
  });
  
  await new Promise((resolve, reject) => {
    pool.query('CREATE INDEX IF NOT EXISTS idx_loss_log_orderId ON public.loss_log(order_id)', (err, res) => {
      if (err) reject(err);
      else resolve(res);
    });
  });
  
  await new Promise((resolve, reject) => {
    pool.query('CREATE INDEX IF NOT EXISTS idx_loss_log_itemCode ON public.loss_log(item_code)', (err, res) => {
      if (err) reject(err);
      else resolve(res);
    });
  });
  
  await new Promise((resolve, reject) => {
    pool.query('CREATE INDEX IF NOT EXISTS idx_inventory_code ON public.inventory(code)', (err, res) => {
      if (err) reject(err);
      else resolve(res);
    });
  });
  
  console.log('All tables recreated successfully with snake_case column names');
  
  // Verify the schema
  pool.query("(SELECT column_name FROM information_schema.columns WHERE table_name IN ('customers','inventory','orders','loss_log','order_items') ORDER BY table_name, ordinal_position)", (err, res) => {
    if (err) console.error('Error:', err.message);
    else {
      const cols = res.rows;
      const grouped = {};
      cols.forEach(r => {
        if (!grouped[r.table_name]) grouped[r.table_name] = [];
        grouped[r.table_name].push(r.column_name);
      });
      Object.keys(grouped).forEach(t => console.log(`${t} columns:`, grouped[t]));
    }
  });
  
  pool.end();
}

run().then(() => console.log('Done!')).catch(e => console.error('Error:', e));