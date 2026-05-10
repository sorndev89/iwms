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
