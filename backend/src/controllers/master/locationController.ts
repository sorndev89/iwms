import { Request, Response } from 'express';
import { db } from '../../db';
import { locations, warehouses, inventoryStock, adjustmentItems, goodsReceiptNoteItems, goodsIssueNoteItems, cycleCountItems } from '../../db/schema';
import { eq, and, like, count, sql, asc, desc, isNull } from 'drizzle-orm';
import { success, created, error, notFound, paginated } from '../../utils/response';
import { AuditService } from '../../utils/audit';
import { getPagination } from '../../utils/pagination';

export class LocationController {
  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset, sortBy, sortDirection } = getPagination(req);
      const search = req.query.search as string;
      const warehouseId = req.query.warehouse_id as string;

      const conditions: any[] = [];
      conditions.push(isNull(locations.deletedAt));
      
      if (search) conditions.push(like(locations.name, `%${search}%`));
      if (warehouseId) conditions.push(eq(locations.warehouseId, Number(warehouseId)));
      const where = and(...conditions);

      // Mapping sort columns
      const sortMapping: any = {
        id: locations.id,
        name: locations.name,
        code: locations.code,
        warehouse_name: warehouses.name,
        createdAt: locations.createdAt,
      };

      const sortColumn = sortMapping[sortBy] || locations.id;
      const order = sortDirection === 'desc' ? desc(sortColumn) : asc(sortColumn);

      const [data, total] = await Promise.all([
        db.select({
          id: locations.id,
          name: locations.name,
          code: locations.code,
          warehouseId: locations.warehouseId,
          createdAt: locations.createdAt,
          updatedAt: locations.updatedAt,
          warehouse: warehouses
        })
        .from(locations)
        .leftJoin(warehouses, eq(locations.warehouseId, warehouses.id))
        .where(where)
        .orderBy(order)
        .limit(perPage)
        .offset(offset),
        db.select({ count: sql<number>`count(*)` }).from(locations).where(where),
      ]);
      return paginated(res, data, Number(total[0]?.count || 0), page, perPage);
    } catch (err) { return error(res, 'Failed to fetch locations'); }
  }

  static async show(req: Request, res: Response) {
    try {
      const rows = await db.select({
        id: locations.id,
        name: locations.name,
        code: locations.code,
        warehouseId: locations.warehouseId,
        createdAt: locations.createdAt,
        updatedAt: locations.updatedAt,
        warehouse: warehouses
      })
      .from(locations)
      .leftJoin(warehouses, eq(locations.warehouseId, warehouses.id))
      .where(eq(locations.id, Number(req.params.id)))
      .limit(1);

      if (rows.length === 0) return notFound(res);
      return success(res, rows[0]);
    } catch (err) { return error(res); }
  }

  static async store(req: Request, res: Response) {
    try {
      const { warehouse_id, name, code } = req.body;
      if (!warehouse_id) return error(res, 'ກະລຸນາເລືອກສາງ', 400);

      const warehouseIdNum = Number(warehouse_id);
      const [result] = await db.insert(locations).values({ 
        warehouseId: warehouseIdNum, 
        name, 
        code: code || null
      });

      const newLocationId = (result as any).insertId;
      const rows = await db.select({
        id: locations.id,
        name: locations.name,
        code: locations.code,
        warehouseId: locations.warehouseId,
        createdAt: locations.createdAt,
        updatedAt: locations.updatedAt,
        warehouse: warehouses
      })
      .from(locations)
      .leftJoin(warehouses, eq(locations.warehouseId, warehouses.id))
      .where(eq(locations.id, newLocationId))
      .limit(1);

      const newLoc = rows[0];

      // Log the action
      await AuditService.log(req, {
        action: 'create',
        tableName: 'locations',
        recordId: newLocationId,
        newValues: newLoc,
        description: `ເພີ່ມຈຸດຈັດເກັບໃໝ່: ${newLoc?.name} ໃນສາງ ${newLoc?.warehouse?.name}`
      });

      return created(res, newLoc);
    } catch (err: any) { 
      return error(res, `Failed to create location: ${err.message}`); 
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const { warehouse_id, name, code } = req.body;
      const id = Number(req.params.id);
      const [oldLoc] = await db.select().from(locations).where(eq(locations.id, id)).limit(1);

      await db.update(locations).set({ warehouseId: warehouse_id, name, code }).where(eq(locations.id, id));
      
      const rows = await db.select({
        id: locations.id,
        name: locations.name,
        code: locations.code,
        warehouseId: locations.warehouseId,
        createdAt: locations.createdAt,
        updatedAt: locations.updatedAt,
        warehouse: warehouses
      })
      .from(locations)
      .leftJoin(warehouses, eq(locations.warehouseId, warehouses.id))
      .where(eq(locations.id, id))
      .limit(1);

      const updated = rows[0];

      // Log the action
      await AuditService.log(req, {
        action: 'update',
        tableName: 'locations',
        recordId: id,
        oldValues: oldLoc,
        newValues: updated,
        description: `ອັບເດດຂໍ້ມູນຈຸດຈັດເກັບ: ${updated?.name}`
      });

      return success(res, updated, 'Updated successfully');
    } catch (err: any) { 
      return error(res, `Failed to update location: ${err.message}`); 
    }
  }

  static async destroy(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const force = req.query.force === 'true';
      const auto = req.query.auto === 'true';

      // Check for references
      const [stockCount, adjCount, grnCount, ginCount, cycleCount] = await Promise.all([
        db.select({ count: sql<number>`count(*)` }).from(inventoryStock).where(eq(inventoryStock.locationId, id)),
        db.select({ count: sql<number>`count(*)` }).from(adjustmentItems).where(eq(adjustmentItems.locationId, id)),
        db.select({ count: sql<number>`count(*)` }).from(goodsReceiptNoteItems).where(eq(goodsReceiptNoteItems.locationId, id)),
        db.select({ count: sql<number>`count(*)` }).from(goodsIssueNoteItems).where(eq(goodsIssueNoteItems.locationId, id)),
        db.select({ count: sql<number>`count(*)` }).from(cycleCountItems).where(eq(cycleCountItems.locationId, id)),
      ]);
      
      const refs = {
        stock: Number(stockCount[0]?.count || 0),
        adjustments: Number(adjCount[0]?.count || 0),
        receipts: Number(grnCount[0]?.count || 0),
        issues: Number(ginCount[0]?.count || 0),
        cycleCounts: Number(cycleCount[0]?.count || 0),
      };

      const hasRefs = Object.values(refs).some(v => v > 0);
      const checkOnly = req.query.checkOnly === 'true';

      // 1. Check Only Mode (New Prototype Requirement)
      if (checkOnly) {
        return success(res, {
          canSoftDelete: true,
          canHardDelete: true,
          references: refs,
          message: hasRefs ? 'ພົບຂໍ້ມູນທີ່ຕິດພັນ' : 'ບໍ່ມີຂໍ້ມູນຕິດພັນ'
        }, 'FOUND_REFERENCES');
      }

      const [location] = await db.select().from(locations).where(eq(locations.id, id)).limit(1);

      // AUTO MODE
      if (auto) {
        if (hasRefs) {
          await db.update(locations).set({ deletedAt: sql`NOW()` }).where(eq(locations.id, id));
          
          await AuditService.log(req, {
            action: 'delete',
            tableName: 'locations',
            recordId: id,
            oldValues: location,
            description: `ປິດການໃຊ້ງານຈຸດຈັດເກັບ (Soft Delete): ${location?.name}`
          });

          return success(res, null, 'ປິດການໃຊ້ງານຈຸດຈັດເກັບສຳເລັດ (ເນື່ອງຈາກມີຂໍ້ມູນທີ່ຕິດພັນ)');
        } else {
          await AuditService.log(req, {
            action: 'delete',
            tableName: 'locations',
            recordId: id,
            oldValues: location,
            description: `ລຶບຈຸດຈັດເກັບ (Hard Delete): ${location?.name}`
          });
          await db.delete(locations).where(eq(locations.id, id));
          return success(res, null, 'ລຶບຈຸດຈັດເກັບສຳເລັດ');
        }
      }

      if (force) {
        await AuditService.log(req, {
          action: 'delete',
          tableName: 'locations',
          recordId: id,
          oldValues: location,
          description: `ລຶບຈຸດຈັດເກັບຖາວອນ (Force Delete): ${location?.name}`
        });
        await db.delete(locations).where(eq(locations.id, id));
        return success(res, null, 'ລຶບຈຸດຈັດເກັບສຳເລັດ');
      }

      if (hasRefs) {
        return success(res, {
          canSoftDelete: true,
          canHardDelete: true,
          references: refs,
          message: 'ຈຸດຈັດເກັບນີ້ມີຂໍ້ມູນທີ່ຕິດພັນຢູ່, ທ່ານຕ້ອງການປິດການໃຊ້ງານ ຫຼື ລຶບຖາວອນ?'
        }, 'FOUND_REFERENCES');
      }

      await AuditService.log(req, {
        action: 'delete',
        tableName: 'locations',
        recordId: id,
        oldValues: location,
        description: `ລຶບຈຸດຈັດເກັບ: ${location?.name}`
      });
      await db.delete(locations).where(eq(locations.id, id));
      return success(res, null, 'ລຶບສຳເລັດ');
    } catch (err: any) {
      console.error('Destroy location error:', err);
      if (err?.code === 'ER_ROW_IS_REFERENCED_2') return error(res, 'ບໍ່ສາມາດລຶບໄດ້ ເນື່ອງຈາກມີຂໍ້ມູນທີ່ເຊື່ອມຕໍ່ຢູ່', 409);
      return error(res, 'Failed to delete location');
    }
  }

  static async softDelete(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      await db.update(locations).set({ deletedAt: sql`NOW()` }).where(eq(locations.id, id));
      return success(res, null, 'ປິດການໃຊ້ງານຈຸດຈັດເກັບສຳເລັດ');
    } catch (err) {
      return error(res, 'Failed to soft delete location');
    }
  }
}
