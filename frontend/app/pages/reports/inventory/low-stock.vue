<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { Search, AlertCircle, Warehouse, ChevronUp, ChevronDown, Download, Filter, FileSpreadsheet, RefreshCw, AlertTriangle, Layers, Activity } from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { formatDate } from '~/utils/formatter'
import { exportReport } from '~/utils/export'
const { formatNumber, formatCurrency } = useFormatter()

definePageMeta({ 
  layout: 'default',
  permission: 'reports.inventory'
})

const api = useApiStore()
const isLoading = ref(false)
const reportData = ref<any[]>([])
const warehouses = ref<any[]>([])

// Filters State
const search = ref('')
const warehouseId = ref('')
const sortBy = ref('currentStock')
const sortDirection = ref('asc')

const fetchData = async () => {
  isLoading.value = true
  try {
    const [reportRes, warRes] = await Promise.all([
      api.get('/reports/inventory/low-stock', {
        search: search.value,
        warehouseId: warehouseId.value,
        sortBy: sortBy.value,
        sortDirection: sortDirection.value
      }),
      api.get('/warehouses', { limit: 100 })
    ])

    reportData.value = reportRes.data || []
    warehouses.value = warRes.data?.data || warRes.data || []
  } catch (err) {
  } finally {
    isLoading.value = false
  }
}

const metrics = computed(() => {
  const critical = reportData.value.filter(r => r.status === 'Critical').length
  const warning = reportData.value.filter(r => r.status === 'Warning').length
  return { critical, warning, total: reportData.value.length }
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

const getStatusClass = (status: string) => {
  if (status === 'Critical') return 'bg-rose-50 text-rose-600 border-rose-100'
  return 'bg-orange-50 text-orange-600 border-orange-100'
}

let searchTimeout: any = null
watch(search, () => {
  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(fetchData, 500)
})

watch(warehouseId, fetchData)

const exportExcel = () => {
  exportReport(reportData.value, 'low_stock_report', [
    { key: 'nameLa', label: 'ລາຍການວັດສະດຸ (Material)' },
    { key: 'barcode', label: 'SKU/Barcode' },
    { key: 'currentStock', label: 'ຈຳນວນຄົງເຫຼືອ (Current Stock)', transform: (v) => Number(v) },
    { key: 'reorderPoint', label: 'ຈຸດສັ່ງຊື້ຄືນ (Reorder Point)', transform: (v) => Number(v) },
    { key: 'status', label: 'ລະດັບຄວາມສ່ຽງ (Risk Status)' }
  ], {
    title: 'ລາຍງານສິນຄ້າຕ່ຳກວ່າເກນ (Low Stock Report)',
    subtitle: warehouseId.value ? `ສາງ: ${warehouses.value.find(w => w.id === warehouseId.value)?.name}` : 'ທຸກສາງ (All Warehouses)',
    footer: [`ລວມທັງໝົດ: ${reportData.value.length} ລາຍການ`, '', '', '', '']
  })
}

onMounted(fetchData)
</script>

<template>
  <div class="space-y-6 font-lao">
    <!-- Page Header (Raw HTML style like Jobs) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-rose-50 rounded-xl border border-rose-100 shadow-sm transition-transform">
          <AlertCircle class="w-5 h-5 text-rose-500 shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-rose-500 tracking-tight leading-tight uppercase">ລາຍງານສິນຄ້າຕ່ຳກວ່າເກນ (Low Stock Report)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ສະແດງລາຍການສິນຄ້າທີ່ຈຳນວນຄົງເຫຼືອໜ້ອຍກວ່າຈຸດສັ່ງຊື້ຄືນ (Reorder Point)</p>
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
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="card p-5">
        <p class="text-[11px] font-black text-rose-500 uppercase tracking-widest mb-2">Critical Items</p>
        <p class="text-2xl font-black text-slate-900 tabular-nums">{{ metrics.critical }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <AlertTriangle class="w-3.5 h-3.5 text-rose-500" />
          <span class="text-[11px] font-bold text-slate-400 uppercase">Immediate Restock</span>
        </div>
      </div>

      <div class="card p-5">
        <p class="text-[11px] font-black text-orange-500 uppercase tracking-widest mb-2">Warning Level</p>
        <p class="text-2xl font-black text-slate-900 tabular-nums">{{ metrics.warning }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <Activity class="w-3.5 h-3.5 text-orange-400" />
          <span class="text-[11px] font-bold text-slate-400 uppercase">Watchlist SKUs</span>
        </div>
      </div>

      <div class="card p-0 overflow-hidden relative border-t-4 border-t-rose-500 shadow-lg shadow-rose-900/5">
        <div class="p-5 relative">
          <p class="text-[11px] font-black text-rose-400 uppercase tracking-widest mb-2">Total Low Stock SKU</p>
          <div class="flex items-end gap-2">
            <p class="text-2xl font-black text-slate-900 tabular-nums tracking-tighter">{{ metrics.total }}</p>
            <span class="text-[11px] font-black text-slate-300 mb-1 uppercase tracking-widest leading-none">Records</span>
          </div>
        </div>
        <div class="px-5 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
           <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Replenishment Priority</span>
           <Layers class="w-3.5 h-3.5 text-rose-500" />
        </div>
      </div>
    </div>

    <!-- Main Content Section -->
    <div class="table-container transition-all hover:shadow-md hover:shadow-gray-100/50">
      <div class="p-4 border-b border-slate-100 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="flex flex-wrap items-center gap-4">
          <!-- Search -->
          <div class="relative group">
            <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 group-focus-within:text-rose-500 transition-colors" />
            <input 
              v-model="search"
              type="text" 
              placeholder="ຄົ້ນຫາວັດສະດຸ..." 
              class="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-rose-500 focus:bg-white w-[250px] transition-all uppercase"
            />
          </div>

          <!-- Warehouse Filter -->
          <div class="relative group">
            <select v-model="warehouseId" class="pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-rose-500 focus:bg-white transition-all appearance-none cursor-pointer min-w-[150px]">
              <option value="">ທຸກສາງ (All Warehouses)</option>
              <option v-for="w in warehouses" :key="w.id" :value="w.id">{{ w.name }}</option>
            </select>
            <ChevronDown class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>
          
          <button @click="fetchData" class="p-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-400 hover:text-rose-500 transition-colors">
            <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': isLoading }" />
          </button>
        </div>
        
        <div class="flex items-center gap-3">
           <span class="px-2.5 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[11px] font-black uppercase tracking-widest border border-emerald-100">
              {{ reportData.length }} ລາຍການ
           </span>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="table-modern text-xs">
          <thead>
            <tr>
              <th @click="toggleSort('nameLa')" class="cursor-pointer hover:text-rose-500 transition-colors">
                <div class="flex items-center gap-2">
                  ວັດສະດຸ (Material)
                  <ChevronUp v-if="sortBy === 'nameLa' && sortDirection === 'asc'" class="w-3 h-3 text-rose-500" />
                  <ChevronDown v-if="sortBy === 'nameLa' && sortDirection === 'desc'" class="w-3 h-3 text-rose-500" />
                </div>
              </th>
              <th>Barcode</th>
              <th @click="toggleSort('currentStock')" class="text-right cursor-pointer hover:text-rose-500 transition-colors">
                <div class="flex items-center justify-end gap-2">
                  ຄົງເຫຼືອປັດຈຸບັນ
                  <ChevronUp v-if="sortBy === 'currentStock' && sortDirection === 'asc'" class="w-3 h-3 text-rose-500" />
                  <ChevronDown v-if="sortBy === 'currentStock' && sortDirection === 'desc'" class="w-3 h-3 text-rose-500" />
                </div>
              </th>
              <th class="text-right italic opacity-60">ຈຸດສັ່ງຊື້ຄືນ</th>
              <th class="text-center pr-6 w-32">ລະດັບຄວາມສ່ຽງ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in reportData" :key="item.id" class="hover:bg-rose-50/30 transition-colors group">
              <td class="py-4">
                <div class="flex flex-col">
                  <span class="font-black text-slate-800 text-[11px] tracking-tight leading-tight uppercase">{{ item.nameLa }}</span>
                  <span class="text-[10px] text-slate-400 font-bold mt-0.5 opacity-60 uppercase tracking-widest">{{ item.nameEn || 'N/A' }}</span>
                </div>
              </td>
              <td class="py-4">
                <span class="font-mono text-slate-500 text-[10px] font-bold tracking-tighter">{{ item.barcode || '-' }}</span>
              </td>
              <td class="py-4 text-right">
                <div class="flex flex-col items-end">
                  <span class="font-black text-rose-600 text-[13px] leading-none tabular-nums tracking-tighter">{{ formatNumber(item.currentStock) }}</span>
                  <span class="text-[10px] text-slate-300 font-black uppercase mt-1 tracking-widest opacity-40 leading-none">ITEM(S)</span>
                </div>
              </td>
              <td class="py-4 text-right">
                <span class="font-black text-slate-400 tabular-nums italic text-[11px]">{{ formatNumber(item.reorderPoint) }}</span>
              </td>
              <td class="py-4 text-center pr-6">
                <span 
                  :class="[getStatusClass(item.status), 'px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border transition-all shadow-sm inline-block']"
                >
                  {{ item.status }}
                </span>
              </td>
            </tr>
            <tr v-if="reportData.length === 0 && !isLoading">
               <td colspan="5" class="py-20 text-center opacity-30">
                  <AlertCircle class="w-12 h-12 mx-auto mb-3" />
                  <p class="text-[11px] font-black uppercase tracking-widest italic">No low stock materials found</p>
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

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  height: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 10px;
}
</style>
