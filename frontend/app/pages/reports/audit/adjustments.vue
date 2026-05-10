<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { Settings, Search, Download, ChevronDown, Warehouse, ShieldCheck, FileSpreadsheet, RefreshCw, ClipboardCheck, Boxes } from 'lucide-vue-next'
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
    const [adjRes, warRes] = await Promise.all([
      api.get('/inventory/adjustments', {
        search: search.value,
        warehouseId: warehouseId.value,
        startDate: startDate.value,
        endDate: endDate.value,
        limit: 100
      }),
      api.get('/warehouses', { limit: 100 })
    ])
    reportData.value = adjRes.data?.data || adjRes.data || []
    warehouses.value = warRes.data?.data || warRes.data || []
  } catch (err) {
  } finally {
    isLoading.value = false
  }
}

const metrics = computed(() => {
  const total = reportData.value.length
  const totalItems = reportData.value.reduce((acc, curr) => acc + (curr.items?.length || 0), 0)
  return { total, totalItems }
})

let searchTimeout: any = null
watch(search, () => {
  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(fetchData, 500)
})

watch([warehouseId, startDate, endDate], fetchData)

const exportExcel = () => {
  exportReport(reportData.value, 'adjustment_report', [
    { key: 'createdAt', label: 'ວັນທີ (Date)', transform: (v) => formatDate(v) },
    { key: 'adjustmentNumber', label: 'ເລກທີ (Adjustment No.)' },
    { key: 'status', label: 'ສະຖານະ (Status)' },
    { key: 'items.length', label: 'ຈຳນວນລາຍການ (Items)' },
    { key: 'reason', label: 'ເຫດຜົນ (Reason)' }
  ], {
    title: 'ລາຍງານການປັບປຸງສະຕ໋ອກ (Stock Adjustment Report)',
    subtitle: `ໄລຍະເວລາ: ${formatDate(startDate.value)} ຫາ ${formatDate(endDate.value)}`
  })
}

onMounted(fetchData)
</script>

<template>
  <div class="space-y-6 font-lao">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div>
        <h1 class="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <div class="p-1.5 bg-orange-500 rounded-xl text-white shadow-lg shadow-orange-500/20">
            <ShieldCheck class="w-5 h-5" />
          </div>
          ລາຍງານການປັບປຸງສະຕ໋ອກ
        </h1>
        <p class="text-slate-500 text-xs mt-1.5 font-medium italic">ບັນທຶກການປັບປຸງຈຳນວນສິນຄ້າດ້ວຍມື (Manual Adjustments) ເພື່ອການບໍລິຫານ.</p>
      </div>
    </div>

    <!-- Summary Dashboard -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Total Adjustments</p>
        <p class="text-2xl font-black text-slate-900 tabular-nums">{{ metrics.total }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <ClipboardCheck class="w-3.5 h-3.5 text-orange-400" />
          <span class="text-[11px] font-bold text-slate-400 uppercase">Audit Records</span>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 p-0 overflow-hidden relative border-t-4 border-t-orange-500 shadow-lg shadow-orange-900/5 col-span-1 md:col-span-2">
        <div class="p-5 relative">
          <p class="text-[11px] font-black text-orange-400 uppercase tracking-widest mb-2">Items Modified</p>
          <div class="flex items-end gap-2">
            <p class="text-3xl font-black text-slate-900 tabular-nums tracking-tighter">{{ metrics.totalItems }}</p>
            <span class="text-[11px] font-black text-slate-300 mb-1.5 uppercase tracking-widest leading-none">SKU Lines</span>
          </div>
        </div>
        <div class="px-5 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
           <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Stock Level Variance Log</span>
           <Boxes class="w-3.5 h-3.5 text-orange-500" />
        </div>
      </div>
    </div>

    <!-- Main Content Section -->
    <div class="table-container">
      <div class="p-4 border-b border-slate-100 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="flex flex-wrap items-center gap-4">
          <!-- Search -->
          <div class="relative group">
            <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 group-focus-within:text-orange-500 transition-colors" />
            <input 
              v-model="search"
              type="text" 
              placeholder="ຄົ້ນຫາໃບປັບປຸງ..." 
              class="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-orange-500 focus:bg-white w-[250px] transition-all uppercase"
            />
          </div>

          <!-- Warehouse Filter -->
          <div class="relative group">
            <select v-model="warehouseId" class="pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-orange-500 focus:bg-white transition-all appearance-none cursor-pointer min-w-[150px]">
              <option value="">ທຸກສາງ (All)</option>
              <option v-for="w in warehouses" :key="w.id" :value="w.id">{{ w.name }}</option>
            </select>
            <ChevronDown class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>

          <!-- Dates -->
          <div class="flex items-center gap-2">
             <input type="date" v-model="startDate" class="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-orange-500 focus:bg-white transition-all" />
             <span class="text-slate-300">ຫາ</span>
             <input type="date" v-model="endDate" class="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-orange-500 focus:bg-white transition-all" />
          </div>
          
          <button @click="fetchData" class="p-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-400 hover:text-orange-500 transition-colors">
            <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': isLoading }" />
          </button>
        </div>
        
        <div class="flex items-center gap-3">
           <button 
             @click="exportExcel" 
             class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-black transition-all active:scale-95 bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm hover:shadow-md text-[11px] group"
           >
             <FileSpreadsheet class="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
             ສົ່ງອອກ EXCEL
           </button>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="table-modern text-xs">
          <thead>
            <tr>
              <th>ວັນທີປັບປຸງ</th>
              <th>ເລກທີໃບປັບປຸງ</th>
              <th class="text-center">ສະຖານະ</th>
              <th class="text-center">ຈຳນວນລາຍການ</th>
              <th class="pr-6">ໝາຍເຫດ (Reason)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in reportData" :key="row.id" class="hover:bg-orange-50/30 transition-colors group">
              <td class="py-4">
                <span class="font-bold text-slate-500 tabular-nums">{{ formatDate(row.createdAt) }}</span>
              </td>
              <td class="py-4">
                <span class="font-black text-slate-900 uppercase tracking-tighter text-[13px]">{{ row.adjustmentNumber }}</span>
              </td>
              <td class="py-4 text-center">
                 <span class="px-3 py-1 bg-slate-100 rounded-full text-[10px] font-black tracking-widest uppercase text-slate-500 border border-slate-200 inline-block">
                    {{ row.status }}
                 </span>
              </td>
              <td class="py-4 text-center font-black text-slate-900 tabular-nums tracking-tighter text-[13px]">
                {{ row.items?.length || 0 }} <span class="text-[10px] text-slate-300 uppercase ml-0.5">Lines</span>
              </td>
              <td class="py-4 pr-6">
                <span class="text-[11px] font-medium text-slate-500 italic max-w-md truncate block">{{ row.reason || '-' }}</span>
              </td>
            </tr>
            <tr v-if="reportData.length === 0 && !isLoading">
               <td colspan="5" class="py-20 text-center opacity-30">
                  <ShieldCheck class="w-12 h-12 mx-auto mb-3" />
                  <p class="text-[11px] font-black uppercase tracking-widest italic">No adjustment records found</p>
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
