<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { FileText, Search, ChevronDown, Download, ChevronUp, Clock, CheckCircle2, XCircle, AlertCircle, FileSpreadsheet, ShoppingBag, Landmark } from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { formatDate } from '~/utils/formatter'
import { exportReport } from '~/utils/export'
const { formatNumber, formatCurrency } = useFormatter()

definePageMeta({ 
  layout: 'default',
  permission: 'reports.procurement'
})

const api = useApiStore()
const isLoading = ref(false)
const reportData = ref<any[]>([])
const summaryData = ref<any[]>([])

// Filters & Pagination
const search = ref('')
const status = ref('')
const startDate = ref(formatDate(new Date(new Date().setDate(1)), 'YYYY-MM-DD'))
const endDate = ref(formatDate(new Date(), 'YYYY-MM-DD'))
const sortBy = ref('orderDate')
const sortDirection = ref('desc')

const fetchData = async () => {
  isLoading.value = true
  try {
    const [ordersRes, summaryRes] = await Promise.all([
      api.get('/procurement/purchase-orders', {
        search: search.value,
        status: status.value,
        startDate: startDate.value,
        endDate: endDate.value,
        sortBy: sortBy.value,
        sortDirection: sortDirection.value,
        limit: 100
      }),
      api.get('/reports/procurement/po-summary')
    ])
    reportData.value = ordersRes.data?.data || ordersRes.data || []
    summaryData.value = summaryRes.data || []
  } catch (err) {
  } finally {
    isLoading.value = false
  }
}

const metrics = computed(() => {
  const total = summaryData.value.reduce((acc, curr) => acc + Number(curr.count), 0)
  const totalVal = summaryData.value.reduce((acc, curr) => acc + Number(curr.totalAmount), 0)
  const pending = summaryData.value.find(s => s.status === 'PENDING')?.count || 0
  const approved = summaryData.value.find(s => s.status === 'APPROVED')?.count || 0
  return { total, totalVal, pending, approved }
})

const toggleSort = (column: string) => {
  if (sortBy.value === column) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortBy.value = column
    sortDirection.value = 'asc'
  }
  fetchData()
}

const getStatusBadge = (s: string) => {
  switch (s) {
    case 'PENDING': return 'bg-orange-50 text-orange-600 border-orange-100'
    case 'APPROVED': return 'bg-blue-50 text-blue-600 border-blue-100'
    case 'COMPLETED': return 'bg-emerald-50 text-emerald-600 border-emerald-100'
    case 'CANCELLED': return 'bg-rose-50 text-rose-600 border-rose-100'
    default: return 'bg-gray-50 text-gray-600 border-gray-100'
  }
}

let searchTimeout: any = null
watch(search, () => {
  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(fetchData, 500)
})

watch([status, startDate, endDate], fetchData)
onMounted(fetchData)

const exportExcel = () => {
  const totalVal = reportData.value.reduce((acc, curr) => acc + Number(curr.totalAmount || 0), 0)

  exportReport(reportData.value, 'po_status_report', [
    { key: 'poNumber', label: 'ເລກທີ PO (Order Number)' },
    { key: 'orderDate', label: 'ວັນທີສັ່ງຊື້ (Order Date)', transform: (v) => formatDate(v) },
    { key: 'supplier.name', label: 'ຜູ້ສະໜອງ (Supplier)' },
    { key: 'warehouse.name', label: 'ສາງ (Warehouse)' },
    { key: 'status', label: 'ສະຖານະ (Status)' },
    { key: 'totalAmount', label: 'ມູນຄ່າລວມ (Total Amount)', transform: (v) => Number(v) }
  ], {
    title: 'ລາຍງານສະຖານະໃບສັ່ງຊື້ (Purchase Order Status Report)',
    subtitle: `ໄລຍະເວລາ: ${formatDate(startDate.value)} ຫາ ${formatDate(endDate.value)}`,
    footer: ['ລວມມູນຄ່າທັງໝົດ', '', '', '', '', totalVal]
  })
}
</script>

<template>
  <div class="space-y-6 font-lao">
    <!-- Page Header (Raw HTML style like Jobs) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-blue-50 rounded-xl border border-blue-100 shadow-sm transition-transform">
          <ShoppingBag class="w-5 h-5 text-blue-600 shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-blue-600 tracking-tight leading-tight uppercase">ລາຍງານສະຖານະໃບສັ່ງຊື້ (PO Status Report)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ຕິດຕາມ ແລະ ວິເຄາະສະຖານະຂອງໃບສັ່ງຊື້ທັງໝົດໃນລະບົບ</p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <button 
          @click="exportExcel" 
          :disabled="isLoading"
          class="flex items-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-xl font-black text-xs shadow-lg shadow-emerald-600/20 hover:scale-105 active:scale-95 transition-all uppercase tracking-widest disabled:opacity-50"
        >
          <FileSpreadsheet class="w-4 h-4" />
          {{ isLoading ? 'ກຳລັງປະມວນຜົນ...' : 'ສົ່ງອອກ EXCEL' }}
        </button>
      </div>
    </div>

    <!-- Summary Dashboard -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div class="card p-5">
        <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Total POs</p>
        <p class="text-2xl font-black text-slate-900">{{ metrics.total }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <span class="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
          <span class="text-[11px] font-bold text-slate-400 uppercase">Overall Tracking</span>
        </div>
      </div>
      
      <div class="card p-5">
        <p class="text-[11px] font-black text-orange-500 uppercase tracking-widest mb-2">Pending Orders</p>
        <p class="text-2xl font-black text-slate-900">{{ metrics.pending }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <Clock class="w-3.5 h-3.5 text-orange-400" />
          <span class="text-[11px] font-bold text-slate-400 uppercase tracking-tight">Awaiting Approval</span>
        </div>
      </div>

      <div class="card p-5">
        <p class="text-[11px] font-black text-blue-500 uppercase tracking-widest mb-2">Approved Orders</p>
        <p class="text-2xl font-black text-slate-900">{{ metrics.approved }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <CheckCircle2 class="w-3.5 h-3.5 text-blue-400" />
          <span class="text-[11px] font-bold text-slate-400 uppercase tracking-tight">Ready for Delivery</span>
        </div>
      </div>

      <div class="card p-0 overflow-hidden relative border-t-4 border-t-blue-500 shadow-lg shadow-blue-900/5">
        <div class="p-5 relative">
          <p class="text-[11px] font-black text-blue-400 uppercase tracking-widest mb-2">Total Commitments</p>
          <div class="flex items-end gap-2">
            <p class="text-2xl font-black text-slate-900 tabular-nums">{{ formatCurrency(metrics.totalVal) }}</p>
            <span class="text-[11px] font-black text-slate-300 mb-1 uppercase tracking-widest">KIP</span>
          </div>
        </div>
        <div class="px-5 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
           <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Financial Value</span>
           <Landmark class="w-3.5 h-3.5 text-blue-500" />
        </div>
      </div>
    </div>

    <!-- Main Content Section -->
    <div class="table-container transition-all hover:shadow-md hover:shadow-gray-100/50">
      <div class="p-4 border-b border-slate-100 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="flex flex-wrap items-center gap-4">
          <!-- Search -->
          <div class="relative group">
            <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
            <input 
              v-model="search"
              type="text" 
              placeholder="ຄົ້ນຫາໃບສັ່ງຊື້..." 
              class="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-blue-500 focus:bg-white w-[220px] transition-all uppercase"
            />
          </div>

          <!-- Status Filter -->
          <div class="relative group">
            <select v-model="status" class="pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-blue-500 focus:bg-white transition-all appearance-none cursor-pointer min-w-[150px]">
              <option value="">ທຸກສະຖານະ (All Status)</option>
              <option value="PENDING">PENDING (ລໍຖ້າ)</option>
              <option value="APPROVED">APPROVED (ອະນຸມັດ)</option>
              <option value="COMPLETED">COMPLETED (ສຳເລັດ)</option>
              <option value="CANCELLED">CANCELLED (ຍົກເລີກ)</option>
            </select>
            <ChevronDown class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>

          <!-- Dates -->
          <div class="flex items-center gap-2">
             <input type="date" v-model="startDate" class="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-blue-500 focus:bg-white transition-all" />
             <span class="text-slate-300">ຫາ</span>
             <input type="date" v-model="endDate" class="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-blue-500 focus:bg-white transition-all" />
          </div>
        </div>
        
        <div class="flex items-center gap-3">
           <span class="px-2.5 py-1 bg-blue-50 text-blue-600 rounded-lg text-[11px] font-black uppercase tracking-widest border border-blue-100">
              {{ reportData.length }} ລາຍການ
           </span>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="table-modern text-xs">
          <thead>
            <tr>
              <th @click="toggleSort('poNumber')" class="cursor-pointer hover:text-blue-500 transition-colors">
                <div class="flex items-center gap-2">
                   ເລກທີໃບສັ່ງຊື້
                   <ChevronUp v-if="sortBy === 'poNumber' && sortDirection === 'asc'" class="w-3 h-3 text-blue-500" />
                   <ChevronDown v-if="sortBy === 'poNumber' && sortDirection === 'desc'" class="w-3 h-3 text-blue-500" />
                </div>
              </th>
              <th @click="toggleSort('orderDate')" class="cursor-pointer hover:text-blue-500 transition-colors">
                 <div class="flex items-center gap-2">
                   ວັນທີສັ່ງຊື້
                   <ChevronUp v-if="sortBy === 'orderDate' && sortDirection === 'asc'" class="w-3 h-3 text-blue-500" />
                   <ChevronDown v-if="sortBy === 'orderDate' && sortDirection === 'desc'" class="w-3 h-3 text-blue-500" />
                </div>
              </th>
              <th>ຜູ້ສະໜອງ (Supplier)</th>
              <th class="text-center">ສະຖານະ</th>
              <th @click="toggleSort('totalAmount')" class="text-right pr-6 cursor-pointer hover:text-blue-500 transition-colors">
                 <div class="flex items-center justify-end gap-2">
                   ມູນຄ່າລວມ
                   <ChevronUp v-if="sortBy === 'totalAmount' && sortDirection === 'asc'" class="w-3 h-3 text-blue-500" />
                   <ChevronDown v-if="sortBy === 'totalAmount' && sortDirection === 'desc'" class="w-3 h-3 text-blue-500" />
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in reportData" :key="row.id" class="hover:bg-blue-50/30 transition-colors group">
              <td class="py-4">
                <span class="font-black text-slate-900 uppercase tracking-tighter text-[13px]">{{ row.poNumber }}</span>
              </td>
              <td class="py-4">
                <span class="font-bold text-slate-500 tabular-nums">{{ formatDate(row.orderDate) }}</span>
              </td>
              <td class="py-4">
                <div class="flex flex-col">
                   <span class="font-bold text-slate-800 uppercase tracking-tight">{{ row.supplier?.name || '-' }}</span>
                   <span class="text-[11px] text-slate-400 font-bold mt-0.5 uppercase tracking-widest opacity-60">{{ row.warehouse?.name }}</span>
                </div>
              </td>
              <td class="py-4 text-center">
                <span :class="[getStatusBadge(row.status), 'px-3 py-1 rounded-full text-[11px] font-black tracking-widest uppercase border inline-block']">
                   {{ row.status }}
                </span>
              </td>
              <td class="py-4 text-right pr-6">
                <div class="flex flex-col items-end">
                   <span class="font-black text-blue-600 text-sm tabular-nums tracking-tighter">{{ formatCurrency(row.totalAmount) }}</span>
                   <span class="text-[11px] font-black text-slate-300 uppercase tracking-widest mt-0.5 leading-none">KIP</span>
                </div>
              </td>
            </tr>
            <tr v-if="reportData.length === 0 && !isLoading">
               <td colspan="5" class="py-20 text-center opacity-30">
                  <ShoppingBag class="w-12 h-12 mx-auto mb-3" />
                  <p class="text-[11px] font-black uppercase tracking-widest italic">No purchase orders found</p>
               </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 10px;
}
</style>
