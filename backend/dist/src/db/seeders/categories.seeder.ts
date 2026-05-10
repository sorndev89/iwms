import { getConnection, truncateTable } from './db-utils';

export async function seedCategories() {
  console.log('🌱 [categories] Seeding categories...');
  const connection = await getConnection();

  try {
    await truncateTable(connection, 'categories');

    const [accRows] = await connection.query('SELECT id, code FROM accounts');
    const accMap = Object.fromEntries((accRows as any[]).map(a => [a.code, a.id]));

    const categories = [
      ['ທໍ່ ແລະ ອຸປະກອນທໍ່ PVC', accMap['1311']],
      ['ທໍ່ ແລະ ອຸປະກອນທໍ່ HDPE', accMap['1311']],
      ['ທໍ່ ແລະ ອຸປະກອນທໍ່ ກາວານີ', accMap['1311']],
      ['ວາວ ແລະ ສິ້ນສ່ວນວາວ', accMap['1311']],
      ['ກົງເຕີ ແລະ ອຸປະກອນຕິດຕັ້ງ', accMap['1311']],
      ['ອຸປະກອນສ້ອມແປງ (Repair)', accMap['1311']],
      ['ສານເຄມີປຸງແຕ່ງນ້ຳ', accMap['1311.1']],
      ['ວັດສະດຸສິ້ນເປືອງທົ່ວໄປ', accMap['1311']],
    ];

    await connection.query(
      'INSERT INTO categories (name, account_id) VALUES ?',
      [categories]
    );

    console.log(`✅ [categories] Seeded ${categories.length} records`);
  } finally {
    await connection.end();
  }
}
