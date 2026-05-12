<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { FileText, Search, Download, ChevronDown, ChevronUp, Warehouse, ClipboardList, FileSpreadsheet, Clock, CheckCircle2, Layers } from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { formatDate } from '~/utils/formatter'
import { exportReport } from '~/utils/export'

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
const status = ref('')
const warehouseId = ref('')
const startDate = ref(formatDate(new Date(new Date().setDate(1)), 'YYYY-MM-DD'))
const endDate = ref(formatDate(new Date(), 'YYYY-MM-DD'))

const fetchData = async () => {
  isLoading.value = true
  try {
    const [mrRes, warRes] = await Promise.all([
      api.get('/issuance/requisitions', {
        search: search.value,
        status: status.value,
        warehouseId: warehouseId.value,
        startDate: startDate.value,
        endDate: endDate.value,
        limit: 100
      }),
      api.get('/warehouses', { limit: 100 })
    ])
    reportData.value = mrRes.data?.data || mrRes.data || []
    warehouses.value = warRes.data?.data || warRes.data || []
  } catch (err) {
  } finally {
    isLoading.value = false
  }
}

const metrics = computed(() => {
  const total = reportData.value.length
  const issued = reportData.value.filter(r => r.status === 'ISSUED').length
  const pending = reportData.value.filter(r => r.status === 'PENDING').length
  return { total, issued, pending }
})

const getStatusBadge = (s: string) => {
  switch (s) {
    case 'PENDING': return 'bg-orange-50 text-orange-600 border-orange-100'
    case 'APPROVED': return 'bg-blue-50 text-blue-600 border-blue-100'
    case 'ISSUED': return 'bg-emerald-50 text-emerald-600 border-emerald-100'
    case 'CANCELLED': return 'bg-rose-50 text-rose-600 border-rose-100'
    default: return 'bg-gray-50 text-gray-600 border-gray-100'
  }
}

let searchTimeout: any = null
watch(search, () => {
  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(fetchData, 500)
})

watch([status, warehouseId, startDate, endDate], fetchData)

const exportExcel = () => {
  exportReport(reportData.value, 'mr_status_report', [
    { key: 'mrDate', label: 'ວັນທີຮ້ອງຂໍ (Date)', transform: (v) => formatDate(v) },
    { key: 'mrNumber', label: 'ເລກທີ MR (Requisition No.)' },
    { key: 'requesterName', label: 'ຜູ້ຮ້ອງຂໍ (Requester)' },
    { key: 'warehouse.name', label: 'ສາງ (Warehouse)' },
    { key: 'status', label: 'ສະຖານະ (Status)' },
    { key: 'items.length', label: 'ຈຳນວນລາຍການ (Items Count)' }
  ], {
    title: 'ລາຍງານສະຖານະໃບເບີກວັດສະດຸ (MR Status Report)',
    subtitle: `ໄລຍະເວລາ: ${formatDate(startDate.value)} ຫາ ${formatDate(endDate.value)}`
  })
}

const exportSingleMR = async (row: any) => {
  try {
    isLoading.value = true
    const res = await api.get(`/issuance/requisitions/${row.id}`)
    const fullData = res.data?.data || res.data
    
    if (fullData && fullData.items) {
      // Calculate estimated total value
      const totalVal = fullData.items.reduce((acc: number, item: any) => {
        return acc + (Number(item.price || 0) * Number(item.requestedQty))
      }, 0)

      exportReport(fullData.items, `MR_${fullData.mrfNumber}`, [
        { key: 'material.nameLa', label: 'ຊື່ວັດສະດຸ (Material Name)' },
        { key: 'material.barcode', label: 'ບາໂຄດ (Barcode)' },
        { key: 'requestedQty', label: 'ຈຳນວນທີ່ເບີກ (Qty)', transform: (v: any) => Number(v) },
        { key: 'material.unit.name', label: 'ຫົວໜ່ວຍ (Unit)' },
        { key: 'price', label: 'ລາຄາສະເລ່ຍ (Unit Cost)', transform: (v: any) => Number(v) },
        { key: 'remark', label: 'ໝາຍເຫດ (Remark)' },
        { 
          key: 'subTotal', 
          label: 'ລວມມູນຄ່າ (Sub Total)', 
          transform: (v: any, row: any) => Number(row.price || 0) * Number(row.requestedQty)
        }
      ], {
        title: `ລາຍລະອຽດໃບເບີກ: ${fullData.mrfNumber}`,
        subtitle: `ຜູ້ຮ້ອງຂໍ: ${fullData.requesterName} | ສາງ: ${fullData.warehouseName} | ວັນທີ: ${formatDate(fullData.createdAt)}`,
        footer: ['ລວມທັງໝົດ (Grand Total)', '', '', '', '', '', totalVal]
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
        <div class="p-2.5 bg-blue-50 rounded-xl border border-blue-100 shadow-sm transition-transform">
          <ClipboardList class="w-5 h-5 text-blue-600 shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-blue-600 tracking-tight leading-tight uppercase">ລາຍງານສະຖານະໃບເບີກ (MR Status Report)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ຕິດຕາມການຮ້ອງຂໍເບີກວັດສະດຸຈາກພະແນກ ແລະ ສາຂາຕ່າງໆ</p>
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
        <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Total Requests</p>
        <p class="text-2xl font-black text-slate-900">{{ metrics.total }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <Layers class="w-3.5 h-3.5 text-indigo-400" />
          <span class="text-[11px] font-bold text-slate-400 uppercase">System Logs</span>
        </div>
      </div>

      <div class="card p-5">
        <p class="text-[11px] font-black text-orange-500 uppercase tracking-widest mb-2">Pending Review</p>
        <p class="text-2xl font-black text-slate-900">{{ metrics.pending }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <Clock class="w-3.5 h-3.5 text-orange-400" />
          <span class="text-[11px] font-bold text-slate-400 uppercase tracking-tight">Awaiting Approval</span>
        </div>
      </div>

      <div class="card p-0 overflow-hidden relative border-t-4 border-t-indigo-500 shadow-lg shadow-indigo-900/5">
        <div class="p-5 relative">
          <p class="text-[11px] font-black text-indigo-500 uppercase tracking-widest mb-2">Issued Requisitions</p>
          <p class="text-2xl font-black text-slate-900">{{ metrics.issued }}</p>
        </div>
        <div class="px-5 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
           <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Completed Issuance</span>
           <CheckCircle2 class="w-3.5 h-3.5 text-indigo-500" />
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
              placeholder="ຄົ້ນຫາໃບເບີກ..." 
              class="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-indigo-500 focus:bg-white w-[220px] transition-all uppercase"
            />
          </div>

          <!-- Status Filter -->
          <div class="relative group">
            <select v-model="status" class="pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-indigo-500 focus:bg-white transition-all appearance-none cursor-pointer min-w-[140px]">
              <option value="">ທຸກສະຖານະ</option>
              <option value="PENDING">PENDING</option>
              <option value="APPROVED">APPROVED</option>
              <option value="ISSUED">ISSUED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
            <ChevronDown class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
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
        </div>
        
        <div class="flex items-center gap-3">
           <span class="px-2.5 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-[11px] font-black uppercase tracking-widest border border-indigo-100">
              {{ reportData.length }} ລາຍການ
           </span>
        </div>
      </div>

    <div class="overflow-x-auto">
        <table class="table-modern text-xs">
          <thead>
            <tr>
              <th>ວັນທີຮ້ອງຂໍ</th>
              <th>ເລກທີໃບເບີກ</th>
              <th>ຂໍ້ມູນຜູ້ເບີກ / ສາງ</th>
              <th class="text-center">ສະຖານະ</th>
              <th class="text-right pr-6 w-32">ຈຳນວນລາຍການ</th>
              <th class="text-center w-20">ຈັດການ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in reportData" :key="row.id" class="hover:bg-indigo-50/30 transition-colors group">
              <td class="py-4 text-slate-500 font-bold tabular-nums">
                {{ formatDate(row.mrDate) }}
              </td>
              <td class="py-4">
                <span class="font-black text-slate-900 uppercase tracking-tighter text-[13px]">{{ row.mrfNumber || row.mrNumber }}</span>
              </td>
              <td class="py-4">
                <div class="flex flex-col">
                   <span class="font-bold text-slate-800 uppercase tracking-tight">{{ row.requesterName || '-' }}</span>
                   <span class="text-[11px] text-slate-400 font-bold mt-0.5 uppercase tracking-widest opacity-60">{{ row.warehouse?.name }}</span>
                </div>
              </td>
              <td class="py-4 text-center">
                 <span :class="[getStatusBadge(row.status), 'px-3 py-1 rounded-full text-[11px] font-black tracking-widest uppercase border inline-block']">
                   {{ row.status }}
                 </span>
              </td>
              <td class="py-4 text-right pr-6 font-black text-slate-900 text-sm tabular-nums tracking-tighter">
                {{ row.items?.length || 0 }} <span class="text-[11px] text-slate-300 uppercase ml-1">Items</span>
              </td>
              <td class="py-4 text-center">
                <button 
                  @click="exportSingleMR(row)"
                  class="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all active:scale-90"
                  title="ສົ່ງອອກລາຍການນີ້"
                >
                  <Download class="w-4 h-4" />
                </button>
              </td>
            </tr>
            <tr v-if="reportData.length === 0 && !isLoading">
               <td colspan="6" class="py-20 text-center opacity-30">
                  <ClipboardList class="w-12 h-12 mx-auto mb-3" />
                  <p class="text-[11px] font-black uppercase tracking-widest italic">No material requests found</p>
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
