const { Pool } = require('./node_modules/pg');
const pool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_dYWTpBItZ3H0@ep-late-band-bdxi9g8y-pooler.c-8.us-east-2.aws.neon.tech/neondb?channel_binding=require&sslmode=require',
  max: 1
});
const sql = [
  'CREATE TABLE IF NOT EXISTS public.inventory (',
  '  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),',
  '  code VARCHAR(20) NOT NULL UNIQUE,',
  '  name VARCHAR(255) NOT NULL,',
  '  totalQty INTEGER NOT NULL DEFAULT 0,',
  '  rentedPrice INTEGER NOT NULL DEFAULT 0,',
  '  missingCharge INTEGER NOT NULL DEFAULT 0,',
  '  createdAt TIMESTAMP WITH TIME ZONE DEFAULT now(),',
  '  updatedAt TIMESTAMP WITH TIME ZONE DEFAULT now(),',
  ');',
  '',
  'CREATE TABLE IF NOT EXISTS public.customers (',
  '  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),',
  '  name VARCHAR(255) NOT NULL,',
  '  phone VARCHAR(20) NOT NULL UNIQUE,',
  '  address TEXT,',
  '  createdAt TIMESTAMP WITH TIME ZONE DEFAULT now(),',
  '  updatedAt TIMESTAMP WITH TIME ZONE DEFAULT now(),',
  ');',
  '',
  'CREATE TABLE IF NOT EXISTS public.orders (',
  '  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),',
  '  orderNo VARCHAR(20) NOT NULL UNIQUE,',
  '  customerId UUID NOT NULL REFERENCES public.customers(id),',
  '  customerName VARCHAR(255) NOT NULL,',
  '  customerPhone VARCHAR(20) NOT NULL,',
  '  orderDate TIMESTAMP WITH TIME ZONE NOT NULL,',
  '  returnDate TIMESTAMP WITH TIME ZONE,',
  '  durationDays INTEGER NOT NULL,',
  '  status VARCHAR(50) NOT NULL,',
  '  items JSONB NOT NULL DEFAULT \'[]\'::jsonb,',
  '  baseRentalTotal INTEGER NOT NULL DEFAULT 0,',
  '  missingDamageTotal INTEGER NOT NULL DEFAULT 0,',
  '  grandTotal INTEGER NOT NULL DEFAULT 0,',
  '  advancePaid INTEGER NOT NULL DEFAULT 0,',
  '  balanceDue INTEGER NOT NULL DEFAULT 0,',
  '  settledAt TIMESTAMP WITH TIME ZONE,',
  '  createdAt TIMESTAMP WITH TIME ZONE DEFAULT now(),',
  '  updatedAt TIMESTAMP WITH TIME ZONE DEFAULT now(),',
  ');',
  '',
  'CREATE TABLE IF NOT EXISTS public.loss_log (',
  '  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),',
  '  orderId UUID NOT NULL REFERENCES public.orders(id),',
  '  orderNo VARCHAR(20) NOT NULL,',
  '  customerId UUID NOT NULL REFERENCES public.customers(id),',
  '  customerName VARCHAR(255) NOT NULL,',
  '  itemCode VARCHAR(20) NOT NULL,',
  '  itemName VARCHAR(255) NOT NULL,',
  '  missingQty INTEGER NOT NULL DEFAULT 0,',
  '  missingChargeRate INTEGER NOT NULL DEFAULT 0,',
  '  totalLossAmount INTEGER NOT NULL DEFAULT 0,',
  '  recordedAt TIMESTAMP WITH TIME ZONE DEFAULT now(),',
  ');',
  '',
  'CREATE INDEX IF NOT EXISTS idx_orders_customerId ON public.orders(customerId);',
  'CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);',
  'CREATE INDEX IF NOT EXISTS idx_orders_orderNo ON public.orders(orderNo);',
  'CREATE INDEX IF NOT EXISTS idx_loss_log_orderId ON public.loss_log(orderId);',
  'CREATE INDEX IF NOT EXISTS idx_loss_log_itemCode ON public.loss_log(itemCode);',
  'CREATE INDEX IF NOT EXISTS idx_inventory_code ON public.inventory(code);',
  '',
  'SELECT \'done\' AS result;'
].join('\n');

pool.query(sql, (err, res) => {
  console.log('Error:', err ? err.message : 'none');
  if (res && res.rows) {
    console.log('Rows:', res.rows.length);
    console.log('Row 1:', res.rows[0]);
  } else {
    console.log('Command tag:', res ? res.command : 'none');
  }
  pool.end();
  process.exit(0);
});