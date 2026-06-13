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
      ['ທໍ່ HDPE 32mm PN10', 'HDPE Pipe 32mm PN10', 'HDPE-032-01', cMap['ທໍ່ ແລະ ອຸປະກອນທໍ່ HDPE'], uMap['ແມັດ'], 18000, null],
      ['ທໍ່ HDPE 63mm PN10', 'HDPE Pipe 63mm PN10', 'HDPE-063-01', cMap['ທໍ່ ແລະ ອຸປະກອນທໍ່ HDPE'], uMap['ແມັດ'], 42000, null],
      ['ຂໍ້ຕໍ່ HDPE 63mm', 'HDPE Coupling 63mm', 'HDPE-CPL-063', cMap['ທໍ່ ແລະ ອຸປະກອນທໍ່ HDPE'], uMap['ໂຕ'], 65000, null],
      ['ທໍ່ GI 50mm', 'Galvanized Iron Pipe 50mm', 'GI-050-01', cMap['ທໍ່ ແລະ ອຸປະກອນທໍ່ ກາວານີ'], uMap['ເສັ້ນ'], 220000, null],
      ['ຂໍ້ງໍ GI 50mm', 'GI Elbow 50mm', 'GI-ELB-050', cMap['ທໍ່ ແລະ ອຸປະກອນທໍ່ ກາວານີ'], uMap['ໂຕ'], 45000, null],
      ['ວາວປະຕູນ້ຳ 25mm', 'Gate Valve 25mm', 'VAL-025-01', cMap['ວາວ ແລະ ສິ້ນສ່ວນວາວ'], uMap['ໂຕ'], 95000, null],
      ['ວາວກັນກັບ 50mm', 'Check Valve 50mm', 'VAL-CHECK-050', cMap['ວາວ ແລະ ສິ້ນສ່ວນວາວ'], uMap['ໂຕ'], 325000, null],
      ['ກົງເຕີນ້ຳ 3/4"', 'Water Meter 3/4"', 'MET-075-01', cMap['ກົງເຕີ ແລະ ອຸປະກອນຕິດຕັ້ງ'], uMap['ໂຕ'], 245000, null],
      ['ຊຸດຕິດຕັ້ງກົງເຕີ', 'Meter Installation Kit', 'MET-KIT-001', cMap['ກົງເຕີ ແລະ ອຸປະກອນຕິດຕັ້ງ'], uMap['ຊຸດ'], 75000, null],
      ['ຊຸດ Clamp ສ້ອມທໍ່ 50mm', 'Repair Clamp 50mm', 'REP-CLAMP-050', cMap['ອຸປະກອນສ້ອມແປງ (Repair)'], uMap['ຊຸດ'], 185000, null],
      ['ຢາງກັນຊຶມທໍ່', 'Pipe Seal Rubber', 'REP-RUB-001', cMap['ອຸປະກອນສ້ອມແປງ (Repair)'], uMap['ກ່ອງ'], 42000, null],
      ['ຄຼໍລີນ 45kg', 'Chlorine 45kg', 'CHEM-CL-045', cMap['ສານເຄມີປຸງແຕ່ງນ້ຳ'], uMap['ຖັງ'], 980000, null],
      ['ໂປລິເມີ 25kg', 'Polymer 25kg', 'CHEM-POLY-025', cMap['ສານເຄມີປຸງແຕ່ງນ້ຳ'], uMap['ກິໂລ'], 165000, null],
      ['ຊຸດກວດຄຸນນະພາບນ້ຳ', 'Water Quality Test Kit', 'CHEM-TEST-001', cMap['ສານເຄມີປຸງແຕ່ງນ້ຳ'], uMap['ຊຸດ'], 1250000, null],
      ['ເທບພັນກຽວທໍ່', 'Thread Seal Tape', 'CONS-TAPE-001', cMap['ວັດສະດຸສິ້ນເປືອງທົ່ວໄປ'], uMap['ກ່ອງ'], 18000, null],
      ['ຖົງມືຊ່າງ', 'Work Gloves', 'CONS-GLOVE-001', cMap['ວັດສະດຸສິ້ນເປືອງທົ່ວໄປ'], uMap['ຄູ່'] || uMap['ຊຸດ'], 25000, null],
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
