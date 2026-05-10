import { db } from '../src/db';
import { categories, units } from '../src/db/schema';

async function checkData() {
  const cats = await db.select().from(categories);
  const unts = await db.select().from(units);
  
  console.log('Categories:', JSON.stringify(cats, null, 2));
  console.log('Units:', JSON.stringify(unts, null, 2));
  process.exit(0);
}

checkData();
