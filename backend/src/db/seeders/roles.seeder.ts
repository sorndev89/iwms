import { getConnection, truncateTable } from './db-utils';

export async function seedRoles() {
  console.log('🌱 [roles] Seeding initial roles...');
  const connection = await getConnection();

  try {
    await truncateTable(connection, 'roles');

    const roles = [
      ['Super Admin', JSON.stringify(['*']), null],
      ['Warehouse Manager', JSON.stringify([
        'dashboard.*', 
        'inventory.*', 
        'procurement.*', 
        'receipts.*', 
        'requisitions.*', 
        'issues.*', 
        'reports.*',
        'materials.*',
        'suppliers.*',
        'customers.*',
        'warehouses.*',
        'locations.*',
        'categories.*',
        'units.*',
        'branches.*',
        'accounts.*',
        'jobs.*',
        'system.view',
        'procurement.approve',
        'requisitions.approve'
      ]), null],
      ['ພະນັກງານບັນຊີສາງ', JSON.stringify([
        'dashboard.view', 
        'dashboard.valuation',
        'procurement.view', 
        'procurement.create', 
        'procurement.edit', 
        'procurement.delete',
        'receipts.view',
        'receipts.create',
        'receipts.edit',
        'inventory.view',
        'inventory.transactions',
        'materials.view',
        'suppliers.view',
        'customers.view',
        'warehouses.view',
        'locations.view',
        'categories.view',
        'units.view',
        'branches.view',
        'accounts.view',
        'accounts.create',
        'accounts.edit',
        'reports.stock',
        'reports.valuation',
        'reports.procurement',
        'reports.accounting',
        'system.view'
      ]), null],
      ['ພະນັກງານສາງ', JSON.stringify([
        'dashboard.view',
        'requisitions.view',
        'requisitions.create',
        'requisitions.edit',
        'requisitions.delete',
        'issues.view',
        'issues.create',
        'issues.edit',
        'inventory.view',
        'inventory.transactions',
        'adjustments.view',
        'adjustments.create',
        'cycle_counts.view',
        'cycle_counts.create',
        'cycle_counts.edit',
        'cycle_counts.finalize',
        'materials.view',
        'warehouses.view',
        'locations.view',
        'categories.view',
        'units.view',
        'branches.view',
        'reports.stock',
        'reports.issuance'
      ]), null],
    ];

    await connection.query(
      'INSERT INTO roles (name, permissions, deleted_at) VALUES ?',
      [roles]
    );

    console.log(`✅ [roles] Seeded ${roles.length} records`);
  } finally {
    await connection.end();
  }
}
