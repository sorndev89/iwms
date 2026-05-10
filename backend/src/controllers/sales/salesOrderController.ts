import { Request, Response } from 'express';
import { db } from '../../db';
import { 
  salesOrders, 
  salesOrderItems, 
  inventoryStock, 
  inventoryTransactions,
  materials,
  customers,
  warehouses,
  users,
  units
} from '../../db/schema';
import { eq, and, sql, like, or, desc, asc } from 'drizzle-orm';
import { success, created, error, notFound, paginated } from '../../utils/response';
import { getPagination } from '../../utils/pagination';
import { AccountingService } from '../../services/accountingService';

export class SalesOrderController {
  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset } = getPagination(req);
      const search = (req.query.search as string) || '';
      const status = (req.query.status as string) || '';

      const conditions: any[] = [];
      if (search.trim()) {
        const keyword = `%${search.trim()}%`;
        conditions.push(
          or(
            like(salesOrders.orderNumber, keyword),
            like(customers.name, keyword)
          )
        );
      }
      if (status) {
        conditions.push(eq(salesOrders.status, status));
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const data = await db.select({
        id: salesOrders.id,
        orderNumber: salesOrders.orderNumber,
        customerId: salesOrders.customerId,
        warehouseId: salesOrders.warehouseId,
        orderDate: salesOrders.orderDate,
        status: salesOrders.status,
        totalAmount: salesOrders.totalAmount,
        customer: { name: customers.name },
        warehouse: { name: warehouses.name }
      })
      .from(salesOrders)
      .leftJoin(customers, eq(salesOrders.customerId, customers.id))
      .leftJoin(warehouses, eq(salesOrders.warehouseId, warehouses.id))
      .where(whereClause)
      .orderBy(desc(salesOrders.createdAt))
      .limit(perPage)
      .offset(offset);

      const totalCount = await db.select({ count: sql<number>`count(*)` })
        .from(salesOrders)
        .leftJoin(customers, eq(salesOrders.customerId, customers.id))
        .where(whereClause);

      return paginated(res, data, Number(totalCount[0]?.count || 0), page, perPage);
    } catch (err) {
      return error(res, 'Failed to fetch sales orders');
    }
  }

  static async store(req: Request, res: Response) {
    const transaction = await db.transaction(async (tx) => {
      try {
        const { customerId, warehouseId, orderDate, notes, items, status, userId } = req.body;

        // 1. Generate Order Number (SO-YYYYMM-XXXX)
        const date = new Date(orderDate);
        const prefix = `SO-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}-`;
        const lastOrder = await tx.query.salesOrders.findFirst({
          where: like(salesOrders.orderNumber, `${prefix}%`),
          orderBy: [desc(salesOrders.orderNumber)]
        });

        let newNumber = '0001';
        if (lastOrder) {
          const lastSeq = parseInt(lastOrder.orderNumber.split('-').pop() || '0');
          newNumber = String(lastSeq + 1).padStart(4, '0');
        }
        const orderNumber = `${prefix}${newNumber}`;

        // 2. Create SO Header
        let totalAmount = 0;
        items.forEach((item: any) => {
          totalAmount += Number(item.quantity) * Number(item.unitPrice);
        });

        const [soResult] = await tx.insert(salesOrders).values({
          orderNumber,
          customerId,
          warehouseId,
          orderDate: new Date(orderDate),
          status,
          notes,
          totalAmount: totalAmount.toString(),
          userId
        });

        const soId = soResult.insertId;

        // 3. Create Items
        for (const item of items) {
          await tx.insert(salesOrderItems).values({
            salesOrderId: soId,
            materialId: item.materialId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subTotal: (Number(item.quantity) * Number(item.unitPrice)).toString()
          });
        }

        // 4. Process stock if shipped
        if (status === 'shipped') {
          await this.processStockDeduction(tx, soId, warehouseId, items, userId, orderNumber);
          await AccountingService.postSalesOrderEntry(tx, { id: soId, orderNumber, orderDate, totalAmount });
        }

        return soId;
      } catch (err) {
        tx.rollback();
        throw err;
      }
    });

    return created(res, { id: transaction }, 'ສ້າງໃບສັ່ງຂາຍສຳເລັດ');
  }

  static async show(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      
      const [so] = await db.select({
        id: salesOrders.id,
        orderNumber: salesOrders.orderNumber,
        customerId: salesOrders.customerId,
        warehouseId: salesOrders.warehouseId,
        orderDate: salesOrders.orderDate,
        status: salesOrders.status,
        totalAmount: salesOrders.totalAmount,
        notes: salesOrders.notes,
        createdAt: salesOrders.createdAt,
        customer: customers,
        warehouse: warehouses,
        user: {
          username: users.username
        }
      })
      .from(salesOrders)
      .leftJoin(customers, eq(salesOrders.customerId, customers.id))
      .leftJoin(warehouses, eq(salesOrders.warehouseId, warehouses.id))
      .leftJoin(users, eq(salesOrders.userId, users.id))
      .where(eq(salesOrders.id, id))
      .limit(1);

      if (!so) return notFound(res, 'ບໍ່ພົບຂໍ້ມູນ');

      const items = await db.select({
        id: salesOrderItems.id,
        materialId: salesOrderItems.materialId,
        quantity: salesOrderItems.quantity,
        unitPrice: salesOrderItems.unitPrice,
        subTotal: salesOrderItems.subTotal,
        material: materials,
        unit: units
      })
      .from(salesOrderItems)
      .leftJoin(materials, eq(salesOrderItems.materialId, materials.id))
      .leftJoin(units, eq(materials.unitId, units.id))
      .where(eq(salesOrderItems.salesOrderId, id));

      const itemsWithUnit = items.map(item => ({
        ...item,
        material: {
          ...item.material,
          unit: item.unit
        }
      }));

      return success(res, { ...so, items: itemsWithUnit });
    } catch (err: any) {
      console.error('SO Show Error:', err);
      return error(res, err.message);
    }
  }

  static async update(req: Request, res: Response) {
     const soId = Number(req.params.id);
     const result = await db.transaction(async (tx) => {
       try {
         const { customerId, warehouseId, orderDate, notes, items, status, userId } = req.body;
         const oldSo = await tx.query.salesOrders.findFirst({ where: eq(salesOrders.id, soId) });
         if (!oldSo) throw new Error('Order not found');

         // 1. Update Header
         let totalAmount = 0;
         items.forEach((item: any) => {
           totalAmount += Number(item.quantity) * Number(item.unitPrice);
         });

         await tx.update(salesOrders).set({
           customerId,
           warehouseId,
           orderDate: new Date(orderDate),
           status,
           notes,
           totalAmount: totalAmount.toString(),
           userId,
           updatedAt: new Date()
         }).where(eq(salesOrders.id, soId));

         // 2. Sync Items (Delete and Re-insert for simplicity in this version)
         await tx.delete(salesOrderItems).where(eq(salesOrderItems.salesOrderId, soId));
         for (const item of items) {
           await tx.insert(salesOrderItems).values({
             salesOrderId: soId,
             materialId: item.materialId,
             quantity: item.quantity,
             unitPrice: item.unitPrice,
             subTotal: (Number(item.quantity) * Number(item.unitPrice)).toString()
           });
         }

         // 3. Process stock if status changed to shipped
         if (status === 'shipped' && oldSo.status !== 'shipped') {
           await this.processStockDeduction(tx, soId, warehouseId, items, userId, oldSo.orderNumber);
           await AccountingService.postSalesOrderEntry(tx, { id: soId, orderNumber: oldSo.orderNumber, orderDate, totalAmount });
         }

         return soId;
       } catch (err) {
         tx.rollback();
         throw err;
       }
     });

     return success(res, { id: result }, 'ອັບເດດໃບສັ່ງຂາຍສຳເລັດ');
  }

  static async destroy(req: Request, res: Response) {
    const soId = Number(req.params.id);
    try {
      const so = await db.query.salesOrders.findFirst({ where: eq(salesOrders.id, soId) });
      if (!so) return notFound(res);
      if (so.status === 'shipped') return error(res, 'ບໍ່ສາມາດລຶບໃບສັ່ງຂາຍທີ່ສົ່ງເຄື່ອງແລ້ວ');
      
      await db.delete(salesOrders).where(eq(salesOrders.id, soId));
      return success(res, null, 'ລຶບໃບສັ່ງຂາຍສຳເລັດ');
    } catch (err) {
      return error(res);
    }
  }

  private static async processStockDeduction(tx: any, soId: number, warehouseId: number, items: any[], userId: number, orderNumber: string) {
    for (const item of items) {
      // FIFO: Deduction logic
      const stocks = await tx.query.inventoryStock.findMany({
        where: and(
          eq(inventoryStock.materialId, item.materialId),
          eq(inventoryStock.warehouseId, warehouseId),
          sql`${inventoryStock.currentQuantity} > 0`
        ),
        orderBy: [asc(inventoryStock.expiryDate), asc(inventoryStock.createdAt)]
      });

      let remainingToDeduct = Number(item.quantity);

      for (const stock of stocks) {
        if (remainingToDeduct <= 0) break;

        const deductAmount = Math.min(Number(stock.currentQuantity), remainingToDeduct);
        
        // Update Stock
        await tx.update(inventoryStock)
          .set({ 
            currentQuantity: Number(stock.currentQuantity) - deductAmount,
            updatedAt: new Date()
          })
          .where(eq(inventoryStock.id, stock.id));

        // Create Transaction
        await tx.insert(inventoryTransactions).values({
          stockId: stock.id,
          materialId: item.materialId,
          warehouseId,
          transactionType: 'OUT',
          quantity: -deductAmount,
          costAtTime: stock.unitCost,
          referenceType: 'SO',
          referenceId: soId,
          referenceNumber: orderNumber,
          userId: userId,
          transactionDatetime: new Date()
        });

        remainingToDeduct -= deductAmount;
      }

      if (remainingToDeduct > 0) {
        // Fallback: If not enough stock, we might still want to record something or throw error
        // For now, let's just proceed (same as legacy)
      }
    }
  }
}
