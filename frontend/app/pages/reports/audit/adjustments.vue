<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { Search, FileSpreadsheet, RefreshCw, ShieldCheck, ClipboardCheck, Boxes, ChevronDown } from 'lucide-vue-next'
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
      api.get('/reports/audit/adjustments', {
        search: search.value,
        warehouseId: warehouseId.value,
        startDate: startDate.value,
        endDate: endDate.value
      }),
      api.get('/warehouses', { limit: 100 })
    ])
    reportData.value = adjRes.data || []
    warehouses.value = warRes.data?.data || warRes.data || []
  } catch (err) {
    console.error('Fetch Data Error:', err)
  } finally {
    isLoading.value = false
  }
}

const metrics = computed(() => {
  const total = new Set(reportData.value.map(r => r.adjustmentId)).size
  const totalItems = reportData.value.length
  return { total, totalItems }
})

let searchTimeout: any = null
watch(search, () => {
  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(fetchData, 500)
})

watch([warehouseId, startDate, endDate], fetchData)

const exportExcel = () => {
  exportReport(reportData.value, 'adjustment_audit_report', [
    { key: 'adjustDate', label: 'ວັນທີປັບປຸງ (Adj Date)', transform: (v) => formatDate(v) },
    { key: 'adjustmentNumber', label: 'ເລກທີ (Adjustment No.)' },
    { key: 'warehouseName', label: 'ສາງ (Warehouse)' },
    { key: 'materialName', label: 'ວັດສະດຸ (Material)' },
    { key: 'materialBarcode', label: 'ບາໂຄດ (Barcode)' },
    { key: 'systemQty', label: 'ຈຳນວນໃນລະບົບ (System Qty)' },
    { key: 'physicalQty', label: 'ຈຳນວນກວດນັບ (Physical Qty)' },
    { key: 'variance', label: 'ຜົນຕ່າງ (Variance)' },
    { key: 'username', label: 'ຜູ້ບັນທຶກ (User)' },
    { key: 'reason', label: 'ໝາຍເຫດ (Notes)' }
  ], {
    title: 'ລາຍງານການກວດສອບການປັບປຸງສະຕ໋ອກ (Detailed Adjustment Audit Report)',
    subtitle: `ໄລຍະເວລາ: ${formatDate(startDate.value)} ຫາ ${formatDate(endDate.value)}`
  })
}

onMounted(fetchData)
</script>

<template>
  <div class="space-y-6 font-lao text-[11px]">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-orange-50 rounded-xl border border-orange-100 shadow-sm transition-transform">
          <ShieldCheck class="w-5 h-5 text-orange-600 shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-orange-600 tracking-tight leading-tight uppercase">ລາຍງານການກວດສອບການປັບປຸງສະຕ໋ອກ (Adjustment Audit)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ລາຍລະອຽດການປັບປຸງສະຕ໋ອກແຍກຕາມລາຍການວັດສະດຸ</p>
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
        <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Total Tickets</p>
        <p class="text-2xl font-black text-slate-900 tabular-nums">{{ metrics.total }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <ClipboardCheck class="w-3.5 h-3.5 text-orange-400" />
          <span class="text-[11px] font-bold text-slate-400 uppercase">Adjustment Vouchers</span>
        </div>
      </div>

      <div class="card p-0 overflow-hidden relative border-t-4 border-t-orange-500 shadow-lg shadow-orange-900/5 col-span-1 md:col-span-2">
        <div class="p-5 relative">
          <p class="text-[11px] font-black text-orange-400 uppercase tracking-widest mb-2">Detailed Audit Lines</p>
          <div class="flex items-end gap-2">
            <p class="text-3xl font-black text-slate-900 tabular-nums tracking-tighter">{{ metrics.totalItems }}</p>
            <span class="text-[11px] font-black text-slate-300 mb-1.5 uppercase tracking-widest leading-none">Adjusted Items</span>
          </div>
        </div>
        <div class="px-5 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
           <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Historical Variance Log</span>
           <Boxes class="w-3.5 h-3.5 text-orange-500" />
        </div>
      </div>
    </div>

    <!-- Main Content Section -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-300 overflow-hidden transition-all hover:shadow-md hover:shadow-gray-100/50">
      <div class="p-4 border-b border-slate-100 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="flex flex-wrap items-center gap-4">
          <!-- Search -->
          <div class="relative group">
            <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 group-focus-within:text-orange-500 transition-colors" />
            <input 
              v-model="search"
              type="text" 
              placeholder="ຄົ້ນຫາວັດສະດຸ ຫຼື ເລກທີໃບປັບປຸງ..." 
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
           <span class="px-2.5 py-1 bg-orange-50 text-orange-600 rounded-lg text-[11px] font-black uppercase tracking-widest border border-orange-100">
              {{ reportData.length }} ລາຍການເຄື່ອນໄຫວ
           </span>
        </div>
      </div>

      <div class="overflow-x-auto overflow-y-auto max-h-[600px] custom-scrollbar">
        <table class="w-full text-left border-collapse">
          <thead class="sticky top-0 z-10 bg-slate-50 shadow-sm">
            <tr class="border-b border-slate-200">
              <th class="py-3 px-4 font-black text-slate-400 uppercase tracking-widest text-[10px]">ວັນທີ</th>
              <th class="py-3 px-4 font-black text-slate-400 uppercase tracking-widest text-[10px]">ເລກທີໃບປັບປຸງ</th>
              <th class="py-3 px-4 font-black text-slate-400 uppercase tracking-widest text-[10px]">ສາງ (Warehouse)</th>
              <th class="py-3 px-4 font-black text-slate-400 uppercase tracking-widest text-[10px]">ວັດສະດຸ (Material)</th>
              <th class="py-3 px-4 font-black text-slate-400 uppercase tracking-widest text-[10px] text-right">System Qty</th>
              <th class="py-3 px-4 font-black text-slate-400 uppercase tracking-widest text-[10px] text-right">Physical Qty</th>
              <th class="py-3 px-4 font-black text-slate-400 uppercase tracking-widest text-[10px] text-center">ຜົນຕ່າງ</th>
              <th class="py-3 px-4 font-black text-slate-400 uppercase tracking-widest text-[10px]">ຜູ້ບັນທຶກ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in reportData" :key="row.id" class="hover:bg-orange-50/30 border-b border-slate-50 transition-colors group">
              <td class="py-3 px-4 font-bold text-slate-500 tabular-nums">{{ formatDate(row.adjustDate) }}</td>
              <td class="py-3 px-4 font-black text-slate-900 uppercase tracking-tighter">{{ row.adjustmentNumber }}</td>
              <td class="py-3 px-4 font-bold text-slate-600">{{ row.warehouseName }}</td>
              <td class="py-3 px-4">
                <div class="flex flex-col">
                  <span class="font-black text-slate-900">{{ row.materialName }}</span>
                  <span class="text-[9px] text-slate-400 uppercase tracking-widest font-black">{{ row.materialBarcode }}</span>
                </div>
              </td>
              <td class="py-3 px-4 text-right font-bold text-slate-500 tabular-nums">{{ row.systemQty }}</td>
              <td class="py-3 px-4 text-right font-black text-slate-900 tabular-nums">{{ row.physicalQty }}</td>
              <td class="py-3 px-4 text-center">
                 <span 
                   class="px-2 py-0.5 rounded text-[10px] font-black tabular-nums border"
                   :class="row.variance > 0 ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100'"
                 >
                    {{ row.variance > 0 ? '+' : '' }}{{ row.variance }}
                 </span>
              </td>
              <td class="py-3 px-4">
                <div class="flex items-center gap-1.5">
                   <div class="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[9px] font-black text-slate-400 uppercase">
                      {{ row.username?.charAt(0) }}
                   </div>
                   <span class="font-bold text-slate-600">{{ row.username }}</span>
                </div>
              </td>
            </tr>
            <tr v-if="reportData.length === 0 && !isLoading">
               <td colspan="8" class="py-20 text-center opacity-30">
                  <ShieldCheck class="w-12 h-12 mx-auto mb-3" />
                  <p class="text-[11px] font-black uppercase tracking-widest italic">No detailed audit records found</p>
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
