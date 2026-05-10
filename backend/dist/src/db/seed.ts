import { seedAccounts } from './seeders/accounts.seeder';
import { seedRoles } from './seeders/roles.seeder';
import { seedWarehouses } from './seeders/warehouses.seeder';
import { seedLocations } from './seeders/locations.seeder';
import { seedUsers } from './seeders/users.seeder';
import { seedUnits } from './seeders/units.seeder';
import { seedCategories } from './seeders/categories.seeder';
import { seedMaterials } from './seeders/materials.seeder';
import { seedSuppliers } from './seeders/suppliers.seeder';
import { seedCustomers } from './seeders/customers.seeder';

async function runFullSeed() {
  console.log('🚀 [Full Seed] Starting comprehensive database seeding...');
  const startTime = Date.now();

  try {
    // Stage 1: Core Foundation
    console.log('📦 Stage 1: Seeding core foundation...');
    await seedRoles();
    await seedWarehouses();
    await seedUnits();
    await seedAccounts();

    // Stage 2: Dependent Master Data
    console.log('📦 Stage 2: Seeding dependent master data...');
    await seedLocations();
    await seedUsers();
    await seedCategories();

    // Stage 3: Entities & Operational Data
    console.log('📦 Stage 3: Seeding entities & materials...');
    await seedMaterials();
    await seedSuppliers();
    await seedCustomers();

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`⭐ [Full Seed] Finished successfully in ${duration}s`);
    process.exit(0);
  } catch (error: any) {
    console.error('❌ [Full Seed] Critical error during seeding:', error);
    process.exit(1);
  }
}

runFullSeed();
