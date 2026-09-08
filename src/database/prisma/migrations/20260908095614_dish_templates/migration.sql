-- AlterTable
ALTER TABLE "nutrition_diary_meal_dishes" ADD COLUMN     "customer_id" TEXT,
ALTER COLUMN "meal_id" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "nutrition_diary_meal_dishes_customer_id_idx" ON "nutrition_diary_meal_dishes"("customer_id");

-- AddForeignKey
ALTER TABLE "nutrition_diary_meal_dishes" ADD CONSTRAINT "nutrition_diary_meal_dishes_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- A dish row is either a diary dish (meal_id set) or a template (customer_id set), never both/neither.
ALTER TABLE "nutrition_diary_meal_dishes"
  ADD CONSTRAINT "dish_template_xor_diary"
  CHECK (("meal_id" IS NULL) <> ("customer_id" IS NULL));
