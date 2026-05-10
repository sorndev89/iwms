import { getConnection, truncateTable } from './db-utils';
import bcrypt from 'bcryptjs';

export async function seedUsers() {
  console.log('🌱 [users] Seeding admin user...');
  const connection = await getConnection();

  try {
    await truncateTable(connection, 'users');

    const [roleRows] = await connection.query('SELECT id FROM roles WHERE name = ?', ['Super Admin']);
    const roleId = (roleRows as any[])[0]?.id;

    const [roleAccRows] = await connection.query('SELECT id FROM roles WHERE name = ?', ['ພະນັກງານບັນຊີສາງ']);
    const roleAccId = (roleAccRows as any[])[0]?.id;

    const [roleStaffRows] = await connection.query('SELECT id FROM roles WHERE name = ?', ['ພະນັກງານສາງ']);
    const roleStaffId = (roleStaffRows as any[])[0]?.id;

    const [whMainRows] = await connection.query('SELECT id FROM warehouses WHERE code = ?', ['WH-MAIN']);
    const whMainId = (whMainRows as any[])[0]?.id;

    const [whXtnRows] = await connection.query('SELECT id FROM warehouses WHERE code = ?', ['WH-XTN']);
    const whXtnId = (whXtnRows as any[])[0]?.id;

    const hashedPassword = await bcrypt.hash('password', 10);

    const users = [
      ['Admin', 'WMS', 'admin', 'Male', 'admin@nampapa.com', '02055555555', hashedPassword, roleId, whMainId, 'active', null],
      ['ພະນັກງານ', 'ບັນຊີສາງ', 'accountant', 'Female', 'acc@nampapa.com', '02011111111', hashedPassword, roleAccId, whMainId, 'active', null],
      ['ພະນັກງານ', 'ສາງກາງ', 'storekeeper', 'Male', 'staff@nampapa.com', '02022222222', hashedPassword, roleStaffId, whMainId, 'active', null],
      ['ພະນັກງານ', 'ສາງຍ່ອຍ', 'staff_xtn', 'Male', 'staff_xtn@nampapa.com', '02033333333', hashedPassword, roleStaffId, whXtnId, 'active', null],
    ];

    await connection.query(
      'INSERT INTO users (first_name, last_name, username, gender, email, phone_number, password, role_id, warehouse_id, status, deleted_at) VALUES ?',
      [users]
    );

    console.log(`✅ [users] Seeded ${users.length} records`);
  } finally {
    await connection.end();
  }
}
