import { migrate } from 'drizzle-orm/mysql2/migrator';
import { db } from './index';
import path from 'path';

async function runMigration() {
  console.log('⏳ Running migrations...');
  
  try {
    // ຊອກຫາ Folder drizzle ທີ່ເກັບໄຟລ໌ SQL
    const migrationsFolder = process.env.NODE_ENV === 'production' 
      ? path.join(__dirname, 'drizzle')  // ໃນ Production ຈະຢູ່ບ່ອນດຽວກັນກັບ index.cjs
      : path.join(__dirname, '../../drizzle'); // ໃນ Dev ຈະຢູ່ຂ້າງນອກ src/db
    
    await migrate(db, { migrationsFolder });
    
    console.log('✅ Migrations completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

runMigration();
