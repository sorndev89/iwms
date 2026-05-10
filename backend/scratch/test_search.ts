import { db } from '../src/db';
import { materials, purchaseOrders, goodsReceiptNotes, materialRequisitions } from '../src/db/schema';
import { like, or, sql } from 'drizzle-orm';

async function testSearch() {
  const q = 'MRF'; // Test with MRF
  const limit = 5;

  const mrsRes = await db.select({
    id: materialRequisitions.id,
    title: sql<string>`concat('MR: ', ${materialRequisitions.mrfNumber})`,
    type: sql<string>`'Requisitions'`,
    url: sql<string>`concat('/issuance/requisitions/', ${materialRequisitions.id})`
  })
  .from(materialRequisitions)
  .where(like(materialRequisitions.mrfNumber, `%${q}%`))
  .limit(limit);

  console.log('Search Results for "MRF":', mrsRes);
  process.exit(0);
}

testSearch();
