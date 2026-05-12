<script setup lang="ts">
import { 
  BarChart3, 
  Download, 
  Search, 
  ArrowRight,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Equal,
  FileSpreadsheet,
  Landmark,
  Layers,
  ChevronDown
} from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { exportReport } from '~/utils/export'
import { formatDate } from '~/utils/formatter'
const { formatNumber, formatCurrency } = useFormatter()

definePageMeta({ layout: 'default' })

const api = useApiStore()
const isLoading = ref(false)
const report = ref<any[]>([])
const startDate = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0])
const endDate = ref(new Date().toISOString().split('T')[0])

const fetchReport = async () => {
  isLoading.value = true
  try {
    const res = await api.get('/reports/accounting/material-balance', {
      startDate: startDate.value, 
      endDate: endDate.value 
    })
    report.value = res.data || res
  } catch (err) {
  } finally {
    isLoading.value = false
  }
}

const metrics = computed(() => {
  const beginning = report.value.reduce((s, r) => s + Number(r.beginningBalance || 0), 0)
  const received = report.value.reduce((s, r) => s + Number(r.received || 0), 0)
  const issued = report.value.reduce((s, r) => s + Number(r.issued || 0), 0)
  const ending = report.value.reduce((s, r) => s + Number(r.endingBalance || 0), 0)
  return { beginning, received, issued, ending }
})

const exportExcel = () => {
  exportReport(report.value, 'material_balance_report', [
    { key: 'accountCode', label: 'ລະຫັດບັນຊີ (Account Code)' },
    { key: 'accountName', label: 'ຊື່ບັນຊີ (Account Name)' },
    { key: 'beginningBalance', label: 'ຍອດຍົກມາ (Beginning)', transform: (v) => Number(v) },
    { key: 'received', label: 'ຮັບເຂົ້າ (Received)', transform: (v) => Number(v) },
    { key: 'issued', label: 'ເບີກອອກ (Issued)', transform: (v) => Number(v) },
    { key: 'endingBalance', label: 'ຍອດເຫຼືອ (Ending)', transform: (v) => Number(v) }
  ], {
    title: 'ລາຍງານສະຫຼຸບຍອດເຫຼືອວັດສະດຸ (Material Balance Report)',
    subtitle: `ໄລຍະເວລາ: ${formatDate(startDate.value || null)} ຫາ ${formatDate(endDate.value || null)}`
  })
}

onMounted(fetchReport)
</script>

<template>
  <div class="space-y-6 font-lao">
    <!-- Page Header (Raw HTML style like Jobs) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-primary/5 rounded-xl border border-primary/10 shadow-sm transition-transform">
          <BarChart3 class="w-5 h-5 text-primary shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-primary tracking-tight leading-tight uppercase">ສະຫຼຸບຍອດເຫຼືອວັດສະດຸ (Material Balance Report)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ລາຍງານຍອດເຫຼືອຍົກມາ, ຮັບເຂົ້າ, ເບີກອອກ ແລະ ຍອດຄົງເຫຼືອທ້າຍງວດ ຕາມລະຫັດບັນຊີ</p>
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
        <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Beginning Balance</p>
        <p class="text-2xl font-black text-slate-900 tabular-nums">{{ formatCurrency(metrics.beginning) }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <ArrowRight class="w-3.5 h-3.5 text-slate-300" />
          <span class="text-[11px] font-bold text-slate-400 uppercase tracking-tight">Opening Value</span>
        </div>
      </div>

      <div class="card p-5">
        <p class="text-[11px] font-black text-emerald-500 uppercase tracking-widest mb-2">Total Received (+)</p>
        <p class="text-2xl font-black text-slate-900 tabular-nums">{{ formatCurrency(metrics.received) }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <TrendingUp class="w-3.5 h-3.5 text-emerald-400" />
          <span class="text-[11px] font-bold text-slate-400 uppercase tracking-tight">Period Additions</span>
        </div>
      </div>

      <div class="card p-5">
        <p class="text-[11px] font-black text-rose-500 uppercase tracking-widest mb-2">Total Issued (-)</p>
        <p class="text-2xl font-black text-slate-900 tabular-nums">{{ formatCurrency(metrics.issued) }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <TrendingDown class="w-3.5 h-3.5 text-rose-400" />
          <span class="text-[11px] font-bold text-slate-400 uppercase tracking-tight">Period Usage</span>
        </div>
      </div>

      <div class="card p-0 overflow-hidden relative border-t-4 border-t-emerald-500 shadow-lg shadow-emerald-900/5">
        <div class="p-5 relative">
          <p class="text-[11px] font-black text-emerald-400 uppercase tracking-widest mb-2">Ending Balance</p>
          <div class="flex items-end gap-2">
            <p class="text-2xl font-black text-slate-900 tabular-nums tracking-tighter">{{ formatCurrency(metrics.ending) }}</p>
            <span class="text-[11px] font-black text-slate-300 mb-1 uppercase tracking-widest leading-none">KIP</span>
          </div>
        </div>
        <div class="px-5 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
           <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Closing Value</span>
           <Landmark class="w-3.5 h-3.5 text-emerald-500" />
        </div>
      </div>
    </div>

    <!-- Main Content Section -->
    <div class="table-container transition-all hover:shadow-md hover:shadow-gray-100/50">
      <div class="p-4 border-b border-slate-100 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="flex flex-wrap items-center gap-4">
          <!-- Dates -->
          <div class="flex items-center gap-2">
             <input type="date" v-model="startDate" class="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-emerald-500 focus:bg-white transition-all" />
             <span class="text-slate-300">ຫາ</span>
             <input type="date" v-model="endDate" class="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-emerald-500 focus:bg-white transition-all" />
          </div>
          
          <button @click="fetchReport" class="p-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-400 hover:text-emerald-500 transition-colors">
            <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': isLoading }" />
          </button>
        </div>
        
        <div class="flex items-center gap-3">
           <span class="px-2.5 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[11px] font-black uppercase tracking-widest border border-emerald-100">
              {{ report.length }} ລາຍການບັນຊີ
           </span>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="table-modern text-xs">
          <thead>
            <tr>
              <th>ລະຫັດບັນຊີ</th>
              <th>ຊື່ບັນຊີ</th>
              <th class="text-right">ຍອດຍົກມາ</th>
              <th class="text-right text-emerald-600">ຮັບເຂົ້າ (+)</th>
              <th class="text-right text-rose-600">ເບີກອອກ (-)</th>
              <th class="text-right pr-6 bg-slate-50/50">ຍອດເຫຼືອປັດຈຸບັນ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in report" :key="row.accountCode" class="hover:bg-emerald-50/30 transition-colors group">
              <td class="py-4">
                <span class="font-mono text-slate-900 font-bold">{{ row.accountCode }}</span>
              </td>
              <td class="py-4">
                <span class="font-black text-slate-700 uppercase tracking-tight text-[11px]">{{ row.accountName }}</span>
              </td>
              <td class="py-4 text-right tabular-nums text-slate-500 font-bold">
                {{ formatCurrency(row.beginningBalance) }}
              </td>
              <td class="py-4 text-right tabular-nums text-emerald-600 font-black">
                {{ formatCurrency(row.received) }}
              </td>
              <td class="py-4 text-right tabular-nums text-rose-600 font-black">
                {{ formatCurrency(row.issued) }}
              </td>
              <td class="py-4 text-right pr-6 bg-slate-50/50">
                <div class="flex flex-col items-end">
                   <span class="font-black text-slate-900 text-[13px] tabular-nums tracking-tighter">{{ formatCurrency(row.endingBalance) }}</span>
                   <span class="text-[10px] font-black text-slate-300 uppercase tracking-widest mt-0.5 leading-none">KIP</span>
                </div>
              </td>
            </tr>
            <tr v-if="report.length === 0 && !isLoading">
               <td colspan="6" class="py-20 text-center opacity-30">
                  <BarChart3 class="w-12 h-12 mx-auto mb-3" />
                  <p class="text-[11px] font-black uppercase tracking-widest italic">No accounting data found</p>
               </td>
            </tr>
          </tbody>
          <tfoot v-if="report.length > 0" class="bg-slate-900 text-white font-black">
            <tr>
              <td colspan="2" class="py-5 pl-6 uppercase tracking-widest text-[11px]">Total Reconciled Summary</td>
              <td class="py-5 text-right tabular-nums text-[13px] tracking-tighter">{{ formatCurrency(metrics.beginning) }}</td>
              <td class="py-5 text-right tabular-nums text-[13px] tracking-tighter text-emerald-400">{{ formatCurrency(metrics.received) }}</td>
              <td class="py-5 text-right tabular-nums text-[13px] tracking-tighter text-rose-400">{{ formatCurrency(metrics.issued) }}</td>
              <td class="py-5 text-right pr-6 tabular-nums text-[15px] tracking-tighter text-emerald-300 bg-white/5">{{ formatCurrency(metrics.ending) }}</td>
            </tr>
          </tfoot>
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
