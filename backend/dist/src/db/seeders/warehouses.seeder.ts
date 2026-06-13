import { getConnection, truncateTable } from './db-utils';

export async function seedWarehouses() {
  console.log('🌱 [warehouses] Seeding warehouses...');
  const connection = await getConnection();

  try {
    await truncateTable(connection, 'warehouses');

    const warehouses = [
      ['ສາງກາງ ສຳນັກງານໃຫຍ່', 'WH-MAIN', 'ເມືອງໄຊ, ແຂວງອຸດົມໄຊ', 1, null],
      ['ສາງຍ່ອຍ ໜ່ວຍບໍລິການເມືອງໄຊ', 'WH-XTN', 'ເມືອງໄຊ, ແຂວງອຸດົມໄຊ', 1, null],
      ['ສາງຍ່ອຍ ໜ່ວຍບໍລິການເມືອງຫຼາ', 'WH-CTB', 'ເມືອງຫຼາ, ແຂວງອຸດົມໄຊ', 1, null],
      ['ສາງຍ່ອຍ ໜ່ວຍບໍລິການເມືອງງາ', 'WH-EMG', 'ເມືອງງາ, ແຂວງອຸດົມໄຊ', 1, null],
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
