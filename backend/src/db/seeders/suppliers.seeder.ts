import { getConnection, truncateTable } from './db-utils';

export async function seedSuppliers() {
  console.log('🌱 [suppliers] Seeding suppliers...');
  const connection = await getConnection();

  try {
    await truncateTable(connection, 'suppliers');

    const suppliers = [
      ['ບໍລິສັດ ຄຸນະພາບທໍ່ລາວ ຈຳກັດ', 'ທ່ານ ສົມໃຈ', '020 55551111', 'sales@laopipe.com', 'ເຂດອຸດສາຫະກຳ ວຽງຈັນ', 0, null],
      ['ບໍລິສັດ ນຳເຂົ້າອຸປະກອນປະປາ ສາກົນ', 'Ms. Keo', '020 22223333', 'keo@inter-water.com', 'ບ້ານ ໂພນສີນວນ, ວຽງຈັນ', 0, null],
      ['ໂຮງງານຜະລິດຂໍ້ຕໍ່ ແລະ ວາວ ມາດຕະຖານ', 'ທ່ານ ບຸນມີ', '020 99998888', 'bounmy@standard-valve.la', 'ເມືອງ ໄຊທານີ', 0, null],
      ['ພັດສະດຸພາຍໃນ ນ້ຳປະປາ (ສູນກາງ)', 'ພະແນກຈັດຊື້', '021 444555', 'procurement@nampapa.la', 'ນະຄອນຫຼວງວຽງຈັນ', 1, null],
      ['ບໍລິສັດ HDPE ອຸດົມໄຊ ຈຳກັດ', 'ທ່ານ ຄຳພອນ', '020 44445555', 'sales@hdpe-odx.la', 'ເມືອງໄຊ, ອຸດົມໄຊ', 0, null],
      ['ຮ້ານ ອຸປະກອນປະປາ ນາເລົ່າ', 'ນາງ ພອນສະຫວັນ', '020 12121212', 'nalao-shop@example.com', 'ບ້ານນາເລົ່າ, ເມືອງໄຊ', 0, null],
      ['ບໍລິສັດ ເຄມີນ້ຳສະອາດ ລາວ', 'Ms. Lina', '020 56565656', 'chemical@cleanwater.la', 'ນະຄອນຫຼວງວຽງຈັນ', 0, null],
      ['ສາງພາຍໃນ ສາຂາເມືອງຫຼາ', 'ຫົວໜ້າສາຂາ', '081 212347', 'la-branch@nampapa-odx.la', 'ເມືອງຫຼາ, ອຸດົມໄຊ', 1, null],
    ];

    await connection.query(
      'INSERT INTO suppliers (name, contact_person, phone, email, address, is_internal, deleted_at) VALUES ?',
      [suppliers]
    );

    console.log(`✅ [suppliers] Seeded ${suppliers.length} records`);
  } finally {
    await connection.end();
  }
}
