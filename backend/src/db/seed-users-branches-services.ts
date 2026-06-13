import bcrypt from 'bcryptjs';
import { getConnection } from './seeders/db-utils';

type Connection = Awaited<ReturnType<typeof getConnection>>;

type RoleSeed = {
  name: string;
  permissions: string[];
};

type BranchSeed = {
  code: string;
  name: string;
  address: string;
  phone: string;
};

type ServiceUnitSeed = {
  code: string;
  name: string;
  location: string;
};

type UserSeed = {
  firstName: string;
  lastName: string;
  username: string;
  gender: string;
  email: string;
  phoneNumber: string;
  roleName: string;
  serviceUnitCode: string;
};

const roles: RoleSeed[] = [
  {
    name: 'Super Admin',
    permissions: ['*'],
  },
  {
    name: 'Warehouse Manager',
    permissions: [
      'dashboard.*',
      'inventory.*',
      'procurement.*',
      'reports.*',
      'materials.*',
      'warehouses.*',
      'locations.*',
      'branches.*',
      'users.*',
      'roles.*',
      'system.*',
    ],
  },
  {
    name: 'ພະນັກງານບັນຊີສາງ',
    permissions: [
      'dashboard.view',
      'inventory.view',
      'inventory.transactions',
      'warehouses.view',
      'locations.view',
      'branches.view',
      'reports.inventory',
      'reports.accounting',
      'system.view',
    ],
  },
  {
    name: 'ພະນັກງານສາງ',
    permissions: [
      'dashboard.view',
      'inventory.view',
      'inventory.transactions',
      'warehouses.view',
      'locations.view',
      'branches.view',
      'requisitions.view',
      'requisitions.create',
      'issues.view',
      'issues.create',
      'reports.inventory',
    ],
  },
];

const branches: BranchSeed[] = [
  {
    code: 'ODX-HQ',
    name: 'ສາຂາສຳນັກງານໃຫຍ່ ອຸດົມໄຊ',
    address: 'ລັດວິສາຫະກິດ ນ້ຳປະປາ ແຂວງອຸດົມໄຊ',
    phone: '081212345',
  },
  {
    code: 'ODX-MX',
    name: 'ສາຂາເມືອງໄຊ',
    address: 'ເມືອງໄຊ, ແຂວງອຸດົມໄຊ',
    phone: '081212346',
  },
  {
    code: 'ODX-LA',
    name: 'ສາຂາເມືອງຫຼາ',
    address: 'ເມືອງຫຼາ, ແຂວງອຸດົມໄຊ',
    phone: '081212347',
  },
  {
    code: 'ODX-NG',
    name: 'ສາຂາເມືອງງາ',
    address: 'ເມືອງງາ, ແຂວງອຸດົມໄຊ',
    phone: '081212348',
  },
];

const serviceUnits: ServiceUnitSeed[] = [
  {
    code: 'SV-HQ',
    name: 'ໜ່ວຍບໍລິການສຳນັກງານໃຫຍ່',
    location: 'ສຳນັກງານໃຫຍ່ ອຸດົມໄຊ',
  },
  {
    code: 'SV-MX',
    name: 'ໜ່ວຍບໍລິການເມືອງໄຊ',
    location: 'ເມືອງໄຊ, ແຂວງອຸດົມໄຊ',
  },
  {
    code: 'SV-LA',
    name: 'ໜ່ວຍບໍລິການເມືອງຫຼາ',
    location: 'ເມືອງຫຼາ, ແຂວງອຸດົມໄຊ',
  },
  {
    code: 'SV-NG',
    name: 'ໜ່ວຍບໍລິການເມືອງງາ',
    location: 'ເມືອງງາ, ແຂວງອຸດົມໄຊ',
  },
];

const users: UserSeed[] = [
  {
    firstName: 'Admin',
    lastName: 'WMS',
    username: 'admin',
    gender: 'Male',
    email: 'admin@nampapa-odx.local',
    phoneNumber: '02028729723',
    roleName: 'Super Admin',
    serviceUnitCode: 'SV-HQ',
  },
  {
    firstName: 'ຜູ້ຈັດການ',
    lastName: 'ສາງ',
    username: 'warehouse_manager',
    gender: 'Male',
    email: 'warehouse.manager@nampapa-odx.local',
    phoneNumber: '02028729724',
    roleName: 'Warehouse Manager',
    serviceUnitCode: 'SV-HQ',
  },
  {
    firstName: 'ພະນັກງານ',
    lastName: 'ບັນຊີສາງ',
    username: 'accountant',
    gender: 'Female',
    email: 'accountant@nampapa-odx.local',
    phoneNumber: '02028729725',
    roleName: 'ພະນັກງານບັນຊີສາງ',
    serviceUnitCode: 'SV-HQ',
  },
  {
    firstName: 'ພະນັກງານ',
    lastName: 'ໜ່ວຍບໍລິການ',
    username: 'service_user',
    gender: 'Male',
    email: 'service.user@nampapa-odx.local',
    phoneNumber: '02028729726',
    roleName: 'ພະນັກງານສາງ',
    serviceUnitCode: 'SV-MX',
  },
];

async function assertRequiredTablesExist(connection: Connection) {
  const requiredTables = ['roles', 'branches', 'warehouses', 'locations', 'users'];
  const [rows] = await connection.query(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = DATABASE()
       AND table_name IN (?)`,
    [requiredTables]
  );
  const existingTables = new Set((rows as any[]).map((row) => row.TABLE_NAME || row.table_name));
  const missingTables = requiredTables.filter((tableName) => !existingTables.has(tableName));

  if (missingTables.length > 0) {
    throw new Error(
      `Missing required database tables: ${missingTables.join(', ')}. Run "npm run db:push" or "npm run db:migrate" before running this seeder.`
    );
  }
}

async function upsertRoles(connection: Connection) {
  for (const role of roles) {
    await connection.query(
      `INSERT INTO roles (name, permissions, deleted_at)
       VALUES (?, ?, NULL)
       ON DUPLICATE KEY UPDATE permissions = VALUES(permissions), deleted_at = NULL`,
      [role.name, JSON.stringify(role.permissions)]
    );
  }
}

async function upsertBranch(connection: Connection, branch: BranchSeed) {
  const [rows] = await connection.query('SELECT id FROM branches WHERE code = ? LIMIT 1', [branch.code]);
  const existing = (rows as any[])[0];

  if (existing) {
    await connection.query(
      `UPDATE branches
       SET name = ?, address = ?, phone = ?, is_active = 1, deleted_at = NULL
       WHERE id = ?`,
      [branch.name, branch.address, branch.phone, existing.id]
    );
    return existing.id as number;
  }

  const [result] = await connection.query(
    'INSERT INTO branches (name, code, address, phone, is_active, deleted_at) VALUES (?, ?, ?, ?, 1, NULL)',
    [branch.name, branch.code, branch.address, branch.phone]
  );
  return (result as any).insertId as number;
}

async function upsertServiceUnit(connection: Connection, serviceUnit: ServiceUnitSeed) {
  const [rows] = await connection.query('SELECT id FROM warehouses WHERE code = ? LIMIT 1', [serviceUnit.code]);
  const existing = (rows as any[])[0];

  if (existing) {
    await connection.query(
      `UPDATE warehouses
       SET name = ?, location = ?, is_active = 1, deleted_at = NULL
       WHERE id = ?`,
      [serviceUnit.name, serviceUnit.location, existing.id]
    );
    return existing.id as number;
  }

  const [result] = await connection.query(
    'INSERT INTO warehouses (name, code, location, is_active, deleted_at) VALUES (?, ?, ?, 1, NULL)',
    [serviceUnit.name, serviceUnit.code, serviceUnit.location]
  );
  return (result as any).insertId as number;
}

async function upsertPrimaryLocation(connection: Connection, warehouseId: number, warehouseCode: string) {
  const code = `${warehouseCode}-MAIN`;
  const [rows] = await connection.query('SELECT id FROM locations WHERE warehouse_id = ? AND code = ? LIMIT 1', [
    warehouseId,
    code,
  ]);
  const existing = (rows as any[])[0];

  if (existing) {
    await connection.query(
      `UPDATE locations
       SET name = ?, deleted_at = NULL
       WHERE id = ?`,
      ['ບ່ອນເກັບຫຼັກ', existing.id]
    );
    return;
  }

  await connection.query('INSERT INTO locations (warehouse_id, name, code, deleted_at) VALUES (?, ?, ?, NULL)', [
    warehouseId,
    'ບ່ອນເກັບຫຼັກ',
    code,
  ]);
}

async function getRoleMap(connection: Connection) {
  const [rows] = await connection.query('SELECT id, name FROM roles WHERE name IN (?)', [roles.map((role) => role.name)]);
  return new Map((rows as any[]).map((role) => [role.name, role.id as number]));
}

async function getServiceUnitMap(connection: Connection) {
  const [rows] = await connection.query('SELECT id, code FROM warehouses WHERE code IN (?)', [
    serviceUnits.map((serviceUnit) => serviceUnit.code),
  ]);
  return new Map((rows as any[]).map((serviceUnit) => [serviceUnit.code, serviceUnit.id as number]));
}

async function upsertUser(connection: Connection, user: UserSeed, password: string, roleId: number, warehouseId: number) {
  const [rows] = await connection.query('SELECT id FROM users WHERE username = ? LIMIT 1', [user.username]);
  const existing = (rows as any[])[0];

  if (existing) {
    await connection.query(
      `UPDATE users
       SET first_name = ?, last_name = ?, gender = ?, email = ?, phone_number = ?,
           password = ?, role_id = ?, warehouse_id = ?, status = 'active', deleted_at = NULL
       WHERE id = ?`,
      [
        user.firstName,
        user.lastName,
        user.gender,
        user.email,
        user.phoneNumber,
        password,
        roleId,
        warehouseId,
        existing.id,
      ]
    );
    return;
  }

  await connection.query(
    `INSERT INTO users
      (first_name, last_name, username, gender, email, phone_number, password, role_id, warehouse_id, status, deleted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', NULL)`,
    [user.firstName, user.lastName, user.username, user.gender, user.email, user.phoneNumber, password, roleId, warehouseId]
  );
}

export async function seedUsersBranchesServices() {
  console.log('Starting users, branches, and service units seeding...');
  const connection = await getConnection();

  try {
    await assertRequiredTablesExist(connection);
    await upsertRoles(connection);

    for (const branch of branches) {
      await upsertBranch(connection, branch);
    }

    for (const serviceUnit of serviceUnits) {
      const warehouseId = await upsertServiceUnit(connection, serviceUnit);
      await upsertPrimaryLocation(connection, warehouseId, serviceUnit.code);
    }

    const roleMap = await getRoleMap(connection);
    const serviceUnitMap = await getServiceUnitMap(connection);
    const hashedPassword = await bcrypt.hash(process.env.SEED_DEFAULT_PASSWORD || 'password', 10);

    for (const user of users) {
      const roleId = roleMap.get(user.roleName);
      const warehouseId = serviceUnitMap.get(user.serviceUnitCode);

      if (!roleId) throw new Error(`Missing seeded role: ${user.roleName}`);
      if (!warehouseId) throw new Error(`Missing seeded service unit: ${user.serviceUnitCode}`);

      await upsertUser(connection, user, hashedPassword, roleId, warehouseId);
    }

    console.log(`Seeded/updated ${roles.length} roles`);
    console.log(`Seeded/updated ${branches.length} branches`);
    console.log(`Seeded/updated ${serviceUnits.length} service units`);
    console.log(`Seeded/updated ${users.length} users`);
    console.log('Completed users, branches, and service units seeding.');
  } finally {
    await connection.end();
  }
}

seedUsersBranchesServices().catch((error) => {
  console.error('Users, branches, and service units seeding failed:', error);
  process.exit(1);
});
