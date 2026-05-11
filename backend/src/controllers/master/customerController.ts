import { Request, Response } from 'express';
import { db } from '../../db';
import { customers, salesOrders } from '../../db/schema';
import { eq, like, or, and, count, sql, asc, desc, isNull } from 'drizzle-orm';
import { success, created, error, notFound, paginated } from '../../utils/response';
import { AuditService } from '../../utils/audit';
import { getPagination } from '../../utils/pagination';

export class CustomerController {
  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset, sortBy, sortDirection } = getPagination(req);
      const search = req.query.search as string;

      const conditions: any[] = [];
      conditions.push(isNull(customers.deletedAt));

      if (search) {
        conditions.push(or(like(customers.name, `%${search}%`), like(customers.phone, `%${search}%`), like(customers.contactPerson, `%${search}%`)));
      }

      const where = and(...conditions);

      const sortMapping: any = {
        id: customers.id,
        name: customers.name,
        contact_person: customers.contactPerson,
        phone: customers.phone,
        email: customers.email,
        address: customers.address,
        createdAt: customers.createdAt,
      };

      const sortColumn = sortMapping[sortBy] || customers.id;
      const order = sortDirection === 'desc' ? desc(sortColumn) : asc(sortColumn);

      const [data, totalResult] = await Promise.all([
        db.query.customers.findMany({
          where,
          limit: perPage,
          offset,
          orderBy: [order],
        }),
        db.select({ count: sql<number>`count(*)` }).from(customers).where(where),
      ]);
      return paginated(res, data, Number(totalResult[0]?.count || 0), page, perPage);
    } catch (err) { 
      console.error('Customer index error:', err);
      return error(res, 'Failed to fetch customers'); 
    }
  }

  static async show(req: Request, res: Response) {
    try {
      const result = await db.query.customers.findFirst({
        where: eq(customers.id, Number(req.params.id)),
      });
      if (!result) return notFound(res);
      return success(res, result);
    } catch (err) { return error(res); }
  }

  static async store(req: Request, res: Response) {
    try {
      const { name, contact_person, phone, email, address, tax_id } = req.body;
      const [result] = await db.insert(customers).values({
        name, contactPerson: contact_person, phone, email, address, taxId: tax_id,
      });
      const newCustomer = await db.query.customers.findFirst({
        where: eq(customers.id, result.insertId),
      });

      // Log the action
      await AuditService.log(req, {
        action: 'create',
        tableName: 'customers',
        recordId: result.insertId,
        newValues: newCustomer,
        description: `ເພີ່ມລູກຄ້າໃໝ່: ${newCustomer?.name}`
      });

      return created(res, newCustomer);
    } catch (err) { 
      console.error('Customer store error:', err);
      return error(res, 'Failed to create customer'); 
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const { name, contact_person, phone, email, address, tax_id } = req.body;
      const oldCustomer = await db.query.customers.findFirst({ where: eq(customers.id, Number(req.params.id)) });

      await db.update(customers).set({
        name, contactPerson: contact_person, phone, email, address, taxId: tax_id,
      }).where(eq(customers.id, Number(req.params.id)));
      
      const updated = await db.query.customers.findFirst({
        where: eq(customers.id, Number(req.params.id)),
      });

      // Log the action
      await AuditService.log(req, {
        action: 'update',
        tableName: 'customers',
        recordId: Number(req.params.id),
        oldValues: oldCustomer,
        newValues: updated,
        description: `ອັບເດດຂໍ້ມູນລູກຄ້າ: ${updated?.name}`
      });

      return success(res, updated, 'Updated successfully');
    } catch (err) { 
      console.error('Customer update error:', err);
      return error(res, 'Failed to update customer'); 
    }
  }

  static async destroy(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const force = req.query.force === 'true';
      const auto = req.query.auto === 'true';

      // Check for references (Sales Orders)
      const [soCount] = await db.select({ count: sql<number>`count(*)` })
        .from(salesOrders)
        .where(eq(salesOrders.customerId, id));
      
      const refs = {
        salesOrders: Number(soCount?.count || 0),
      };

      const hasRefs = refs.salesOrders > 0;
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

      const customer = await db.query.customers.findFirst({ where: eq(customers.id, id) });

      // AUTO MODE
      if (auto) {
        if (hasRefs) {
          await db.update(customers).set({ deletedAt: sql`NOW()` }).where(eq(customers.id, id));
          
          await AuditService.log(req, {
            action: 'delete',
            tableName: 'customers',
            recordId: id,
            oldValues: customer,
            description: `ປິດການໃຊ້ງານລູກຄ້າ (Soft Delete): ${customer?.name}`
          });

          return success(res, null, 'ປິດການໃຊ້ງານລູກຄ້າສຳເລັດ (ເນື່ອງຈາກມີປະຫວັດການສັ່ງຊື້)');
        } else {
          await AuditService.log(req, {
            action: 'delete',
            tableName: 'customers',
            recordId: id,
            oldValues: customer,
            description: `ລຶບລູກຄ້າ (Hard Delete): ${customer?.name}`
          });
          await db.delete(customers).where(eq(customers.id, id));
          return success(res, null, 'ລຶບລູກຄ້າສຳເລັດ');
        }
      }

      if (force) {
        await AuditService.log(req, {
          action: 'delete',
          tableName: 'customers',
          recordId: id,
          oldValues: customer,
          description: `ລຶບລູກຄ້າຖາວອນ (Force Delete): ${customer?.name}`
        });
        await db.delete(customers).where(eq(customers.id, id));
        return success(res, null, 'ລຶບລູກຄ້າສຳເລັດ');
      }

      if (hasRefs) {
        return success(res, {
          canSoftDelete: true,
          canHardDelete: true,
          references: refs,
          message: 'ລູກຄ້ານີ້ມີປະຫວັດການສັ່ງຊື້ (Sales Order), ທ່ານຕ້ອງການປິດການໃຊ້ງານ ຫຼື ລຶບຖາວອນ?'
        }, 'FOUND_REFERENCES');
      }

      await AuditService.log(req, {
        action: 'delete',
        tableName: 'customers',
        recordId: id,
        oldValues: customer,
        description: `ລຶບລູກຄ້າ: ${customer?.name}`
      });
      await db.delete(customers).where(eq(customers.id, id));
      return success(res, null, 'ລຶບສຳເລັດ');
    } catch (err: any) {
      console.error('Destroy customer error:', err);
      if (err?.code === 'ER_ROW_IS_REFERENCED_2') return error(res, 'ບໍ່ສາມາດລຶບໄດ້ ເນື່ອງຈາກມີຂໍ້ມູນທີ່ເຊື່ອມຕໍ່ຢູ່', 409);
      return error(res, 'Failed to delete customer');
    }
  }

  static async softDelete(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      await db.update(customers).set({ deletedAt: sql`NOW()` }).where(eq(customers.id, id));
      return success(res, null, 'ປິດການໃຊ້ງານລູກຄ້າສຳເລັດ');
    } catch (err) {
      return error(res, 'Failed to soft delete customer');
    }
  }
}
