-- ===========================
-- Jay Jalaram Rentals — Dish & Bowl Inventory Migration
-- Targets the live lowercase/snake_case tables used by the app's raw SQL:
--   public.inventory, public.order_items, public.loss_log
--
-- Idempotent: safe to run more than once. Old columns are only backfilled
-- when they are still present, then dropped.
-- ===========================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. public.inventory
--    available stock is stored directly in dish_qty / bowl_qty
-- ---------------------------------------------------------------------------
ALTER TABLE public.inventory
  ADD COLUMN IF NOT EXISTS dish_qty            integer       NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS bowl_qty            integer       NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS combined_rate_per_pc numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS dish_missing_rate    numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS bowl_missing_rate    numeric(10,2) NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'inventory'
      AND column_name = 'total_qty'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'inventory'
      AND column_name = 'rented_price'
  ) THEN
    EXECUTE $sql$
      UPDATE public.inventory
         SET dish_qty             = GREATEST(0, COALESCE(total_qty, 0) / 2),
             bowl_qty             = GREATEST(0, COALESCE(total_qty, 0) - COALESCE(total_qty, 0) / 2),
             combined_rate_per_pc = COALESCE(rented_price, 0),
             dish_missing_rate    = COALESCE(missing_charge, 0),
             bowl_missing_rate    = COALESCE(missing_charge, 0)
       WHERE dish_qty = 0 AND bowl_qty = 0
    $sql$;
  END IF;
END $$;

ALTER TABLE public.inventory
  DROP COLUMN IF EXISTS total_qty,
  DROP COLUMN IF EXISTS available_qty,
  DROP COLUMN IF EXISTS rented_price,
  DROP COLUMN IF EXISTS missing_charge;

-- ---------------------------------------------------------------------------
-- 2. public.order_items
-- ---------------------------------------------------------------------------
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS rented_dish_qty         integer       NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rented_bowl_qty         integer       NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS returned_good_dish_qty  integer       NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS returned_good_bowl_qty  integer       NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS missing_dish_qty        integer       NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS missing_bowl_qty        integer       NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS dish_missing_rate       numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS bowl_missing_rate       numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS combined_rate_per_pc    numeric(10,2) NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'order_items'
      AND column_name = 'rented_qty'
  ) THEN
    EXECUTE $sql$
      UPDATE public.order_items
         SET rented_dish_qty        = COALESCE(rented_qty, 0),
             rented_bowl_qty        = 0,
             returned_good_dish_qty = COALESCE(returned_good_qty, 0),
             returned_good_bowl_qty = 0,
             missing_dish_qty       = COALESCE(missing_qty, 0),
             missing_bowl_qty       = 0,
             dish_missing_rate      = COALESCE(missing_charge_rate, 0),
             bowl_missing_rate      = COALESCE(missing_charge_rate, 0),
             combined_rate_per_pc   = COALESCE(rented_price, 0)
       WHERE rented_dish_qty = 0 AND rented_bowl_qty = 0
    $sql$;
  END IF;
END $$;

ALTER TABLE public.order_items
  DROP COLUMN IF EXISTS rented_qty,
  DROP COLUMN IF EXISTS returned_good_qty,
  DROP COLUMN IF EXISTS missing_qty,
  DROP COLUMN IF EXISTS missing_charge_rate,
  DROP COLUMN IF EXISTS rented_price;

-- ---------------------------------------------------------------------------
-- 3. public.loss_log
-- ---------------------------------------------------------------------------
ALTER TABLE public.loss_log
  ADD COLUMN IF NOT EXISTS missing_dish_qty  integer       NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS missing_bowl_qty  integer       NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS dish_missing_rate numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS bowl_missing_rate numeric(10,2) NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'loss_log'
      AND column_name = 'missing_qty'
  ) THEN
    EXECUTE $sql$
      UPDATE public.loss_log
         SET missing_dish_qty  = COALESCE(missing_qty, 0),
             missing_bowl_qty  = 0,
             dish_missing_rate = COALESCE(missing_charge_rate, 0),
             bowl_missing_rate = COALESCE(missing_charge_rate, 0)
       WHERE missing_dish_qty = 0 AND missing_bowl_qty = 0
    $sql$;
  END IF;
END $$;

ALTER TABLE public.loss_log
  DROP COLUMN IF EXISTS missing_qty,
  DROP COLUMN IF EXISTS missing_charge_rate;

-- ---------------------------------------------------------------------------
-- 4. Indexes used by the app
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS inventory_code_idx       ON public.inventory (code);
CREATE INDEX IF NOT EXISTS order_items_order_idx    ON public.order_items (order_id);
CREATE INDEX IF NOT EXISTS order_items_inventory_idx ON public.order_items (inventory_id);
CREATE INDEX IF NOT EXISTS loss_log_order_idx       ON public.loss_log (order_id);
CREATE INDEX IF NOT EXISTS loss_log_item_code_idx   ON public.loss_log (item_code);

COMMIT;
