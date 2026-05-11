import { Request, Response } from 'express';
import { db } from '../../db';
import { warehouses, locations, inventoryStock, purchaseOrders, salesOrders, materialRequisitions } from '../../db/schema';
import { eq, like, count, sql, asc, desc, and, isNull } from 'drizzle-orm';
import { success, created, error, notFound, paginated } from '../../utils/response';
import { AuditService } from '../../utils/audit';
import { getPagination } from '../../utils/pagination';

export class WarehouseController {
  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset, sortBy, sortDirection } = getPagination(req);
      const search = req.query.search as string;
      
      const conditions: any[] = [];
      conditions.push(isNull(warehouses.deletedAt));

      if (search) {
        conditions.push(like(warehouses.name, `%${search}%`));
      }

      const where = and(...conditions);

      const sortMapping: any = {
        id: warehouses.id,
        name: warehouses.name,
        code: warehouses.code,
        location: warehouses.location,
        is_active: warehouses.isActive,
        createdAt: warehouses.createdAt,
      };

      const sortColumn = sortMapping[sortBy] || warehouses.id;
      const order = sortDirection === 'desc' ? desc(sortColumn) : asc(sortColumn);

      const [data, totalResult] = await Promise.all([
        db.select().from(warehouses).where(where).limit(perPage).offset(offset).orderBy(order),
        db.select({ count: sql<number>`count(*)` }).from(warehouses).where(where),
      ]);
      return paginated(res, data, Number(totalResult[0]?.count || 0), page, perPage);
    } catch (err: any) { 
      return error(res, `Failed to fetch warehouses: ${err.message}`); 
    }
  }

  static async show(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const [warehouse] = await db.select().from(warehouses).where(eq(warehouses.id, id)).limit(1);
      if (!warehouse) return notFound(res);

      const warehouseLocations = await db.select().from(locations).where(eq(locations.warehouseId, id));
      
      return success(res, { ...warehouse, locations: warehouseLocations });
    } catch (err) { return error(res); }
  }

  static async store(req: Request, res: Response) {
    try {
      const { name, code, location, isActive, is_active } = req.body;
      
      const [result] = await db.insert(warehouses).values({ 
        name, 
        code, 
        location, 
        isActive: isActive !== undefined ? isActive : (is_active ?? true) 
      });

      const newId = (result as any).insertId;
      const [newWarehouse] = await db.select().from(warehouses).where(eq(warehouses.id, newId)).limit(1);

      // Log the action
      await AuditService.log(req, {
        action: 'create',
        tableName: 'warehouses',
        recordId: newId,
        newValues: newWarehouse,
        description: `ເພີ່ມສາງໃໝ່: ${newWarehouse?.name} (${newWarehouse?.code})`
      });

      return created(res, { ...newWarehouse, locations: [] });
    } catch (err: any) { 
      return error(res, `Failed to create warehouse: ${err.message}`); 
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const { name, code, location, isActive, is_active } = req.body;
      const [oldWarehouse] = await db.select().from(warehouses).where(eq(warehouses.id, id)).limit(1);

      await db.update(warehouses)
        .set({ 
          name, 
          code, 
          location, 
          isActive: isActive !== undefined ? isActive : is_active 
        })
        .where(eq(warehouses.id, id));

      const [updated] = await db.select().from(warehouses).where(eq(warehouses.id, id)).limit(1);

      // Log the action
      await AuditService.log(req, {
        action: 'update',
        tableName: 'warehouses',
        recordId: id,
        oldValues: oldWarehouse,
        newValues: updated,
        description: `ອັບເດດຂໍ້ມູນສາງ: ${updated?.name}`
      });

      return success(res, updated, 'Updated successfully');
    } catch (err: any) { 
      return error(res, `Failed to update warehouse: ${err.message}`); 
    }
  }

  static async destroy(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const force = req.query.force === 'true';
      const auto = req.query.auto === 'true';

      // Check for references
      const [stockCount, poCount, soCount, mrCount] = await Promise.all([
        db.select({ count: sql<number>`count(*)` }).from(inventoryStock).where(eq(inventoryStock.warehouseId, id)),
        db.select({ count: sql<number>`count(*)` }).from(purchaseOrders).where(eq(purchaseOrders.warehouseId, id)),
        db.select({ count: sql<number>`count(*)` }).from(salesOrders).where(eq(salesOrders.warehouseId, id)),
        db.select({ count: sql<number>`count(*)` }).from(materialRequisitions).where(eq(materialRequisitions.warehouseId, id)),
      ]);
      
      const refs = {
        stock: Number(stockCount[0]?.count || 0),
        purchaseOrders: Number(poCount[0]?.count || 0),
        salesOrders: Number(soCount[0]?.count || 0),
        requisitions: Number(mrCount[0]?.count || 0),
      };

      const hasRefs = refs.stock > 0 || refs.purchaseOrders > 0 || refs.salesOrders > 0 || refs.requisitions > 0;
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

      const [warehouse] = await db.select().from(warehouses).where(eq(warehouses.id, id)).limit(1);

      // AUTO MODE
      if (auto) {
        if (hasRefs) {
          await db.update(warehouses).set({ deletedAt: sql`NOW()` }).where(eq(warehouses.id, id));
          
          await AuditService.log(req, {
            action: 'delete',
            tableName: 'warehouses',
            recordId: id,
            oldValues: warehouse,
            description: `ປິດການໃຊ້ງານສາງ (Soft Delete): ${warehouse?.name}`
          });

          return success(res, null, 'ປິດການໃຊ້ງານສາງສຳເລັດ (ເນື່ອງຈາກມີຂໍ້ມູນທີ່ຕິດພັນ)');
        } else {
          await AuditService.log(req, {
            action: 'delete',
            tableName: 'warehouses',
            recordId: id,
            oldValues: warehouse,
            description: `ລຶບສາງ (Hard Delete): ${warehouse?.name}`
          });
          await db.delete(warehouses).where(eq(warehouses.id, id));
          return success(res, null, 'ລຶບສາງສຳເລັດ');
        }
      }

      if (force) {
        await AuditService.log(req, {
          action: 'delete',
          tableName: 'warehouses',
          recordId: id,
          oldValues: warehouse,
          description: `ລຶບສາງຖາວອນ (Force Delete): ${warehouse?.name}`
        });
        await db.delete(warehouses).where(eq(warehouses.id, id));
        return success(res, null, 'ລຶບສາງສຳເລັດ');
      }

      if (hasRefs) {
        return success(res, {
          canSoftDelete: true,
          canHardDelete: true,
          references: refs,
          message: 'ສາງນີ້ມີຂໍ້ມູນທີ່ຕິດພັນຢູ່ (ສະຕ໋ອກ ຫຼື ເອກະສານ), ທ່ານຕ້ອງການປິດການໃຊ້ງານ ຫຼື ລຶບຖາວອນ?'
        }, 'FOUND_REFERENCES');
      }

      await AuditService.log(req, {
        action: 'delete',
        tableName: 'warehouses',
        recordId: id,
        oldValues: warehouse,
        description: `ລຶບສາງ: ${warehouse?.name}`
      });
      await db.delete(warehouses).where(eq(warehouses.id, id));
      return success(res, null, 'ລຶບສຳເລັດ');
    } catch (err: any) {
      console.error('Warehouse Destroy Error:', err);
      if (err?.code === 'ER_ROW_IS_REFERENCED_2') return error(res, 'ບໍ່ສາມາດລຶບໄດ້ ເນື່ອງຈາກມີຂໍ້ມູນອື່ນທີ່ອ້າງອີງເຖິງສາງນີ້ຢູ່', 409);
      return error(res, `Failed to delete warehouse: ${err.message}`);
    }
  }

  static async softDelete(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      await db.update(warehouses).set({ deletedAt: sql`NOW()` }).where(eq(warehouses.id, id));
      return success(res, null, 'ປິດການໃຊ້ງານສາງສຳເລັດ');
    } catch (err) {
      return error(res, 'Failed to soft delete warehouse');
    }
  }
}
