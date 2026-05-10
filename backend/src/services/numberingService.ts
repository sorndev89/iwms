import { db } from '../db';
import { purchaseOrders, goodsReceiptNotes, materialRequisitions, goodsIssueNotes, salesOrders, cycleCounts } from '../db/schema';
import { sql, desc } from 'drizzle-orm';

/**
 * Auto-generates sequential document numbers.
 * Pattern: PREFIX-YYYY-NNN (e.g., PO-2026-001)
 */
export class NumberingService {

  static async generateNumber(prefix: string, table: any, column: string): Promise<string> {
    const year = new Date().getFullYear();
    const pattern = `${prefix}-${year}-%`;

    // Find the latest number for this year
    const result = await db
      .select({ num: sql<string>`MAX(${sql.raw(column)})` })
      .from(table)
      .where(sql`${sql.raw(column)} LIKE ${pattern}`);

    let nextSeq = 1;
    const lastNumber = result[0]?.num;
    if (lastNumber) {
      const parts = lastNumber.split('-');
      const lastSeq = parseInt(parts[parts.length - 1]);
      if (!isNaN(lastSeq)) {
        nextSeq = lastSeq + 1;
      }
    }

    return `${prefix}-${year}-${String(nextSeq).padStart(3, '0')}`;
  }

  static async generatePoNumber(): Promise<string> {
    return this.generateNumber('PO', purchaseOrders, 'po_number');
  }

  static async generateGrnNumber(): Promise<string> {
    return this.generateNumber('GRN', goodsReceiptNotes, 'grn_number');
  }

  static async generateMrfNumber(): Promise<string> {
    return this.generateNumber('MRF', materialRequisitions, 'mrf_number');
  }

  static async generateGinNumber(): Promise<string> {
    return this.generateNumber('GIN', goodsIssueNotes, 'gin_number');
  }

  static async generateSoNumber(): Promise<string> {
    return this.generateNumber('SO', salesOrders, 'order_number');
  }

  static async generateCycleCountCode(): Promise<string> {
    return this.generateNumber('CC', cycleCounts, 'count_code');
  }
}
