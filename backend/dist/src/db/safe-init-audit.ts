import { db } from './index';
import { sql } from 'drizzle-orm';

async function main() {
  console.log('🚀 Starting safe database initialization...');

  try {
    // 1. Create accounting_settings table
    console.log('Creating accounting_settings table...');
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`accounting_settings\` (
        \`id\` bigint PRIMARY KEY AUTO_INCREMENT,
        \`setting_key\` varchar(100) NOT NULL UNIQUE,
        \`account_id\` bigint NOT NULL,
        \`description\` varchar(255),
        \`updated_at\` timestamp ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT \`accounting_settings_account_id_accounts_id_fk\` FOREIGN KEY (\`account_id\`) REFERENCES \`accounts\`(\`id\`)
      )
    `);

    // 2. Create audit_logs table
    console.log('Creating audit_logs table...');
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`audit_logs\` (
        \`id\` bigint PRIMARY KEY AUTO_INCREMENT,
        \`user_id\` bigint NOT NULL,
        \`action\` varchar(50) NOT NULL,
        \`table_name\` varchar(100),
        \`record_id\` bigint,
        \`old_values\` text,
        \`new_values\` text,
        \`description\` text,
        \`ip_address\` varchar(45),
        \`user_agent\` text,
        \`created_at\` timestamp DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT \`audit_logs_user_id_users_id_fk\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`)
      )
    `);

    console.log('✅ Tables created successfully or already exist.');
  } catch (err) {
    console.error('❌ Error creating tables:', err);
  } finally {
    process.exit(0);
  }
}

main();
