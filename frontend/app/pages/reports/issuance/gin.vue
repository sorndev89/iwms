<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { FileOutput, Search, Download, ChevronDown, Warehouse, FileSpreadsheet, Landmark, Layers } from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { formatDate } from '~/utils/formatter'
import { exportReport } from '~/utils/export'
const { formatNumber, formatCurrency } = useFormatter()

definePageMeta({ 
  layout: 'default',
  permission: 'reports.issuance'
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
    const [ginRes, warRes] = await Promise.all([
      api.get('/issuance/issues', {
        search: search.value,
        warehouseId: warehouseId.value,
        startDate: startDate.value,
        endDate: endDate.value,
        limit: 100
      }),
      api.get('/warehouses', { limit: 100 })
    ])
    reportData.value = ginRes.data?.data || ginRes.data || []
    warehouses.value = warRes.data?.data || warRes.data || []
  } catch (err) {
  } finally {
    isLoading.value = false
  }
}

const metrics = computed(() => {
  const total = reportData.value.length
  const totalVal = reportData.value.reduce((acc, curr) => acc + Number(curr.totalValue || 0), 0)
  return { total, totalVal }
})

let searchTimeout: any = null
watch(search, () => {
  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(fetchData, 500)
})

watch([warehouseId, startDate, endDate], fetchData)

const exportExcel = () => {
  exportReport(reportData.value, 'gin_report', [
    { key: 'issueDate', label: 'ວັນທີຈ່າຍ (Date)', transform: (v) => formatDate(v) },
    { key: 'ginNumber', label: 'ເລກທີ GIN (Issue No.)' },
    { key: 'materialRequisition.mrNumber', label: 'ອ້າງອີງ MR (MR Ref)' },
    { key: 'materialRequisition.projectJob.name', label: 'ໂຄງການ (Project)' },
    { key: 'totalValue', label: 'ມູນຄ່າລວມ (Total Value)', transform: (v) => Number(v) }
  ], {
    title: 'ລາຍງານການຈ່າຍວັດສະດຸອອກສາງ (GIN Report)',
    subtitle: `ໄລຍະເວລາ: ${formatDate(startDate.value)} ຫາ ${formatDate(endDate.value)}`
  })
}

const exportSingleGIN = async (row: any) => {
  try {
    isLoading.value = true
    const res = await api.get(`/issuance/issues/${row.id}`)
    const fullData = res.data?.data || res.data
    
    if (fullData && fullData.items) {
      // Calculate Total Value for this specific GIN
      const totalVal = fullData.items.reduce((acc: number, item: any) => {
        const cost = Number(item.material?.avgCost || 0)
        return acc + (cost * Number(item.issuedQuantity))
      }, 0)

      exportReport(fullData.items, `GIN_${fullData.ginNumber}`, [
        { key: 'material.nameLa', label: 'ຊື່ວັດສະດຸ (Material Name)' },
        { key: 'material.barcode', label: 'ບາໂຄດ (Barcode)' },
        { key: 'issuedQuantity', label: 'ຈຳນວນທີ່ຈ່າຍ (Qty)', transform: (v: any) => Number(v) },
        { key: 'material.unit.name', label: 'ຫົວໜ່ວຍ (Unit)' },
        { key: 'material.avgCost', label: 'ລາຄາທຶນ (Unit Cost)', transform: (v: any) => Number(v) },
        { key: 'location.name', label: 'ສະຖານທີ່ (Location)' },
        { key: 'requestedQty', label: 'ຈຳນວນທີ່ຂໍ (Requested Qty)', transform: (v: any) => Number(v) },
        { 
          key: 'subTotal', 
          label: 'ລວມມູນຄ່າ (Sub Total)', 
          transform: (v: any, row: any) => Number(row.material?.avgCost || 0) * Number(row.issuedQuantity) 
        }
      ], {
        title: `ລາຍລະອຽດໃບຈ່າຍສິນຄ້າ: ${fullData.ginNumber}`,
        subtitle: `ຜູ້ຈ່າຍ: ${fullData.issuedBy?.firstName} ${fullData.issuedBy?.lastName} | ສາງ: ${fullData.warehouse?.name} | ວັນທີ: ${formatDate(fullData.issueDate)}`,
        footer: ['ລວມທັງໝົດ (Grand Total)', '', '', '', '', '', '', totalVal]
      })
    }
  } catch (err) {
    console.error('Export error:', err)
  } finally {
    isLoading.value = false
  }
}

onMounted(fetchData)
</script>

<template>
  <div class="space-y-6 font-lao">
    <!-- Page Header (Raw HTML style like Jobs) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-emerald-50 rounded-xl border border-emerald-100 shadow-sm transition-transform">
          <FileOutput class="w-5 h-5 text-emerald-600 shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-emerald-600 tracking-tight leading-tight uppercase">ລາຍງານການຈ່າຍສິນຄ້າ (GIN Report)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ສະຫຼຸບການຈ່າຍວັດສະດຸອອກຈາກສາງທັງໝົດໃນລະບົບ</p>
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
        <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Total Issues</p>
        <p class="text-2xl font-black text-slate-900">{{ metrics.total }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <Layers class="w-3.5 h-3.5 text-rose-400" />
          <span class="text-[11px] font-bold text-slate-400 uppercase">Issuance Records</span>
        </div>
      </div>

      <div class="card p-0 overflow-hidden relative border-t-4 border-t-rose-500 shadow-lg shadow-rose-900/5 col-span-1 md:col-span-2">
        <div class="p-5 relative">
          <p class="text-[11px] font-black text-rose-400 uppercase tracking-widest mb-2">Total Issued Value</p>
          <div class="flex items-end gap-2">
            <p class="text-3xl font-black text-slate-900 tabular-nums tracking-tighter">{{ formatCurrency(metrics.totalVal) }}</p>
            <span class="text-xs font-black text-slate-300 mb-1.5 uppercase tracking-widest">KIP</span>
          </div>
        </div>
        <div class="px-5 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
           <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Net Inventory Reduction</span>
           <Landmark class="w-3.5 h-3.5 text-rose-500" />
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
              placeholder="ຄົ້ນຫາໃບຈ່າຍ..." 
              class="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-rose-500 focus:bg-white w-[220px] transition-all uppercase"
            />
          </div>

          <!-- Warehouse Filter -->
          <div class="relative group">
            <select v-model="warehouseId" class="pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-rose-500 focus:bg-white transition-all appearance-none cursor-pointer min-w-[150px]">
              <option value="">ທຸກສາງ (All)</option>
              <option v-for="w in warehouses" :key="w.id" :value="w.id">{{ w.name }}</option>
            </select>
            <ChevronDown class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>

          <!-- Dates -->
          <div class="flex items-center gap-2">
             <input type="date" v-model="startDate" class="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-rose-500 focus:bg-white transition-all" />
             <span class="text-slate-300">ຫາ</span>
             <input type="date" v-model="endDate" class="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-rose-500 focus:bg-white transition-all" />
          </div>
        </div>
        
        <div class="flex items-center gap-3">
           <span class="px-2.5 py-1 bg-rose-50 text-rose-600 rounded-lg text-[11px] font-black uppercase tracking-widest border border-rose-100">
              {{ reportData.length }} ລາຍການ
           </span>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="table-modern text-xs">
          <thead>
            <tr>
              <th>ວັນທີຈ່າຍ</th>
              <th>ເລກທີໃບຈ່າຍ (GIN)</th>
              <th>ອ້າງອີງ MR / Job</th>
               <th class="text-right pr-6 w-40">ມູນຄ່າຈ່າຍສິນຄ້າ</th>
               <th class="text-center w-20">ຈັດການ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in reportData" :key="row.id" class="hover:bg-rose-50/30 transition-colors group">
              <td class="py-4">
                <span class="font-bold text-slate-500 tabular-nums">{{ formatDate(row.issueDate) }}</span>
              </td>
              <td class="py-4">
                <span class="font-black text-slate-900 uppercase tracking-tighter text-[13px]">{{ row.ginNumber }}</span>
              </td>
              <td class="py-4">
                <div class="flex flex-col">
                   <span class="font-bold text-slate-800 uppercase tracking-tight">{{ row.materialRequisition?.mrNumber || '-' }}</span>
                   <span class="text-[11px] text-slate-400 font-bold mt-0.5 uppercase tracking-widest opacity-60">{{ row.materialRequisition?.projectJob?.name || 'ທົ່ວໄປ' }}</span>
                </div>
              </td>
              <td class="py-4 text-right pr-6">
                <div class="flex flex-col items-end">
                   <span class="font-black text-rose-600 text-sm tabular-nums tracking-tighter">{{ formatCurrency(row.totalValue || 0) }}</span>
                   <span class="text-[11px] font-black text-slate-300 uppercase tracking-widest mt-0.5 leading-none">KIP</span>
                </div>
              </td>
              <td class="py-4 text-center">
                <button 
                  @click="exportSingleGIN(row)"
                  class="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all active:scale-90"
                  title="ສົ່ງອອກລາຍການນີ້"
                >
                  <Download class="w-4 h-4" />
                </button>
              </td>
            </tr>
            <tr v-if="reportData.length === 0 && !isLoading">
               <td colspan="5" class="py-20 text-center opacity-30">
                  <FileOutput class="w-12 h-12 mx-auto mb-3" />
                  <p class="text-[11px] font-black uppercase tracking-widest italic">No issuance data found</p>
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
