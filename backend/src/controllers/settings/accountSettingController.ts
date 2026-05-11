import { Request, Response } from 'express';
import { db } from '../../db';
import { accountingSettings, accounts } from '../../db/schema';
import { eq, sql } from 'drizzle-orm';
import { success, error } from '../../utils/response';
import { AuditService } from '../../utils/audit';

export class AccountSettingController {
  /**
   * Get all accounting settings with account details
   */
  static async index(req: Request, res: Response) {
    try {
      console.log('🔍 Fetching Account Settings with Raw SQL...');
      
      const rawData = await db.execute(sql`
        SELECT 
          as_table.id, as_table.setting_key, as_table.account_id, as_table.description, as_table.updated_at,
          acc.code as account_code, acc.name_la as account_name_la, acc.name_en as account_name_en
        FROM accounting_settings as_table
        LEFT JOIN accounts acc ON as_table.account_id = acc.id
      `);

      const rows = Array.isArray(rawData[0]) ? (rawData[0] as any[]) : [];
      console.log('📊 Settings fetched:', rows.length);

      const settings = rows.map(row => ({
        id: row.id,
        settingKey: row.setting_key,
        accountId: row.account_id,
        description: row.description,
        updatedAt: row.updated_at,
        account: row.account_id ? {
          id: row.account_id,
          code: row.account_code,
          nameLa: row.account_name_la,
          nameEn: row.account_name_en
        } : null
      }));

      return success(res, settings);
    } catch (err: any) {
      console.error('❌ AccountSettingController.index Error:', err);
      return error(res, err.message || 'Internal Server Error');
    }
  }

  /**
   * Bulk update accounting settings
   */
  static async bulkUpdate(req: Request, res: Response) {
    try {
      const { settings } = req.body; // Array of { settingKey, accountId }

      if (!Array.isArray(settings)) {
        return error(res, 'Invalid settings format. Expected an array.');
      }

      const results = await db.transaction(async (tx) => {
        const updatePromises = settings.map(async (s) => {
          // Check if exists
          const existing = await tx.select().from(accountingSettings)
            .where(eq(accountingSettings.settingKey, s.settingKey))
            .limit(1);

          if (existing.length > 0) {
            return tx.update(accountingSettings)
              .set({ 
                accountId: s.accountId,
                updatedAt: new Date()
              })
              .where(eq(accountingSettings.settingKey, s.settingKey));
          } else {
            return tx.insert(accountingSettings)
              .values({
                settingKey: s.settingKey,
                accountId: s.accountId,
                description: s.description || ''
              });
          }
        });

        return await Promise.all(updatePromises);
      });

      return success(res, results, 'ອັບເດດການຕັ້ງຄ່າບັນຊີສຳເລັດ');
    } catch (err: any) {
      console.error('Bulk update account settings error:', err);
      return error(res, err.message);
    }
  }
}
