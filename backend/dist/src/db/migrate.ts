import { migrate } from 'drizzle-orm/mysql2/migrator';
import { db } from './index';
import path from 'path';
import * as fs from 'fs';

async function runMigration() {
  console.log('⏳ Running migrations...');
  
  try {
    // ຊອກຫາ Folder drizzle ທີ່ຢູ່ຂ້າງນອກ src
    const migrationsFolder = path.join(process.cwd(), 'drizzle');

    console.log(`📂 Using migrations from: ${migrationsFolder}`);
    
    if (!fs.existsSync(migrationsFolder)) {
      throw new Error(`Migration folder not found: ${migrationsFolder}`);
    }

    await migrate(db, { migrationsFolder });
    
    console.log('✅ Migrations completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

runMigration();
