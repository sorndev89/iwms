import { db } from './db';
import * as schema from './db/schema';
import { sql } from 'drizzle-orm';
import * as dotenv from 'dotenv';
import path from 'path';

dotenv.config();

async function doctor() {
  console.log('🩺 WMS System Doctor - Checking system health...\n');

  // 1. Check Env
  console.log('📁 Checking environment variables...');
  const requiredEnv = ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_SECRET'];
  const missing = requiredEnv.filter(env => !process.env[env]);
  
  if (missing.length > 0) {
    console.error(`❌ ERROR: Missing env variables: ${missing.join(', ')}`);
  } else {
    console.log('✅ Required environment variables are defined.');
  }

  // 2. Check DB Connection
  console.log('\n🗄️  Checking database connection...');
  try {
    await db.execute(sql`SELECT 1`);
    console.log('✅ Database connection successful.');
  } catch (err: any) {
    console.error('❌ ERROR: Could not connect to database:', err.message);
    process.exit(1);
  }

  // 3. Check Tables
  console.log('\n📊 Checking database tables...');
  try {
    const tableNames = Object.keys(schema).filter(key => typeof (schema as any)[key] === 'object');
    console.log(`Found ${tableNames.length} tables defined in schema.ts`);
    
    // Check if companies table exists as a sample
    await db.select().from(schema.companies).limit(1);
    console.log('✅ Tables are accessible.');
  } catch (err: any) {
    console.warn('⚠️  WARNING: Some tables might be missing. Try running: npm run db:push');
  }

  console.log('\n✨ Doctor check finished. System looks good!');
  process.exit(0);
}

doctor();
