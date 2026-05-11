import { Request, Response } from 'express';
import { db } from '../../db';
import { auditLogs } from '../../db/schema';
import { sql, desc } from 'drizzle-orm';
import { error, paginated } from '../../utils/response';
import { getPagination } from '../../utils/pagination';

export class AuditController {
  /**
   * Get all audit logs with pagination and search
   */
  static async index(req: Request, res: Response) {
    try {
      const { page, perPage, offset } = getPagination(req);
      const search = (req.query.search as string || '').trim();

      // We use Drizzle's sql template for safety and automatic mapping
      const whereSql = search 
        ? sql`(${auditLogs.action} LIKE ${`%${search}%`} OR ${auditLogs.tableName} LIKE ${`%${search}%`} OR ${auditLogs.description} LIKE ${`%${search}%`})`
        : sql`1=1`;

      // Execute query
      // Note: We use db.execute(sql`...`) which returns raw rows
      const rawData: any = await db.execute(sql`
        SELECT 
          al.id, al.user_id as userId, al.action, al.table_name as tableName, al.record_id as recordId, 
          al.old_values as oldValues, al.new_values as newValues, al.description, al.ip_address as ipAddress, 
          al.user_agent as userAgent, al.created_at as createdAt,
          u.username as user_username, 
          u.first_name as user_first_name, 
          u.last_name as user_last_name
        FROM audit_logs al
        LEFT JOIN users u ON al.user_id = u.id
        WHERE ${whereSql}
        ORDER BY al.created_at DESC
        LIMIT ${perPage} OFFSET ${offset}
      `);

      // Extract rows. Drizzle mysql2 driver returns [rows, fields]
      const rows = Array.isArray(rawData[0]) ? (rawData[0] as any[]) : (Array.isArray(rawData) ? rawData : []);

      // Map rows to match frontend expectations
      const data = rows.map((row: any) => ({
        ...row,
        user: row.user_username ? {
          username: row.user_username,
          name: `${row.user_first_name || ''} ${row.user_last_name || ''}`.trim() || row.user_username
        } : null
      }));

      // Count query
      const countData: any = await db.execute(sql`
        SELECT COUNT(*) as total FROM audit_logs WHERE ${whereSql}
      `);
      
      const countRows = Array.isArray(countData[0]) ? countData[0] : (Array.isArray(countData) ? countData : []);
      const totalCount = Number(countRows[0]?.total || 0);

      return paginated(res, data, totalCount, page, perPage);
    } catch (err: any) {
      console.error('❌ AuditController.index Error:', err);
      return error(res, err.message || 'Internal Server Error');
    }
  }
}
