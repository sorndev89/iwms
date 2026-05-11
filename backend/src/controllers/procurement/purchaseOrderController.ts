import { Request, Response } from 'express';
import { db } from '../../db';
import { purchaseOrders, purchaseOrderItems, materials, suppliers, warehouses, users, accounts, goodsReceiptNotes } from '../../db/schema';
import { eq, desc, like, or, and, sql, aliasedTable, inArray } from 'drizzle-orm';
import { success, error, created, notFound, paginated } from '../../utils/response';
import { AuditService } from '../../utils/audit';

const debitAccount = aliasedTable(accounts, 'debit_account');
const creditAccount = aliasedTable(accounts, 'credit_account');

export class PurchaseOrderController {
  /**
   * List all purchase orders
   */
  static async index(req: Request, res: Response) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = (page - 1) * limit;
      const search = req.query.search as string;
      const status = req.query.status as string;

      let whereClause: any = undefined;
      const conditions = [];

      if (search) {
        conditions.push(
          or(
            like(purchaseOrders.poNumber, `%${search}%`),
            sql`EXISTS (SELECT 1 FROM ${suppliers} WHERE ${suppliers.id} = ${purchaseOrders.supplierId} AND ${suppliers.name} LIKE ${`%${search}%`})`
          )
        );
      }

      if (status) {
        const statuses = status.split(',');
        if (statuses.length > 1) {
          conditions.push(inArray(purchaseOrders.status, statuses));
        } else {
          conditions.push(eq(purchaseOrders.status, status));
        }
      }

      if (conditions.length > 0) {
        whereClause = and(...conditions);
      }

      const data = await db.select({
        id: purchaseOrders.id,
        poNumber: purchaseOrders.poNumber,
        supplierId: purchaseOrders.supplierId,
        warehouseId: purchaseOrders.warehouseId,
        orderDate: purchaseOrders.orderDate,
        status: purchaseOrders.status,
        totalAmount: purchaseOrders.totalAmount,
        debitAccountId: purchaseOrders.debitAccountId,
        creditAccountId: purchaseOrders.creditAccountId,
        createdAt: purchaseOrders.createdAt,
        supplier: suppliers,
        warehouse: warehouses,
        debitAccount: debitAccount,
        creditAccount: creditAccount,
        user: {
          id: users.id,
          username: users.username,
          firstName: users.firstName,
          lastName: users.lastName
        }
      })
      .from(purchaseOrders)
      .leftJoin(suppliers, eq(purchaseOrders.supplierId, suppliers.id))
      .leftJoin(warehouses, eq(purchaseOrders.warehouseId, warehouses.id))
      .leftJoin(users, eq(purchaseOrders.userId, users.id))
      .leftJoin(debitAccount, eq(purchaseOrders.debitAccountId, debitAccount.id))
      .leftJoin(creditAccount, eq(purchaseOrders.creditAccountId, creditAccount.id))
      .where(whereClause)
      .orderBy(desc(purchaseOrders.createdAt))
      .limit(limit)
      .offset(offset);

      const totalResult = await db.select({ count: sql<number>`count(*)` }).from(purchaseOrders).where(whereClause);
      const total = totalResult[0]?.count || 0;

      return paginated(res, data, Number(total), page, limit);
    } catch (err: any) {
      console.error('PO Index Error:', err);
      return error(res, err.message);
    }
  }

  /**
   * Create a new purchase order
   */
  static async store(req: Request, res: Response) {
    try {
      const { poNumber, supplierId, warehouseId, orderDate, status, totalAmount, notes, debitAccountId, creditAccountId, items } = req.body;
      const userId = (req as any).user?.id;

      // 1. Generate PO Number if not provided
      const finalPoNumber = poNumber || await PurchaseOrderController.generatePoNumber();

      const result = await db.transaction(async (tx) => {
        // 2. Create PO Header
        const [insertedPo] = await tx.insert(purchaseOrders).values({
          poNumber: finalPoNumber,
          supplierId,
          warehouseId,
          orderDate: new Date(orderDate),
          status,
          totalAmount: String(totalAmount || 0),
          userId,
          debitAccountId,
          creditAccountId,
        });

        const poId = insertedPo.insertId;

        // 3. Create PO Items
        if (items && items.length > 0) {
          const itemValues = items.map((item: any) => ({
            purchaseOrderId: poId,
            materialId: item.materialId,
            quantity: item.quantity,
            unitPrice: String(item.unitPrice),
            subTotal: String(item.quantity * item.unitPrice),
          }));
          await tx.insert(purchaseOrderItems).values(itemValues);
        }

        return poId;
      });

      // Standard query for full data
      const [po] = await db.select({
        id: purchaseOrders.id,
        poNumber: purchaseOrders.poNumber,
        status: purchaseOrders.status,
        totalAmount: purchaseOrders.totalAmount,
        orderDate: purchaseOrders.orderDate,
        supplier: suppliers,
      })
      .from(purchaseOrders)
      .leftJoin(suppliers, eq(purchaseOrders.supplierId, suppliers.id))
      .where(eq(purchaseOrders.id, result))
      .limit(1);

      const itemsData = await db.select({
        id: purchaseOrderItems.id,
        materialId: purchaseOrderItems.materialId,
        quantity: purchaseOrderItems.quantity,
        unitPrice: purchaseOrderItems.unitPrice,
        subTotal: purchaseOrderItems.subTotal,
        material: materials,
      })
      .from(purchaseOrderItems)
      .leftJoin(materials, eq(purchaseOrderItems.materialId, materials.id))
      .where(eq(purchaseOrderItems.purchaseOrderId, result));

      const finalData = { ...po, items: itemsData };

      // Log the action
      await AuditService.log(req, {
        action: 'create',
        tableName: 'purchase_orders',
        recordId: result,
        newValues: finalData,
        description: `ສ້າງໃບສັ່ງຊື້ໃໝ່: ${po.poNumber}`
      });

      return created(res, finalData);
    } catch (err: any) {
      console.error('PO Store Error:', err);
      return error(res, err.message);
    }
  }

  /**
   * Get single PO
   */
  static async show(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const poId = parseInt(id);

      const [po] = await db.select({
        id: purchaseOrders.id,
        poNumber: purchaseOrders.poNumber,
        supplierId: purchaseOrders.supplierId,
        warehouseId: purchaseOrders.warehouseId,
        orderDate: purchaseOrders.orderDate,
        status: purchaseOrders.status,
        totalAmount: purchaseOrders.totalAmount,
        debitAccountId: purchaseOrders.debitAccountId,
        creditAccountId: purchaseOrders.creditAccountId,
        createdAt: purchaseOrders.createdAt,
        supplier: suppliers,
        warehouse: warehouses,
        debitAccount: debitAccount,
        creditAccount: creditAccount,
        user: {
          id: users.id,
          username: users.username,
          firstName: users.firstName,
          lastName: users.lastName
        }
      })
      .from(purchaseOrders)
      .leftJoin(suppliers, eq(purchaseOrders.supplierId, suppliers.id))
      .leftJoin(warehouses, eq(purchaseOrders.warehouseId, warehouses.id))
      .leftJoin(users, eq(purchaseOrders.userId, users.id))
      .leftJoin(debitAccount, eq(purchaseOrders.debitAccountId, debitAccount.id))
      .leftJoin(creditAccount, eq(purchaseOrders.creditAccountId, creditAccount.id))
      .where(eq(purchaseOrders.id, poId))
      .limit(1);

      if (!po) return notFound(res, 'ບໍ່ພົບຂໍ້ມູນໃບສັ່ງຊື້');

      const items = await db.select({
        id: purchaseOrderItems.id,
        materialId: purchaseOrderItems.materialId,
        quantity: purchaseOrderItems.quantity,
        unitPrice: purchaseOrderItems.unitPrice,
        subTotal: purchaseOrderItems.subTotal,
        material: materials
      })
      .from(purchaseOrderItems)
      .leftJoin(materials, eq(purchaseOrderItems.materialId, materials.id))
      .where(eq(purchaseOrderItems.purchaseOrderId, poId));

      return success(res, { ...po, items });
    } catch (err: any) {
      console.error('PO Show Error:', err);
      return error(res, err.message);
    }
  }

  /**
   * Update a purchase order
   */
  static async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { supplierId, warehouseId, orderDate, status, totalAmount, notes, debitAccountId, creditAccountId, items } = req.body;
      const poId = parseInt(id);

      // Get old values
      const [oldPo] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, poId)).limit(1);
      const oldItems = await db.select().from(purchaseOrderItems).where(eq(purchaseOrderItems.purchaseOrderId, poId));
      const oldFullData = { ...oldPo, items: oldItems };

      await db.transaction(async (tx) => {
        // 1. Update PO Header
        await tx.update(purchaseOrders).set({
          supplierId,
          warehouseId,
          orderDate: new Date(orderDate),
          status,
          totalAmount: String(totalAmount || 0),
          debitAccountId,
          creditAccountId,
        }).where(eq(purchaseOrders.id, poId));

        // 2. Manage Items (Delete old, Insert new/updated)
        // For simplicity, we delete and recreate, but in production, better to differential update
        await tx.delete(purchaseOrderItems).where(eq(purchaseOrderItems.purchaseOrderId, poId));

        if (items && items.length > 0) {
          const itemValues = items.map((item: any) => ({
            purchaseOrderId: poId,
            materialId: item.materialId,
            quantity: item.quantity,
            unitPrice: String(item.unitPrice),
            subTotal: String(item.quantity * item.unitPrice),
          }));
          await tx.insert(purchaseOrderItems).values(itemValues);
        }
      });

      // Get new values
      const [newPo] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, poId)).limit(1);
      const newItems = await db.select().from(purchaseOrderItems).where(eq(purchaseOrderItems.purchaseOrderId, poId));
      const newFullData = { ...newPo, items: newItems };

      // Log the action
      await AuditService.log(req, {
        action: 'update',
        tableName: 'purchase_orders',
        recordId: poId,
        oldValues: oldFullData,
        newValues: newFullData,
        description: `ອັບເດດໃບສັ່ງຊື້: ${newPo.poNumber}`
      });

      return success(res, null, 'ອັບເດດໃບສັ່ງຊື້ສຳເລັດ');
    } catch (err: any) {
      console.error('PO Update Error:', err);
      return error(res, err.message);
    }
  }

  /**
   * Delete a purchase order
   */
  static async destroy(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const poId = parseInt(id);

      const [po] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, poId)).limit(1);
      if (!po) return notFound(res, 'ບໍ່ພົບຂໍ້ມູນໃບສັ່ງຊື້');

      const [hasGrn] = await db.select({ count: sql<number>`count(*)` })
        .from(goodsReceiptNotes)
        .where(eq(goodsReceiptNotes.poId, poId));
        
      if (Number(hasGrn?.count || 0) > 0) {
        return error(res, 'ບໍ່ສາມາດລຶບໄດ້ ເນື່ອງຈາກມີການຮັບເຄື່ອງແລ້ວ', 400);
      }

      await db.transaction(async (tx) => {
        await tx.delete(purchaseOrderItems).where(eq(purchaseOrderItems.purchaseOrderId, poId));
        await tx.delete(purchaseOrders).where(eq(purchaseOrders.id, poId));
      });
      
      // Log the action
      await AuditService.log(req, {
        action: 'delete',
        tableName: 'purchase_orders',
        recordId: poId,
        oldValues: po,
        description: `ລຶບໃບສັ່ງຊື້: ${po.poNumber}`
      });
      
      return success(res, null, 'ລຶບໃບສັ່ງຊື້ສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async approve(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const poId = parseInt(id);
      
      const [oldPo] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, poId)).limit(1);
      
      await db.update(purchaseOrders).set({ status: 'approved' }).where(eq(purchaseOrders.id, poId));
      
      await AuditService.log(req, {
        action: 'update',
        tableName: 'purchase_orders',
        recordId: poId,
        oldValues: { status: oldPo?.status },
        newValues: { status: 'approved' },
        description: `ອະນຸມັດໃບສັ່ງຊື້: ${oldPo?.poNumber}`
      });

      return success(res, null, 'ອະນຸມັດໃບສັ່ງຊື້ສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async reject(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      const poId = parseInt(id);
      
      const [oldPo] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, poId)).limit(1);
      
      await db.update(purchaseOrders).set({ status: 'rejected' }).where(eq(purchaseOrders.id, poId));
      
      await AuditService.log(req, {
        action: 'update',
        tableName: 'purchase_orders',
        recordId: poId,
        oldValues: { status: oldPo?.status },
        newValues: { status: 'rejected' },
        description: `ປະຕິເສດໃບສັ່ງຊື້: ${oldPo?.poNumber}`
      });

      return success(res, null, 'ປະຕິເສດໃບສັ່ງຊື້ສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async cancel(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const poId = parseInt(id);
      
      const [oldPo] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, poId)).limit(1);
      
      await db.update(purchaseOrders).set({ status: 'cancelled' }).where(eq(purchaseOrders.id, poId));
      
      await AuditService.log(req, {
        action: 'update',
        tableName: 'purchase_orders',
        recordId: poId,
        oldValues: { status: oldPo?.status },
        newValues: { status: 'cancelled' },
        description: `ຍົກເລີກໃບສັ່ງຊື້: ${oldPo?.poNumber}`
      });

      return success(res, null, 'ຍົກເລີກໃບສັ່ງຊື້ສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  /**
   * Helper to generate unique PO Number
   */
  private static async generatePoNumber(): Promise<string> {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const prefix = `PO-${year}${month}-`;

    const [lastPo] = await db.select({ poNumber: purchaseOrders.poNumber })
      .from(purchaseOrders)
      .where(like(purchaseOrders.poNumber, `${prefix}%`))
      .orderBy(desc(purchaseOrders.poNumber))
      .limit(1);

    let nextNumber = 1;
    if (lastPo) {
      const lastSequence = parseInt(lastPo.poNumber.split('-').pop() || '0');
      nextNumber = lastSequence + 1;
    }

    return `${prefix}${String(nextNumber).padStart(4, '0')}`;
  }
}
