import { Request } from 'express';
import { db } from '../db';
import { auditLogs } from '../db/schema';

export class AuditService {
  /**
   * Log an action to the audit_logs table
   */
  static async log(req: Request, data: {
    action: 'create' | 'update' | 'delete' | 'login' | 'logout';
    tableName?: string;
    recordId?: number;
    oldValues?: any;
    newValues?: any;
    description?: string;
  }) {
    try {
      const authUser = (req as any).user;
      const userId = authUser?.id;
      
      console.log(`📝 Audit Attempt: action=${data.action}, table=${data.tableName}, user=${JSON.stringify(authUser)}`);

      if (!userId) {
        console.warn('⚠️ Audit log skipped: No authenticated userId found in request.');
        return; 
      }

      // Safe stringify that handles BigInt
      const safeStringify = (obj: any) => {
        if (!obj) return null;
        try {
          return JSON.stringify(obj, (key, value) =>
            typeof value === 'bigint' ? value.toString() : value
          );
        } catch (e) {
          console.error('JSON Stringify Error in Audit:', e);
          return null;
        }
      };

      await db.insert(auditLogs).values({
        userId,
        action: data.action,
        tableName: data.tableName,
        recordId: data.recordId,
        oldValues: safeStringify(data.oldValues),
        newValues: safeStringify(data.newValues),
        description: data.description,
        ipAddress: req.ip || req.socket.remoteAddress,
        userAgent: req.headers['user-agent'],
      });
      
      console.log('✅ Audit log recorded successfully.');
    } catch (err) {
      console.error('❌ Audit Log Error:', err);
    }
  }
}
