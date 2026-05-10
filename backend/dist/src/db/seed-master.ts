import { seedRoles } from './seeders/roles.seeder';
import { seedUsers } from './seeders/users.seeder';
import { seedCategories } from './seeders/categories.seeder';
import { seedUnits } from './seeders/units.seeder';
import { seedAccounts } from './seeders/accounts.seeder';

async function runMasterSeed() {
  console.log('🚀 [Master Seed] Starting foundational data seeding...');
  const startTime = Date.now();

  try {
    await seedRoles();
    await seedUsers();
    await seedCategories();
    await seedUnits();
    await seedAccounts();

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`✨ [Master Seed] Finished successfully in ${duration}s`);
    process.exit(0);
  } catch (error: any) {
    console.error('❌ [Master Seed] Error during seeding:', error);
    process.exit(1);
  }
}

runMasterSeed();
