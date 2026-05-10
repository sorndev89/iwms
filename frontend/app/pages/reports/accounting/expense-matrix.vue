<script setup lang="ts">
import { 
  Calculator, 
  Download, 
  Search, 
  Filter, 
  Table as TableIcon,
  ChevronRight,
  ChevronDown,
  RefreshCw,
  FileSpreadsheet,
  Activity,
  Layers,
  Landmark
} from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { exportReport } from '~/utils/export'
import { formatDate } from '~/utils/formatter'
const { formatNumber, formatCurrency } = useFormatter()

definePageMeta({ layout: 'default' })

const api = useApiStore()
const isLoading = ref(false)
const matrix = ref<any[]>([])
const columns = ref<any[]>([])
const startDate = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0])
const endDate = ref(new Date().toISOString().split('T')[0])

const fetchMatrix = async () => {
  isLoading.value = true
  try {
    const res = await api.get('/reports/accounting/expense-matrix', {
       startDate: startDate.value, 
       endDate: endDate.value 
    })
    
    const data = res.data || res.matrix || res
    const cols = res.columns || []
    
    columns.value = cols
    
    const groupedRows: any = {}
    if (Array.isArray(data)) {
      data.forEach((item: any) => {
        if (!groupedRows[item.rowCode]) {
          groupedRows[item.rowCode] = {
            code: item.rowCode,
            name: item.rowName,
            values: {}
          }
        }
        groupedRows[item.rowCode].values[item.colId] = item.amount
      })
    }
    matrix.value = Object.values(groupedRows)
  } catch (err) {
  } finally {
    isLoading.value = false
  }
}

const metrics = computed(() => {
  let total = 0
  matrix.value.forEach(row => {
    Object.values(row.values).forEach((val: any) => {
      total += Number(val || 0)
    })
  })
  return { total, categoryCount: matrix.value.length }
})

const getAmount = (row: any, colId: number) => {
  const val = row.values[colId]
  return val ? formatCurrency(val) : '-'
}

const exportExcel = () => {
  // Matrix export is complex, we'll flatten it for the standard exporter
  const flatData: any[] = []
  matrix.value.forEach(row => {
    columns.value.forEach(col => {
      const amount = row.values[col.id]
      if (amount) {
        flatData.push({
          rowCode: row.code,
          rowName: row.name,
          colCode: col.code,
          colName: col.name,
          amount: Number(amount)
        })
      }
    })
  })

  exportReport(flatData, 'expense_matrix_report', [
    { key: 'rowCode', label: 'ລະຫັດບັນຊີສາງ (Inv Code)' },
    { key: 'rowName', label: 'ຊື່ບັນຊີສາງ (Inv Name)' },
    { key: 'colCode', label: 'ລະຫັດລາຍຈ່າຍ (Exp Code)' },
    { key: 'colName', label: 'ຊື່ບັນຊີລາຍຈ່າຍ (Exp Name)' },
    { key: 'amount', label: 'ມູນຄ່າ (Amount)', transform: (v) => Number(v) }
  ], {
    title: 'ລາຍງານຕາຕະລາງລາຍຈ່າຍ (Expense Matrix Report)',
    subtitle: `ໄລຍະເວລາ: ${formatDate(startDate.value)} ຫາ ${formatDate(endDate.value)}`
  })
}

onMounted(fetchMatrix)
</script>

<template>
  <div class="space-y-6 font-lao">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div>
        <h1 class="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <div class="p-1.5 bg-indigo-500 rounded-xl text-white shadow-lg shadow-indigo-500/20">
            <Calculator class="w-5 h-5" />
          </div>
          ຕາຕະລາງລາຍຈ່າຍ (Expense Matrix)
        </h1>
        <p class="text-slate-500 text-xs mt-1.5 font-medium italic">ສະຫຼຸບການເຄື່ອນໄຫວລະຫວ່າງ ບັນຊີສາງ (13xx) ແລະ ບັນຊີລາຍຈ່າຍ (5xx/6xx)</p>
      </div>
    </div>

    <!-- Summary Dashboard -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Inventory Accounts</p>
        <p class="text-2xl font-black text-slate-900">{{ metrics.categoryCount }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <Layers class="w-3.5 h-3.5 text-indigo-400" />
          <span class="text-[11px] font-bold text-slate-400 uppercase tracking-tight">Active Categories</span>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 p-0 overflow-hidden relative border-t-4 border-t-indigo-500 shadow-lg shadow-indigo-900/5 col-span-1 md:col-span-2">
        <div class="p-5 relative">
          <p class="text-[11px] font-black text-indigo-400 uppercase tracking-widest mb-2">Grand Total Reconciliation</p>
          <div class="flex items-end gap-2">
            <p class="text-3xl font-black text-slate-900 tabular-nums tracking-tighter">{{ formatCurrency(metrics.total) }}</p>
            <span class="text-xs font-black text-slate-300 mb-1.5 uppercase tracking-widest">KIP</span>
          </div>
        </div>
        <div class="px-5 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
           <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Cross-Tabulated Value</span>
           <Landmark class="w-3.5 h-3.5 text-indigo-500" />
        </div>
      </div>
    </div>

    <!-- Main Content Section -->
    <div class="table-container">
      <div class="p-4 border-b border-slate-100 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="flex flex-wrap items-center gap-4">
          <!-- Dates -->
          <div class="flex items-center gap-2">
             <input type="date" v-model="startDate" class="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-indigo-500 focus:bg-white transition-all" />
             <span class="text-slate-300">ຫາ</span>
             <input type="date" v-model="endDate" class="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-indigo-500 focus:bg-white transition-all" />
          </div>
          
          <button @click="fetchMatrix" class="p-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-400 hover:text-indigo-500 transition-colors">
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

      <div class="overflow-x-auto custom-scrollbar">
        <table class="w-full text-left border-collapse min-w-[1200px]">
          <thead>
            <tr class="bg-slate-50/80 border-b border-slate-100">
              <th rowspan="2" class="px-6 py-8 border-r border-slate-100 text-center bg-slate-100/30">
                <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest">ບັນຊີສາງ (Row)</span>
              </th>
              <th :colspan="columns.length" class="px-6 py-3 text-center border-b border-slate-100">
                <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest">ບັນຊີລາຍຈ່າຍ / ຕົ້ນທຶນ (Column)</span>
              </th>
            </tr>
            <tr class="bg-slate-50/50">
              <th 
                v-for="col in columns" 
                :key="col.id" 
                class="px-4 py-4 text-center border-r border-slate-100 last:border-r-0 min-w-[120px]"
              >
                <p class="text-[11px] font-black text-slate-600 leading-tight">{{ col.code }}</p>
                <p class="text-[10px] text-slate-400 font-bold uppercase truncate max-w-[100px] mx-auto mt-1">{{ col.name }}</p>
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-50">
            <tr v-if="isLoading" v-for="i in 5" :key="i" class="animate-pulse">
              <td v-for="j in columns.length + 1" :key="j" class="p-6 h-12 bg-slate-50/30"></td>
            </tr>
            <tr v-for="row in matrix" :key="row.code" class="hover:bg-indigo-50/30 transition-colors group">
              <td class="px-6 py-4 border-r border-slate-100 bg-slate-50/30 sticky left-0 z-10 group-hover:bg-indigo-50 transition-colors">
                <div class="flex flex-col">
                  <span class="text-sm font-black text-slate-800 leading-tight">{{ row.code }}</span>
                  <span class="text-[10px] text-slate-400 font-bold uppercase truncate max-w-[180px] mt-0.5">{{ row.name }}</span>
                </div>
              </td>
              <td 
                v-for="col in columns" 
                :key="col.id" 
                class="px-4 py-4 text-center border-r border-slate-50 last:border-r-0 font-mono text-[11px] font-black text-slate-600 tabular-nums"
              >
                {{ getAmount(row, col.id) }}
              </td>
            </tr>
            <tr v-if="matrix.length === 0 && !isLoading">
               <td :colspan="columns.length + 1" class="py-20 text-center opacity-30">
                  <Calculator class="w-12 h-12 mx-auto mb-3" />
                  <p class="text-[11px] font-black uppercase tracking-widest italic">No matrix data found</p>
               </td>
            </tr>
          </tbody>
          <tfoot v-if="matrix.length > 0" class="bg-slate-900 text-white font-black">
            <tr>
              <td class="px-6 py-5 border-r border-white/10 uppercase tracking-widest text-[11px]">Total Matrix Summary</td>
              <td 
                v-for="col in columns" 
                :key="col.id" 
                class="px-4 py-5 text-center border-r border-white/10 text-[11px] tabular-nums tracking-tighter text-indigo-300 last:border-r-0"
              >
                {{ formatCurrency(matrix.reduce((sum, row) => sum + (row.values[col.id] || 0), 0)) }}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

    <!-- Info Alert -->
    <div class="p-5 bg-indigo-50 border border-indigo-100 rounded-2xl flex gap-4 items-start shadow-sm">
      <div class="p-2 bg-indigo-100 rounded-xl text-indigo-600 shadow-sm">
        <Activity class="w-5 h-5" />
      </div>
      <div>
        <h4 class="text-xs font-black text-indigo-800 uppercase tracking-widest mb-1">ໝາຍເຫດ (Accounting Rule)</h4>
        <p class="text-[11px] text-indigo-600 font-bold leading-relaxed opacity-80 uppercase tracking-tight">
          ຂໍ້ມູນໃນຕາຕະລາງນີ້ແມ່ນມາຈາກການຈັບຄູ່ລະຫວ່າງ **ເຄຣດິດ (CR) ບັນຊີສາງ (13xx)** ແລະ **ເດບິດ (DR) ບັນຊີລາຍຈ່າຍ (5xx/6xx)** ພາຍໃນລະບົບ Journal Entries ອັດຕະໂນມັດ ທີ່ເກີດຂຶ້ນເວລາເບີກຈ່າຍວັດສະດຸ.
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  height: 8px;
  width: 8px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: #f8fafc;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #e2e8f0;
  border-radius: 10px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #cbd5e1;
}
</style>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  height: 8px;
  width: 8px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: #f8fafc;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #e2e8f0;
  border-radius: 10px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #cbd5e1;
}
</style>
