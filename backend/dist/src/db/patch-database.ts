import { db } from './index';
import { sql } from 'drizzle-orm';

async function patch() {
  console.log('🚀 Starting manual database patch...');
  
  try {
    // 1. Add unit_price to goods_receipt_note_items
    console.log('Adding unit_price to goods_receipt_note_items...');
    await db.execute(sql`ALTER TABLE goods_receipt_note_items ADD COLUMN IF NOT EXISTS unit_price decimal(15,2) NOT NULL DEFAULT '0' AFTER quantity`);
    
    // 2. Add warehouse_id to inventory_transactions
    console.log('Adding warehouse_id to inventory_transactions...');
    await db.execute(sql`ALTER TABLE inventory_transactions ADD COLUMN IF NOT EXISTS warehouse_id bigint AFTER material_id`);
    
    // 3. Add image and expiry_date to materials
    console.log('Adding image and expiry_date to materials...');
    await db.execute(sql`ALTER TABLE materials ADD COLUMN IF NOT EXISTS image varchar(255) AFTER track_expiry_date`);
    await db.execute(sql`ALTER TABLE materials ADD COLUMN IF NOT EXISTS expiry_date date AFTER image`);

    console.log('✅ Database patch completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Patch failed:', err);
    process.exit(1);
  }
}

patch();
