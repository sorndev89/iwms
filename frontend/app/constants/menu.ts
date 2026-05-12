import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  FileOutput, 
  Database, 
  BarChart3,
  Users,
  Settings,
  Warehouse,
  History,
  FileCheck,
  Scan,
  Sliders,
  Calculator,
  Shield,
  Layers,
  UserCircle,
  Building,
  ClipboardList,
  Briefcase,
  ArrowRightLeft
} from 'lucide-vue-next'

export const menuGroups = [
  {
    header: 'ເມນູຫຼັກ',
    items: [
      { name: 'ໜ້າຫຼັກ', icon: LayoutDashboard, path: '/dashboard', permission: 'dashboard.view' },
    ]
  },
  {
    header: 'ຂໍ້ມູນຫຼັກ',
    items: [
      { name: 'ວັດສະດຸ', icon: Package, path: '/master-data/materials', permission: 'materials.view' },
      { name: 'ໂຄງການ/ວຽກ', icon: Briefcase, path: '/master-data/jobs', permission: 'jobs.view' },
      { name: 'ຜູ້ສະໜອງ', icon: UserCircle, path: '/master-data/suppliers', permission: 'suppliers.view' },
      { name: 'ລູກຄ້າ', icon: Users, path: '/master-data/customers', permission: 'customers.view' },
      {
        name: 'ຕັ້ງຄ່າສາງ',
        icon: Building,
        children: [
          { name: 'ສາງ', path: '/master-data/warehouses', permission: 'warehouses.view' },
          { name: 'ສະຖານທີ່ເກັບມ້ຽນ', path: '/master-data/locations', permission: 'locations.view' },
        ]
      },
      { name: 'ສາຂາ/ຈຸດບໍລິການ', icon: Building, path: '/master-data/branches', permission: 'branches.view' },
      { name: 'ໝວດໝູ່ ແລະ ຫົວໜ່ວຍ', icon: Layers, path: '/master-data/categories-units', permission: 'categories.view' },
    ]
  },
  {
    header: 'ການຈັດຊື້',
    items: [
      { name: 'ໃບສັ່ງຊື້', icon: ShoppingCart, path: '/procurement/purchase-orders', permission: 'purchase_orders.view' },
      { name: 'ໃບຮັບສິນຄ້າ', icon: FileCheck, path: '/procurement/receipts', permission: 'receipts.view' },
    ]
  },
  {
    header: 'ການເບີກຈ່າຍ',
    items: [
      { name: 'ໃບສະເໜີເບີກວັດສະດຸ', icon: ClipboardList, path: '/issuance/requisitions', permission: 'requisitions.view' },
      { name: 'ໃບເບີກຈ່າຍສິນຄ້າ', icon: FileOutput, path: '/issuance/issues', permission: 'issues.view' },
    ]
  },
  {
    header: 'ຄວບຄຸມສິນຄ້າຄົງຄັງ',
    items: [
      { name: 'ພາບລວມສິນຄ້າຄົງຄັງ', icon: BarChart3, path: '/inventory/dashboard', permission: 'inventory.view' },
      { name: 'ລາຍການສິນຄ້າຄົງຄັງ', icon: Database, path: '/inventory/stock', permission: 'inventory.view' },
      { name: 'ກວດນັບສິນຄ້າ', icon: Scan, path: '/inventory/cycle-count', permission: 'cycle_counts.view' },
      { name: 'ປັບປຸງຍອດ', icon: Sliders, path: '/inventory/adjustments', permission: 'adjustments.view' },
      { name: 'ໂອນຍ້າຍສາງ', icon: ArrowRightLeft, path: '/inventory/transfers', permission: 'inventory.view' },
      { name: 'ລາຍການເຄື່ອນໄຫວ', icon: History, path: '/inventory/transactions', permission: 'inventory.transactions' },
    ]
  },
  {
    header: 'ລາຍງານ',
    items: [
      {
        name: 'ລາຍງານສິນຄ້າຄົງຄັງ',
        icon: BarChart3,
        children: [
          { name: 'ສິນຄ້າໃກ້ໝົດ', path: '/reports/inventory/low-stock', permission: 'reports.inventory' },
          { name: 'ມູນຄ່າສິນຄ້າຄົງຄັງ', path: '/reports/inventory/valuation', permission: 'reports.inventory' },
          { name: 'ສັງລວມເຄື່ອງໃນສາງ', path: '/reports/inventory/summary', permission: 'reports.inventory' },
        ]
      },
      {
        name: 'ລາຍງານການຈັດຊື້',
        icon: ShoppingCart,
        children: [
          { name: 'ສະຖານະໃບສັ່ງຊື້', path: '/reports/procurement/po-status', permission: 'reports.procurement' },
          { name: 'ລາຍງານການຮັບສິນຄ້າ', path: '/reports/procurement/grn', permission: 'reports.procurement' },
        ]
      },
      {
        name: 'ລາຍງານການເບີກຈ່າຍ',
        icon: FileOutput,
        children: [
          { name: 'ສະຖານະໃບສະເໜີເບີກ', path: '/reports/issuance/mr-status', permission: 'reports.issuance' },
          { name: 'ລາຍງານການເບີກຈ່າຍ', path: '/reports/issuance/gin', permission: 'reports.issuance' },
        ]
      },
      {
        name: 'ລາຍງານການກວດສອບ',
        icon: FileCheck,
        children: [
          { name: 'ລາຍງານປັບປຸງຍອດ', path: '/reports/audit/adjustments', permission: 'reports.audit' },
          { name: 'ຜົນກວດນັບສະຕັອກ', path: '/reports/audit/cycle-count-variance', permission: 'reports.audit' },
        ]
      },
      {
        name: 'ລາຍງານບັນຊີ',
        icon: Calculator,
        children: [
          { name: 'ລາຍຈ່າຍລະອຽດ', path: '/reports/accounting/expense-transactions', permission: 'reports.accounting' },
          { name: 'ສະຫຼຸບລາຍຈ່າຍ', path: '/reports/accounting/expense-summary', permission: 'reports.accounting' },
          { name: 'ສະຫຼຸບຍອດເຫຼືອວັດສະດຸ', path: '/reports/accounting/material-balance', permission: 'reports.accounting' },
        ]
      },
    ]
  },
  {
    header: 'ລະບົບ',
    items: [
      {
        name: 'ຜູ້ໃຊ້ ແລະ ສິດທິ',
        icon: Users,
        children: [
          { name: 'ຜູ້ໃຊ້', path: '/settings/users', permission: 'users.view' },
          { name: 'ສິດທິ', path: '/settings/roles', permission: 'roles.view' },
        ]
      },
      { name: 'ຜັງບັນຊີ', icon: Calculator, path: '/accounting/accounts', permission: 'accounts.view' },
      { 
        name: 'ຕັ້ງຄ່າລະບົບ', 
        icon: Settings, 
        children: [
          { name: 'ຕັ້ງຄ່າລະບົບ', path: '/settings/system', permission: 'system.view' },
          { name: 'ການຜູກບັນຊີ', path: '/settings/accounting', permission: 'system.view' },
          { name: 'ປະຫວັດການເຄື່ອນໄຫວ', path: '/settings/audit-logs', permission: 'system.view' },
        ]
      },
    ]
  }
]
