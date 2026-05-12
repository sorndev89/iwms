import { db } from '../db';
import { 
  journalEntries, 
  journalEntryLines, 
  accounts, 
  materials, 
  categories, 
  suppliers, 
  projectJobs,
  goodsReceiptNotes,
  goodsReceiptNoteItems,
  goodsIssueNotes,
  goodsIssueNoteItems,
  materialRequisitions,
  purchaseOrders,
  units,
  locations, inventoryAdjustments, adjustmentItems
} from '../db/schema';
import { eq, inArray, sql } from 'drizzle-orm';

export class AccountingService {
  /**
   * Post a general journal entry
   */
  static async postJournalEntry(tx: any, data: {
    date: Date;
    referenceNo: string;
    description: string;
    items: {
      accountId: number;
      debit?: string;
      credit?: string;
      description?: string;
    }[];
  }) {
    // 1. Create Journal Entry
    const [entryResult] = await tx.insert(journalEntries).values({
      date: data.date,
      referenceNumber: data.referenceNo,
      description: data.description,
      status: 'posted',
      totalAmount: data.items.reduce((sum, item) => sum + parseFloat(item.debit || '0'), 0).toString()
    });

    const entryId = entryResult.insertId;

    // 2. Create Journal Lines
    for (const item of data.items) {
      await tx.insert(journalEntryLines).values({
        journalEntryId: entryId,
        accountId: item.accountId,
        debit: item.debit || '0', 
        credit: item.credit || '0',
        description: item.description || data.description,
      });
    }

    return entryId;
  }

  /**
   * Post entry for Goods Receipt Note (GRN)
   */
  static async postGrnEntry(tx: any, grnId: number) {
    const grnData = await tx.select({
      id: goodsReceiptNotes.id,
      receiptDate: goodsReceiptNotes.receiptDate,
      grnNumber: goodsReceiptNotes.grnNumber,
      supplierIsInternal: suppliers.isInternal,
    })
    .from(goodsReceiptNotes)
    .leftJoin(purchaseOrders, eq(goodsReceiptNotes.poId, purchaseOrders.id))
    .leftJoin(suppliers, eq(purchaseOrders.supplierId, suppliers.id))
    .where(eq(goodsReceiptNotes.id, grnId))
    .limit(1);

    if (!grnData.length) return null;
    const grn = grnData[0];

    const items = await tx.select({
      quantity: goodsReceiptNoteItems.quantity,
      unitPrice: goodsReceiptNoteItems.unitPrice,
      categoryAccountId: categories.accountId,
    })
    .from(goodsReceiptNoteItems)
    .leftJoin(materials, eq(goodsReceiptNoteItems.materialId, materials.id))
    .leftJoin(categories, eq(materials.categoryId, categories.id))
    .where(eq(goodsReceiptNoteItems.goodsReceiptNoteId, grnId));

    let totalAmount = 0;
    const debitLines: Record<number, number> = {};
    const defaultAssetAccount = await this.getDefaultInventoryAccount(tx);

    for (const item of items) {
      const assetAccountId = item.categoryAccountId || defaultAssetAccount;
      const lineAmount = Number(item.quantity) * Number(item.unitPrice || 0);
      totalAmount += lineAmount;

      if (assetAccountId) {
        debitLines[assetAccountId] = (debitLines[assetAccountId] || 0) + lineAmount;
      }
    }

    if (totalAmount === 0) return null;

    // Get Dynamic Credit Account from Settings
    const creditSettingKey = grn.supplierIsInternal ? 'internal_supplier_account' : 'accounts_payable_account';
    const creditAccountId = await this.getSettingAccountId(tx, creditSettingKey);
    const creditAccount = creditAccountId ? await tx.select().from(accounts).where(eq(accounts.id, creditAccountId)).limit(1) : [];

    const journalItems = Object.entries(debitLines).map(([accId, amt]) => ({
      accountId: Number(accId),
      debit: amt.toString(),
      credit: '0', 
      description: 'Inventory Receipt'
    }));

    if (creditAccount.length > 0) {
      journalItems.push({
        accountId: creditAccount[0].id,
        debit: '0',
        credit: totalAmount.toString(),
        description: grn.supplierIsInternal ? 'ຜູ້ສະໜອງພາຍໃນ (Setting)' : 'ເຈົ້າໜີ້ການຄ້າ (Setting)'
      });
    }

    return await this.postJournalEntry(tx, {
      date: grn.receiptDate,
      referenceNo: grn.grnNumber,
      description: `Auto-generated from GRN #${grn.grnNumber}`,
      items: journalItems
    });
  }

  /**
   * Post entry for Goods Issuance Note (GIN)
   */
  static async postGinEntry(tx: any, ginId: number) {
    const ginData = await tx.select({
      id: goodsIssueNotes.id,
      ginNumber: goodsIssueNotes.ginNumber,
      issueDate: goodsIssueNotes.issueDate,
      jobNumber: projectJobs.jobNumber,
      jobExpenseAccountId: projectJobs.expenseAccountId
    })
    .from(goodsIssueNotes)
    .innerJoin(materialRequisitions, eq(goodsIssueNotes.mrId, materialRequisitions.id))
    .leftJoin(projectJobs, eq(materialRequisitions.jobId, projectJobs.id))
    .where(eq(goodsIssueNotes.id, ginId))
    .limit(1);

    if (!ginData.length) return null;
    const gin = ginData[0];

    // Note: Using raw SQL for items table to ensure no mismatches
    const items = await tx.select({
      issuedQuantity: goodsIssueNoteItems.issuedQuantity, 
      avgCost: materials.avgCost,
      assetAccountId: categories.accountId
    })
    .from(goodsIssueNoteItems)
    .leftJoin(materials, eq(goodsIssueNoteItems.materialId, materials.id))
    .leftJoin(categories, eq(materials.categoryId, categories.id))
    .where(eq(goodsIssueNoteItems.ginId, ginId));

    let totalAmount = 0;
    const creditLines: Record<number, number> = {};
    const defaultAssetAccount = await this.getDefaultInventoryAccount(tx);

    for (const item of items) {
      const assetAccountId = item.assetAccountId || defaultAssetAccount;
      const lineAmount = Number(item.issuedQuantity) * Number(item.avgCost || 0);
      totalAmount += lineAmount;

      if (assetAccountId) {
        creditLines[assetAccountId] = (creditLines[assetAccountId] || 0) + lineAmount;
      }
    }

    const debitAccountId = gin.jobExpenseAccountId || (await this.getDefaultExpenseAccount(tx));

    const journalItems = Object.entries(creditLines).map(([accId, amt]) => ({
      accountId: Number(accId),
      debit: '0',
      credit: amt.toString(),
      description: 'Inventory Usage'
    }));

    if (debitAccountId) {
      journalItems.push({
        accountId: debitAccountId,
        debit: totalAmount.toString(),
        credit: '0',
        description: `Expense for Job ${gin.jobNumber || 'Unknown'}`
      });
    }

    return await this.postJournalEntry(tx, {
      date: gin.issueDate,
      referenceNo: gin.ginNumber,
      description: `Auto-generated from GIN #${gin.ginNumber}`,
      items: journalItems
    });
  }

  /**
   * Post entry for Purchase Order (PO)
   */
  static async postPoEntry(tx: any, po: any) {
    if (!po.debitAccountId || !po.creditAccountId || Number(po.totalAmount) <= 0) return null;

    return await this.postJournalEntry(tx, { 
      date: po.orderDate,
      referenceNo: po.poNumber,
      description: `Accounting for PO #${po.poNumber}`,
      items: [
        { accountId: po.debitAccountId, debit: po.totalAmount.toString(), credit: '0', description: 'PO Debit Entry' },
        { accountId: po.creditAccountId, debit: '0', credit: po.totalAmount.toString(), description: 'PO Credit Entry' }
      ]
    });
  }

  /**
   * Post entry for Material Requisition (MR)
   */
  static async postMrEntry(tx: any, mr: any) {
    let totalAmount = 0;
    for (const item of mr.items || []) {
      totalAmount += Number(item.requestedQty) * Number(item.material?.avgCost || 0);
    }
    if (totalAmount <= 0) return null;

    const debitAccs = await tx.select().from(accounts).where(eq(accounts.code, mr.debitAccountCode)).limit(1);
    const creditAccs = await tx.select().from(accounts).where(eq(accounts.code, mr.creditAccountCode)).limit(1);

    if (!debitAccs.length || !creditAccs.length) return null;

    return await this.postJournalEntry(tx, {
      date: new Date(),
      referenceNo: mr.mrfNumber,
      description: `Material Requisition Issued: ${mr.mrfNumber}`,
      items: [
        { accountId: debitAccs[0].id, debit: totalAmount.toString(), credit: '0', description: `Expense for MRF ${mr.mrfNumber}` },
        { accountId: creditAccs[0].id, debit: '0', credit: totalAmount.toString(), description: `Inventory Issue for MRF ${mr.mrfNumber}` }
      ]
    });
  }

  /**
   * Post entry for Sales Order (SO)
   */
  static async postSalesOrderEntry(tx: any, so: any) {
    const totalAmount = Number(so.totalAmount);
    if (totalAmount <= 0) return null;

    const receivableAccs = await tx.select().from(accounts).where(eq(accounts.code, '1312')).limit(1);
    const revenueAccs = await tx.select().from(accounts).where(eq(accounts.type, 'revenue')).limit(1);

    if (!receivableAccs.length || !revenueAccs.length) return null;

    return await this.postJournalEntry(tx, {
      date: so.orderDate,
      referenceNo: so.orderNumber,
      description: `Sales Revenue: ${so.orderNumber}`,
      items: [
        { accountId: receivableAccs[0].id, debit: totalAmount.toString(), credit: '0', description: `Accounts Receivable for SO ${so.orderNumber}` },
        { accountId: revenueAccs[0].id, debit: '0', credit: totalAmount.toString(), description: `Sales Revenue for SO ${so.orderNumber}` }
      ]
    });
  }

  /**
   * Post entry for Inventory Adjustment (ADJ)
   */
  static async postAdjustmentEntry(tx: any, adjustmentId: number) {
    const adjData = await tx.select().from(inventoryAdjustments).where(eq(inventoryAdjustments.id, adjustmentId)).limit(1);
    if (!adjData.length) return null;
    const adj = adjData[0];

    const items = await tx.select({
      variance: adjustmentItems.variance,
      materialId: adjustmentItems.materialId,
      assetAccountId: categories.accountId,
      avgCost: materials.avgCost
    })
    .from(adjustmentItems)
    .leftJoin(materials, eq(adjustmentItems.materialId, materials.id))
    .leftJoin(categories, eq(materials.categoryId, categories.id))
    .where(eq(adjustmentItems.adjustmentId, adjustmentId));

    let totalGain = 0;
    let totalLoss = 0;
    const inventoryLines: Record<number, number> = {}; // AccountID -> NetAmount
    const defaultAssetAccount = await this.getDefaultInventoryAccount(tx);

    for (const item of items) {
      const assetAccountId = item.assetAccountId || defaultAssetAccount;
      const lineAmount = Number(item.variance) * Number(item.avgCost || 0);

      if (lineAmount > 0) totalGain += lineAmount;
      else if (lineAmount < 0) totalLoss += Math.abs(lineAmount);

      if (assetAccountId) {
        inventoryLines[assetAccountId] = (inventoryLines[assetAccountId] || 0) + lineAmount;
      }
    }

    const journalItems: any[] = [];

    // 1. Inventory Lines
    for (const [accId, amt] of Object.entries(inventoryLines)) {
      if (amt === 0) continue;
      journalItems.push({
        accountId: Number(accId),
        debit: amt > 0 ? amt.toString() : '0',
        credit: amt < 0 ? Math.abs(amt).toString() : '0',
        description: amt > 0 ? 'Inventory Adjustment (Gain)' : 'Inventory Adjustment (Loss)'
      });
    }

    // 2. Contra Accounts (Gain/Loss)
    if (totalGain > 0) {
      const gainAccountId = await this.getSettingAccountId(tx, 'inventory_adjustment_gain_account');
      if (gainAccountId) {
        journalItems.push({
          accountId: gainAccountId,
          debit: '0',
          credit: totalGain.toString(),
          description: 'Inventory Adjustment Gain Revenue'
        });
      }
    }

    if (totalLoss > 0) {
      const lossAccountId = await this.getSettingAccountId(tx, 'inventory_adjustment_loss_account');
      if (lossAccountId) {
        journalItems.push({
          accountId: lossAccountId,
          debit: totalLoss.toString(),
          credit: '0',
          description: 'Inventory Adjustment Loss Expense'
        });
      }
    }

    if (journalItems.length === 0) return null;

    return await this.postJournalEntry(tx, {
      date: adj.adjustDate,
      referenceNo: adj.adjustmentNumber,
      description: `Auto-generated from Adjustment #${adj.adjustmentNumber}`,
      items: journalItems
    });
  }

  private static async getSettingAccountId(tx: any, key: string) {
    const { accountingSettings } = require('../db/schema');
    const data = await tx.select().from(accountingSettings).where(eq(accountingSettings.settingKey, key)).limit(1);
    return data[0]?.accountId;
  }

  private static async getDefaultInventoryAccount(tx: any) {
    const accId = await this.getSettingAccountId(tx, 'inventory_asset_account');
    if (accId) return accId;
    
    const data = await tx.select().from(accounts).where(eq(accounts.code, '1311.2')).limit(1);
    return data[0]?.id;
  }

  private static async getDefaultExpenseAccount(tx: any) {
    const accId = await this.getSettingAccountId(tx, 'default_expense_account');
    if (accId) return accId;

    const data = await tx.select().from(accounts).where(eq(accounts.code, '602')).limit(1);
    return data[0]?.id;
  }

  /**
   * Get financial summary for dashboard cards
   */
  static async getFinancialSummary() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    // 1. Total Assets (Asset accounts: Debit - Credit)
    const [assets] = await db.select({
      total: sql<string>`SUM(CAST(${journalEntryLines.debit} AS DECIMAL(15,2)) - CAST(${journalEntryLines.credit} AS DECIMAL(15,2)))`
    })
    .from(journalEntryLines)
    .innerJoin(accounts, eq(journalEntryLines.accountId, accounts.id))
    .where(eq(accounts.type, 'asset'));

    // 2. Total Liabilities (Liability accounts: Credit - Debit)
    const [liabilities] = await db.select({
      total: sql<string>`SUM(CAST(${journalEntryLines.credit} AS DECIMAL(15,2)) - CAST(${journalEntryLines.debit} AS DECIMAL(15,2)))`
    })
    .from(journalEntryLines)
    .innerJoin(accounts, eq(journalEntryLines.accountId, accounts.id))
    .where(eq(accounts.type, 'liability'));

    // 3. Expense Month (Expense accounts: Debit - Credit, for current month)
    const [expenses] = await db.select({
      total: sql<string>`SUM(CAST(${journalEntryLines.debit} AS DECIMAL(15,2)) - CAST(${journalEntryLines.credit} AS DECIMAL(15,2)))`
    })
    .from(journalEntryLines)
    .innerJoin(accounts, eq(journalEntryLines.accountId, accounts.id))
    .innerJoin(journalEntries, eq(journalEntryLines.journalEntryId, journalEntries.id))
    .where(sql`${accounts.type} = 'expense' AND ${journalEntries.date} >= ${startOfMonth}`);

    return {
      totalAssets: parseFloat(assets?.total || '0'),
      totalLiabilities: parseFloat(liabilities?.total || '0'),
      expenseMonth: parseFloat(expenses?.total || '0')
    };
  }
}
