import { seedSuppliers } from './seeders/suppliers.seeder';
import { seedCustomers } from './seeders/customers.seeder';
import { seedWarehouses } from './seeders/warehouses.seeder';
import { seedLocations } from './seeders/locations.seeder';
import { seedMaterials } from './seeders/materials.seeder';

async function runEntitySeed() {
  console.log('🚀 [Entity Seed] Starting master entity seeding...');
  const startTime = Date.now();

  try {
    await seedWarehouses();
    await seedLocations();
    await seedMaterials();
    await seedSuppliers();
    await seedCustomers();

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`✨ [Entity Seed] Finished successfully in ${duration}s`);
    process.exit(0);
  } catch (error: any) {
    console.error('❌ [Entity Seed] Error during seeding:', error);
    process.exit(1);
  }
}

runEntitySeed();
