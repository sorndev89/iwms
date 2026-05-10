import { getConnection, truncateTable } from './db-utils';

export async function seedLocations() {
  console.log('🌱 [locations] Seeding locations...');
  const connection = await getConnection();

  try {
    await truncateTable(connection, 'locations');

    const [warehouseRows] = await connection.query('SELECT id, code FROM warehouses');
    const whMap = Object.fromEntries((warehouseRows as any[]).map((w: any) => [w.code, w.id]));

    const locations: Array<[number, string, string, null]> = [];
    for (const code of ['WH-MAIN', 'WH-XTN', 'WH-CTB', 'WH-EMG']) {
      const whId = whMap[code];
      if (!whId) continue;

      locations.push([whId, 'ໂຊນ A: ທໍ່ ແລະ ອຸປະກອນໃຫຍ່', `${code}-A`, null]);
      locations.push([whId, 'ໂຊນ B: ຂໍ້ຕໍ່ ແລະ ອຸປະກອນເສີມ', `${code}-B`, null]);
      locations.push([whId, 'ໂຊນ C: ມິເຕີ ແລະ ວາວ', `${code}-C`, null]);
      locations.push([whId, 'ຊັ້ນວາງ R1: ອຸປະກອນໄຟຟ້າ-ປະປາ', `${code}-R1`, null]);
    }

    if (locations.length > 0) {
      await connection.query('INSERT INTO locations (warehouse_id, name, code, deleted_at) VALUES ?', [locations]);
    }

    console.log(`✅ [locations] Seeded ${locations.length} records`);
  } finally {
    await connection.end();
  }
}
