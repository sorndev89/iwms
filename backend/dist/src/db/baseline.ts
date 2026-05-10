import { db } from './index';
import { sql } from 'drizzle-orm';
import * as fs from 'fs';
import path from 'path';

async function baseline() {
  // ຊອກຫາ Folder drizzle
  let drizzleDir = path.join(process.cwd(), 'drizzle');
  if (!fs.existsSync(drizzleDir)) {
      drizzleDir = path.join(__dirname, 'drizzle');
  }
  if (!fs.existsSync(drizzleDir)) {
      drizzleDir = path.join(__dirname, '../drizzle');
  }

  if (!fs.existsSync(drizzleDir)) {
      console.error('❌ Error: drizzle directory not found.');
      process.exit(1);
  }

  const files = fs.readdirSync(drizzleDir).filter(f => f.endsWith('.sql')).sort();

  console.log('🏁 Baselining migrations...');

  // 1. Create table if not exists
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS \`__drizzle_migrations\` (
      id bigint unsigned PRIMARY KEY AUTO_INCREMENT,
      hash text NOT NULL,
      created_at bigint
    )
  `);

  for (const file of files) {
    const tagName = file.replace('.sql', '');
    
    // Check if already exists
    const existing = await db.execute(sql`SELECT * FROM \`__drizzle_migrations\` WHERE hash = ${tagName}`);
    const rows = existing[0] as unknown as any[];
    
    if (rows.length === 0) {
      await db.execute(sql`
        INSERT INTO \`__drizzle_migrations\` (hash, created_at)
        VALUES (${tagName}, ${Date.now()})
      `);
      console.log(`✅ Baselined: ${file}`);
    } else {
      console.log(`⏭️ Already baselined: ${file}`);
    }
  }

  console.log('✨ Baseline complete.');
  process.exit(0);
}

baseline();
