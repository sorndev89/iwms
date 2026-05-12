<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { ClipboardList, Search, Download, ChevronDown, Warehouse, AlertTriangle, FileSpreadsheet, RefreshCw, ClipboardCheck, Scale, History } from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { formatDate } from '~/utils/formatter'
import { exportReport } from '~/utils/export'

definePageMeta({ 
  layout: 'default',
  permission: 'reports.audit'
})

const api = useApiStore()
const isLoading = ref(false)
const reportData = ref<any[]>([])
const warehouses = ref<any[]>([])

// Filters
const search = ref('')
const warehouseId = ref('')
const startDate = ref(formatDate(new Date(new Date().setDate(1)), 'YYYY-MM-DD'))
const endDate = ref(formatDate(new Date(), 'YYYY-MM-DD'))

const fetchData = async () => {
  isLoading.value = true
  try {
    const [cycleRes, warRes] = await Promise.all([
      api.get('/inventory/cycle-counts', {
        search: search.value,
        warehouseId: warehouseId.value,
        startDate: startDate.value,
        endDate: endDate.value,
        limit: 100
      }),
      api.get('/warehouses', { limit: 100 })
    ])
    reportData.value = cycleRes.data?.data || cycleRes.data || []
    warehouses.value = warRes.data?.data || warRes.data || []
  } catch (err) {
  } finally {
    isLoading.value = false
  }
}

const metrics = computed(() => {
  const total = reportData.value.length
  let totalVariance = 0
  reportData.value.forEach(row => {
    totalVariance += (row.items?.filter((i: any) => i.countedQty !== i.systemQty).length || 0)
  })
  return { total, totalVariance }
})

let searchTimeout: any = null
watch(search, () => {
  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(fetchData, 500)
})

watch([warehouseId, startDate, endDate], fetchData)

const exportExcel = () => {
  exportReport(reportData.value, 'cycle_count_variance_report', [
    { key: 'countDate', label: 'ວັນທີ (Date)', transform: (v) => formatDate(v) },
    { key: 'countNumber', label: 'ເລກທີ (Count No.)' },
    { key: 'status', label: 'ສະຖານະ (Status)' },
    { key: 'items.length', label: 'ຈຳນວນລາຍການ (Items)' },
    { key: 'warehouse.name', label: 'ສາງ (Warehouse)' }
  ], {
    title: 'ລາຍງານຜົນການກວດນັບວັດສະດຸ (Cycle Count Report)',
    subtitle: `ໄລຍະເວລາ: ${formatDate(startDate.value)} ຫາ ${formatDate(endDate.value)}`
  })
}

onMounted(fetchData)
</script>

<template>
  <div class="space-y-6 font-lao">
    <!-- Page Header (Raw HTML style like Jobs) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-indigo-50 rounded-xl border border-indigo-100 shadow-sm transition-transform">
          <AlertTriangle class="w-5 h-5 text-indigo-600 shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-indigo-600 tracking-tight leading-tight uppercase">ລາຍງານຜົນການກວດນັບ (Cycle Count Variance)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ວິເຄາະຄວາມແຕກຕ່າງລະຫວ່າງຍອດໃນລະບົບ ແລະ ຍອດກວດນັບຕົວຈິງ</p>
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
        <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Total Audits</p>
        <p class="text-2xl font-black text-slate-900 tabular-nums">{{ metrics.total }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <ClipboardCheck class="w-3.5 h-3.5 text-indigo-400" />
          <span class="text-[11px] font-bold text-slate-400 uppercase">Counting Sessions</span>
        </div>
      </div>

      <div class="card p-0 overflow-hidden relative border-t-4 border-t-indigo-500 shadow-lg shadow-indigo-900/5 col-span-1 md:col-span-2">
        <div class="p-5 relative">
          <p class="text-[11px] font-black text-indigo-400 uppercase tracking-widest mb-2">Total Variance Lines</p>
          <div class="flex items-end gap-2">
            <p class="text-3xl font-black text-slate-900 tabular-nums tracking-tighter">{{ metrics.totalVariance }}</p>
            <span class="text-[11px] font-black text-slate-300 mb-1.5 uppercase tracking-widest leading-none">Discrepancies Found</span>
          </div>
        </div>
        <div class="px-5 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
           <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest">System vs Physical Delta</span>
           <Scale class="w-3.5 h-3.5 text-indigo-500" />
        </div>
      </div>
    </div>

    <!-- Main Content Section -->
    <div class="table-container transition-all hover:shadow-md hover:shadow-gray-100/50">
      <div class="p-4 border-b border-slate-100 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="flex flex-wrap items-center gap-4">
          <!-- Search -->
          <div class="relative group">
            <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
            <input 
              v-model="search"
              type="text" 
              placeholder="ຄົ້ນຫາໃບກວດນັບ..." 
              class="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-indigo-500 focus:bg-white w-[250px] transition-all uppercase"
            />
          </div>

          <!-- Warehouse Filter -->
          <div class="relative group">
            <select v-model="warehouseId" class="pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-indigo-500 focus:bg-white transition-all appearance-none cursor-pointer min-w-[150px]">
              <option value="">ທຸກສາງ (All)</option>
              <option v-for="w in warehouses" :key="w.id" :value="w.id">{{ w.name }}</option>
            </select>
            <ChevronDown class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>

          <!-- Dates -->
          <div class="flex items-center gap-2">
             <input type="date" v-model="startDate" class="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-indigo-500 focus:bg-white transition-all" />
             <span class="text-slate-300">ຫາ</span>
             <input type="date" v-model="endDate" class="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-indigo-500 focus:bg-white transition-all" />
          </div>
          
          <button @click="fetchData" class="p-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-400 hover:text-indigo-500 transition-colors">
            <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': isLoading }" />
          </button>
        </div>
        
        <div class="flex items-center gap-3">
           <span class="px-2.5 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-[11px] font-black uppercase tracking-widest border border-indigo-100">
              {{ reportData.length }} ລາຍການກວດນັບ
           </span>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="table-modern text-xs">
          <thead>
            <tr>
              <th>ວັນທີກວດນັບ</th>
              <th>ເລກທີໃບກວດນັບ (CC)</th>
              <th class="text-center">ສະຖານະ</th>
              <th class="text-center">ລາຍການຫຼຸດ (-)</th>
              <th class="text-center">ລາຍການເກີນ (+)</th>
              <th class="pr-6">ສາງ (Warehouse)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in reportData" :key="row.id" class="hover:bg-indigo-50/30 transition-colors group">
              <td class="py-4">
                <span class="font-bold text-slate-500 tabular-nums">{{ formatDate(row.countDate) }}</span>
              </td>
              <td class="py-4">
                <span class="font-black text-slate-900 uppercase tracking-tighter text-[13px]">{{ row.countNumber }}</span>
              </td>
              <td class="py-4 text-center">
                 <span class="px-3 py-1 bg-slate-100 rounded-full text-[10px] font-black tracking-widest uppercase text-slate-500 border border-slate-200 inline-block">
                    {{ row.status }}
                 </span>
              </td>
              <td class="py-4 text-center">
                <span class="font-black text-rose-500 tabular-nums text-[13px]">
                  {{ row.items?.filter((i:any) => Number(i.countedQty) < Number(i.systemQty)).length || 0 }}
                </span>
              </td>
              <td class="py-4 text-center">
                <span class="font-black text-emerald-600 tabular-nums text-[13px]">
                  {{ row.items?.filter((i:any) => Number(i.countedQty) > Number(i.systemQty)).length || 0 }}
                </span>
              </td>
              <td class="py-4 pr-6">
                 <div class="flex items-center gap-2">
                    <Warehouse class="w-3.5 h-3.5 text-slate-300" />
                    <span class="text-[11px] font-bold text-slate-500 uppercase tracking-tight">{{ row.warehouse?.name }}</span>
                 </div>
              </td>
            </tr>
            <tr v-if="reportData.length === 0 && !isLoading">
               <td colspan="6" class="py-20 text-center opacity-30">
                  <History class="w-12 h-12 mx-auto mb-3" />
                  <p class="text-[11px] font-black uppercase tracking-widest italic">No cycle count records found</p>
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
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 10px;
}
</style>
