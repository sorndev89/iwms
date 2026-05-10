import { getConnection, truncateTable } from './db-utils';

export async function seedAccounts() {
  console.log('🌱 [accounts] Seeding account chart...');
  const connection = await getConnection();

  try {
    await truncateTable(connection, 'accounts');

    // Level 1 Accounts
    const level1 = [
      ['1311', 'ບັນຊີແມ່ ວັດຖຸດິບ ເຄື່ອງໃນສາງ', null, null, 1, 'asset'],
      ['1312', 'ລາຍຮັບອຸປະກອນ', null, null, 1, 'asset'],
      ['602', 'ລາຍຈ່າຍ', null, null, 1, 'expense'],
      ['401', 'ຜູ້ສະໜອງພາຍໃນ', 'Internal Supplier', null, 1, 'liability'],
      ['2317', 'ພວມດຳເນີນການ', null, null, 1, 'liability'],
      ['2417', 'ວາງທໍ່ແຈກ', null, null, 1, 'asset'],
      ['24183', 'ປ່ຽນຖ່າຍ', null, null, 1, 'liability'],
      ['602.1', 'ລາຍຈ່າຍໃຫ້ໂຮງງານ', null, null, 1, 'expense'],
      ['6012', 'ລາຍຈ່າຍຄຼໍລີນ', null, null, 1, 'expense'],
      ['6013', 'ລາຍຈ່າຍໂປຼລິເມີ້', null, null, 1, 'expense'],
      ['6014', 'ລາຍຈ່າຍສານແພັກ', null, null, 1, 'expense'],
      ['6016', 'ລາຍຈ່າຍຢາກວດເຄມີໃນນ້ຳ', null, null, 1, 'expense'],
    ];

    await connection.query(
      'INSERT INTO accounts (code, name_la, name_en, parent_id, level, type) VALUES ?',
      [level1]
    );

    const [rows] = await connection.query('SELECT id, code FROM accounts');
    const accMap = Object.fromEntries((rows as any[]).map(r => [r.code, r.id]));

    // Level 2 Accounts
    const level2 = [
      ['1311.1', 'ສານສົມ', 'Water Supply Revenue', accMap['1311'], 2, 'asset'],
      ['1311.2', 'ກຼໍລິນ', null, accMap['1311'], 2, 'asset'],
      ['1311.3', 'ໂປຣິເມີ', null, accMap['1311'], 2, 'asset'],
      ['1311.4', 'ສານແພັກ', null, accMap['1311'], 2, 'asset'],
      ['1311.6', 'ນ້ຳຢາກວດສານເຄມີໃນນ້ຳ', null, accMap['1311'], 2, 'asset'],
      ['501.1', 'ຜູ້ສະໜອງຈາກສາຂາເມືອງຮຸນ', 'Construction Materials', null, 2, 'asset'],
      ['501.2', 'ຜູ້ສະໜອງຈາກສາຂາເມືອງນາໝໍ້', 'Electrical Equipment', null, 2, 'asset'],
      ['501.3', 'ຜູ້ສະໜອງຈາກສາຂາເມືອງແບງ', 'Water Supply Equipment', null, 2, 'asset'],
      ['501.4', 'ຜູ້ສະໜອງຈາກສາຂາເມືອງງາ', 'Fuel', null, 2, 'asset'],
      ['501.5', 'ຜູ້ສະໜອງຈາກສາຂາເມືອງປາກແບງ', 'Spare Parts', null, 2, 'asset'],
      ['501.6', 'ຜູ້ສະໜອງຈາກສາຂາເມືອງຫຼາ', 'Other Materials', null, 2, 'asset'],
    ];

    await connection.query(
      'INSERT INTO accounts (code, name_la, name_en, parent_id, level, type) VALUES ?',
      [level2]
    );

    // Level 3 Accounts
    const level3 = [
      ['602.2.1', 'ລາຍຈ່າຍສ້ອມແປງພາຍນອກ', null, null, 3, 'expense'],
      ['602.2.2', 'ລາຍຈ່າຍສ້ອມແປງພາຍໃນ', null, null, 3, 'expense'],
      ['602.5', 'ລາຍຈ່າຍຕິດຕັ້ງ', null, null, 3, 'expense'],
    ];

    await connection.query(
      'INSERT INTO accounts (code, name_la, name_en, parent_id, level, type) VALUES ?',
      [level3]
    );

    console.log(`✅ [accounts] Seeded ${level1.length + level2.length + level3.length} records`);
  } finally {
    await connection.end();
  }
}
