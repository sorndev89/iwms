import { getConnection, truncateTable } from './db-utils';

export async function seedWarehouses() {
  console.log('🌱 [warehouses] Seeding warehouses...');
  const connection = await getConnection();

  try {
    await truncateTable(connection, 'warehouses');

    const warehouses = [
      ['ສາງກາງ (Main Warehouse)', 'WH-MAIN', 'ນະຄອນຫຼວງວຽງຈັນ', 1, null],
      ['ສາງຂົວໄຊ (Extension)', 'WH-XTN', 'ເມືອງ ໄຊທານີ', 1, null],
    ];

    await connection.query(
      'INSERT INTO warehouses (name, code, location, is_active, deleted_at) VALUES ?',
      [warehouses]
    );

    console.log(`✅ [warehouses] Seeded ${warehouses.length} records`);
  } finally {
    await connection.end();
  }
}
