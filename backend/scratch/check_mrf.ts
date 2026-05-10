import { db } from './src/db';
import { materialRequisitions, branches } from './src/db/schema';
import { eq } from 'drizzle-orm';

async function check() {
  const mrf = 'MRF-202605-0004';
  const result = await db.select({
    id: materialRequisitions.id,
    mrfNumber: materialRequisitions.mrfNumber,
    branchId: materialRequisitions.branchId,
    branch: branches
  })
  .from(materialRequisitions)
  .leftJoin(branches, eq(materialRequisitions.branchId, branches.id))
  .where(eq(materialRequisitions.mrfNumber, mrf))
  .limit(1);

  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}

check();
