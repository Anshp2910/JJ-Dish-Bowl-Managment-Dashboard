-- ===========================
-- Jay Jalaram Rentals — Database Table Creation
-- ===========================
-- Run via: psql "postgresql://neondb_owner:npg_dYWTpBItZ3H0@ep-late-band-bdxi9g8y-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require" -f create-tables.sql
-- ===========================

-- 1. INVENTORY TABLE — godown/master of all dishes/bowls
CREATE TABLE IF NOT EXISTS public.inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  totalQty INTEGER NOT NULL DEFAULT 0,
  rentedPrice INTEGER NOT NULL DEFAULT 0, -- price per day in ₹
  missingCharge INTEGER NOT NULL DEFAULT 0, -- charge per missing pc in ₹
  createdAt TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updatedAt TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Comment: Inventory master table — one row per dish/bowl type
-- Data: 12 items (DSH-01 through DSH-08, BWL-01 through BWL-04) seeded via app seed

-- 2. CUSTOMERS TABLE — client/party records
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NOT NULL UNIQUE,
  address TEXT,
  createdAt TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updatedAt TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Comment: Customer records — 12 sample customers from seed data

-- 3. ORDERS TABLE — rental orders / bookings
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  orderNo VARCHAR(20) NOT NULL UNIQUE,
  customerId UUID NOT NULL REFERENCES public.customers(id),
  customerName VARCHAR(255) NOT NULL,
  customerPhone VARCHAR(20) NOT NULL,
  orderDate TIMESTAMP WITH TIME ZONE NOT NULL,
  returnDate TIMESTAMP WITH TIME ZONE,
  durationDays INTEGER NOT NULL,
  status VARCHAR(50) NOT NULL, -- BOOKED, OUT_FOR_DELIVERY, RETURN_INSPECTION, SETTLED, OVERDUE
  items JSONB NOT NULL DEFAULT '[]'::jsonb, -- order items with inventory details
  baseRentalTotal INTEGER NOT NULL DEFAULT 0, -- Σ qty × price × days
  missingDamageTotal INTEGER NOT NULL DEFAULT 0, -- Σ missingQty × missingCharge
  grandTotal INTEGER NOT NULL DEFAULT 0, -- baseTotal + missingDamageTotal
  advancePaid INTEGER NOT NULL DEFAULT 0, -- booking advance paid
  balanceDue INTEGER NOT NULL DEFAULT 0, -- grandTotal - advancePaid
  settledAt TIMESTAMP WITH TIME ZONE,
  createdAt TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updatedAt TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Comment: Rental orders — one row per rental booking
-- Data: 28 sample orders from seed, with orderNos ORD-1001 through ORD-1028

-- 4. LOSS LOG TABLE — missing/broken item tracking
CREATE TABLE IF NOT EXISTS public.loss_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  orderId UUID NOT NULL REFERENCES public.orders(id),
  orderNo VARCHAR(20) NOT NULL,
  customerId UUID NOT NULL REFERENCES public.customers(id),
  customerName VARCHAR(255) NOT NULL,
  itemCode VARCHAR(20) NOT NULL,
  itemName VARCHAR(255) NOT NULL,
  missingQty INTEGER NOT NULL DEFAULT 0,
  missingChargeRate INTEGER NOT NULL DEFAULT 0,
  totalLossAmount INTEGER NOT NULL DEFAULT 0,
  recordedAt TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Comment: Loss log entries — one row per missing/broken item per settled order
-- Data: derived from orders with RETURNED_UNPALED or SETTLED status

-- Enable row-level security (optional, for future multi-tenant)
-- ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.loss_log ENABLE ROW LEVEL SECURITY;

-- Create indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_orders_customerId ON public.orders(customerId);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_orderNo ON public.orders(orderNo);
CREATE INDEX IF NOT EXISTS idx_loss_log_orderId ON public.loss_log(orderId);
CREATE INDEX IF NOT EXISTS idx_loss_log_itemCode ON public.loss_log(itemCode);
CREATE INDEX IF NOT EXISTS idx_inventory_code ON public.inventory(code);

-- Grant permissions for the application role
-- GRANT ALL ON ALL TABLES IN SCHEMA public TO neondb_owner;
-- GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO neondb_owner;

-- ===========================
-- Verification
-- ===========================
SELECT 'Tables created:' AS status;
SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;