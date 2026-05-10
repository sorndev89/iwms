import { getConnection, truncateTable } from './db-utils';

export async function seedUnits() {
  console.log('🌱 [units] Seeding units...');
  const connection = await getConnection();

  try {
    await truncateTable(connection, 'units');

    const units = [
      ['ແມັດ', 'm', null],
      ['ເສັ້ນ', 'pcs', null],
      ['ໂຕ', 'unit', null],
      ['ຊຸດ', 'set', null],
      ['ກ່ອງ', 'box', null],
      ['ຖັງ', 'drum', null],
      ['ກິໂລ', 'kg', null],
      ['ລິດ', 'L', null],
    ];

    await connection.query(
      'INSERT INTO units (name, abbreviation, deleted_at) VALUES ?',
      [units]
    );

    console.log(`✅ [units] Seeded ${units.length} records`);
  } finally {
    await connection.end();
  }
}
