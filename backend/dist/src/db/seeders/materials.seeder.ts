import { getConnection, truncateTable } from './db-utils';

export async function seedMaterials() {
  console.log('🌱 [materials] Seeding materials...');
  const connection = await getConnection();

  try {
    await truncateTable(connection, 'materials');

    const [unitRows] = await connection.query('SELECT id, name FROM units');
    const [catRows] = await connection.query('SELECT id, name FROM categories');

    const uMap = Object.fromEntries((unitRows as any[]).map((u: any) => [u.name, u.id]));
    const cMap = Object.fromEntries((catRows as any[]).map((c: any) => [c.name, c.id]));

    const materials = [
      ['ທໍ່ PVC 20mm (8.5) 4m', 'PVC Pipe 20mm Class 8.5', 'PVC-020-01', cMap['ທໍ່ ແລະ ອຸປະກອນທໍ່ PVC'], uMap['ເສັ້ນ'], 25000, null],
      ['ທໍ່ PVC 25mm (8.5) 4m', 'PVC Pipe 25mm Class 8.5', 'PVC-025-01', cMap['ທໍ່ ແລະ ອຸປະກອນທໍ່ PVC'], uMap['ເສັ້ນ'], 35000, null],
      ['ທໍ່ PVC 32mm (8.5) 4m', 'PVC Pipe 32mm Class 8.5', 'PVC-032-01', cMap['ທໍ່ ແລະ ອຸປະກອນທໍ່ PVC'], uMap['ເສັ້ນ'], 45000, null],
      ['ທໍ່ PVC 50mm (8.5) 4m', 'PVC Pipe 50mm Class 8.5', 'PVC-050-01', cMap['ທໍ່ ແລະ ອຸປະກອນທໍ່ PVC'], uMap['ເສັ້ນ'], 75000, null],
      ['ວາວປະຕູນ້ຳ 50mm (Brass)', 'Gate Valve 50mm Brass', 'VAL-050-01', cMap['ວາວ ແລະ ສິ້ນສ່ວນວາວ'], uMap['ໂຕ'], 285000, null],
      ['ກົງເຕີນ້ຳ 1/2" (Standard)', 'Water Meter 1/2" Standard', 'MET-050-02', cMap['ກົງເຕີ ແລະ ອຸປະກອນຕິດຕັ້ງ'], uMap['ໂຕ'], 185000, null],
      ['ກາວທາທໍ່ PVC 500g', 'PVC Solvent Cement 500g', 'CONS-001', cMap['ວັດສະດຸສິ້ນເປືອງທົ່ວໄປ'], uMap['ກ່ອງ'], 55000, null],
    ];

    await connection.query(
      'INSERT INTO materials (name_la, name_en, barcode, category_id, unit_id, avg_cost, deleted_at) VALUES ?',
      [materials]
    );

    console.log(`✅ [materials] Seeded ${materials.length} records`);
  } finally {
    await connection.end();
  }
}
