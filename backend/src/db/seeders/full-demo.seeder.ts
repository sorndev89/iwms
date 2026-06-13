import { getConnection, truncateTable } from './db-utils';

type Connection = Awaited<ReturnType<typeof getConnection>>;

type MaterialRow = {
  id: number;
  barcode: string;
  unit_id: number;
  avg_cost: string;
};

type StockSeed = {
  key: string;
  barcode: string;
  warehouseCode: string;
  locationCode: string;
  quantity: number;
  unitCost: number;
  lotNumber?: string | null;
  expiryDate?: string | null;
};

function formatYmd(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

const workflowTables = [
  'cycle_count_attachments',
  'cycle_count_items',
  'cycle_counts',
  'job_attachments',
  'project_jobs',
  'stock_transfer_items',
  'stock_transfers',
  'sales_order_items',
  'sales_orders',
  'goods_issue_note_items',
  'goods_issue_notes',
  'mr_items',
  'material_requisitions',
  'goods_receipt_note_items',
  'goods_receipt_notes',
  'purchase_order_items',
  'purchase_orders',
  'adjustment_items',
  'inventory_adjustments',
  'inventory_transactions',
  'inventory_stock',
  'journal_entry_lines',
  'journal_entries',
  'accounting_settings',
  'audit_logs',
  'notifications',
  'job_attachments',
  'branches',
  'companies',
  'settings',
];

async function insertOne(connection: Connection, sql: string, values: any[]) {
  const [result] = await connection.query(sql, values);
  return (result as any).insertId as number;
}

async function mapBy(connection: Connection, table: string, keyColumn: string) {
  const [rows] = await connection.query(`SELECT id, ${keyColumn} FROM ${table}`);
  return Object.fromEntries((rows as any[]).map((row) => [row[keyColumn], row.id as number]));
}

async function seedFoundationSettings(connection: Connection) {
  await connection.query(
    `INSERT INTO companies (name, address, phone, email, tax_id, logo)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      'ລັດວິສາຫະກິດ ນ້ຳປະປາ ແຂວງອຸດົມໄຊ',
      'ບ້ານ ນາເລົ່າ, ເມືອງໄຊ, ແຂວງອຸດົມໄຊ',
      '081 212345',
      'info@nampapa-odx.la',
      'TX-ODX-WATER-001',
      '/logo_npp.png',
    ]
  );

  const settings = [
    ['system_name', 'Integrated Warehouse Management System'],
    ['document_prefix', 'IWMS-ODX'],
    ['default_currency', 'LAK'],
    ['stock_low_threshold_days', '30'],
    ['enable_accounting_auto_post', 'true'],
  ];
  await connection.query('INSERT INTO settings (`key`, `value`) VALUES ?', [settings]);
}

async function seedBranches(connection: Connection) {
  const branches = [
    ['ສາຂາສຳນັກງານໃຫຍ່ ອຸດົມໄຊ', 'ODX-HQ', 'ເມືອງໄຊ, ແຂວງອຸດົມໄຊ', '081 212345', 1, null],
    ['ສາຂາເມືອງໄຊ', 'ODX-MX', 'ເມືອງໄຊ, ແຂວງອຸດົມໄຊ', '081 212346', 1, null],
    ['ສາຂາເມືອງຫຼາ', 'ODX-LA', 'ເມືອງຫຼາ, ແຂວງອຸດົມໄຊ', '081 212347', 1, null],
    ['ສາຂາເມືອງງາ', 'ODX-NG', 'ເມືອງງາ, ແຂວງອຸດົມໄຊ', '081 212348', 1, null],
  ];
  await connection.query('INSERT INTO branches (name, code, address, phone, is_active, deleted_at) VALUES ?', [branches]);
}

async function configureMaterials(connection: Connection) {
  const materialUpdates = [
    ['PVC-020-01', 50, 'weighted_average', 0, 0, null],
    ['PVC-025-01', 100, 'weighted_average', 0, 0, null],
    ['PVC-032-01', 25, 'weighted_average', 0, 0, null],
    ['PVC-050-01', 15, 'weighted_average', 0, 0, null],
    ['VAL-050-01', 25, 'fifo', 1, 0, null],
    ['MET-050-02', 30, 'fifo', 1, 0, null],
    ['CONS-001', 60, 'fifo', 1, 1, '2027-12-31'],
  ];

  for (const [barcode, reorderPoint, costingMethod, requiresLot, trackExpiry, expiryDate] of materialUpdates) {
    await connection.query(
      `UPDATE materials
       SET reorder_point = ?, costing_method = ?, requires_lot_number = ?, track_expiry_date = ?, expiry_date = ?
       WHERE barcode = ?`,
      [reorderPoint, costingMethod, requiresLot, trackExpiry, expiryDate, barcode]
    );
  }
}

async function seedAccountingSettings(connection: Connection, accountMap: Record<string, number>) {
  const settings = [
    ['inventory_account', accountMap['1311'], 'Default inventory asset account'],
    ['accounts_payable_account', accountMap['401'], 'External supplier payable account'],
    ['internal_supplier_account', accountMap['401'], 'Internal supplier payable account'],
    ['inventory_expense_account', accountMap['602'], 'Inventory issuance expense account'],
    ['chemical_expense_account', accountMap['6012'], 'Chemical material expense account'],
  ];
  await connection.query('INSERT INTO accounting_settings (setting_key, account_id, description) VALUES ?', [settings]);
}

async function seedProcurement(
  connection: Connection,
  maps: {
    users: Record<string, number>;
    suppliers: Record<string, number>;
    warehouses: Record<string, number>;
    accounts: Record<string, number>;
    locations: Record<string, number>;
    materials: Record<string, MaterialRow>;
  }
) {
  const po1Total = 200 * 25000 + 120 * 35000 + 80 * 45000 + 40 * 75000;
  const po2Total = 25 * 285000 + 100 * 185000 + 60 * 55000;

  const po1Id = await insertOne(
    connection,
    `INSERT INTO purchase_orders
      (po_number, supplier_id, warehouse_id, user_id, order_date, status, total_amount, debit_account_id, credit_account_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['PO-2026-001', maps.suppliers['ບໍລິສັດ ຄຸນະພາບທໍ່ລາວ ຈຳກັດ'], maps.warehouses['WH-MAIN'], maps.users.admin, '2026-05-01', 'completed', po1Total, maps.accounts['1311'], maps.accounts['401']]
  );
  const po2Id = await insertOne(
    connection,
    `INSERT INTO purchase_orders
      (po_number, supplier_id, warehouse_id, user_id, order_date, status, total_amount, debit_account_id, credit_account_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['PO-2026-002', maps.suppliers['ບໍລິສັດ ນຳເຂົ້າອຸປະກອນປະປາ ສາກົນ'], maps.warehouses['WH-MAIN'], maps.users.accountant, '2026-05-04', 'completed', po2Total, maps.accounts['1311'], maps.accounts['401']]
  );

  const poItems = [
    [po1Id, maps.materials['PVC-020-01'].id, 200, 25000, 200 * 25000],
    [po1Id, maps.materials['PVC-025-01'].id, 120, 35000, 120 * 35000],
    [po1Id, maps.materials['PVC-032-01'].id, 80, 45000, 80 * 45000],
    [po1Id, maps.materials['PVC-050-01'].id, 40, 75000, 40 * 75000],
    [po2Id, maps.materials['VAL-050-01'].id, 25, 285000, 25 * 285000],
    [po2Id, maps.materials['MET-050-02'].id, 100, 185000, 100 * 185000],
    [po2Id, maps.materials['CONS-001'].id, 60, 55000, 60 * 55000],
  ];
  await connection.query(
    'INSERT INTO purchase_order_items (purchase_order_id, material_id, quantity, unit_price, sub_total) VALUES ?',
    [poItems]
  );

  const grn1Id = await insertOne(
    connection,
    `INSERT INTO goods_receipt_notes (grn_number, po_id, warehouse_id, receipt_date, status, notes, received_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['GRN-2026-001', po1Id, maps.warehouses['WH-MAIN'], '2026-05-05', 'completed', 'ຮັບເຂົ້າຈາກ PO-2026-001 ຄົບຖ້ວນ', maps.users.storekeeper]
  );
  const grn2Id = await insertOne(
    connection,
    `INSERT INTO goods_receipt_notes (grn_number, po_id, warehouse_id, receipt_date, status, notes, received_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['GRN-2026-002', po2Id, maps.warehouses['WH-MAIN'], '2026-05-08', 'completed', 'ຮັບເຂົ້າອຸປະກອນວາວ ແລະ ກົງເຕີ', maps.users.storekeeper]
  );

  const grnItems = [
    [grn1Id, maps.materials['PVC-020-01'].id, 200, 25000, maps.materials['PVC-020-01'].unit_id, null, maps.locations['WH-MAIN-A'], 'ຮັບເຂົ້າສາງຫຼັກ'],
    [grn1Id, maps.materials['PVC-025-01'].id, 120, 35000, maps.materials['PVC-025-01'].unit_id, null, maps.locations['WH-MAIN-A'], 'ຮັບເຂົ້າສາງຫຼັກ'],
    [grn1Id, maps.materials['PVC-032-01'].id, 80, 45000, maps.materials['PVC-032-01'].unit_id, null, maps.locations['WH-MAIN-A'], 'ຮັບເຂົ້າສາງຫຼັກ'],
    [grn1Id, maps.materials['PVC-050-01'].id, 40, 75000, maps.materials['PVC-050-01'].unit_id, null, maps.locations['WH-MAIN-A'], 'ຮັບເຂົ້າສາງຫຼັກ'],
    [grn2Id, maps.materials['VAL-050-01'].id, 25, 285000, maps.materials['VAL-050-01'].unit_id, 'VAL-2026-05-A', maps.locations['WH-MAIN-C'], 'ວາວ lot A'],
    [grn2Id, maps.materials['MET-050-02'].id, 100, 185000, maps.materials['MET-050-02'].unit_id, 'MET-2026-05-A', maps.locations['WH-MAIN-C'], 'ກົງເຕີ lot A'],
    [grn2Id, maps.materials['CONS-001'].id, 60, 55000, maps.materials['CONS-001'].unit_id, 'CONS-2026-05-A', maps.locations['WH-MAIN-R1'], 'ກາວທາທໍ່ lot A'],
  ];
  await connection.query(
    `INSERT INTO goods_receipt_note_items
      (goods_receipt_note_id, material_id, quantity, unit_price, unit_id, lot_number, location_id, remark)
     VALUES ?`,
    [grnItems]
  );

  return { po1Id, po2Id, grn1Id, grn2Id, po1Total, po2Total };
}

async function seedStock(connection: Connection, maps: {
  warehouses: Record<string, number>;
  locations: Record<string, number>;
  materials: Record<string, MaterialRow>;
}) {
  const stocks: StockSeed[] = [
    { key: 'main-pvc020', barcode: 'PVC-020-01', warehouseCode: 'WH-MAIN', locationCode: 'WH-MAIN-A', quantity: 130, unitCost: 25000 },
    { key: 'main-pvc025', barcode: 'PVC-025-01', warehouseCode: 'WH-MAIN', locationCode: 'WH-MAIN-A', quantity: 90, unitCost: 35000 },
    { key: 'main-pvc032', barcode: 'PVC-032-01', warehouseCode: 'WH-MAIN', locationCode: 'WH-MAIN-A', quantity: 85, unitCost: 45000 },
    { key: 'main-pvc050', barcode: 'PVC-050-01', warehouseCode: 'WH-MAIN', locationCode: 'WH-MAIN-A', quantity: 32, unitCost: 75000 },
    { key: 'main-val050', barcode: 'VAL-050-01', warehouseCode: 'WH-MAIN', locationCode: 'WH-MAIN-C', quantity: 15, unitCost: 285000, lotNumber: 'VAL-2026-05-A' },
    { key: 'main-meter', barcode: 'MET-050-02', warehouseCode: 'WH-MAIN', locationCode: 'WH-MAIN-C', quantity: 70, unitCost: 185000, lotNumber: 'MET-2026-05-A' },
    { key: 'main-cons', barcode: 'CONS-001', warehouseCode: 'WH-MAIN', locationCode: 'WH-MAIN-R1', quantity: 50, unitCost: 55000, lotNumber: 'CONS-2026-05-A', expiryDate: '2027-12-31' },
    { key: 'xtn-pvc020', barcode: 'PVC-020-01', warehouseCode: 'WH-XTN', locationCode: 'WH-XTN-A', quantity: 30, unitCost: 25000 },
    { key: 'xtn-val050', barcode: 'VAL-050-01', warehouseCode: 'WH-XTN', locationCode: 'WH-XTN-C', quantity: 5, unitCost: 285000, lotNumber: 'VAL-2026-05-A' },
  ];

  const stockMap: Record<string, number> = {};
  for (const stock of stocks) {
    stockMap[stock.key] = await insertOne(
      connection,
      `INSERT INTO inventory_stock
        (material_id, warehouse_id, location_id, current_quantity, lot_number, expiry_date, barcode_id, unit_cost)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        maps.materials[stock.barcode].id,
        maps.warehouses[stock.warehouseCode],
        maps.locations[stock.locationCode],
        stock.quantity,
        stock.lotNumber || null,
        stock.expiryDate || null,
        `${stock.barcode}-${stock.warehouseCode}`,
        stock.unitCost,
      ]
    );
  }

  const seededBarcodes = new Set(stocks.map((stock) => stock.barcode));
  const extraWarehouseCodes = ['WH-MAIN', 'WH-XTN', 'WH-CTB', 'WH-EMG'];
  let index = 0;
  for (const barcode of Object.keys(maps.materials)) {
    if (seededBarcodes.has(barcode)) continue;

    const warehouseCode = extraWarehouseCodes[index % extraWarehouseCodes.length];
    const locationCode = `${warehouseCode}-${index % 3 === 0 ? 'A' : index % 3 === 1 ? 'B' : 'C'}`;
    const material = maps.materials[barcode];
    const quantity = 15 + index * 7;
    stockMap[`extra-${barcode}`] = await insertOne(
      connection,
      `INSERT INTO inventory_stock
        (material_id, warehouse_id, location_id, current_quantity, lot_number, expiry_date, barcode_id, unit_cost)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        material.id,
        maps.warehouses[warehouseCode],
        maps.locations[locationCode],
        quantity,
        barcode.startsWith('CHEM') || barcode.startsWith('VAL') || barcode.startsWith('MET') ? `${barcode}-LOT-01` : null,
        barcode.startsWith('CHEM') ? '2027-06-30' : null,
        `${barcode}-${warehouseCode}`,
        Number(material.avg_cost || 0),
      ]
    );
    index += 1;
  }
  return stockMap;
}

async function seedOperationalWorkflows(
  connection: Connection,
  maps: {
    users: Record<string, number>;
    warehouses: Record<string, number>;
    locations: Record<string, number>;
    materials: Record<string, MaterialRow>;
    branches: Record<string, number>;
    accounts: Record<string, number>;
    customers: Record<string, number>;
  },
  ids: { grn1Id: number; grn2Id: number },
  stockMap: Record<string, number>
) {
  const jobId = await insertOne(
    connection,
    `INSERT INTO project_jobs
      (job_number, name, description, start_date, end_date, status, expense_account_id, deleted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`,
    ['JOB-2026-001', 'ສ້ອມແປງທໍ່ແຕກ ເຂດເມືອງໄຊ', 'ວຽກສ້ອມແປງທໍ່ PVC ແລະ ປ່ຽນວາວໃນເຂດເມືອງໄຊ', '2026-05-12', '2026-05-20', 'active', maps.accounts['602']]
  );

  const mr1Id = await insertOne(
    connection,
    `INSERT INTO material_requisitions
      (job_id, requester_id, warehouse_id, mrf_number, status, type, branch_id, destination_location, reference_number, reference_date, debit_account_code, credit_account_code, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [jobId, maps.users.staff_xtn, maps.warehouses['WH-MAIN'], 'MRF-2026-001', 'issued', 'withdrawal', maps.branches['ODX-MX'], 'ເຂດບ້ານນາເລົ່າ', 'REQ-ODX-001', '2026-05-12', '602', '1311', 'ເບີກສຳລັບວຽກສ້ອມແປງ']
  );
  const mr2Id = await insertOne(
    connection,
    `INSERT INTO material_requisitions
      (job_id, requester_id, warehouse_id, mrf_number, status, type, branch_id, destination_location, reference_number, reference_date, debit_account_code, credit_account_code, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [jobId, maps.users.storekeeper, maps.warehouses['WH-MAIN'], 'MRF-2026-002', 'pending', 'withdrawal', maps.branches['ODX-LA'], 'ເຂດເມືອງຫຼາ', 'REQ-ODX-002', '2026-05-18', '602', '1311', 'ລໍຖ້າອະນຸມັດ']
  );

  await connection.query('INSERT INTO mr_items (mr_id, material_id, requested_qty, remark) VALUES ?', [
    [
      [mr1Id, maps.materials['PVC-020-01'].id, 40, 'ປ່ຽນທໍ່ເສຍຫາຍ'],
      [mr1Id, maps.materials['VAL-050-01'].id, 5, 'ປ່ຽນວາວເກົ່າ'],
      [mr1Id, maps.materials['MET-050-02'].id, 20, 'ປ່ຽນກົງເຕີ'],
      [mr2Id, maps.materials['PVC-025-01'].id, 20, 'ກຽມວຽກສາຂາເມືອງຫຼາ'],
    ],
  ]);

  const ginId = await insertOne(
    connection,
    `INSERT INTO goods_issue_notes
      (mr_id, issued_by_id, warehouse_id, gin_number, issue_date, status)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [mr1Id, maps.users.storekeeper, maps.warehouses['WH-MAIN'], 'GIN-2026-001', '2026-05-13', 'completed']
  );
  await connection.query('INSERT INTO goods_issue_note_items (gin_id, material_id, issued_quantity, location_id) VALUES ?', [
    [
      [ginId, maps.materials['PVC-020-01'].id, 40, maps.locations['WH-MAIN-A']],
      [ginId, maps.materials['VAL-050-01'].id, 5, maps.locations['WH-MAIN-C']],
      [ginId, maps.materials['MET-050-02'].id, 20, maps.locations['WH-MAIN-C']],
    ],
  ]);

  const transferId = await insertOne(
    connection,
    `INSERT INTO stock_transfers
      (transfer_number, from_warehouse_id, to_warehouse_id, transfer_date, status, notes, user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['TRF-2026-001', maps.warehouses['WH-MAIN'], maps.warehouses['WH-XTN'], '2026-05-16', 'completed', 'ໂອນໃຫ້ສາງຍ່ອຍເພື່ອບໍລິການພາກສະໜາມ', maps.users.admin]
  );
  await connection.query('INSERT INTO stock_transfer_items (transfer_id, material_id, quantity, from_location_id, to_location_id) VALUES ?', [
    [
      [transferId, maps.materials['PVC-020-01'].id, 30, maps.locations['WH-MAIN-A'], maps.locations['WH-XTN-A']],
      [transferId, maps.materials['VAL-050-01'].id, 5, maps.locations['WH-MAIN-C'], maps.locations['WH-XTN-C']],
    ],
  ]);

  const adjustmentId = await insertOne(
    connection,
    `INSERT INTO inventory_adjustments
      (adjustment_number, warehouse_id, adjust_date, status, reason, notes, user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['ADJ-2026-001', maps.warehouses['WH-MAIN'], '2026-05-21', 'completed', 'ກວດນັບພົບເພີ່ມ', 'ປັບຍອດທໍ່ PVC 32mm ເພີ່ມ 5 ເສັ້ນ', maps.users.accountant]
  );
  await connection.query(
    'INSERT INTO adjustment_items (adjustment_id, stock_id, material_id, location_id, system_qty, physical_qty, variance) VALUES ?',
    [[[adjustmentId, stockMap['main-pvc032'], maps.materials['PVC-032-01'].id, maps.locations['WH-MAIN-A'], 80, 85, 5]]]
  );

  const salesOrderId = await insertOne(
    connection,
    `INSERT INTO sales_orders
      (order_number, customer_id, warehouse_id, order_date, status, total_amount, notes, user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ['SO-2026-001', maps.customers['TX-PROJ-HH'], maps.warehouses['WH-MAIN'], '2026-05-22', 'shipped', 10 * 185000, 'ຈຳໜ່າຍກົງເຕີສຳລັບໂຄງການ', maps.users.admin]
  );
  await connection.query('INSERT INTO sales_order_items (sales_order_id, material_id, quantity, unit_price, sub_total) VALUES ?', [
    [[salesOrderId, maps.materials['MET-050-02'].id, 10, 185000, 10 * 185000]],
  ]);

  const cycleCountId = await insertOne(
    connection,
    `INSERT INTO cycle_counts
      (count_code, warehouse_id, user_id, count_date, status, scope, scope_details, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ['CC-2026-001', maps.warehouses['WH-MAIN'], maps.users.storekeeper, '2026-05-21', 'completed', 'by_location', JSON.stringify({ locationCode: 'WH-MAIN-A' }), 'ກວດນັບບ່ອນເກັບໂຊນ A']
  );
  await connection.query(
    'INSERT INTO cycle_count_items (cycle_count_id, stock_id, material_id, location_id, system_qty, counted_qty, variance) VALUES ?',
    [
      [
        [cycleCountId, stockMap['main-pvc020'], maps.materials['PVC-020-01'].id, maps.locations['WH-MAIN-A'], 130, 130, 0],
        [cycleCountId, stockMap['main-pvc032'], maps.materials['PVC-032-01'].id, maps.locations['WH-MAIN-A'], 80, 85, 5],
      ],
    ]
  );
  await connection.query(
    'INSERT INTO cycle_count_attachments (cycle_count_id, file_name, file_path, file_type) VALUES ?',
    [[[cycleCountId, 'cycle-count-zone-a.pdf', '/uploads/cycle-counts/cycle-count-zone-a.pdf', 'application/pdf']]]
  );
  await connection.query(
    'INSERT INTO job_attachments (job_id, file_name, file_path, file_type, file_size) VALUES ?',
    [[[jobId, 'repair-photo-before.jpg', '/uploads/jobs/repair-photo-before.jpg', 'image/jpeg', 245760]]]
  );

  return { jobId, mr1Id, mr2Id, ginId, transferId, adjustmentId, salesOrderId, cycleCountId };
}

async function seedTransactions(
  connection: Connection,
  maps: { users: Record<string, number>; warehouses: Record<string, number>; materials: Record<string, MaterialRow> },
  ids: { grn1Id: number; grn2Id: number; ginId: number; transferId: number; adjustmentId: number; salesOrderId: number },
  stockMap: Record<string, number>
) {
  const transactions = [
    [stockMap['main-pvc020'], maps.materials['PVC-020-01'].id, maps.warehouses['WH-MAIN'], 'IN', 200, 25000, 'GRN', ids.grn1Id, 'GRN-2026-001', maps.users.storekeeper, '2026-05-05 09:00:00'],
    [stockMap['main-pvc025'], maps.materials['PVC-025-01'].id, maps.warehouses['WH-MAIN'], 'IN', 120, 35000, 'GRN', ids.grn1Id, 'GRN-2026-001', maps.users.storekeeper, '2026-05-05 09:05:00'],
    [stockMap['main-pvc032'], maps.materials['PVC-032-01'].id, maps.warehouses['WH-MAIN'], 'IN', 80, 45000, 'GRN', ids.grn1Id, 'GRN-2026-001', maps.users.storekeeper, '2026-05-05 09:10:00'],
    [stockMap['main-pvc050'], maps.materials['PVC-050-01'].id, maps.warehouses['WH-MAIN'], 'IN', 40, 75000, 'GRN', ids.grn1Id, 'GRN-2026-001', maps.users.storekeeper, '2026-05-05 09:15:00'],
    [stockMap['main-val050'], maps.materials['VAL-050-01'].id, maps.warehouses['WH-MAIN'], 'IN', 25, 285000, 'GRN', ids.grn2Id, 'GRN-2026-002', maps.users.storekeeper, '2026-05-08 10:00:00'],
    [stockMap['main-meter'], maps.materials['MET-050-02'].id, maps.warehouses['WH-MAIN'], 'IN', 100, 185000, 'GRN', ids.grn2Id, 'GRN-2026-002', maps.users.storekeeper, '2026-05-08 10:05:00'],
    [stockMap['main-cons'], maps.materials['CONS-001'].id, maps.warehouses['WH-MAIN'], 'IN', 60, 55000, 'GRN', ids.grn2Id, 'GRN-2026-002', maps.users.storekeeper, '2026-05-08 10:10:00'],
    [stockMap['main-pvc020'], maps.materials['PVC-020-01'].id, maps.warehouses['WH-MAIN'], 'OUT', -40, 25000, 'GIN', ids.ginId, 'GIN-2026-001', maps.users.storekeeper, '2026-05-13 14:00:00'],
    [stockMap['main-val050'], maps.materials['VAL-050-01'].id, maps.warehouses['WH-MAIN'], 'OUT', -5, 285000, 'GIN', ids.ginId, 'GIN-2026-001', maps.users.storekeeper, '2026-05-13 14:05:00'],
    [stockMap['main-meter'], maps.materials['MET-050-02'].id, maps.warehouses['WH-MAIN'], 'OUT', -20, 185000, 'GIN', ids.ginId, 'GIN-2026-001', maps.users.storekeeper, '2026-05-13 14:10:00'],
    [stockMap['main-pvc020'], maps.materials['PVC-020-01'].id, maps.warehouses['WH-MAIN'], 'OUT', -30, 25000, 'TRANSFER', ids.transferId, 'TRF-2026-001', maps.users.admin, '2026-05-16 11:00:00'],
    [stockMap['xtn-pvc020'], maps.materials['PVC-020-01'].id, maps.warehouses['WH-XTN'], 'IN', 30, 25000, 'TRANSFER', ids.transferId, 'TRF-2026-001', maps.users.admin, '2026-05-16 11:05:00'],
    [stockMap['main-val050'], maps.materials['VAL-050-01'].id, maps.warehouses['WH-MAIN'], 'OUT', -5, 285000, 'TRANSFER', ids.transferId, 'TRF-2026-001', maps.users.admin, '2026-05-16 11:10:00'],
    [stockMap['xtn-val050'], maps.materials['VAL-050-01'].id, maps.warehouses['WH-XTN'], 'IN', 5, 285000, 'TRANSFER', ids.transferId, 'TRF-2026-001', maps.users.admin, '2026-05-16 11:15:00'],
    [stockMap['main-pvc032'], maps.materials['PVC-032-01'].id, maps.warehouses['WH-MAIN'], 'ADJ', 5, 45000, 'ADJUSTMENT', ids.adjustmentId, 'ADJ-2026-001', maps.users.accountant, '2026-05-21 16:00:00'],
    [stockMap['main-meter'], maps.materials['MET-050-02'].id, maps.warehouses['WH-MAIN'], 'OUT', -10, 185000, 'SALE', ids.salesOrderId, 'SO-2026-001', maps.users.admin, '2026-05-22 13:00:00'],
  ];
  await connection.query(
    `INSERT INTO inventory_transactions
      (stock_id, material_id, warehouse_id, transaction_type, quantity, cost_at_time, reference_type, reference_id, reference_number, user_id, transaction_datetime)
     VALUES ?`,
    [transactions]
  );
}

async function seedBulkFeatureData(
  connection: Connection,
  maps: {
    users: Record<string, number>;
    suppliers: Record<string, number>;
    warehouses: Record<string, number>;
    locations: Record<string, number>;
    materials: Record<string, MaterialRow>;
    branches: Record<string, number>;
    accounts: Record<string, number>;
    customers: Record<string, number>;
  }
) {
  const materialList = Object.values(maps.materials);
  const supplierIds = Object.values(maps.suppliers);
  const customerIds = Object.values(maps.customers);
  const warehouseCodes = Object.keys(maps.warehouses);
  const branchCodes = Object.keys(maps.branches);
  const userIds = Object.values(maps.users).filter(Boolean);

  const jobStatuses = ['active', 'active', 'completed', 'paused', 'cancelled', 'active'];
  const extraJobIds: number[] = [];
  for (let i = 0; i < jobStatuses.length; i++) {
    const jobId = await insertOne(
      connection,
      `INSERT INTO project_jobs
        (job_number, name, description, start_date, end_date, status, expense_account_id, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`,
      [
        `JOB-2026-${String(i + 2).padStart(3, '0')}`,
        `ໂຄງການຕົວຢ່າງ ${i + 2}`,
        `ຂໍ້ມູນໂຄງການສຳລັບທົດສອບຟອມ ແລະ report ລຳດັບ ${i + 2}`,
        `2026-04-${String(5 + i).padStart(2, '0')}`,
        `2026-06-${String(10 + i).padStart(2, '0')}`,
        jobStatuses[i],
        maps.accounts['602'],
      ]
    );
    extraJobIds.push(jobId);
  }
  await connection.query('INSERT INTO job_attachments (job_id, file_name, file_path, file_type, file_size) VALUES ?', [
    extraJobIds.map((jobId, index) => [
      jobId,
      `job-demo-${index + 2}.pdf`,
      `/uploads/jobs/job-demo-${index + 2}.pdf`,
      'application/pdf',
      180000 + index * 12000,
    ]),
  ]);

  const [stockRows] = await connection.query(
    'SELECT id, material_id, warehouse_id, location_id, unit_cost FROM inventory_stock ORDER BY id'
  );
  const stockByMaterial = new Map<number, any>();
  for (const row of stockRows as any[]) {
    if (!stockByMaterial.has(row.material_id)) stockByMaterial.set(row.material_id, row);
  }
  const stockList = stockRows as any[];

  const poStatuses = ['pending', 'approved', 'completed', 'partial', 'cancelled', 'rejected', 'completed', 'approved'];
  const poIds: number[] = [];
  const grnIds: number[] = [];
  for (let i = 0; i < poStatuses.length; i++) {
    const materialA = materialList[(i * 2) % materialList.length];
    const materialB = materialList[(i * 2 + 1) % materialList.length];
    const qtyA = 10 + i * 3;
    const qtyB = 6 + i * 2;
    const priceA = Number(materialA.avg_cost || 0);
    const priceB = Number(materialB.avg_cost || 0);
    const total = qtyA * priceA + qtyB * priceB;
    const warehouseCode = warehouseCodes[i % warehouseCodes.length];
    const poNumber = `PO-2026-${String(i + 3).padStart(3, '0')}`;
    const poId = await insertOne(
      connection,
      `INSERT INTO purchase_orders
        (po_number, supplier_id, warehouse_id, user_id, order_date, status, total_amount, debit_account_id, credit_account_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        poNumber,
        supplierIds[i % supplierIds.length],
        maps.warehouses[warehouseCode],
        userIds[i % userIds.length],
        `2026-05-${String(10 + i).padStart(2, '0')}`,
        poStatuses[i],
        total,
        maps.accounts['1311'],
        maps.accounts['401'],
      ]
    );
    poIds.push(poId);
    await connection.query(
      'INSERT INTO purchase_order_items (purchase_order_id, material_id, quantity, unit_price, sub_total) VALUES ?',
      [[[poId, materialA.id, qtyA, priceA, qtyA * priceA], [poId, materialB.id, qtyB, priceB, qtyB * priceB]]]
    );

    if (['completed', 'partial'].includes(poStatuses[i])) {
      const receiveFactor = poStatuses[i] === 'partial' ? 0.5 : 1;
      const grnNumber = `GRN-2026-${String(i + 3).padStart(3, '0')}`;
      const grnId = await insertOne(
        connection,
        `INSERT INTO goods_receipt_notes (grn_number, po_id, warehouse_id, receipt_date, status, notes, received_by)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          grnNumber,
          poId,
          maps.warehouses[warehouseCode],
          `2026-05-${String(12 + i).padStart(2, '0')}`,
          poStatuses[i] === 'partial' ? 'partial' : 'completed',
          `ຮັບວັດສະດຸຕົວຢ່າງຈາກ ${poNumber}`,
          maps.users.storekeeper || userIds[0],
        ]
      );
      grnIds.push(grnId);
      const locationId = maps.locations[`${warehouseCode}-A`] || Object.values(maps.locations)[0];
      await connection.query(
        `INSERT INTO goods_receipt_note_items
          (goods_receipt_note_id, material_id, quantity, unit_price, unit_id, lot_number, location_id, remark)
         VALUES ?`,
        [[
          [grnId, materialA.id, Math.ceil(qtyA * receiveFactor), priceA, materialA.unit_id, `${materialA.barcode}-BULK-${i}`, locationId, 'ຮັບຕາມໃບສັ່ງຊື້ຕົວຢ່າງ'],
          [grnId, materialB.id, Math.ceil(qtyB * receiveFactor), priceB, materialB.unit_id, `${materialB.barcode}-BULK-${i}`, locationId, 'ຮັບຕາມໃບສັ່ງຊື້ຕົວຢ່າງ'],
        ]]
      );
    }
  }

  const mrStatuses = ['pending', 'approved', 'rejected', 'issued', 'issued', 'pending', 'approved', 'issued'];
  const ginIds: number[] = [];
  for (let i = 0; i < mrStatuses.length; i++) {
    const material = materialList[(i + 3) % materialList.length];
    const stock = stockByMaterial.get(material.id) || stockList[i % stockList.length];
    const qty = 2 + i;
    const warehouseCode = warehouseCodes[i % warehouseCodes.length];
    const mrfNumber = `MRF-2026-${String(i + 3).padStart(3, '0')}`;
    const mrId = await insertOne(
      connection,
      `INSERT INTO material_requisitions
        (requester_id, warehouse_id, mrf_number, status, type, branch_id, destination_location, reference_number, reference_date, debit_account_code, credit_account_code, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userIds[i % userIds.length],
        maps.warehouses[warehouseCode],
        mrfNumber,
        mrStatuses[i],
        i % 3 === 0 ? 'transfer' : 'withdrawal',
        maps.branches[branchCodes[i % branchCodes.length]],
        `ໜ່ວຍງານພາກສະໜາມ ${i + 1}`,
        `REQ-BULK-${String(i + 1).padStart(3, '0')}`,
        `2026-05-${String(15 + i).padStart(2, '0')}`,
        '602',
        '1311',
        `ໃບເບີກຕົວຢ່າງສະຖານະ ${mrStatuses[i]}`,
      ]
    );
    await connection.query('INSERT INTO mr_items (mr_id, material_id, requested_qty, remark) VALUES ?', [
      [[mrId, material.id, qty, 'ລາຍການເບີກຕົວຢ່າງ']],
    ]);

    if (mrStatuses[i] === 'issued') {
      const ginNumber = `GIN-2026-${String(i + 2).padStart(3, '0')}`;
      const ginId = await insertOne(
        connection,
        `INSERT INTO goods_issue_notes (mr_id, issued_by_id, warehouse_id, gin_number, issue_date, status)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [mrId, maps.users.storekeeper || userIds[0], maps.warehouses[warehouseCode], ginNumber, `2026-05-${String(18 + i).padStart(2, '0')}`, 'completed']
      );
      ginIds.push(ginId);
      await connection.query('INSERT INTO goods_issue_note_items (gin_id, material_id, issued_quantity, location_id) VALUES ?', [
        [[ginId, material.id, qty, stock.location_id]],
      ]);
    }
  }

  const transferStatuses = ['draft', 'pending', 'completed', 'completed', 'cancelled', 'completed'];
  for (let i = 0; i < transferStatuses.length; i++) {
    const fromCode = warehouseCodes[i % warehouseCodes.length];
    const toCode = warehouseCodes[(i + 1) % warehouseCodes.length];
    const material = materialList[(i + 5) % materialList.length];
    const transferId = await insertOne(
      connection,
      `INSERT INTO stock_transfers
        (transfer_number, from_warehouse_id, to_warehouse_id, transfer_date, status, notes, user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        `TRF-2026-${String(i + 2).padStart(3, '0')}`,
        maps.warehouses[fromCode],
        maps.warehouses[toCode],
        `2026-05-${String(19 + i).padStart(2, '0')}`,
        transferStatuses[i],
        `ໂອນຍ້າຍຕົວຢ່າງ ${fromCode} -> ${toCode}`,
        userIds[i % userIds.length],
      ]
    );
    await connection.query('INSERT INTO stock_transfer_items (transfer_id, material_id, quantity, from_location_id, to_location_id) VALUES ?', [
      [[transferId, material.id, 3 + i, maps.locations[`${fromCode}-A`] || Object.values(maps.locations)[0], maps.locations[`${toCode}-A`] || Object.values(maps.locations)[0]]],
    ]);
  }

  const adjustmentStatuses = ['pending', 'completed', 'completed', 'cancelled', 'completed', 'pending'];
  for (let i = 0; i < adjustmentStatuses.length; i++) {
    const stock = stockList[i % stockList.length];
    const adjustmentId = await insertOne(
      connection,
      `INSERT INTO inventory_adjustments
        (adjustment_number, warehouse_id, adjust_date, status, reason, notes, user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        `ADJ-2026-${String(i + 2).padStart(3, '0')}`,
        stock.warehouse_id,
        `2026-05-${String(20 + i).padStart(2, '0')}`,
        adjustmentStatuses[i],
        i % 2 === 0 ? 'ກວດນັບພົບເພີ່ມ' : 'ກວດນັບພົບຂາດ',
        `ປັບປຸງຍອດຕົວຢ່າງ ${i + 1}`,
        userIds[i % userIds.length],
      ]
    );
    await connection.query(
      'INSERT INTO adjustment_items (adjustment_id, stock_id, material_id, location_id, system_qty, physical_qty, variance) VALUES ?',
      [[[adjustmentId, stock.id, stock.material_id, stock.location_id, 30 + i, 30 + i + (i % 2 === 0 ? 2 : -1), i % 2 === 0 ? 2 : -1]]]
    );
  }

  const salesStatuses = ['pending', 'approved', 'shipped', 'cancelled', 'shipped', 'pending'];
  for (let i = 0; i < salesStatuses.length; i++) {
    const material = materialList[(i + 7) % materialList.length];
    const qty = 1 + i;
    const price = Number(material.avg_cost || 0) * 1.15;
    const warehouseCode = warehouseCodes[i % warehouseCodes.length];
    const salesOrderId = await insertOne(
      connection,
      `INSERT INTO sales_orders
        (order_number, customer_id, warehouse_id, order_date, status, total_amount, notes, user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `SO-2026-${String(i + 2).padStart(3, '0')}`,
        customerIds[i % customerIds.length],
        maps.warehouses[warehouseCode],
        `2026-05-${String(21 + i).padStart(2, '0')}`,
        salesStatuses[i],
        qty * price,
        `ໃບຈຳໜ່າຍຕົວຢ່າງສະຖານະ ${salesStatuses[i]}`,
        userIds[i % userIds.length],
      ]
    );
    await connection.query('INSERT INTO sales_order_items (sales_order_id, material_id, quantity, unit_price, sub_total) VALUES ?', [
      [[salesOrderId, material.id, qty, price, qty * price]],
    ]);
  }

  const cycleStatuses = ['pending', 'in_progress', 'completed', 'cancelled', 'completed', 'pending'];
  for (let i = 0; i < cycleStatuses.length; i++) {
    const stock = stockList[(i + 2) % stockList.length];
    const cycleCountId = await insertOne(
      connection,
      `INSERT INTO cycle_counts
        (count_code, warehouse_id, user_id, count_date, status, scope, scope_details, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `CC-2026-${String(i + 2).padStart(3, '0')}`,
        stock.warehouse_id,
        userIds[i % userIds.length],
        `2026-05-${String(22 + i).padStart(2, '0')}`,
        cycleStatuses[i],
        i % 2 === 0 ? 'by_material' : 'by_location',
        JSON.stringify({ demo: true, sequence: i + 2 }),
        `ກວດນັບຕົວຢ່າງສະຖານະ ${cycleStatuses[i]}`,
      ]
    );
    await connection.query(
      'INSERT INTO cycle_count_items (cycle_count_id, stock_id, material_id, location_id, system_qty, counted_qty, variance) VALUES ?',
      [[[cycleCountId, stock.id, stock.material_id, stock.location_id, 20 + i, 20 + i + (cycleStatuses[i] === 'completed' ? 1 : 0), cycleStatuses[i] === 'completed' ? 1 : 0]]]
    );
    if (cycleStatuses[i] === 'completed') {
      await connection.query(
        'INSERT INTO cycle_count_attachments (cycle_count_id, file_name, file_path, file_type) VALUES ?',
        [[[cycleCountId, `cycle-count-demo-${i + 2}.pdf`, `/uploads/cycle-counts/cycle-count-demo-${i + 2}.pdf`, 'application/pdf']]]
      );
    }
  }

  const extraTransactions = stockList.slice(0, 20).map((stock, index) => [
    stock.id,
    stock.material_id,
    stock.warehouse_id,
    index % 2 === 0 ? 'IN' : 'OUT',
    index % 2 === 0 ? 5 + index : -(2 + index),
    stock.unit_cost || 0,
    index % 2 === 0 ? 'BULK-IN' : 'BULK-OUT',
    null,
    `DEMO-TXN-${String(index + 1).padStart(3, '0')}`,
    userIds[index % userIds.length],
    `2026-05-${String(6 + (index % 20)).padStart(2, '0')} ${String(8 + (index % 8)).padStart(2, '0')}:30:00`,
  ]);
  await connection.query(
    `INSERT INTO inventory_transactions
      (stock_id, material_id, warehouse_id, transaction_type, quantity, cost_at_time, reference_type, reference_id, reference_number, user_id, transaction_datetime)
     VALUES ?`,
    [extraTransactions]
  );

  return { poIds, grnIds, ginIds };
}

async function seedJournalEntries(
  connection: Connection,
  accountMap: Record<string, number>,
  totals: { po1Total: number; po2Total: number },
  workflowIds: { ginId: number; salesOrderId: number }
) {
  const entries = [
    ['2026-05-05', 'GRN-2026-001', 'ບັນທຶກຮັບວັດສະດຸຈາກ PO-2026-001', totals.po1Total, 'posted'],
    ['2026-05-08', 'GRN-2026-002', 'ບັນທຶກຮັບວາວ ແລະ ກົງເຕີຈາກ PO-2026-002', totals.po2Total, 'posted'],
    ['2026-05-13', 'GIN-2026-001', 'ບັນທຶກເບີກວັດສະດຸສຳລັບວຽກສ້ອມແປງ', 40 * 25000 + 5 * 285000 + 20 * 185000, 'posted'],
    ['2026-05-22', 'SO-2026-001', 'ບັນທຶກຈຳໜ່າຍກົງເຕີໂຄງການ', 10 * 185000, 'posted'],
  ];

  const entryIds: number[] = [];
  for (const entry of entries) {
    entryIds.push(
      await insertOne(
        connection,
        'INSERT INTO journal_entries (date, reference_number, description, total_amount, status) VALUES (?, ?, ?, ?, ?)',
        entry
      )
    );
  }

  const issueAmount = 40 * 25000 + 5 * 285000 + 20 * 185000;
  const saleAmount = 10 * 185000;
  const lines = [
    [entryIds[0], accountMap['1311'], totals.po1Total, 0, 'Dr Inventory from GRN-2026-001'],
    [entryIds[0], accountMap['401'], 0, totals.po1Total, 'Cr Supplier payable'],
    [entryIds[1], accountMap['1311'], totals.po2Total, 0, 'Dr Inventory from GRN-2026-002'],
    [entryIds[1], accountMap['401'], 0, totals.po2Total, 'Cr Supplier payable'],
    [entryIds[2], accountMap['602'], issueAmount, 0, `Dr Repair expense from GIN ${workflowIds.ginId}`],
    [entryIds[2], accountMap['1311'], 0, issueAmount, 'Cr Inventory issued'],
    [entryIds[3], accountMap['602'], saleAmount, 0, `Dr Project material expense from SO ${workflowIds.salesOrderId}`],
    [entryIds[3], accountMap['1311'], 0, saleAmount, 'Cr Inventory sold'],
  ];
  await connection.query(
    'INSERT INTO journal_entry_lines (journal_entry_id, account_id, debit, credit, description) VALUES ?',
    [lines]
  );

  for (let i = 0; i < 8; i++) {
    const amount = 150000 + i * 75000;
    const entryId = await insertOne(
      connection,
      'INSERT INTO journal_entries (date, reference_number, description, total_amount, status) VALUES (?, ?, ?, ?, ?)',
      [
        `2026-05-${String(14 + i).padStart(2, '0')}`,
        `JE-2026-${String(i + 1).padStart(3, '0')}`,
        `ບັນທຶກຄ່າໃຊ້ຈ່າຍວັດສະດຸຕົວຢ່າງ ${i + 1}`,
        amount,
        i % 4 === 0 ? 'draft' : 'posted',
      ]
    );
    await connection.query(
      'INSERT INTO journal_entry_lines (journal_entry_id, account_id, debit, credit, description) VALUES ?',
      [[[entryId, accountMap['602'], amount, 0, 'Dr Demo expense'], [entryId, accountMap['1311'], 0, amount, 'Cr Demo inventory']]]
    );
  }
}

async function seedCurrentPeriodCoverage(
  connection: Connection,
  maps: {
    users: Record<string, number>;
    suppliers: Record<string, number>;
    warehouses: Record<string, number>;
    locations: Record<string, number>;
    materials: Record<string, MaterialRow>;
    branches: Record<string, number>;
    accounts: Record<string, number>;
    customers: Record<string, number>;
  },
  workflowIds: { jobId: number },
  stockMap: Record<string, number>
) {
  const now = new Date();
  const today = formatYmd(now);
  const yesterday = formatYmd(addDays(now, -1));
  const monthStart = formatYmd(new Date(now.getFullYear(), now.getMonth(), 1));
  const year = now.getFullYear();

  const supplierIds = Object.values(maps.suppliers);
  const customerIds = Object.values(maps.customers);
  const warehouseMain = maps.warehouses['WH-MAIN'];
  const warehouseXtn = maps.warehouses['WH-XTN'];
  const locationMainA = maps.locations['WH-MAIN-A'];
  const locationMainC = maps.locations['WH-MAIN-C'];
  const locationXtnA = maps.locations['WH-XTN-A'];
  const locationXtnC = maps.locations['WH-XTN-C'];

  const poSpecs = [
    {
      poNumber: `PO-${year}-101`,
      status: 'pending',
      orderDate: monthStart,
      supplierId: supplierIds[0],
      warehouseId: warehouseMain,
      userId: maps.users.admin,
      items: [
        { material: maps.materials['PVC-025-01'], qty: 18, unitPrice: Number(maps.materials['PVC-025-01'].avg_cost || 0) },
        { material: maps.materials['MET-050-02'], qty: 4, unitPrice: Number(maps.materials['MET-050-02'].avg_cost || 0) },
      ],
    },
    {
      poNumber: `PO-${year}-102`,
      status: 'approved',
      orderDate: monthStart,
      supplierId: supplierIds[1] || supplierIds[0],
      warehouseId: warehouseMain,
      userId: maps.users.accountant,
      items: [
        { material: maps.materials['PVC-032-01'], qty: 12, unitPrice: Number(maps.materials['PVC-032-01'].avg_cost || 0) },
        { material: maps.materials['CONS-001'], qty: 8, unitPrice: Number(maps.materials['CONS-001'].avg_cost || 0) },
      ],
    },
    {
      poNumber: `PO-${year}-103`,
      status: 'completed',
      orderDate: yesterday,
      supplierId: supplierIds[2] || supplierIds[0],
      warehouseId: warehouseMain,
      userId: maps.users.storekeeper,
      items: [
        { material: maps.materials['PVC-020-01'], qty: 24, unitPrice: Number(maps.materials['PVC-020-01'].avg_cost || 0) },
        { material: maps.materials['VAL-050-01'], qty: 3, unitPrice: Number(maps.materials['VAL-050-01'].avg_cost || 0) },
      ],
    },
  ];

  const poIds: number[] = [];
  for (const spec of poSpecs) {
    const total = spec.items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
    const poId = await insertOne(
      connection,
      `INSERT INTO purchase_orders
        (po_number, supplier_id, warehouse_id, user_id, order_date, status, total_amount, debit_account_id, credit_account_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [spec.poNumber, spec.supplierId, spec.warehouseId, spec.userId, spec.orderDate, spec.status, total, maps.accounts['1311'], maps.accounts['401']]
    );
    poIds.push(poId);
    await connection.query(
      'INSERT INTO purchase_order_items (purchase_order_id, material_id, quantity, unit_price, sub_total) VALUES ?',
      [spec.items.map((item) => [poId, item.material.id, item.qty, item.unitPrice, item.qty * item.unitPrice])]
    );
  }

  const grnId = await insertOne(
    connection,
    `INSERT INTO goods_receipt_notes (grn_number, po_id, warehouse_id, receipt_date, status, notes, received_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [`GRN-${year}-101`, poIds[2], warehouseMain, today, 'completed', 'ຮັບເຂົ້າລາຍການສຳລັບ report ປະຈຸບັນ', maps.users.storekeeper]
  );
  await connection.query(
    `INSERT INTO goods_receipt_note_items
      (goods_receipt_note_id, material_id, quantity, unit_price, unit_id, lot_number, location_id, remark)
     VALUES ?`,
    [[
      [grnId, maps.materials['PVC-020-01'].id, 24, maps.materials['PVC-020-01'].avg_cost, maps.materials['PVC-020-01'].unit_id, 'PVC-020-CUR', locationMainA, 'ຮັບຕົວຢ່າງ current month'],
      [grnId, maps.materials['VAL-050-01'].id, 3, maps.materials['VAL-050-01'].avg_cost, maps.materials['VAL-050-01'].unit_id, 'VAL-CUR-01', locationMainC, 'ຮັບຕົວຢ່າງ current month'],
    ]]
  );

  const currentJobId = workflowIds.jobId;
  const mrId = await insertOne(
    connection,
    `INSERT INTO material_requisitions
      (job_id, requester_id, warehouse_id, mrf_number, status, type, branch_id, destination_location, reference_number, reference_date, debit_account_code, credit_account_code, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      currentJobId,
      maps.users.admin,
      warehouseMain,
      `MRF-${year}-101`,
      'issued',
      'withdrawal',
      maps.branches['ODX-HQ'],
      'ຫນ່ວຍປະຕິບັດການຫຼັກ',
      `REQ-${year}-101`,
      today,
      '602',
      '1311',
      'ໃບເບີກຕົວຢ່າງເດືອນປະຈຸບັນ',
    ]
  );
  await connection.query('INSERT INTO mr_items (mr_id, material_id, requested_qty, remark) VALUES ?', [
    [
      [mrId, maps.materials['PVC-032-01'].id, 16, 'ໃຊ້ສຳລັບວຽກຕົວຢ່າງ'],
      [mrId, maps.materials['MET-050-02'].id, 2, 'ໃຊ້ສຳລັບວຽກຕົວຢ່າງ'],
    ],
  ]);

  const ginId = await insertOne(
    connection,
    `INSERT INTO goods_issue_notes
      (mr_id, issued_by_id, warehouse_id, gin_number, issue_date, status)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [mrId, maps.users.storekeeper, warehouseMain, `GIN-${year}-101`, today, 'completed']
  );
  await connection.query('INSERT INTO goods_issue_note_items (gin_id, material_id, issued_quantity, location_id) VALUES ?', [
    [
      [ginId, maps.materials['PVC-032-01'].id, 16, locationMainA],
      [ginId, maps.materials['MET-050-02'].id, 2, locationMainC],
    ],
  ]);

  const transferId = await insertOne(
    connection,
    `INSERT INTO stock_transfers
      (transfer_number, from_warehouse_id, to_warehouse_id, transfer_date, status, notes, user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [`TRF-${year}-101`, warehouseMain, warehouseXtn, today, 'completed', 'ໂອນສິນຄ້າປະຈຸບັນໄປສາງຍ່ອຍ', maps.users.admin]
  );
  await connection.query('INSERT INTO stock_transfer_items (transfer_id, material_id, quantity, from_location_id, to_location_id) VALUES ?', [
    [
      [transferId, maps.materials['PVC-020-01'].id, 12, locationMainA, locationXtnA],
      [transferId, maps.materials['VAL-050-01'].id, 1, locationMainC, locationXtnC],
    ],
  ]);

  const adjustmentId = await insertOne(
    connection,
    `INSERT INTO inventory_adjustments
      (adjustment_number, warehouse_id, adjust_date, status, reason, notes, user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [`ADJ-${year}-101`, warehouseMain, today, 'completed', 'ກວດນັບພົບຂາດ', 'ປັບຍອດປະຈຸບັນເພື່ອລາຍງານ', maps.users.accountant]
  );
  await connection.query(
    'INSERT INTO adjustment_items (adjustment_id, stock_id, material_id, location_id, system_qty, physical_qty, variance) VALUES ?',
    [[[adjustmentId, stockMap['main-pvc025'], maps.materials['PVC-025-01'].id, locationMainA, 90, 88, -2]]]
  );

  const salesOrderId = await insertOne(
    connection,
    `INSERT INTO sales_orders
      (order_number, customer_id, warehouse_id, order_date, status, total_amount, notes, user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [`SO-${year}-101`, customerIds[0], warehouseMain, today, 'shipped', 5 * Number(maps.materials['MET-050-02'].avg_cost || 0), 'ຈຳໜ່າຍຕົວຢ່າງປະຈຸບັນ', maps.users.admin]
  );
  await connection.query('INSERT INTO sales_order_items (sales_order_id, material_id, quantity, unit_price, sub_total) VALUES ?', [
    [[salesOrderId, maps.materials['MET-050-02'].id, 5, Number(maps.materials['MET-050-02'].avg_cost || 0), 5 * Number(maps.materials['MET-050-02'].avg_cost || 0)]],
  ]);

  const cycleCountId = await insertOne(
    connection,
    `INSERT INTO cycle_counts
      (count_code, warehouse_id, user_id, count_date, status, scope, scope_details, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [`CC-${year}-101`, warehouseMain, maps.users.storekeeper, today, 'completed', 'by_location', JSON.stringify({ locationCode: 'WH-MAIN-A', currentPeriod: true }), 'ກວດນັບປະຈຸບັນ']
  );
  await connection.query(
    'INSERT INTO cycle_count_items (cycle_count_id, stock_id, material_id, location_id, system_qty, counted_qty, variance) VALUES ?',
    [
      [
        [cycleCountId, stockMap['main-pvc025'], maps.materials['PVC-025-01'].id, locationMainA, 90, 88, -2],
        [cycleCountId, stockMap['main-pvc032'], maps.materials['PVC-032-01'].id, locationMainA, 80, 81, 1],
      ],
    ]
  );
  await connection.query(
    'INSERT INTO cycle_count_attachments (cycle_count_id, file_name, file_path, file_type) VALUES ?',
    [[[cycleCountId, `cycle-count-current-${year}.pdf`, `/uploads/cycle-counts/cycle-count-current-${year}.pdf`, 'application/pdf']]]
  );

  const inventoryTxns = [
    [stockMap['main-pvc020'], maps.materials['PVC-020-01'].id, warehouseMain, 'IN', 24, Number(maps.materials['PVC-020-01'].avg_cost || 0), 'GRN', grnId, `GRN-${year}-101`, maps.users.storekeeper, `${monthStart} 09:00:00`],
    [stockMap['main-val050'], maps.materials['VAL-050-01'].id, warehouseMain, 'IN', 3, Number(maps.materials['VAL-050-01'].avg_cost || 0), 'GRN', grnId, `GRN-${year}-101`, maps.users.storekeeper, `${monthStart} 09:05:00`],
    [stockMap['main-pvc032'], maps.materials['PVC-032-01'].id, warehouseMain, 'OUT', -16, Number(maps.materials['PVC-032-01'].avg_cost || 0), 'GIN', ginId, `GIN-${year}-101`, maps.users.storekeeper, `${monthStart} 10:00:00`],
    [stockMap['main-meter'], maps.materials['MET-050-02'].id, warehouseMain, 'OUT', -2, Number(maps.materials['MET-050-02'].avg_cost || 0), 'GIN', ginId, `GIN-${year}-101`, maps.users.storekeeper, `${monthStart} 10:05:00`],
    [stockMap['main-pvc020'], maps.materials['PVC-020-01'].id, warehouseMain, 'OUT', -12, Number(maps.materials['PVC-020-01'].avg_cost || 0), 'TRANSFER', transferId, `TRF-${year}-101`, maps.users.admin, `${monthStart} 11:00:00`],
    [stockMap['xtn-pvc020'], maps.materials['PVC-020-01'].id, warehouseXtn, 'IN', 12, Number(maps.materials['PVC-020-01'].avg_cost || 0), 'TRANSFER', transferId, `TRF-${year}-101`, maps.users.admin, `${monthStart} 11:05:00`],
    [stockMap['main-val050'], maps.materials['VAL-050-01'].id, warehouseMain, 'OUT', -1, Number(maps.materials['VAL-050-01'].avg_cost || 0), 'TRANSFER', transferId, `TRF-${year}-101`, maps.users.admin, `${monthStart} 11:10:00`],
    [stockMap['xtn-val050'], maps.materials['VAL-050-01'].id, warehouseXtn, 'IN', 1, Number(maps.materials['VAL-050-01'].avg_cost || 0), 'TRANSFER', transferId, `TRF-${year}-101`, maps.users.admin, `${monthStart} 11:15:00`],
    [stockMap['main-pvc025'], maps.materials['PVC-025-01'].id, warehouseMain, 'ADJ', -2, Number(maps.materials['PVC-025-01'].avg_cost || 0), 'ADJUSTMENT', adjustmentId, `ADJ-${year}-101`, maps.users.accountant, `${monthStart} 15:00:00`],
    [stockMap['main-meter'], maps.materials['MET-050-02'].id, warehouseMain, 'OUT', -5, Number(maps.materials['MET-050-02'].avg_cost || 0), 'SALE', salesOrderId, `SO-${year}-101`, maps.users.admin, `${monthStart} 16:00:00`],
  ];
  await connection.query(
    `INSERT INTO inventory_transactions
      (stock_id, material_id, warehouse_id, transaction_type, quantity, cost_at_time, reference_type, reference_id, reference_number, user_id, transaction_datetime)
     VALUES ?`,
    [inventoryTxns]
  );

  const receiptAccounts = ['1311.1', '1311.2', '1311.3', '1311.4', '1311.6', '1312'];
  const issueAccounts = ['501.1', '501.2', '501.3', '501.4', '501.5', '501.6', '602.1', '6012', '6013', '6014', '6016', '602.2.1', '602.2.2', '602.5', '2317', '2417', '24183'];
  const receiptRows = [
    { code: '1311.1', amount: 180000 },
    { code: '1311.2', amount: 140000 },
    { code: '1311.3', amount: 160000 },
    { code: '1311.4', amount: 120000 },
    { code: '1311.6', amount: 90000 },
    { code: '1312', amount: 110000 },
  ];
  for (let i = 0; i < receiptRows.length; i++) {
    const row = receiptRows[i];
    const entryId = await insertOne(
      connection,
      'INSERT INTO journal_entries (date, reference_number, description, total_amount, status) VALUES (?, ?, ?, ?, ?)',
      [monthStart, `JE-CUR-R-${String(i + 1).padStart(3, '0')}`, `ບັນທຶກຮັບປະຈຸບັນ ${row.code}`, row.amount, 'posted']
    );
    await connection.query(
      'INSERT INTO journal_entry_lines (journal_entry_id, account_id, debit, credit, description) VALUES ?',
      [[[entryId, maps.accounts[row.code], row.amount, 0, `Dr ${row.code}`], [entryId, maps.accounts['401'], 0, row.amount, 'Cr AP']]]
    );
  }

  const issueRows = [
    { row: '1311.1', col: '501.1', amount: 65000 },
    { row: '1311.2', col: '501.2', amount: 72000 },
    { row: '1311.3', col: '501.3', amount: 84000 },
    { row: '1311.4', col: '501.4', amount: 93000 },
    { row: '1311.6', col: '501.5', amount: 56000 },
    { row: '1312', col: '501.6', amount: 91000 },
    { row: '1311.1', col: '602.1', amount: 44000 },
    { row: '1311.2', col: '6012', amount: 51000 },
    { row: '1311.3', col: '6013', amount: 61000 },
    { row: '1311.4', col: '6014', amount: 47000 },
    { row: '1311.6', col: '6016', amount: 39000 },
    { row: '1312', col: '602.2.1', amount: 25000 },
    { row: '1311.1', col: '602.2.2', amount: 33000 },
    { row: '1311.2', col: '602.5', amount: 28000 },
    { row: '1311.3', col: '2317', amount: 76000 },
    { row: '1311.4', col: '2417', amount: 64000 },
    { row: '1311.6', col: '24183', amount: 58000 },
  ];
  for (let i = 0; i < issueRows.length; i++) {
    const row = issueRows[i];
    const entryId = await insertOne(
      connection,
      'INSERT INTO journal_entries (date, reference_number, description, total_amount, status) VALUES (?, ?, ?, ?, ?)',
      [today, `JE-CUR-I-${String(i + 1).padStart(3, '0')}`, `ບັນທຶກຈ່າຍປະຈຸບັນ ${row.row} -> ${row.col}`, row.amount, 'posted']
    );
    await connection.query(
      'INSERT INTO journal_entry_lines (journal_entry_id, account_id, debit, credit, description) VALUES ?',
      [[[entryId, maps.accounts[row.col], row.amount, 0, `Dr ${row.col}`], [entryId, maps.accounts[row.row], 0, row.amount, `Cr ${row.row}`]]]
    );
  }
}

async function seedNotificationsAndAudit(
  connection: Connection,
  userMap: Record<string, number>,
  workflowIds: { mr2Id: number; transferId: number; cycleCountId: number }
) {
  const notifications = [
    [userMap.admin, 'ສິນຄ້າໃກ້ໝົດສະຕ໋ອກ', 'ວາວປະຕູນ້ຳ 50mm ໃນສາງກາງໃກ້ reorder point', 'low_stock', 0, '/reports/inventory/low-stock'],
    [userMap.accountant, 'ລໍຖ້າອະນຸມັດໃບເບີກ', 'MRF-2026-002 ລໍຖ້າການກວດສອບ', 'approval', 0, `/issuance/requisitions/${workflowIds.mr2Id}`],
    [userMap.storekeeper, 'ໂອນຍ້າຍສຳເລັດ', 'TRF-2026-001 ໂອນຈາກສາງກາງໄປສາງຍ່ອຍສຳເລັດ', 'transfer', 1, `/inventory/transfers/${workflowIds.transferId}`],
  ];
  const notificationTypes = ['info', 'success', 'warning', 'error', 'approval', 'transfer', 'low_stock'];
  const userIds = Object.values(userMap).filter(Boolean);
  for (let i = 0; i < 18; i++) {
    notifications.push([
      userIds[i % userIds.length],
      `ແຈ້ງເຕືອນຕົວຢ່າງ ${i + 1}`,
      `ຂໍ້ຄວາມແຈ້ງເຕືອນສຳລັບການທົດສອບ feature notification ລຳດັບ ${i + 1}`,
      notificationTypes[i % notificationTypes.length],
      i % 3 === 0 ? 1 : 0,
      i % 2 === 0 ? '/dashboard' : '/inventory/dashboard',
    ]);
  }
  await connection.query('INSERT INTO notifications (user_id, title, message, type, is_read, link) VALUES ?', [notifications]);

  const auditLogs = [
    [userMap.admin, 'login', 'users', userMap.admin, null, JSON.stringify({ username: 'admin' }), 'Admin logged in for demo data review', '127.0.0.1', 'Demo Seeder'],
    [userMap.storekeeper, 'create', 'goods_receipt_notes', null, null, JSON.stringify({ grnNumber: 'GRN-2026-001' }), 'ສ້າງໃບຮັບວັດສະດຸຕົວຢ່າງ', '127.0.0.1', 'Demo Seeder'],
    [userMap.accountant, 'create', 'cycle_counts', workflowIds.cycleCountId, null, JSON.stringify({ countCode: 'CC-2026-001' }), 'ສ້າງການກວດນັບສະຕ໋ອກຕົວຢ່າງ', '127.0.0.1', 'Demo Seeder'],
  ];
  const actions = ['create', 'update', 'delete', 'login', 'approve', 'reject'];
  const tables = ['materials', 'purchase_orders', 'goods_receipt_notes', 'material_requisitions', 'goods_issue_notes', 'inventory_stock', 'stock_transfers', 'cycle_counts', 'settings', 'users'];
  for (let i = 0; i < 30; i++) {
    auditLogs.push([
      userIds[i % userIds.length],
      actions[i % actions.length],
      tables[i % tables.length],
      i + 1,
      JSON.stringify({ before: `demo-before-${i + 1}` }),
      JSON.stringify({ after: `demo-after-${i + 1}` }),
      `ປະຫວັດການໃຊ້ງານຕົວຢ່າງ ${i + 1}`,
      '127.0.0.1',
      'Demo Seeder',
    ]);
  }
  await connection.query(
    'INSERT INTO audit_logs (user_id, action, table_name, record_id, old_values, new_values, description, ip_address, user_agent) VALUES ?',
    [auditLogs]
  );
}

export async function seedFullDemoData() {
  console.log('🌱 [full-demo] Seeding complete workflow demo data...');
  const connection = await getConnection();

  try {
    for (const table of workflowTables) {
      await truncateTable(connection, table);
    }

    await seedFoundationSettings(connection);
    await seedBranches(connection);
    await configureMaterials(connection);

    const accountMap = await mapBy(connection, 'accounts', 'code');
    const userMap = await mapBy(connection, 'users', 'username');
    const warehouseMap = await mapBy(connection, 'warehouses', 'code');
    const locationMap = await mapBy(connection, 'locations', 'code');
    const supplierMap = await mapBy(connection, 'suppliers', 'name');
    const customerMap = await mapBy(connection, 'customers', 'tax_id');
    const branchMap = await mapBy(connection, 'branches', 'code');
    const [materialRows] = await connection.query('SELECT id, barcode, unit_id, avg_cost FROM materials');
    const materialMap = Object.fromEntries((materialRows as MaterialRow[]).map((row) => [row.barcode, row]));

    await seedAccountingSettings(connection, accountMap);
    const procurement = await seedProcurement(connection, {
      users: userMap,
      suppliers: supplierMap,
      warehouses: warehouseMap,
      accounts: accountMap,
      locations: locationMap,
      materials: materialMap,
    });
    const stockMap = await seedStock(connection, {
      warehouses: warehouseMap,
      locations: locationMap,
      materials: materialMap,
    });
    const workflows = await seedOperationalWorkflows(
      connection,
      {
        users: userMap,
        warehouses: warehouseMap,
        locations: locationMap,
        materials: materialMap,
        branches: branchMap,
        accounts: accountMap,
        customers: customerMap,
      },
      procurement,
      stockMap
    );
    await seedTransactions(connection, { users: userMap, warehouses: warehouseMap, materials: materialMap }, { ...procurement, ...workflows }, stockMap);
    await seedBulkFeatureData(
      connection,
      {
        users: userMap,
        suppliers: supplierMap,
        warehouses: warehouseMap,
        locations: locationMap,
        materials: materialMap,
        branches: branchMap,
        accounts: accountMap,
        customers: customerMap,
      }
    );
    await seedJournalEntries(connection, accountMap, procurement, workflows);
    await seedCurrentPeriodCoverage(
      connection,
      {
        users: userMap,
        suppliers: supplierMap,
        warehouses: warehouseMap,
        locations: locationMap,
        materials: materialMap,
        branches: branchMap,
        accounts: accountMap,
        customers: customerMap,
      },
      workflows,
      stockMap
    );
    await seedNotificationsAndAudit(connection, userMap, workflows);

    console.log('✅ [full-demo] Seeded complete workflow demo data');
  } finally {
    await connection.end();
  }
}
