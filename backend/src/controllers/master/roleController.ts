import { Request, Response } from 'express';
import { db } from '../../db';
import { roles, users } from '../../db/schema';
import { eq, like, count, sql, and, isNull } from 'drizzle-orm';
import { success, created, error, notFound } from '../../utils/response';
import { AuditService } from '../../utils/audit';

export class RoleController {
  static async index(req: Request, res: Response) {
    try {
      const data = await db.select({
        id: roles.id,
        name: roles.name,
        permissions: roles.permissions,
        createdAt: roles.createdAt,
        userCount: sql<number>`(SELECT count(*) FROM users WHERE role_id = roles.id AND deleted_at IS NULL)`
      })
      .from(roles)
      .where(isNull(roles.deletedAt));
      
      return success(res, data);
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async store(req: Request, res: Response) {
    try {
      const { name, permissions } = req.body;
      const [existing] = await db.select().from(roles).where(eq(roles.name, name)).limit(1);
      if (existing) return error(res, 'ສິດການໃຊ້ງານນີ້ມີໃນລະບົບແລ້ວ', 409);

      const [result] = await db.insert(roles).values({
        name,
        permissions: JSON.stringify(permissions || []) as any
      });

      const [newRole] = await db.select().from(roles).where(eq(roles.id, result.insertId)).limit(1);

      // Log the action
      await AuditService.log(req, {
        action: 'create',
        tableName: 'roles',
        recordId: result.insertId,
        newValues: newRole,
        description: `ສ້າງສິດການໃຊ້ງານໃໝ່: ${newRole?.name}`
      });

      return created(res, { id: result.insertId }, 'ສ້າງສິດການໃຊ້ງານໃໝ່ສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async show(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const [role] = await db.select().from(roles).where(eq(roles.id, id)).limit(1);
      if (!role) return notFound(res);
      return success(res, role);
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const { name, permissions } = req.body;

      const [oldRole] = await db.select().from(roles).where(eq(roles.id, id)).limit(1);

      const [result] = await db.update(roles).set({
        name,
        permissions: JSON.stringify(permissions) as any,
        updatedAt: sql`NOW()`
      }).where(eq(roles.id, id));

      if (result.affectedRows === 0) return notFound(res);

      const [updated] = await db.select().from(roles).where(eq(roles.id, id)).limit(1);

      // Log the action
      await AuditService.log(req, {
        action: 'update',
        tableName: 'roles',
        recordId: id,
        oldValues: oldRole,
        newValues: updated,
        description: `ອັບເດດຂໍ້ມູນສິດການໃຊ້ງານ: ${updated?.name}`
      });

      return success(res, null, 'ອັບເດດສິດການໃຊ້ງານສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }

  static async destroy(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const force = req.query.force === 'true';
      const auto = req.query.auto === 'true';

      // Check for references
      const [userCount] = await db.select({ count: sql<number>`count(*)` }).from(users).where(and(eq(users.roleId, id), isNull(users.deletedAt)));
      
      const refs = {
        users: Number(userCount?.count || 0),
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

      const [role] = await db.select().from(roles).where(eq(roles.id, id)).limit(1);

      // AUTO MODE
      if (auto) {
        if (hasRefs) {
          await db.update(roles).set({ deletedAt: sql`NOW()` }).where(eq(roles.id, id));
          
          await AuditService.log(req, {
            action: 'delete',
            tableName: 'roles',
            recordId: id,
            oldValues: role,
            description: `ປິດການໃຊ້ງານສິດ (Soft Delete): ${role?.name}`
          });

          return success(res, null, 'ປິດການໃຊ້ງານສິດສຳເລັດ (ເນື່ອງຈາກມີຜູ້ໃຊ້ທີ່ຕິດພັນ)');
        } else {
          await AuditService.log(req, {
            action: 'delete',
            tableName: 'roles',
            recordId: id,
            oldValues: role,
            description: `ລຶບສິດ (Hard Delete): ${role?.name}`
          });
          await db.delete(roles).where(eq(roles.id, id));
          return success(res, null, 'ລຶບສິດສຳເລັດ');
        }
      }

      if (force) {
        await AuditService.log(req, {
          action: 'delete',
          tableName: 'roles',
          recordId: id,
          oldValues: role,
          description: `ລຶບສິດຖາວອນ (Force Delete): ${role?.name}`
        });
        await db.delete(roles).where(eq(roles.id, id));
        return success(res, null, 'ລຶບສິດສຳເລັດ');
      }

      if (hasRefs) {
        return success(res, {
          canSoftDelete: true,
          canHardDelete: true,
          references: refs,
          message: 'ສິດນີ້ມີຜູ້ໃຊ້ທີ່ຕິດພັນຢູ່, ທ່ານຕ້ອງການປິດການໃຊ້ງານ ຫຼື ລຶບຖາວອນ?'
        }, 'FOUND_REFERENCES');
      }

      await AuditService.log(req, {
        action: 'delete',
        tableName: 'roles',
        recordId: id,
        oldValues: role,
        description: `ລຶບສິດ: ${role?.name}`
      });
      await db.delete(roles).where(eq(roles.id, id));
      return success(res, null, 'ລຶບສຳເລັດ');
    } catch (err: any) {
      console.error('Destroy role error:', err);
      if (err?.code === 'ER_ROW_IS_REFERENCED_2') return error(res, 'ບໍ່ສາມາດລຶບໄດ້ ເນື່ອງຈາກມີຂໍ້ມູນທີ່ເຊື່ອມຕໍ່ຢູ່', 409);
      return error(res, err.message);
    }
  }

  static async softDelete(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      await db.update(roles).set({ deletedAt: sql`NOW()` }).where(eq(roles.id, id));
      return success(res, null, 'ປິດການໃຊ້ງານສິດສຳເລັດ');
    } catch (err: any) {
      return error(res, err.message);
    }
  }
}
