import {
  mysqlTable,
  serial,
  varchar,
  timestamp,
  text,
  int,
  decimal,
  boolean,
  date,
  datetime,
  mysqlEnum,
  json,
  bigint,
  tinyint,
  foreignKey,
} from 'drizzle-orm/mysql-core';
import { relations } from 'drizzle-orm';

// ─────────────────────────────────────────────────
// Module 1: Foundation
// ─────────────────────────────────────────────────

export const companies = mysqlTable('companies', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  name: varchar('name', { length: 255 }).notNull(),
  address: text('address'),
  phone: varchar('phone', { length: 50 }),
  email: varchar('email', { length: 100 }),
  logo: varchar('logo', { length: 255 }),
  taxId: varchar('tax_id', { length: 50 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const settings = mysqlTable('settings', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  key: varchar('key', { length: 100 }).notNull().unique(),
  value: text('value'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const roles = mysqlTable('roles', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  name: varchar('name', { length: 100 }).notNull().unique(),
  permissions: json('permissions'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
  deletedAt: datetime('deleted_at'),
});

export const users = mysqlTable('users', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }),
  username: varchar('username', { length: 50 }).notNull().unique(),
  gender: varchar('gender', { length: 20 }).notNull(),
  profileImage: varchar('profile_image', { length: 255 }),
  phoneNumber: varchar('phone_number', { length: 20 }).notNull().unique(),
  email: varchar('email', { length: 100 }).notNull().unique(),
  roleId: bigint('role_id', { mode: 'number' }).notNull().references(() => roles.id),
  warehouseId: bigint('warehouse_id', { mode: 'number' }).references(() => warehouses.id),
  status: varchar('status', { length: 20 }).default('active'),
  emailVerifiedAt: timestamp('email_verified_at'),
  password: varchar('password', { length: 255 }).notNull(),
  rememberToken: varchar('remember_token', { length: 100 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
  deletedAt: datetime('deleted_at'),
});

// ─────────────────────────────────────────────────
// Module 2: Master Data
// ─────────────────────────────────────────────────

export const categories = mysqlTable('categories', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  name: varchar('name', { length: 100 }).notNull(),
  accountId: bigint('account_id', { mode: 'number' }).references(() => accounts.id),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
  deletedAt: datetime('deleted_at'),
});

export const units = mysqlTable('units', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  name: varchar('name', { length: 100 }).notNull(),
  abbreviation: varchar('abbreviation', { length: 20 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
  deletedAt: datetime('deleted_at'),
});

export const suppliers = mysqlTable('suppliers', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  name: varchar('name', { length: 255 }).notNull(),
  contactPerson: varchar('contact_person', { length: 100 }),
  phone: varchar('phone', { length: 50 }),
  email: varchar('email', { length: 100 }),
  address: text('address'),
  isInternal: boolean('is_internal').default(false),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
  deletedAt: datetime('deleted_at'),
});

export const warehouses = mysqlTable('warehouses', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  name: varchar('name', { length: 255 }).notNull(),
  code: varchar('code', { length: 50 }),
  location: varchar('location', { length: 255 }),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
  deletedAt: datetime('deleted_at'),
});

export const locations = mysqlTable('locations', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  warehouseId: bigint('warehouse_id', { mode: 'number' }).notNull().references(() => warehouses.id),
  name: varchar('name', { length: 255 }).notNull(),
  code: varchar('code', { length: 50 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
  deletedAt: datetime('deleted_at'),
});

export const materials = mysqlTable('materials', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  categoryId: bigint('category_id', { mode: 'number' }).notNull().references(() => categories.id),
  unitId: bigint('unit_id', { mode: 'number' }).notNull().references(() => units.id),
  nameLa: varchar('name_la', { length: 255 }).notNull(),
  nameEn: varchar('name_en', { length: 255 }),
  barcode: varchar('barcode', { length: 100 }).unique(),
  avgCost: decimal('avg_cost', { precision: 15, scale: 2 }).default('0'),
  reorderPoint: int('reorder_point').default(0),
  requiresLotNumber: boolean('requires_lot_number').default(false),
  costingMethod: varchar('costing_method', { length: 30 }).default('weighted_average'),
  trackExpiryDate: boolean('track_expiry_date').default(false),
  image: text('image'),
  expiryDate: date('expiry_date'),
  deletedAt: datetime('deleted_at'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const customers = mysqlTable('customers', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  name: varchar('name', { length: 255 }).notNull(),
  contactPerson: varchar('contact_person', { length: 100 }),
  phone: varchar('phone', { length: 50 }),
  email: varchar('email', { length: 100 }),
  address: text('address'),
  taxId: varchar('tax_id', { length: 50 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
  deletedAt: datetime('deleted_at'),
});

export const branches = mysqlTable('branches', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  name: varchar('name', { length: 255 }).notNull(),
  code: varchar('code', { length: 50 }),
  address: text('address'),
  phone: varchar('phone', { length: 50 }),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
  deletedAt: datetime('deleted_at'),
});

// ─────────────────────────────────────────────────
// Module 3: Inventory
// ─────────────────────────────────────────────────

export const inventoryStock = mysqlTable('inventory_stock', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  materialId: bigint('material_id', { mode: 'number' }).notNull().references(() => materials.id),
  warehouseId: bigint('warehouse_id', { mode: 'number' }).notNull().references(() => warehouses.id),
  locationId: bigint('location_id', { mode: 'number' }).notNull().references(() => locations.id),
  currentQuantity: int('current_quantity').default(0),
  lotNumber: varchar('lot_number', { length: 100 }),
  expiryDate: date('expiry_date'),
  barcodeId: varchar('barcode_id', { length: 100 }),
  unitCost: decimal('unit_cost', { precision: 15, scale: 2 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const inventoryTransactions = mysqlTable('inventory_transactions', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  stockId: bigint('stock_id', { mode: 'number' }).notNull().references(() => inventoryStock.id),
  materialId: bigint('material_id', { mode: 'number' }).notNull().references(() => materials.id),
  warehouseId: bigint('warehouse_id', { mode: 'number' }).references(() => warehouses.id),
  transactionType: varchar('transaction_type', { length: 20 }).notNull(), // IN, OUT, ADJ, etc
  quantity: int('quantity').notNull(),
  costAtTime: decimal('cost_at_time', { precision: 15, scale: 2 }),
  referenceType: varchar('reference_type', { length: 50 }),
  referenceId: bigint('reference_id', { mode: 'number' }),
  referenceNumber: varchar('reference_number', { length: 100 }),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id),
  transactionDatetime: datetime('transaction_datetime').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const inventoryAdjustments = mysqlTable('inventory_adjustments', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  adjustmentNumber: varchar('adjustment_number', { length: 50 }).notNull().unique(),
  warehouseId: bigint('warehouse_id', { mode: 'number' }).notNull().references(() => warehouses.id),
  adjustDate: date('adjust_date').notNull(),
  status: varchar('status', { length: 30 }).default('pending'),
  reason: text('reason'),
  notes: text('notes'),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const adjustmentItems = mysqlTable('adjustment_items', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  adjustmentId: bigint('adjustment_id', { mode: 'number' }).notNull().references(() => inventoryAdjustments.id),
  stockId: bigint('stock_id', { mode: 'number' }).references(() => inventoryStock.id),
  materialId: bigint('material_id', { mode: 'number' }).notNull().references(() => materials.id),
  locationId: bigint('location_id', { mode: 'number' }).notNull().references(() => locations.id),
  systemQty: int('system_qty').default(0),
  physicalQty: int('physical_qty').default(0),
  variance: int('variance').default(0),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const inventoryAdjustmentsRelations = relations(inventoryAdjustments, ({ one, many }) => ({
  warehouse: one(warehouses, { fields: [inventoryAdjustments.warehouseId], references: [warehouses.id] }),
  user: one(users, { fields: [inventoryAdjustments.userId], references: [users.id] }),
  items: many(adjustmentItems),
}));

export const adjustmentItemsRelations = relations(adjustmentItems, ({ one }) => ({
  adjustment: one(inventoryAdjustments, { fields: [adjustmentItems.adjustmentId], references: [inventoryAdjustments.id] }),
  stock: one(inventoryStock, { fields: [adjustmentItems.stockId], references: [inventoryStock.id] }),
  material: one(materials, { fields: [adjustmentItems.materialId], references: [materials.id] }),
  location: one(locations, { fields: [adjustmentItems.locationId], references: [locations.id] }),
}));

// ─────────────────────────────────────────────────
// Module 4: Procurement
// ─────────────────────────────────────────────────

export const purchaseOrders = mysqlTable('purchase_orders', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  poNumber: varchar('po_number', { length: 50 }).notNull().unique(),
  supplierId: bigint('supplier_id', { mode: 'number' }).notNull().references(() => suppliers.id),
  warehouseId: bigint('warehouse_id', { mode: 'number' }).notNull().references(() => warehouses.id),
  userId: bigint('user_id', { mode: 'number' }).references(() => users.id),
  orderDate: date('order_date').notNull(),
  status: varchar('status', { length: 30 }).default('pending'), // pending, approved, partial, completed, cancelled
  totalAmount: decimal('total_amount', { precision: 15, scale: 2 }).default('0'),
  debitAccountId: bigint('debit_account_id', { mode: 'number' }).references(() => accounts.id),
  creditAccountId: bigint('credit_account_id', { mode: 'number' }).references(() => accounts.id),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const purchaseOrderItems = mysqlTable('purchase_order_items', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  purchaseOrderId: bigint('purchase_order_id', { mode: 'number' })
    .notNull()
    .references(() => purchaseOrders.id, { onDelete: 'cascade' }),
  materialId: bigint('material_id', { mode: 'number' }).notNull().references(() => materials.id),
  quantity: int('quantity').notNull(),
  unitPrice: decimal('unit_price', { precision: 15, scale: 2 }).notNull(),
  subTotal: decimal('sub_total', { precision: 15, scale: 2 }).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const goodsReceiptNotes = mysqlTable('goods_receipt_notes', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  grnNumber: varchar('grn_number', { length: 50 }).notNull().unique(),
  poId: bigint('po_id', { mode: 'number' }).notNull().references(() => purchaseOrders.id),
  warehouseId: bigint('warehouse_id', { mode: 'number' }).notNull().references(() => warehouses.id),
  receiptDate: date('receipt_date').notNull(),
  status: varchar('status', { length: 30 }).default('pending'), // pending, received, partial, completed, cancelled
  notes: text('notes'),
  receivedBy: bigint('received_by', { mode: 'number' }).notNull().references(() => users.id),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const goodsReceiptNoteItems = mysqlTable(
  'goods_receipt_note_items',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
    goodsReceiptNoteId: bigint('goods_receipt_note_id', { mode: 'number' }).notNull(),
    materialId: bigint('material_id', { mode: 'number' }).notNull().references(() => materials.id),
    quantity: decimal('quantity', { precision: 15, scale: 2 }).notNull(),
    unitPrice: decimal('unit_price', { precision: 15, scale: 2 }).notNull().default('0'),
    unitId: bigint('unit_id', { mode: 'number' }).notNull().references(() => units.id),
    lotNumber: varchar('lot_number', { length: 100 }),
    locationId: bigint('location_id', { mode: 'number' }).notNull().references(() => locations.id),
    remark: text('remark'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').onUpdateNow(),
  },
  (table) => ({
    grnItemsGrnFk: foreignKey({
      columns: [table.goodsReceiptNoteId],
      foreignColumns: [goodsReceiptNotes.id],
      name: 'grn_items_grn_fk',
    }).onDelete('cascade'),
  }),
);

// ─────────────────────────────────────────────────
// Module 5: Issuance
// ─────────────────────────────────────────────────

export const projectJobs = mysqlTable('project_jobs', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  jobNumber: varchar('job_number', { length: 50 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  startDate: date('start_date'),
  endDate: date('end_date'),
  status: varchar('status', { length: 30 }).default('active'),
  expenseAccountId: bigint('expense_account_id', { mode: 'number' }).references(() => accounts.id),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
  deletedAt: datetime('deleted_at'),
});

export const materialRequisitions = mysqlTable('material_requisitions', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  jobId: bigint('job_id', { mode: 'number' }).references(() => projectJobs.id),
  requesterId: bigint('requester_id', { mode: 'number' }).notNull().references(() => users.id),
  warehouseId: bigint('warehouse_id', { mode: 'number' }).notNull().references(() => warehouses.id),
  mrfNumber: varchar('mrf_number', { length: 50 }).unique(),
  status: varchar('status', { length: 30 }).notNull().default('pending'), // Pending, Approved, Rejected, Issued
  type: varchar('type', { length: 30 }).default('withdrawal'), // withdrawal, transfer
  branchId: bigint('branch_id', { mode: 'number' }).references(() => branches.id),
  destinationLocation: varchar('destination_location', { length: 255 }),
  referenceNumber: varchar('reference_number', { length: 100 }),
  referenceDate: date('reference_date'),
  debitAccountCode: varchar('debit_account_code', { length: 50 }).default('6025'),
  creditAccountCode: varchar('credit_account_code', { length: 50 }).default('1312'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const mrItems = mysqlTable('mr_items', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  mrId: bigint('mr_id', { mode: 'number' }).notNull().references(() => materialRequisitions.id, { onDelete: 'cascade' }),
  materialId: bigint('material_id', { mode: 'number' }).notNull().references(() => materials.id),
  requestedQty: int('requested_qty').notNull(),
  remark: text('remark'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const goodsIssueNotes = mysqlTable('goods_issue_notes', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  mrId: bigint('mr_id', { mode: 'number' }).notNull().references(() => materialRequisitions.id),
  issuedById: bigint('issued_by_id', { mode: 'number' }).notNull().references(() => users.id),
  warehouseId: bigint('warehouse_id', { mode: 'number' }).references(() => warehouses.id),
  ginNumber: varchar('gin_number', { length: 50 }).unique(),
  issueDate: date('issue_date').notNull(),
  status: varchar('status', { length: 30 }).default('pending'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const goodsIssueNoteItems = mysqlTable('goods_issue_note_items', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  ginId: bigint('gin_id', { mode: 'number' }).notNull().references(() => goodsIssueNotes.id, { onDelete: 'cascade' }),
  materialId: bigint('material_id', { mode: 'number' }).notNull().references(() => materials.id),
  issuedQuantity: int('issued_quantity').notNull(),
  locationId: bigint('location_id', { mode: 'number' }).references(() => locations.id),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

// ─────────────────────────────────────────────────
// Module 6: Sales
// ─────────────────────────────────────────────────

export const salesOrders = mysqlTable('sales_orders', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  orderNumber: varchar('order_number', { length: 50 }).notNull().unique(),
  customerId: bigint('customer_id', { mode: 'number' }).notNull().references(() => customers.id),
  warehouseId: bigint('warehouse_id', { mode: 'number' }).references(() => warehouses.id),
  orderDate: date('order_date').notNull(),
  status: varchar('status', { length: 30 }).default('pending'),
  totalAmount: decimal('total_amount', { precision: 15, scale: 2 }).default('0'),
  notes: text('notes'),
  userId: bigint('user_id', { mode: 'number' }).references(() => users.id),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const salesOrderItems = mysqlTable('sales_order_items', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  salesOrderId: bigint('sales_order_id', { mode: 'number' }).notNull().references(() => salesOrders.id, { onDelete: 'cascade' }),
  materialId: bigint('material_id', { mode: 'number' }).notNull().references(() => materials.id),
  quantity: int('quantity').notNull(),
  unitPrice: decimal('unit_price', { precision: 15, scale: 2 }).notNull(),
  subTotal: decimal('sub_total', { precision: 15, scale: 2 }).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

// ─────────────────────────────────────────────────
// Module 6.5: Stock Transfers
// ─────────────────────────────────────────────────

export const stockTransfers = mysqlTable('stock_transfers', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  transferNumber: varchar('transfer_number', { length: 50 }).notNull().unique(),
  fromWarehouseId: bigint('from_warehouse_id', { mode: 'number' }).notNull().references(() => warehouses.id),
  toWarehouseId: bigint('to_warehouse_id', { mode: 'number' }).notNull().references(() => warehouses.id),
  transferDate: date('transfer_date').notNull(),
  status: varchar('status', { length: 30 }).default('completed'), // draft, pending, completed, cancelled
  notes: text('notes'),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const stockTransferItems = mysqlTable('stock_transfer_items', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  transferId: bigint('transfer_id', { mode: 'number' }).notNull().references(() => stockTransfers.id, { onDelete: 'cascade' }),
  materialId: bigint('material_id', { mode: 'number' }).notNull().references(() => materials.id),
  quantity: int('quantity').notNull(),
  fromLocationId: bigint('from_location_id', { mode: 'number' }).notNull().references(() => locations.id),
  toLocationId: bigint('to_location_id', { mode: 'number' }).notNull().references(() => locations.id),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

// ─────────────────────────────────────────────────
// Module 7: Accounting
// ─────────────────────────────────────────────────

export const accounts = mysqlTable('accounts', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  code: varchar('code', { length: 50 }).notNull().unique(),
  nameLa: varchar('name_la', { length: 255 }).notNull(),
  nameEn: varchar('name_en', { length: 255 }),
  parentId: bigint('parent_id', { mode: 'number' }), // self-referencing (set manually, no FK constraint to avoid circular)
  level: tinyint('level').default(1),
  type: varchar('type', { length: 20 }).notNull().default('asset'), // asset, liability, equity, revenue, expense
  isActive: boolean('is_active').default(true),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
  deletedAt: datetime('deleted_at'),
});

export const journalEntries = mysqlTable('journal_entries', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  date: date('date').notNull(),
  referenceNumber: varchar('reference_number', { length: 100 }),
  description: varchar('description', { length: 255 }),
  totalAmount: decimal('total_amount', { precision: 15, scale: 2 }).default('0'),
  status: varchar('status', { length: 20 }).default('draft'), // draft, posted, cancelled
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const journalEntryLines = mysqlTable('journal_entry_lines', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  journalEntryId: bigint('journal_entry_id', { mode: 'number' }).notNull().references(() => journalEntries.id, { onDelete: 'cascade' }),
  accountId: bigint('account_id', { mode: 'number' }).notNull().references(() => accounts.id),
  debit: decimal('debit', { precision: 15, scale: 2 }).default('0'),
  credit: decimal('credit', { precision: 15, scale: 2 }).default('0'),
  description: varchar('description', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const accountingSettings = mysqlTable('accounting_settings', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  settingKey: varchar('setting_key', { length: 100 }).notNull().unique(),
  accountId: bigint('account_id', { mode: 'number' }).notNull().references(() => accounts.id),
  description: varchar('description', { length: 255 }),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const auditLogs = mysqlTable('audit_logs', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id),
  action: varchar('action', { length: 50 }).notNull(), // create, update, delete, login
  tableName: varchar('table_name', { length: 100 }),
  recordId: bigint('record_id', { mode: 'number' }),
  oldValues: text('old_values'),
  newValues: text('new_values'),
  description: text('description'),
  ipAddress: varchar('ip_address', { length: 45 }),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const notifications = mysqlTable('notifications', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id),
  title: varchar('title', { length: 255 }).notNull(),
  message: text('message').notNull(),
  type: varchar('type', { length: 50 }).notNull(), // info, success, warning, error, low_stock, approval, transfer
  isRead: boolean('is_read').default(false),
  link: varchar('link', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

// ─────────────────────────────────────────────────
// Module 8: Audit (Cycle Count)
// ─────────────────────────────────────────────────

export const cycleCounts = mysqlTable('cycle_counts', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  countCode: varchar('count_code', { length: 50 }).notNull().unique(),
  warehouseId: bigint('warehouse_id', { mode: 'number' }).notNull().references(() => warehouses.id),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id),
  countDate: date('count_date').notNull(),
  status: varchar('status', { length: 20 }).default('pending'), // pending, in_progress, completed, cancelled
  scope: varchar('scope', { length: 20 }).notNull(), // full, by_location, by_material
  scopeDetails: json('scope_details'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const cycleCountItems = mysqlTable('cycle_count_items', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  cycleCountId: bigint('cycle_count_id', { mode: 'number' }).notNull().references(() => cycleCounts.id, { onDelete: 'cascade' }),
  stockId: bigint('stock_id', { mode: 'number' }).references(() => inventoryStock.id),
  materialId: bigint('material_id', { mode: 'number' }).notNull().references(() => materials.id),
  locationId: bigint('location_id', { mode: 'number' }).notNull().references(() => locations.id),
  systemQty: int('system_qty').default(0),
  countedQty: int('counted_qty').default(0),
  variance: int('variance').default(0),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const cycleCountAttachments = mysqlTable('cycle_count_attachments', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  cycleCountId: bigint('cycle_count_id', { mode: 'number' }).notNull().references(() => cycleCounts.id, { onDelete: 'cascade' }),
  fileName: varchar('file_name', { length: 255 }).notNull(),
  filePath: varchar('file_path', { length: 500 }).notNull(),
  fileType: varchar('file_type', { length: 50 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

export const jobAttachments = mysqlTable('job_attachments', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  jobId: bigint('job_id', { mode: 'number' }).notNull().references(() => projectJobs.id, { onDelete: 'cascade' }),
  fileName: varchar('file_name', { length: 255 }).notNull(),
  filePath: varchar('file_path', { length: 500 }).notNull(),
  fileType: varchar('file_type', { length: 100 }),
  fileSize: bigint('file_size', { mode: 'number' }), // in bytes
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
});

// ─────────────────────────────────────────────────
// Relations (for Drizzle Relational Queries)
// ─────────────────────────────────────────────────

export const rolesRelations = relations(roles, ({ many }) => ({
  users: many(users),
}));

export const usersRelations = relations(users, ({ one }) => ({
  role: one(roles, { fields: [users.roleId], references: [roles.id] }),
  warehouse: one(warehouses, { fields: [users.warehouseId], references: [warehouses.id] }),
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  account: one(accounts, { fields: [categories.accountId], references: [accounts.id] }),
  materials: many(materials),
}));

export const materialsRelations = relations(materials, ({ one, many }) => ({
  category: one(categories, { fields: [materials.categoryId], references: [categories.id] }),
  unit: one(units, { fields: [materials.unitId], references: [units.id] }),
  stock: many(inventoryStock),
}));

export const warehousesRelations = relations(warehouses, ({ many }) => ({
  locations: many(locations),
}));

export const locationsRelations = relations(locations, ({ one }) => ({
  warehouse: one(warehouses, { fields: [locations.warehouseId], references: [warehouses.id] }),
}));

export const purchaseOrdersRelations = relations(purchaseOrders, ({ one, many }) => ({
  supplier: one(suppliers, { fields: [purchaseOrders.supplierId], references: [suppliers.id] }),
  warehouse: one(warehouses, { fields: [purchaseOrders.warehouseId], references: [warehouses.id] }),
  user: one(users, { fields: [purchaseOrders.userId], references: [users.id] }),
  debitAccount: one(accounts, { fields: [purchaseOrders.debitAccountId], references: [accounts.id], relationName: 'poDebitAccount' }),
  creditAccount: one(accounts, { fields: [purchaseOrders.creditAccountId], references: [accounts.id], relationName: 'poCreditAccount' }),
  items: many(purchaseOrderItems),
  goodsReceiptNotes: many(goodsReceiptNotes),
}));

export const purchaseOrderItemsRelations = relations(purchaseOrderItems, ({ one }) => ({
  purchaseOrder: one(purchaseOrders, { fields: [purchaseOrderItems.purchaseOrderId], references: [purchaseOrders.id] }),
  material: one(materials, { fields: [purchaseOrderItems.materialId], references: [materials.id] }),
}));

export const goodsReceiptNotesRelations = relations(goodsReceiptNotes, ({ one, many }) => ({
  po: one(purchaseOrders, { fields: [goodsReceiptNotes.poId], references: [purchaseOrders.id] }),
  warehouse: one(warehouses, { fields: [goodsReceiptNotes.warehouseId], references: [warehouses.id] }),
  receiver: one(users, { fields: [goodsReceiptNotes.receivedBy], references: [users.id] }),
  items: many(goodsReceiptNoteItems),
}));

export const goodsReceiptNoteItemsRelations = relations(goodsReceiptNoteItems, ({ one }) => ({
  grn: one(goodsReceiptNotes, { fields: [goodsReceiptNoteItems.goodsReceiptNoteId], references: [goodsReceiptNotes.id] }),
  material: one(materials, { fields: [goodsReceiptNoteItems.materialId], references: [materials.id] }),
  unit: one(units, { fields: [goodsReceiptNoteItems.unitId], references: [units.id] }),
  location: one(locations, { fields: [goodsReceiptNoteItems.locationId], references: [locations.id] }),
}));

export const materialRequisitionsRelations = relations(materialRequisitions, ({ one, many }) => ({
  job: one(projectJobs, { fields: [materialRequisitions.jobId], references: [projectJobs.id] }),
  requester: one(users, { fields: [materialRequisitions.requesterId], references: [users.id] }),
  warehouse: one(warehouses, { fields: [materialRequisitions.warehouseId], references: [warehouses.id] }),
  branch: one(branches, { fields: [materialRequisitions.branchId], references: [branches.id] }),
  items: many(mrItems),
  goodsIssueNotes: many(goodsIssueNotes),
}));

export const branchesRelations = relations(branches, ({ many }) => ({
  requisitions: many(materialRequisitions),
}));

export const mrItemsRelations = relations(mrItems, ({ one }) => ({
  mr: one(materialRequisitions, { fields: [mrItems.mrId], references: [materialRequisitions.id] }),
  material: one(materials, { fields: [mrItems.materialId], references: [materials.id] }),
}));

export const goodsIssueNotesRelations = relations(goodsIssueNotes, ({ one, many }) => ({
  materialRequisition: one(materialRequisitions, { fields: [goodsIssueNotes.mrId], references: [materialRequisitions.id] }),
  issuedBy: one(users, { fields: [goodsIssueNotes.issuedById], references: [users.id] }),
  warehouse: one(warehouses, { fields: [goodsIssueNotes.warehouseId], references: [warehouses.id] }),
  items: many(goodsIssueNoteItems),
}));

export const goodsIssueNoteItemsRelations = relations(goodsIssueNoteItems, ({ one }) => ({
  gin: one(goodsIssueNotes, { fields: [goodsIssueNoteItems.ginId], references: [goodsIssueNotes.id] }),
  material: one(materials, { fields: [goodsIssueNoteItems.materialId], references: [materials.id] }),
  location: one(locations, { fields: [goodsIssueNoteItems.locationId], references: [locations.id] }),
}));

export const inventoryStockRelations = relations(inventoryStock, ({ one }) => ({
  material: one(materials, { fields: [inventoryStock.materialId], references: [materials.id] }),
  warehouse: one(warehouses, { fields: [inventoryStock.warehouseId], references: [warehouses.id] }),
  location: one(locations, { fields: [inventoryStock.locationId], references: [locations.id] }),
}));

export const inventoryTransactionsRelations = relations(inventoryTransactions, ({ one }) => ({
  material: one(materials, { fields: [inventoryTransactions.materialId], references: [materials.id] }),
  user: one(users, { fields: [inventoryTransactions.userId], references: [users.id] }),
  stock: one(inventoryStock, { fields: [inventoryTransactions.stockId], references: [inventoryStock.id] }),
}));

export const journalEntriesRelations = relations(journalEntries, ({ many }) => ({
  lines: many(journalEntryLines),
}));

export const journalEntryLinesRelations = relations(journalEntryLines, ({ one }) => ({
  journalEntry: one(journalEntries, { fields: [journalEntryLines.journalEntryId], references: [journalEntries.id] }),
  account: one(accounts, { fields: [journalEntryLines.accountId], references: [accounts.id] }),
}));

export const accountingSettingsRelations = relations(accountingSettings, ({ one }) => ({
  account: one(accounts, { fields: [accountingSettings.accountId], references: [accounts.id] }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, { fields: [auditLogs.userId], references: [users.id] }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, { fields: [notifications.userId], references: [users.id] }),
}));

export const projectJobsRelations = relations(projectJobs, ({ one, many }) => ({
  expenseAccount: one(accounts, { fields: [projectJobs.expenseAccountId], references: [accounts.id] }),
  requisitions: many(materialRequisitions),
}));

export const salesOrdersRelations = relations(salesOrders, ({ one, many }) => ({
  customer: one(customers, { fields: [salesOrders.customerId], references: [customers.id] }),
  warehouse: one(warehouses, { fields: [salesOrders.warehouseId], references: [warehouses.id] }),
  user: one(users, { fields: [salesOrders.userId], references: [users.id] }),
  items: many(salesOrderItems),
}));

export const salesOrderItemsRelations = relations(salesOrderItems, ({ one }) => ({
  salesOrder: one(salesOrders, { fields: [salesOrderItems.salesOrderId], references: [salesOrders.id] }),
  material: one(materials, { fields: [salesOrderItems.materialId], references: [materials.id] }),
}));

export const cycleCountsRelations = relations(cycleCounts, ({ one, many }) => ({
  warehouse: one(warehouses, { fields: [cycleCounts.warehouseId], references: [warehouses.id] }),
  user: one(users, { fields: [cycleCounts.userId], references: [users.id] }),
  items: many(cycleCountItems),
  attachments: many(cycleCountAttachments),
}));

export const cycleCountItemsRelations = relations(cycleCountItems, ({ one }) => ({
  cycleCount: one(cycleCounts, { fields: [cycleCountItems.cycleCountId], references: [cycleCounts.id] }),
  stock: one(inventoryStock, { fields: [cycleCountItems.stockId], references: [inventoryStock.id] }),
  material: one(materials, { fields: [cycleCountItems.materialId], references: [materials.id] }),
  location: one(locations, { fields: [cycleCountItems.locationId], references: [locations.id] }),
}));

export const cycleCountAttachmentsRelations = relations(cycleCountAttachments, ({ one }) => ({
  cycleCount: one(cycleCounts, { fields: [cycleCountAttachments.cycleCountId], references: [cycleCounts.id] }),
}));

export const jobAttachmentsRelations = relations(jobAttachments, ({ one }) => ({
  job: one(projectJobs, { fields: [jobAttachments.jobId], references: [projectJobs.id] }),
}));

export const accountsRelations = relations(accounts, ({ one, many }) => ({
  parent: one(accounts, { fields: [accounts.parentId], references: [accounts.id], relationName: 'parentChild' }),
  children: many(accounts, { relationName: 'parentChild' }),
}));

export const stockTransfersRelations = relations(stockTransfers, ({ one, many }) => ({
  fromWarehouse: one(warehouses, { fields: [stockTransfers.fromWarehouseId], references: [warehouses.id], relationName: 'fromWarehouse' }),
  toWarehouse: one(warehouses, { fields: [stockTransfers.toWarehouseId], references: [warehouses.id], relationName: 'toWarehouse' }),
  user: one(users, { fields: [stockTransfers.userId], references: [users.id] }),
  items: many(stockTransferItems),
}));

export const stockTransferItemsRelations = relations(stockTransferItems, ({ one }) => ({
  transfer: one(stockTransfers, { fields: [stockTransferItems.transferId], references: [stockTransfers.id] }),
  material: one(materials, { fields: [stockTransferItems.materialId], references: [materials.id] }),
  fromLocation: one(locations, { fields: [stockTransferItems.fromLocationId], references: [locations.id], relationName: 'fromLocation' }),
  toLocation: one(locations, { fields: [stockTransferItems.toLocationId], references: [locations.id], relationName: 'toLocation' }),
}));
