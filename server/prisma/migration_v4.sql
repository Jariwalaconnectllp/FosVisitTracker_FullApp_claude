-- Step 1: Add BH to Role enum
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'BH';

-- Step 2: Add bhId as TEXT (matching the id column type)
ALTER TABLE users ADD COLUMN IF NOT EXISTS "bhId" TEXT REFERENCES users(id);

-- Step 3: Make salesmanId nullable in dealer_assignments
ALTER TABLE dealer_assignments ALTER COLUMN "salesmanId" DROP NOT NULL;

-- Step 4: Add bmId as TEXT (matching id column type)
ALTER TABLE dealer_assignments ADD COLUMN IF NOT EXISTS "bmId" TEXT REFERENCES users(id);

-- Step 5: Drop old unique constraint
ALTER TABLE dealer_assignments DROP CONSTRAINT IF EXISTS "dealer_assignments_dealerId_salesmanId_key";

-- Step 6: Add indexes
CREATE INDEX IF NOT EXISTS "users_bhId_idx" ON users("bhId");
CREATE INDEX IF NOT EXISTS "dealer_assignments_dealerId_idx" ON dealer_assignments("dealerId");
CREATE INDEX IF NOT EXISTS "dealer_assignments_salesmanId_idx" ON dealer_assignments("salesmanId");
CREATE INDEX IF NOT EXISTS "dealer_assignments_bmId_idx" ON dealer_assignments("bmId");

-- Step 7: Verify
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'users' AND column_name IN ('id', 'bhId', 'bmId', 'role');