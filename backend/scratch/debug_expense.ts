import { db } from '../src/db';
import { inventoryTransactions, goodsIssueNotes, materialRequisitions, projectJobs } from '../src/db/schema';
import { eq, and, sql } from 'drizzle-orm';

async function inspect() {
  try {
    const txCount = await db.select({ count: sql<number>`count(*)` }).from(inventoryTransactions).where(eq(inventoryTransactions.transactionType, 'OUT'));
    console.log('OUT Transactions Count:', txCount[0]?.count);

    const refTypes = await db.select({ type: inventoryTransactions.referenceType, count: sql<number>`count(*)` })
      .from(inventoryTransactions)
      .groupBy(inventoryTransactions.referenceType);
    console.log('Reference Types:', refTypes);

    const linkedGins = await db.select({ id: inventoryTransactions.id })
      .from(inventoryTransactions)
      .innerJoin(goodsIssueNotes, eq(inventoryTransactions.referenceId, goodsIssueNotes.id))
      .where(eq(inventoryTransactions.transactionType, 'OUT'))
      .limit(5);
    console.log('Linked GINs Count (any ref type):', linkedGins.length);

    const linkedMrs = await db.select({ id: inventoryTransactions.id })
      .from(inventoryTransactions)
      .innerJoin(goodsIssueNotes, eq(inventoryTransactions.referenceId, goodsIssueNotes.id))
      .innerJoin(materialRequisitions, eq(goodsIssueNotes.mrId, materialRequisitions.id))
      .where(eq(inventoryTransactions.transactionType, 'OUT'))
      .limit(5);
    console.log('Linked MRs Count:', linkedMrs.length);

    const linkedJobs = await db.select({ id: inventoryTransactions.id })
      .from(inventoryTransactions)
      .innerJoin(goodsIssueNotes, eq(inventoryTransactions.referenceId, goodsIssueNotes.id))
      .innerJoin(materialRequisitions, eq(goodsIssueNotes.mrId, materialRequisitions.id))
      .innerJoin(projectJobs, eq(materialRequisitions.jobId, projectJobs.id))
      .where(eq(inventoryTransactions.transactionType, 'OUT'))
      .limit(5);
    console.log('Linked Jobs Count:', linkedJobs.length);

  } catch (err) {
    console.error(err);
  }
  process.exit(0);
}

inspect();
