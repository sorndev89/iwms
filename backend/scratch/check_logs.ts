import { db } from '../src/db';
import { sql } from 'drizzle-orm';

async function checkLogs() {
  try {
    console.log('🔍 Checking last 5 audit logs...');
    const logs = await db.execute(sql`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 5`);
    console.log('📊 Logs found:', JSON.stringify(logs, (key, value) => 
      typeof value === 'bigint' ? value.toString() : value
    , 2));
    
    const countRes = await db.execute(sql`SELECT COUNT(*) as total FROM audit_logs`);
    console.log('📈 Total logs in DB:', countRes[0]);
  } catch (err) {
    console.error('❌ Error checking logs:', err);
  } finally {
    process.exit();
  }
}

checkLogs();
