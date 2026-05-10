import { seedRoles } from './roles.seeder';
import { seedUsers } from './users.seeder';
import { seedCategories } from './categories.seeder';
import { seedUnits } from './units.seeder';
import { seedAccounts } from './accounts.seeder';
import { seedWarehouses } from './warehouses.seeder';
import { seedLocations } from './locations.seeder';
import { seedMaterials } from './materials.seeder';
import { seedSuppliers } from './suppliers.seeder';
import { seedCustomers } from './customers.seeder';

async function runMasterSeed() {
  console.log('🚀 [Master Seed] Starting data migration process...');
  const startTime = Date.now();

  try {
    // 1. Core / Foundation
    await seedRoles();
    await seedUsers();
    
    // 2. Master Config
    await seedCategories();
    await seedUnits();
    await seedAccounts();
    
    // 3. Infrastructure
    await seedWarehouses();
    await seedLocations();
    
    // 4. Items & Stakeholders
    await seedMaterials();
    await seedSuppliers();
    await seedCustomers();

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`✨ [Master Seed] Finished successfully in ${duration}s`);
    process.exit(0);
  } catch (err) {
    console.error('❌ [Master Seed] Error during seeding:', err);
    process.exit(1);
  }
}

runMasterSeed();
