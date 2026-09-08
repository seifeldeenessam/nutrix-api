-- Drop the USDA value from FoodSource. Any remaining USDA-sourced rows are global
-- reference data (created_by_customer_id IS NULL); remove them before the type swap.
DELETE FROM "foods" WHERE "source" = 'USDA';

-- AlterEnum
BEGIN;
CREATE TYPE "FoodSource_new" AS ENUM ('CUSTOM', 'LLM');
ALTER TABLE "foods" ALTER COLUMN "source" TYPE "FoodSource_new" USING ("source"::text::"FoodSource_new");
ALTER TYPE "FoodSource" RENAME TO "FoodSource_old";
ALTER TYPE "FoodSource_new" RENAME TO "FoodSource";
DROP TYPE "FoodSource_old";
COMMIT;
