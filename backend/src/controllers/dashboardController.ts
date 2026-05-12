import { Request, Response } from 'express';
import { db } from '../db';
import { 
  purchaseOrders, 
  materialRequisitions, 
  inventoryStock, 
  materials, 
  inventoryTransactions,
  users
} from '../db/schema';
import { eq, and, sql, gte, lte, desc, inArray } from 'drizzle-orm';
import { success, error } from '../utils/response';
import { CostingService } from '../services/costingService';
import { NotificationService } from '../services/notificationService';

export class DashboardController {
  private static getDateFilters(req: Request) {
    const { start_date, end_date } = req.query;
    const filters: any[] = [];
    if (start_date) filters.push(gte(inventoryTransactions.transactionDatetime, new Date(start_date as string)));
    if (end_date) filters.push(lte(inventoryTransactions.transactionDatetime, new Date(end_date as string)));
    return filters;
  }

  static async metrics(req: Request, res: Response) {
    try {
      // Trigger Smart Notifications
      NotificationService.checkLowStock().catch(e => console.error('Low stock check error:', e));
      NotificationService.checkPendingApprovals().catch(e => console.error('Pending approval check error:', e));
      NotificationService.checkUnreceivedTransfers().catch(e => console.error('Unreceived transfers check error:', e));

      const { start_date, end_date } = req.query;
      const start = start_date ? new Date(start_date as string) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      const end = end_date ? new Date(end_date as string) : new Date();
      if (end_date) end.setHours(23, 59, 59, 999);

      const [pendingReceipts, pendingIssues, lowStockCount, nearingExpiryCount, totalMaterials] = await Promise.all([
        db.select({ count: sql<number>`count(*)` })
          .from(purchaseOrders)
          .where(inArray(purchaseOrders.status, ['approved'])), // approved but not yet received
        
        db.select({ count: sql<number>`count(*)` })
          .from(materialRequisitions)
          .where(inArray(materialRequisitions.status, ['approved'])), // approved but not yet issued
        
        db.select({ count: sql<number>`count(*)` })
          .from(inventoryStock)
          .innerJoin(materials, eq(inventoryStock.materialId, materials.id))
          .where(sql`${inventoryStock.currentQuantity} <= ${materials.reorderPoint}`),
        
        db.select({ count: sql<number>`count(*)` })
          .from(inventoryStock)
          .where(and(
            sql`${inventoryStock.expiryDate} IS NOT NULL`,
            gte(inventoryStock.expiryDate, sql`CURDATE()`),
            lte(inventoryStock.expiryDate, sql`DATE_ADD(CURDATE(), INTERVAL 30 DAY)`)
          )),

        db.select({ count: sql<number>`count(*)` }).from(materials)
      ]);

      // Calculate Period Values (Financial View)
      const [receivedValue, issuedValue] = await Promise.all([
        db.select({ value: sql<number>`SUM(ABS(${inventoryTransactions.quantity}) * COALESCE(${inventoryTransactions.costAtTime}, 0))` })
          .from(inventoryTransactions)
          .where(and(
            eq(inventoryTransactions.transactionType, 'IN'),
            gte(inventoryTransactions.transactionDatetime, start),
            lte(inventoryTransactions.transactionDatetime, end)
          )),
        db.select({ value: sql<number>`SUM(ABS(${inventoryTransactions.quantity}) * COALESCE(${inventoryTransactions.costAtTime}, 0))` })
          .from(inventoryTransactions)
          .where(and(
            eq(inventoryTransactions.transactionType, 'OUT'),
            gte(inventoryTransactions.transactionDatetime, start),
            lte(inventoryTransactions.transactionDatetime, end)
          ))
      ]);

      const totalInventoryValue = await CostingService.calculateTotalInventoryValue().catch(err => {
        console.error('Total value error:', err);
        return 0;
      });

      return success(res, {
        pendingReceipts: Number(pendingReceipts[0]?.count || 0),
        pendingIssues: Number(pendingIssues[0]?.count || 0),
        lowStockItems: Number(lowStockCount[0]?.count || 0),
        itemsNearingExpiry: Number(nearingExpiryCount[0]?.count || 0),
        totalInventoryValue: totalInventoryValue,
        totalMaterials: Number(totalMaterials[0]?.count || 0),
        periodReceivedValue: Number(receivedValue[0]?.value || 0),
        periodIssuedValue: Number(issuedValue[0]?.value || 0)
      });
    } catch (err: any) {
      console.error('Dashboard metrics error:', err);
      return error(res, 'Metrics Error: ' + err.message);
    }
  }

  static async recentTransactions(req: Request, res: Response) {
    try {
      const filters = DashboardController.getDateFilters(req);
      const query = db.select({
        id: inventoryTransactions.id,
        transactionType: inventoryTransactions.transactionType,
        quantity: inventoryTransactions.quantity,
        transactionDatetime: inventoryTransactions.transactionDatetime,
        referenceNumber: inventoryTransactions.referenceNumber,
        material: {
          id: materials.id,
          nameLa: materials.nameLa,
          nameEn: materials.nameEn,
          barcode: materials.barcode
        },
        user: {
          username: users.username
        }
      })
      .from(inventoryTransactions)
      .leftJoin(materials, eq(inventoryTransactions.materialId, materials.id))
      .leftJoin(users, eq(inventoryTransactions.userId, users.id));

      if (filters.length > 0) query.where(and(...filters));

      const results = await query.orderBy(desc(inventoryTransactions.transactionDatetime)).limit(5);

      return success(res, results);
    } catch (err: any) {
      console.error('Recent transactions error:', err);
      return error(res, 'Recent Transactions Error: ' + err.message);
    }
  }

  static async lowStockItems(req: Request, res: Response) {
    try {
      const data = await db.select({
        id: inventoryStock.id,
        materialName: materials.nameLa,
        warehouseId: inventoryStock.warehouseId,
        currentQty: inventoryStock.currentQuantity,
        reorderPoint: materials.reorderPoint
      })
      .from(inventoryStock)
      .innerJoin(materials, eq(inventoryStock.materialId, materials.id))
      .where(sql`${inventoryStock.currentQuantity} <= ${materials.reorderPoint}`)
      .limit(10);
      
      return success(res, data);
    } catch (err: any) {
      console.error('Low stock items error:', err);
      return error(res, 'Low Stock Error: ' + err.message);
    }
  }

  static async topMovingMaterials(req: Request, res: Response) {
    try {
      const filters = DashboardController.getDateFilters(req);
      const query = db.select({
        materialId: inventoryTransactions.materialId,
        materialName: materials.nameLa,
        totalQuantity: sql<number>`SUM(ABS(${inventoryTransactions.quantity}))`
      })
      .from(inventoryTransactions)
      .innerJoin(materials, eq(inventoryTransactions.materialId, materials.id))
      .groupBy(inventoryTransactions.materialId, materials.nameLa);

      if (filters.length > 0) query.where(and(...filters));

      const data = await query.orderBy(sql`SUM(ABS(${inventoryTransactions.quantity})) DESC`).limit(10);
      
      return success(res, data);
    } catch (err: any) {
      console.error('Top moving materials error:', err);
      return error(res, 'Top Moving Error: ' + err.message);
    }
  }

  static async monthlyActivity(req: Request, res: Response) {
    try {
      const { start_date, end_date, group_by } = req.query;
      
      // Determine format and interval based on group_by
      const format = group_by === 'day' ? '%Y-%m-%d' : '%Y-%m';
      const dateExpr = sql`DATE_FORMAT(${inventoryTransactions.transactionDatetime}, ${format})`;
      
      let query = db.select({
        label: dateExpr,
        type: inventoryTransactions.transactionType,
        count: sql<number>`count(*)`,
        totalValue: sql<number>`SUM(ABS(${inventoryTransactions.quantity}) * COALESCE(${inventoryTransactions.costAtTime}, 0))`
      })
      .from(inventoryTransactions);

      const filters: any[] = [];
      if (start_date) filters.push(gte(inventoryTransactions.transactionDatetime, new Date(start_date as string)));
      if (end_date) {
        const end = new Date(end_date as string);
        end.setHours(23, 59, 59, 999);
        filters.push(lte(inventoryTransactions.transactionDatetime, end));
      }

      if (filters.length > 0) {
        query.where(and(...filters));
      } else {
        query.where(gte(inventoryTransactions.transactionDatetime, sql`DATE_SUB(CURDATE(), INTERVAL 12 MONTH)`));
      }

      const data = await query
        .groupBy(dateExpr, inventoryTransactions.transactionType)
        .orderBy(dateExpr);
      
      return success(res, data);
    } catch (err: any) {
      console.error('Monthly activity error:', err);
      return success(res, []);
    }
  }

  static async topHighValueItems(req: Request, res: Response) {
    try {
      const valueExpr = sql`SUM(${inventoryStock.currentQuantity} * COALESCE(${materials.avgCost}, ${inventoryStock.unitCost}, 0))`;
      
      const data = await db.select({
        materialId: inventoryStock.materialId,
        materialName: materials.nameLa,
        quantity: sql`SUM(${inventoryStock.currentQuantity})`,
        value: valueExpr
      })
      .from(inventoryStock)
      .innerJoin(materials, eq(inventoryStock.materialId, materials.id))
      .groupBy(inventoryStock.materialId, materials.nameLa)
      .orderBy(desc(valueExpr))
      .limit(5);

      return success(res, data);
    } catch (err: any) {
      console.error('Top high value items error:', err);
      return success(res, []);
    }
  }

  static async nearingExpiryItems(req: Request, res: Response) {
    try {
      const data = await db.select({
        id: inventoryStock.id,
        materialName: materials.nameLa,
        lotNumber: inventoryStock.lotNumber,
        expiryDate: inventoryStock.expiryDate,
        currentQty: inventoryStock.currentQuantity
      })
      .from(inventoryStock)
      .innerJoin(materials, eq(inventoryStock.materialId, materials.id))
      .where(and(
        sql`${inventoryStock.expiryDate} IS NOT NULL`,
        gte(inventoryStock.expiryDate, sql`CURDATE()`),
        lte(inventoryStock.expiryDate, sql`DATE_ADD(CURDATE(), INTERVAL 30 DAY)`)
      ))
      .orderBy(inventoryStock.expiryDate)
      .limit(5);

      return success(res, data);
    } catch (err: any) {
      console.error('Nearing expiry items error:', err);
      return success(res, []);
    }
  }
}
