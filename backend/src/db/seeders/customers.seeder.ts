import { getConnection, truncateTable } from './db-utils';

export async function seedCustomers() {
  console.log('🌱 [customers] Seeding customers...');
  const connection = await getConnection();

  try {
    await truncateTable(connection, 'customers');

    const customers = [
      ['ລັດວິສາຫະກິດນ້ຳປະປາ ສາຂາ ເມືອງໄຊເຊດຖາ', 'ຫົວໜ້າສາຂາ', '021 111222', 'cust1@example.com', 'ເມືອງ ໄຊເຊດຖາ', 'TX-XST-001'],
      ['ລັດວິສາຫະກິດນ້ຳປະປາ ສາຂາ ເມືອງສີໂຄດຕະບອງ', 'ຝ່າຍເຕັກນິກ', '021 333444', 'cust2@example.com', 'ເມືອງ ສີໂຄດຕະບອງ', 'TX-SKB-002'],
      ['ໂຄງການຂະຫຍາຍຕາໜ່າງນ້ຳປະປາ ບ້ານຫ້ວຍຫົງ', 'ວິສະວະກອນຄຸມງານ', '020 77778888', 'hh@proj.la', 'ບ້ານ ຫ້ວຍຫົງ', 'TX-PROJ-HH'],
      ['ໂຄງການປັບປຸງທໍ່ ບ້ານນາເລົ່າ', 'ທ່ານ ໄຊສົມພອນ', '020 55556666', 'nalao-project@example.com', 'ບ້ານນາເລົ່າ, ເມືອງໄຊ', 'TX-PROJ-NL'],
      ['ສຳນັກງານໂຍທາທິການ ແຂວງອຸດົມໄຊ', 'ພະແນກໂຄງການ', '081 222333', 'ptw@odx.gov.la', 'ເມືອງໄຊ, ອຸດົມໄຊ', 'TX-GOV-PTW'],
      ['ໂຄງການນ້ຳສະອາດ ເມືອງຫຼາ', 'ຫົວໜ້າໂຄງການ', '020 10101010', 'la-water@example.com', 'ເມືອງຫຼາ, ອຸດົມໄຊ', 'TX-PROJ-LA'],
      ['ໂຄງການຕິດຕັ້ງກົງເຕີ ເມືອງງາ', 'ຝ່າຍຕິດຕັ້ງ', '020 90909090', 'nga-meter@example.com', 'ເມືອງງາ, ອຸດົມໄຊ', 'TX-PROJ-NG'],
    ];

    await connection.query(
      'INSERT INTO customers (name, contact_person, phone, email, address, tax_id) VALUES ?',
      [customers]
    );

    console.log(`✅ [customers] Seeded ${customers.length} records`);
  } finally {
    await connection.end();
  }
}
