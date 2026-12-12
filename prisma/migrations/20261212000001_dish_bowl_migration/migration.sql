-- ===========================
-- Jay Jalaram Rentals — Dish & Bowl Inventory Migration
-- Transform from single-item to dish/bowl structure
-- ===========================

-- 1. Add new columns to Inventory
ALTER TABLE "Inventory" 
  ADD COLUMN "dishQty" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "bowlQty" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "combinedRatePerPc" DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN "dishMissingRate" DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN "bowlMissingRate" DECIMAL(10,2) NOT NULL DEFAULT 0;

-- 2. Migrate existing data: split totalQty into dishQty/bowlQty (50/50 split as default)
--    Use rentedPrice as combinedRatePerPc, missingCharge as both dish/bowl missing rates
UPDATE "Inventory" SET
  "dishQty" = "totalQty" / 2,
  "bowlQty" = "totalQty" - ("totalQty" / 2),
  "combinedRatePerPc" = "rentedPrice",
  "dishMissingRate" = "missingCharge",
  "bowlMissingRate" = "missingCharge";

-- 3. Add new columns to OrderItem
ALTER TABLE "OrderItem"
  ADD COLUMN "rentedDishQty" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "rentedBowlQty" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "returnedGoodDishQty" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "returnedGoodBowlQty" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "missingDishQty" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "missingBowlQty" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "dishMissingRate" DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN "bowlMissingRate" DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN "combinedRatePerPc" DECIMAL(10,2) NOT NULL DEFAULT 0;

-- 4. Migrate existing OrderItem data: assume all rentedQty were dishes (or split 50/50)
--    For existing orders, we'll put all qty in rentedDishQty and use rentedPrice as combinedRatePerPc
UPDATE "OrderItem" SET
  "rentedDishQty" = "rentedQty",
  "rentedBowlQty" = 0,
  "returnedGoodDishQty" = "returnedGoodQty",
  "returnedGoodBowlQty" = 0,
  "missingDishQty" = "missingQty",
  "missingBowlQty" = 0,
  "dishMissingRate" = "missingChargeRate",
  "bowlMissingRate" = "missingChargeRate",
  "combinedRatePerPc" = "rentedPrice";

-- 5. Add new columns to LossLog
ALTER TABLE "LossLog"
  ADD COLUMN "missingDishQty" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "missingBowlQty" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "dishMissingRate" DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN "bowlMissingRate" DECIMAL(10,2) NOT NULL DEFAULT 0;

-- 6. Migrate existing LossLog data
UPDATE "LossLog" SET
  "missingDishQty" = "missingQty",
  "missingBowlQty" = 0,
  "dishMissingRate" = "missingChargeRate",
  "bowlMissingRate" = "missingChargeRate";

-- 7. Drop old columns from Inventory
ALTER TABLE "Inventory"
  DROP COLUMN "totalQty",
  DROP COLUMN "availableQty",
  DROP COLUMN "rentedPrice",
  DROP COLUMN "missingCharge";

-- 8. Drop old columns from OrderItem
ALTER TABLE "OrderItem"
  DROP COLUMN "rentedQty",
  DROP COLUMN "returnedGoodQty",
  DROP COLUMN "missingQty",
  DROP COLUMN "missingChargeRate",
  DROP COLUMN "rentedPrice";

-- 9. Drop old columns from LossLog
ALTER TABLE "LossLog"
  DROP COLUMN "missingQty",
  DROP COLUMN "missingChargeRate";

-- 10. Create indexes for new columns
CREATE INDEX IF NOT EXISTS "Inventory_code_idx" ON "Inventory"("code");
CREATE INDEX IF NOT EXISTS "OrderItem_inventoryId_idx" ON "OrderItem"("inventoryId");
CREATE INDEX IF NOT EXISTS "LossLog_orderId_idx" ON "LossLog"("orderId");
CREATE INDEX IF NOT EXISTS "LossLog_itemCode_idx" ON "LossLog"("itemCode");

-- Verification
SELECT 'Migration completed. New schema:' AS status;
SELECT column_name, data_type FROM information_schema.columns 
WHERE table_name = 'Inventory' ORDER BY ordinal_position;
SELECT column_name, data_type FROM information_schema.columns 
WHERE table_name = 'OrderItem' ORDER BY ordinal_position;
SELECT column_name, data_type FROM information_schema.columns 
WHERE table_name = 'LossLog' ORDER BY ordinal_position;
