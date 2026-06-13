import { Request, Response } from 'express';
import { db } from '../db';
import { 
  purchaseOrders, 
  goodsReceiptNotes, 
  materialRequisitions, 
  goodsIssueNotes,
  inventoryStock,
  materials,
  inventoryTransactions,
  journalEntryLines,
  accounts,
  projectJobs,
  warehouses,
  categories, inventoryAdjustments, adjustmentItems, users, units
} from '../db/schema';
import { eq, and, sql, gte, lte, desc, or, like } from 'drizzle-orm';
import { success, error } from '../utils/response';
import { CostingService } from '../services/costingService';

export class ReportController {
  
  // 1. Procurement: PO Status Summary
  static async poSummary(req: Request, res: Response) {
    try {
      const data = await db.select({
        status: purchaseOrders.status,
        count: sql<number>`count(*)`,
        totalAmount: sql<number>`sum(total_amount)`
      })
      .from(purchaseOrders)
      .groupBy(purchaseOrders.status);
      return success(res, data);
    } catch (err) { return error(res); }
  }

  // 2. Procurement: GRN Summary
  static async grnSummary(req: Request, res: Response) {
    try {
      const { startDate, endDate } = req.query;
      const conditions = [];
      if (startDate) conditions.push(gte(goodsReceiptNotes.receiptDate, new Date(startDate as string)));
      if (endDate) conditions.push(lte(goodsReceiptNotes.receiptDate, new Date(endDate as string)));

      const data = await db.select({
        date: goodsReceiptNotes.receiptDate,
        count: sql<number>`count(distinct ${goodsReceiptNotes.id})`,
        totalItems: sql<number>`sum((select count(*) from goods_receipt_note_items where goods_receipt_note_id = ${goodsReceiptNotes.id}))`,
        totalAmount: sql<number>`sum((select sum(quantity * unit_price) from goods_receipt_note_items where goods_receipt_note_id = ${goodsReceiptNotes.id}))`
      })
      .from(goodsReceiptNotes)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .groupBy(goodsReceiptNotes.receiptDate);
      return success(res, data);
    } catch (err) { return error(res); }
  }

  // 3. Issuance: MR Status Summary
  static async mrSummary(req: Request, res: Response) {
    try {
      const data = await db.select({
        status: materialRequisitions.status,
        count: sql<number>`count(*)`
      })
      .from(materialRequisitions)
      .groupBy(materialRequisitions.status);
      return success(res, data);
    } catch (err) { return error(res); }
  }

  // 4. Inventory: Valuation (FIFO + WAC)
  static async inventoryValuation(req: Request, res: Response) {
    try {
      const warehouseId = req.query.warehouseId ? Number(req.query.warehouseId) : undefined;
      const search = (req.query.search as string) || '';
      const page = parseInt(req.query.page as string) || 1;
      const perPage = parseInt(req.query.perPage as string) || 20;
      const offset = (page - 1) * perPage;

      const totalValue = await CostingService.calculateTotalInventoryValue(warehouseId);
      
      const conditions: any[] = [];
      if (warehouseId) conditions.push(eq(inventoryStock.warehouseId, warehouseId));
      if (search.trim()) {
        const keyword = `%${search.trim()}%`;
        conditions.push(or(
          like(materials.nameLa, keyword),
          like(materials.barcode, keyword)
        ));
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const categoryValuation = await db.select({
        categoryName: sql<string>`(select name from categories where id = materials.category_id)`,
        totalQuantity: sql<number>`sum(inventory_stock.current_quantity)`,
        value: sql<number>`sum(inventory_stock.current_quantity * (CASE WHEN materials.costing_method = 'fifo' AND materials.requires_lot_number = 1 THEN ifnull(inventory_stock.unit_cost, 0) ELSE ifnull(materials.avg_cost, 0) END))`
      })
      .from(inventoryStock)
      .innerJoin(materials, eq(inventoryStock.materialId, materials.id))
      .where(whereClause)
      .groupBy(materials.categoryId);

      const detailedValuation = await db.select({
        materialId: materials.id,
        materialBarcode: materials.barcode,
        materialName: materials.nameLa,
        categoryName: sql<string>`(select name from categories where id = materials.category_id)`,
        warehouseName: sql<string>`(select name from warehouses where id = inventory_stock.warehouse_id)`,
        currentQuantity: sql<number>`sum(inventory_stock.current_quantity)`,
        unitCost: sql<number>`CASE WHEN materials.costing_method = 'fifo' AND materials.requires_lot_number = 1 THEN ifnull(inventory_stock.unit_cost, 0) ELSE ifnull(materials.avg_cost, 0) END`,
        totalValue: sql<number>`sum(inventory_stock.current_quantity * (CASE WHEN materials.costing_method = 'fifo' AND materials.requires_lot_number = 1 THEN ifnull(inventory_stock.unit_cost, 0) ELSE ifnull(materials.avg_cost, 0) END))`
      })
      .from(inventoryStock)
      .innerJoin(materials, eq(inventoryStock.materialId, materials.id))
      .where(whereClause)
      .groupBy(materials.id, sql`CASE WHEN materials.costing_method = 'fifo' AND materials.requires_lot_number = 1 THEN inventory_stock.unit_cost ELSE materials.avg_cost END`)
      .limit(perPage)
      .offset(offset);

      const totalResult = await db.select({ count: sql<number>`count(*)` })
        .from(
          db.select({ materialId: materials.id })
          .from(inventoryStock)
          .innerJoin(materials, eq(inventoryStock.materialId, materials.id))
          .where(whereClause)
          .groupBy(materials.id, sql`CASE WHEN materials.costing_method = 'fifo' AND materials.requires_lot_number = 1 THEN inventory_stock.unit_cost ELSE materials.avg_cost END`)
          .as('sub')
        );

      const totalCount = Number(totalResult[0]?.count || 0);

      return success(res, { 
        totalValue, 
        categoryValuation, 
        detailedValuation: {
          data: detailedValuation,
          meta: {
            total: totalCount,
            page,
            perPage,
            lastPage: Math.ceil(totalCount / perPage)
          }
        } 
      });
    } catch (err: any) { return error(res, err.message); }
  }

  // 5. Accounting: Expense Summary (Material Balance style)
  static async expenseSummary(req: Request, res: Response) {
    try {
      const { startDate, endDate } = req.query;
      if (!startDate || !endDate) return error(res, 'ກະລຸນາເລືອກໄລຍະເວລາ');

      const targetCodes = ['1311.1', '1311.2', '1311.3', '1311.4', '1312', '1311.6'];
      const targetAccounts = await db.select()
        .from(accounts)
        .where(sql`${accounts.code} IN (${sql.join(targetCodes.map(c => sql`${c}`), sql`, `)})`);

      const orderedAccounts = targetAccounts.sort((a, b) => targetCodes.indexOf(a.code) - targetCodes.indexOf(b.code));
      const data = [];

      for (const acc of orderedAccounts) {
        const [beginningResult] = await db.select({ balance: sql<number>`SUM(debit) - SUM(credit)` })
          .from(journalEntryLines)
          .innerJoin(sql`journal_entries as je`, eq(journalEntryLines.journalEntryId, sql`je.id`))
          .where(and(
            eq(journalEntryLines.accountId, acc.id),
            sql`je.date < ${new Date(startDate as string)}`
          ));

        const [receivedResult] = await db.select({ total: sql<number>`SUM(debit)` })
          .from(journalEntryLines)
          .innerJoin(sql`journal_entries as je`, eq(journalEntryLines.journalEntryId, sql`je.id`))
          .where(and(
            eq(journalEntryLines.accountId, acc.id),
            gte(sql`je.date`, new Date(startDate as string)),
            lte(sql`je.date`, new Date(endDate as string))
          ));

        const [issuedResult] = await db.select({ total: sql<number>`SUM(credit)` })
          .from(journalEntryLines)
          .innerJoin(sql`journal_entries as je`, eq(journalEntryLines.journalEntryId, sql`je.id`))
          .where(and(
            eq(journalEntryLines.accountId, acc.id),
            gte(sql`je.date`, new Date(startDate as string)),
            lte(sql`je.date`, new Date(endDate as string))
          ));

        const beginningBalance = Number(beginningResult?.balance || 0);
        const received = Number(receivedResult?.total || 0);
        const issued = Number(issuedResult?.total || 0);

        data.push({
          account_id: acc.id,
          account_code: acc.code,
          account_name: acc.nameLa,
          beginning_balance: beginningBalance,
          received,
          issued,
          ending_balance: beginningBalance + received - issued,
          note: '-'
        });
      }

      return success(res, data);
    } catch (err: any) { 
      console.error('Expense Summary Error:', err);
      return error(res, err.message); 
    }
  }

  // 6. Accounting: Expense Transactions
  static async expenseTransactions(req: Request, res: Response) {
    try {
      const data = await db.select({
        id: journalEntryLines.id,
        date: sql`journal_entries.date`,
        accountName: accounts.nameLa,
        debit: journalEntryLines.debit,
        credit: journalEntryLines.credit,
        description: journalEntryLines.description
      })
      .from(journalEntryLines)
      .innerJoin(accounts, eq(journalEntryLines.accountId, accounts.id))
      .innerJoin(sql`journal_entries`, eq(journalEntryLines.journalEntryId, sql`journal_entries.id`))
      .where(sql`journal_entry_lines.debit > 0`)
      .orderBy(desc(sql`journal_entries.date`))
      .limit(100);
      
      return success(res, data);
    } catch (err) { return error(res); }
  }

  // 7. Accounting: Expense Matrix (Inventory 13xx vs Expenses 5xx/6xx)
  static async expenseMatrix(req: Request, res: Response) {
    try {
      const { startDate, endDate } = req.query;
      
      const fixedCodes5 = ['501.1', '501.2', '501.3', '501.4', '501.5', '501.6', '2317', '2417', '24183'];
      const fixedCodes6 = ['602.1', '6012', '6013', '6014', '6016', '602.2.1', '602.2.2', '602.5'];
      const allColCodes = [...fixedCodes5, ...fixedCodes6];

      // Fetch Columns
      const columns = await db.select({ id: accounts.id, code: accounts.code, name: accounts.nameLa })
        .from(accounts)
        .where(sql`${accounts.code} IN (${sql.join(allColCodes.map(c => sql`${c}`), sql`, `)})`);

      // Main Query for Matrix
      const results = await db.select({
        rowId: sql`cr_acc.id`,
        rowCode: sql`cr_acc.code`,
        rowName: sql`cr_acc.name_la`,
        colId: sql`dr_acc.id`,
        amount: sql<number>`SUM(dr.debit)`
      })
      .from(sql`journal_entry_lines as cr`)
      .innerJoin(sql`journal_entry_lines as dr`, sql`cr.journal_entry_id = dr.journal_entry_id`)
      .innerJoin(sql`accounts as cr_acc`, sql`cr.account_id = cr_acc.id`)
      .innerJoin(sql`accounts as dr_acc`, sql`dr.account_id = dr_acc.id`)
      .innerJoin(sql`journal_entries as je`, sql`cr.journal_entry_id = je.id`)
      .where(and(
        sql`cr.credit > 0`,
        sql`cr_acc.code LIKE '13%'`,
        sql`cr_acc.code != '1311'`,
        sql`dr_acc.code IN (${sql.join(allColCodes.map(c => sql`${c}`), sql`, `)})`,
        startDate ? gte(sql`je.date`, new Date(startDate as string)) : undefined,
        endDate ? lte(sql`je.date`, new Date(endDate as string)) : undefined
      ))
      .groupBy(sql`cr_acc.id, dr_acc.id`);

      return success(res, { columns, data: results });
    } catch (err: any) { return error(res, err.message); }
  }

  // 8. Accounting: Material Balance Summary
  static async materialBalanceSummary(req: Request, res: Response) {
    try {
      const { startDate, endDate } = req.query;
      if (!startDate || !endDate) return error(res, 'ກະລຸນາເລືອກໄລຍະເວລາ');

      const targetCodes = ['1311.1', '1311.2', '1311.3', '1311.4', '1312', '1311.6'];
      const targetAccounts = await db.select().from(accounts).where(sql`${accounts.code} IN (${sql.join(targetCodes.map(c => sql`${c}`), sql`, `)})`);

      const report = [];
      for (const acc of targetAccounts) {
        // 1. Beginning Balance
        const [begBal] = await db.select({ balance: sql<number>`SUM(debit) - SUM(credit)` })
          .from(journalEntryLines)
          .innerJoin(sql`journal_entries as je`, eq(journalEntryLines.journalEntryId, sql`je.id`))
          .where(and(eq(journalEntryLines.accountId, acc.id), sql`je.date < ${new Date(startDate as string)}`));

        // 2. Received (Debit)
        const [received] = await db.select({ total: sql<number>`SUM(debit)` })
          .from(journalEntryLines)
          .innerJoin(sql`journal_entries as je`, eq(journalEntryLines.journalEntryId, sql`je.id`))
          .where(and(
            eq(journalEntryLines.accountId, acc.id), 
            gte(sql`je.date`, new Date(startDate as string)),
            lte(sql`je.date`, new Date(endDate as string))
          ));

        // 3. Issued (Credit)
        const [issued] = await db.select({ total: sql<number>`SUM(credit)` })
          .from(journalEntryLines)
          .innerJoin(sql`journal_entries as je`, eq(journalEntryLines.journalEntryId, sql`je.id`))
          .where(and(
            eq(journalEntryLines.accountId, acc.id), 
            gte(sql`je.date`, new Date(startDate as string)),
            lte(sql`je.date`, new Date(endDate as string))
          ));

        const beginning = Number(begBal?.balance || 0);
        const rec = Number(received?.total || 0);
        const iss = Number(issued?.total || 0);

        report.push({
          accountCode: acc.code,
          accountName: acc.nameLa,
          beginningBalance: beginning,
          received: rec,
          issued: iss,
          endingBalance: beginning + rec - iss
        });
      }

      return success(res, report);
    } catch (err: any) { return error(res, err.message); }
  }



  // 10. Inventory: Low Stock Report
  static async getLowStock(req: Request, res: Response) {
    try {
      const results = await db.select({
        id: materials.id,
        nameLa: materials.nameLa,
        barcode: materials.barcode,
        reorderPoint: materials.reorderPoint,
        currentStock: sql<number>`sum(ifnull(inventory_stock.current_quantity, 0))`
      })
      .from(materials)
      .leftJoin(inventoryStock, eq(materials.id, inventoryStock.materialId))
      .groupBy(materials.id)
      .having(sql`sum(ifnull(inventory_stock.current_quantity, 0)) <= materials.reorder_point`);

      const data = results.map(row => ({
        ...row,
        status: Number(row.currentStock) === 0 ? 'Critical' : 'Warning'
      }));

      return success(res, data);
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  // 11. Inventory: Material Summary (Beginning, In, Out, Ending)
  static async inventorySummary(req: Request, res: Response) {
    try {
      const { startDate, endDate, warehouseId } = req.query;
      if (!startDate || !endDate) return error(res, 'ກະລຸນາເລືອກໄລຍະເວລາ');

      const start = new Date(startDate as string);
      const end = new Date(endDate as string);

      // Subquery for Beginning Balance (Sum of all transactions before startDate)
      const beginningSub = db.select({
        materialId: inventoryTransactions.materialId,
        balance: sql<number>`sum(CASE WHEN transaction_type = 'IN' THEN quantity ELSE -quantity END)`.as('balance')
      })
      .from(inventoryTransactions)
      .where(and(
        sql`transaction_datetime < ${start}`,
        warehouseId ? eq(inventoryTransactions.warehouseId, Number(warehouseId)) : undefined
      ))
      .groupBy(inventoryTransactions.materialId)
      .as('beg');

      // Subquery for Inward (Sum of IN transactions within range)
      const inwardSub = db.select({
        materialId: inventoryTransactions.materialId,
        inward_total: sql<number>`sum(quantity)`.as('inward_total')
      })
      .from(inventoryTransactions)
      .where(and(
        eq(inventoryTransactions.transactionType, 'IN'),
        gte(inventoryTransactions.transactionDatetime, start),
        lte(inventoryTransactions.transactionDatetime, end),
        warehouseId ? eq(inventoryTransactions.warehouseId, Number(warehouseId)) : undefined
      ))
      .groupBy(inventoryTransactions.materialId)
      .as('inw');

      // Subquery for Outward (Sum of OUT transactions within range)
      const outwardSub = db.select({
        materialId: inventoryTransactions.materialId,
        outward_total: sql<number>`sum(quantity)`.as('outward_total')
      })
      .from(inventoryTransactions)
      .where(and(
        eq(inventoryTransactions.transactionType, 'OUT'),
        gte(inventoryTransactions.transactionDatetime, start),
        lte(inventoryTransactions.transactionDatetime, end),
        warehouseId ? eq(inventoryTransactions.warehouseId, Number(warehouseId)) : undefined
      ))
      .groupBy(inventoryTransactions.materialId)
      .as('out');

      // Join everything with materials and categories
      const data = await db.select({
        materialId: materials.id,
        materialCode: materials.barcode,
        materialName: materials.nameLa,
        categoryId: materials.categoryId,
        categoryName: categories.name,
        unitName: sql<string>`(select name from units where id = materials.unit_id)`,
        avgCost: materials.avgCost,
        beginningBalance: sql<number>`ifnull(${beginningSub.balance}, 0)`,
        inward: sql<number>`ifnull(${inwardSub.inward_total}, 0)`,
        outward: sql<number>`ifnull(${outwardSub.outward_total}, 0)`,
        closingBalance: sql<number>`ifnull(${beginningSub.balance}, 0) + ifnull(${inwardSub.inward_total}, 0) - ifnull(${outwardSub.outward_total}, 0)`
      })
      .from(materials)
      .leftJoin(categories, eq(materials.categoryId, categories.id))
      .leftJoin(beginningSub, eq(materials.id, beginningSub.materialId))
      .leftJoin(inwardSub, eq(materials.id, inwardSub.materialId))
      .leftJoin(outwardSub, eq(materials.id, outwardSub.materialId))
      .where(sql`ifnull(${beginningSub.balance}, 0) != 0 OR ifnull(${inwardSub.inward_total}, 0) != 0 OR ifnull(${outwardSub.outward_total}, 0) != 0`)
      .orderBy(categories.name, materials.nameLa);

      return success(res, data);
    } catch (err: any) {
      return error(res, err.message);
    }
  }
  // 12. Audit: Detailed Adjustment Report
  static async adjustmentAuditReport(req: Request, res: Response) {
    try {
      const { startDate, endDate, warehouseId, search } = req.query;
      
      const conditions: any[] = [];
      if (warehouseId) conditions.push(eq(inventoryAdjustments.warehouseId, Number(warehouseId)));
      if (startDate) conditions.push(gte(inventoryAdjustments.adjustDate, new Date(startDate as string)));
      if (endDate) conditions.push(lte(inventoryAdjustments.adjustDate, new Date(endDate as string)));
      
      if (search) {
        const keyword = '%' + (search as string) + '%';
        conditions.push(or(
          like(inventoryAdjustments.adjustmentNumber, keyword),
          like(materials.nameLa, keyword),
          like(materials.barcode, keyword)
        ));
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const data = await db.select({
        id: adjustmentItems.id,
        adjustmentId: inventoryAdjustments.id,
        adjustmentNumber: inventoryAdjustments.adjustmentNumber,
        adjustDate: inventoryAdjustments.adjustDate,
        warehouseName: warehouses.name,
        materialName: materials.nameLa,
        materialBarcode: materials.barcode,
        unitName: units.name,
        systemQty: adjustmentItems.systemQty,
        physicalQty: adjustmentItems.physicalQty,
        variance: adjustmentItems.variance,
        reason: inventoryAdjustments.notes,
        username: users.username,
        createdAt: inventoryAdjustments.createdAt
      })
      .from(adjustmentItems)
      .innerJoin(inventoryAdjustments, eq(adjustmentItems.adjustmentId, inventoryAdjustments.id))
      .innerJoin(materials, eq(adjustmentItems.materialId, materials.id))
      .innerJoin(warehouses, eq(inventoryAdjustments.warehouseId, warehouses.id))
      .leftJoin(users, eq(inventoryAdjustments.userId, users.id))
      .leftJoin(units, eq(materials.unitId, units.id))
      .where(whereClause)
      .orderBy(desc(inventoryAdjustments.adjustDate), desc(inventoryAdjustments.createdAt));

      return success(res, data);
    } catch (err: any) {
      console.error('Adjustment Audit Report Error:', err);
      return error(res, err.message);
    }
  }
}
