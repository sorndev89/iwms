import { Request, Response } from 'express';
import { db } from '../../db';
import { suppliers, purchaseOrders } from '../../db/schema';
import { eq, like, or, and, count, sql, asc, desc, isNull } from 'drizzle-orm';
import { success, created, error, notFound, paginated } from '../../utils/response';
import { AuditService } from '../../utils/audit';
import { getPagination } from '../../utils/pagination';

export class SupplierController {
  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset, sortBy, sortDirection } = getPagination(req);
      const search = req.query.search as string;

      const conditions: any[] = [];
      conditions.push(isNull(suppliers.deletedAt));

      if (search) {
        conditions.push(or(like(suppliers.name, `%${search}%`), like(suppliers.contactPerson, `%${search}%`)));
      }

      const where = and(...conditions);

      const sortMapping: any = {
        id: suppliers.id,
        name: suppliers.name,
        contactPerson: suppliers.contactPerson,
        contact_person: suppliers.contactPerson,
        phone: suppliers.phone,
        email: suppliers.email,
        address: suppliers.address,
        isInternal: suppliers.isInternal,
        is_internal: suppliers.isInternal,
        createdAt: suppliers.createdAt,
      };

      const sortColumn = sortMapping[sortBy] || suppliers.id;
      const order = sortDirection === 'desc' ? desc(sortColumn) : asc(sortColumn);

      const [data, totalResult] = await Promise.all([
        db.query.suppliers.findMany({
          where,
          limit: perPage,
          offset,
          orderBy: [order],
        }),
        db.select({ count: sql<number>`count(*)` }).from(suppliers).where(where),
      ]);
      return paginated(res, data, Number(totalResult[0]?.count || 0), page, perPage);
    } catch (err) { 
      console.error('Supplier index error:', err);
      return error(res, 'Failed to fetch suppliers'); 
    }
  }

  static async show(req: Request, res: Response) {
    try {
      const result = await db.query.suppliers.findFirst({
        where: eq(suppliers.id, Number(req.params.id)),
      });
      if (!result) return notFound(res);
      return success(res, result);
    } catch (err) { return error(res); }
  }

  static async store(req: Request, res: Response) {
    try {
      const { name, contactPerson, contact_person, phone, email, address, isInternal, is_internal } = req.body;
      const [result] = await db.insert(suppliers).values({
        name, 
        contactPerson: contactPerson || contact_person, 
        phone, 
        email, 
        address, 
        isInternal: isInternal !== undefined ? isInternal : (is_internal || false),
      });
      const newSupplier = await db.query.suppliers.findFirst({
        where: eq(suppliers.id, result.insertId),
      });

      // Log the action
      await AuditService.log(req, {
        action: 'create',
        tableName: 'suppliers',
        recordId: result.insertId,
        newValues: newSupplier,
        description: `ເພີ່ມຜູ້ສະໜອງໃໝ່: ${newSupplier?.name}`
      });

      return created(res, newSupplier);
    } catch (err) { return error(res, 'Failed to create supplier'); }
  }

  static async update(req: Request, res: Response) {
    try {
      const { name, contactPerson, contact_person, phone, email, address, isInternal, is_internal } = req.body;

      const oldRows = await db.select().from(suppliers).where(eq(suppliers.id, Number(req.params.id))).limit(1);
      const oldData = oldRows[0];

      await db.update(suppliers).set({
        name, 
        contactPerson: contactPerson || contact_person, 
        phone, 
        email, 
        address, 
        isInternal: isInternal !== undefined ? isInternal : is_internal,
      }).where(eq(suppliers.id, Number(req.params.id)));
      const updated = await db.query.suppliers.findFirst({
        where: eq(suppliers.id, Number(req.params.id)),
      });

      // Log the action
      await AuditService.log(req, {
        action: 'update',
        tableName: 'suppliers',
        recordId: Number(req.params.id),
        oldValues: oldData,
        newValues: updated,
        description: `ອັບເດດຂໍ້ມູນຜູ້ສະໜອງ: ${updated?.name}`
      });

      return success(res, updated, 'Updated successfully');
    } catch (err) { return error(res, 'Failed to update supplier'); }
  }

  static async destroy(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const force = req.query.force === 'true';
      const auto = req.query.auto === 'true';

      // 1. Check for references (mainly Purchase Orders)
      const [poCount] = await db.select({ count: sql<number>`count(*)` })
        .from(purchaseOrders)
        .where(eq(purchaseOrders.supplierId, id));
      
      const refs = {
        purchaseOrders: Number(poCount?.count || 0),
      };

      const hasRefs = refs.purchaseOrders > 0;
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

      const [supplier] = await db.select().from(suppliers).where(eq(suppliers.id, id)).limit(1);

      // AUTO MODE
      if (auto) {
        if (hasRefs) {
          await db.update(suppliers).set({ deletedAt: sql`NOW()` }).where(eq(suppliers.id, id));
          
          await AuditService.log(req, {
            action: 'delete',
            tableName: 'suppliers',
            recordId: id,
            oldValues: supplier,
            description: `ປິດການໃຊ້ງານຜູ້ສະໜອງ (Soft Delete): ${supplier?.name}`
          });

          return success(res, null, 'ປິດການໃຊ້ງານຜູ້ສະໜອງສຳເລັດ (ເນື່ອງຈາກມີປະຫວັດການສັ່ງຊື້)');
        } else {
          await AuditService.log(req, {
            action: 'delete',
            tableName: 'suppliers',
            recordId: id,
            oldValues: supplier,
            description: `ລຶບຜູ້ສະໜອງ (Hard Delete): ${supplier?.name}`
          });
          await db.delete(suppliers).where(eq(suppliers.id, id));
          return success(res, null, 'ລຶບຜູ້ສະໜອງສຳເລັດ');
        }
      }

      if (force) {
        await AuditService.log(req, {
          action: 'delete',
          tableName: 'suppliers',
          recordId: id,
          oldValues: supplier,
          description: `ລຶບຜູ້ສະໜອງຖາວອນ (Force Delete): ${supplier?.name}`
        });
        await db.delete(suppliers).where(eq(suppliers.id, id));
        return success(res, null, 'ລຶບຜູ້ສະໜອງສຳເລັດ');
      }

      if (hasRefs) {
        return success(res, {
          canSoftDelete: true,
          canHardDelete: true, // Suppliers are simple, usually we can hard delete if forced, but we suggest soft delete
          references: refs,
          message: 'ຜູ້ສະໜອງນີ້ມີປະຫວັດການສັ່ງຊື້ (PO), ທ່ານຕ້ອງການປິດການໃຊ້ງານ ຫຼື ລຶບຖາວອນ?'
        }, 'FOUND_REFERENCES');
      }

      await AuditService.log(req, {
        action: 'delete',
        tableName: 'suppliers',
        recordId: id,
        oldValues: supplier,
        description: `ລຶບຜູ້ສະໜອງ: ${supplier?.name}`
      });
      await db.delete(suppliers).where(eq(suppliers.id, id));
      return success(res, null, 'ລຶບສຳເລັດ');
    } catch (err: any) {
      console.error('Destroy supplier error:', err);
      if (err?.code === 'ER_ROW_IS_REFERENCED_2') return error(res, 'ບໍ່ສາມາດລຶບໄດ້ ເນື່ອງຈາກມີຂໍ້ມູນທີ່ເຊື່ອມຕໍ່ຢູ່', 409);
      return error(res, 'Failed to delete supplier');
    }
  }

  static async softDelete(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      await db.update(suppliers).set({ deletedAt: sql`NOW()` }).where(eq(suppliers.id, id));
      return success(res, null, 'ປິດການໃຊ້ງານຜູ້ສະໜອງສຳເລັດ');
    } catch (err) {
      return error(res, 'Failed to soft delete supplier');
    }
  }
}
