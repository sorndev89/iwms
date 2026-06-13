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
import { seedFullDemoData } from './seeders/full-demo.seeder';

async function seedAll() {
  console.log('🚀 Starting Full Database Seeding...');

  try {
    // 1. Foundation (No dependencies)
    await seedRoles();
    await seedWarehouses();
    await seedUnits();
    await seedAccounts();

    // 2. Secondary (Depends on Foundation)
    await seedLocations();
    await seedUsers();
    await seedCategories();

    // 3. Master Data & Entities (Depends on Foundation/Secondary)
    await seedMaterials();
    await seedSuppliers();
    await seedCustomers();

    // 4. Complete demo workflow data (depends on all master data)
    await seedFullDemoData();

    console.log('⭐ Full Seeding Completed Successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Full Seeding Failed:', error);
    process.exit(1);
  }
}

seedAll();
