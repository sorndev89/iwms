import { db } from '../db';
import { notifications, materials, inventoryStock, purchaseOrders, materialRequisitions, stockTransfers } from '../db/schema';
import { eq, sql, and, notInArray } from 'drizzle-orm';

export class NotificationService {
  /**
   * Check for unreceived transfer orders
   */
  static async checkUnreceivedTransfers() {
    try {
      const pendingTransfers = await db.select({ count: sql<number>`count(*)` })
        .from(stockTransfers)
        .where(eq(stockTransfers.status, 'pending'));

      if (pendingTransfers[0].count === 0) return;

      const admins = await db.query.users.findMany({
        where: (users, { eq }) => eq(users.roleId, 1)
      });

      for (const admin of admins) {
        await this.createIfNotExists(
          admin.id, 
          'ໃບໂອນຍ້າຍລໍຖ້າການຮັບ', 
          `ມີ ${pendingTransfers[0].count} ລາຍການໂອນຍ້າຍທີ່ຍັງບໍ່ໄດ້ຮັບເຄື່ອງ`, 
          'transfer', 
          '/inventory/transfers'
        );
      }
    } catch (error) {
      console.error('Check unreceived transfers error:', error);
    }
  }

  /**
   * Check for materials with low stock and create notifications for admins
   */
  static async checkLowStock() {
    try {
      // Find materials where total quantity is less than or equal to reorder point
      const lowStockMaterials = await db.select({
        id: materials.id,
        nameLa: materials.nameLa,
        reorderPoint: materials.reorderPoint,
        totalQty: sql<number>`SUM(${inventoryStock.currentQuantity})`
      })
      .from(materials)
      .leftJoin(inventoryStock, eq(materials.id, inventoryStock.materialId))
      .groupBy(materials.id)
      .having(sql`SUM(${inventoryStock.currentQuantity}) <= ${materials.reorderPoint}`);

      if (lowStockMaterials.length === 0) return;

      // Find admin users (assuming roleId 1 is admin)
      const admins = await db.query.users.findMany({
        where: (users, { eq }) => eq(users.roleId, 1)
      });

      for (const material of lowStockMaterials) {
        for (const admin of admins) {
          // Check if notification already exists for this material and user in the last 24 hours to avoid spam
          const existing = await db.query.notifications.findFirst({
            where: and(
              eq(notifications.userId, admin.id),
              eq(notifications.title, 'ສິນຄ້າໃກ້ໝົດສະຕ໋ອກ'),
              sql`${notifications.message} LIKE ${'%' + material.nameLa + '%'}`
              // In real case, add timestamp check here
            )
          });

          if (!existing) {
            await db.insert(notifications).values({
              userId: admin.id,
              title: 'ສິນຄ້າໃກ້ໝົດສະຕ໋ອກ',
              message: `ວັດສະດຸ "${material.nameLa}" ຍັງເຫຼືອພຽງ ${material.totalQty || 0} ຊິ້ນ (ຈຸດສັ່ງຊື້: ${material.reorderPoint})`,
              type: 'low_stock',
              link: '/inventory/stock'
            });
          }
        }
      }
    } catch (error) {
      console.error('Check low stock error:', error);
    }
  }

  /**
   * Check for pending approvals
   */
  static async checkPendingApprovals() {
    try {
      // Pending Purchase Orders
      const pendingPOs = await db.select({ count: sql<number>`count(*)` })
        .from(purchaseOrders)
        .where(eq(purchaseOrders.status, 'pending'));

      // Pending Material Requisitions
      const pendingMRs = await db.select({ count: sql<number>`count(*)` })
        .from(materialRequisitions)
        .where(eq(materialRequisitions.status, 'pending'));

      const admins = await db.query.users.findMany({
        where: (users, { eq }) => eq(users.roleId, 1)
      });

      for (const admin of admins) {
        if (pendingPOs[0].count > 0) {
          await this.createIfNotExists(admin.id, 'ໃບສັ່ງຊື້ລໍຖ້າອະນຸມັດ', `ມີ ${pendingPOs[0].count} ໃບສັ່ງຊື້ທີ່ລໍຖ້າການກວດສອບ ແລະ ອະນຸມັດ`, 'approval', '/procurement/purchase-orders');
        }
        if (pendingMRs[0].count > 0) {
          await this.createIfNotExists(admin.id, 'ໃບເບີກລໍຖ້າອະນຸມັດ', `ມີ ${pendingMRs[0].count} ໃບຮ້ອງຂໍເບີກວັດສະດຸທີ່ລໍຖ້າການອະນຸມັດ`, 'approval', '/issuance/material-requisitions');
        }
      }
    } catch (error) {
      console.error('Check pending approvals error:', error);
    }
  }

  private static async createIfNotExists(userId: number, title: string, message: string, type: string, link: string) {
    const existing = await db.query.notifications.findFirst({
      where: and(
        eq(notifications.userId, userId),
        eq(notifications.title, title),
        eq(notifications.isRead, false)
      )
    });

    if (!existing) {
      await db.insert(notifications).values({
        userId, title, message, type, link
      });
    }
  }
}
