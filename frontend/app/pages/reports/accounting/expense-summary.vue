<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { BarChart3, Search, Download, Briefcase, ChevronRight, FileSpreadsheet, Landmark, Activity, Wallet } from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { exportReport } from '~/utils/export'

definePageMeta({ 
  layout: 'default',
  permission: 'reports.accounting'
})

const api = useApiStore()
const { formatNumber, formatCurrency } = useFormatter()
const isLoading = ref(false)
const reportData = ref<any[]>([])

const fetchData = async () => {
  isLoading.value = true
  try {
    const res = await api.get('/reports/accounting/expense-summary')
    reportData.value = res.data || []
  } catch (err) {
  } finally {
    isLoading.value = false
  }
}

const metrics = computed(() => {
  const total = reportData.value.reduce((s, r) => s + Number(r.totalExpense || 0), 0)
  const jobCount = reportData.value.length
  return { total, jobCount }
})

const exportExcel = () => {
  exportReport(reportData.value, 'expense_summary_report', [
    { key: 'jobName', label: 'ໂຄງການ (Project Name)' },
    { key: 'jobNumber', label: 'ເລກທີ Job (Job Number)' },
    { key: 'totalExpense', label: 'ລາຍຈ່າຍລວມ (Total Expense)', transform: (v) => Number(v) }
  ], {
    title: 'ສະຫຼຸບລາຍຈ່າຍຕາມໂຄງການ (Expense Summary by Job)',
    subtitle: 'ລາຍງານສະຫຼຸບຕົ້ນທຶນທັງໝົດແຍກຕາມ Job/Project'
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
          <div class="p-1.5 bg-indigo-500 rounded-xl text-white shadow-lg shadow-indigo-500/20">
            <BarChart3 class="w-5 h-5" />
          </div>
          ສະຫຼຸບລາຍຈ່າຍຕາມໂຄງການ
        </h1>
        <p class="text-slate-500 text-xs mt-1.5 font-medium italic">ວິເຄາະຕົ້ນທຶນ ແລະ ລາຍຈ່າຍວັດສະດຸແຍກຕາມແຕ່ລະ Job/Project ທີ່ກ່ຽວຂ້ອງ.</p>
      </div>
    </div>

    <!-- Summary Dashboard -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Tracked Jobs</p>
        <p class="text-2xl font-black text-slate-900">{{ metrics.jobCount }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <Activity class="w-3.5 h-3.5 text-indigo-400" />
          <span class="text-[11px] font-bold text-slate-400 uppercase">Active Projects</span>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 p-0 overflow-hidden relative border-t-4 border-t-indigo-500 shadow-lg shadow-indigo-900/5 col-span-1 md:col-span-2">
        <div class="p-5 relative">
          <p class="text-[11px] font-black text-indigo-400 uppercase tracking-widest mb-2">Grand Total Expenses</p>
          <div class="flex items-end gap-2">
            <p class="text-3xl font-black text-slate-900 tabular-nums tracking-tighter">{{ formatCurrency(metrics.total) }}</p>
            <span class="text-xs font-black text-slate-300 mb-1.5 uppercase tracking-widest">KIP</span>
          </div>
        </div>
        <div class="px-5 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
           <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Aggregate Project Cost</span>
           <Wallet class="w-3.5 h-3.5 text-indigo-500" />
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
       <!-- Top Spending Visual -->
       <div class="lg:col-span-4 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm relative overflow-hidden group">
          <div class="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full -mr-16 -mt-16 blur-2xl opacity-50 group-hover:scale-125 transition-all duration-700"></div>
          <h3 class="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-8 relative flex items-center gap-2">
            <div class="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
            Top Spending Projects
          </h3>
          
          <div class="space-y-6 relative">
             <div v-for="(item, idx) in reportData.slice(0, 5)" :key="item.jobNumber" class="flex flex-col">
                <div class="flex justify-between items-center mb-2">
                   <span class="text-xs font-black text-slate-700 uppercase tracking-tight truncate pr-4">{{ item.jobName }}</span>
                   <span class="text-[11px] font-black text-indigo-600 tabular-nums">{{ formatCurrency(item.totalExpense) }}</span>
                </div>
                <div class="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                   <div 
                     class="h-full bg-indigo-500 transition-all duration-1000 shadow-[0_0_8px_rgba(99,102,241,0.5)]"
                     :style="{ width: `${(item.totalExpense / Math.max(...reportData.map(r => r.totalExpense))) * 100}%` }"
                   ></div>
                </div>
             </div>
             <div v-if="reportData.length === 0" class="py-10 text-center opacity-20">
                <BarChart3 class="w-10 h-10 mx-auto mb-2" />
                <p class="text-[10px] font-black uppercase tracking-widest italic">No data to visualize</p>
             </div>
          </div>
       </div>

       <!-- Table Content -->
       <div class="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div class="p-4 border-b border-slate-100 bg-white flex items-center justify-between">
             <div class="flex items-center gap-2">
                <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Project Detailed Breakdown</span>
             </div>
             <button 
               @click="exportExcel" 
               class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-black transition-all active:scale-95 bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm hover:shadow-md text-[11px] group"
             >
               <FileSpreadsheet class="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
               ສົ່ງອອກ EXCEL
             </button>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-xs">
              <thead class="bg-slate-50">
                <tr>
                  <th class="px-6 py-4 text-left text-[11px] font-black text-slate-400 uppercase tracking-widest">Job/Project Name</th>
                  <th class="px-6 py-4 text-right text-[11px] font-black text-slate-400 uppercase tracking-widest">Job Number</th>
                  <th class="px-6 py-4 text-right text-[11px] font-black text-slate-400 uppercase tracking-widest">Total Expense</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-50">
                <tr v-for="row in reportData" :key="row.jobNumber" class="hover:bg-indigo-50/30 transition-colors group">
                  <td class="px-6 py-4">
                    <div class="flex items-center gap-3">
                       <div class="w-8 h-8 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-500 transition-all border border-slate-100/50">
                          <Briefcase class="w-3.5 h-3.5" />
                       </div>
                       <span class="font-black text-slate-800 uppercase tracking-tight text-[11px] leading-tight">{{ row.jobName }}</span>
                    </div>
                  </td>
                  <td class="px-6 py-4 text-right">
                    <span class="px-2 py-0.5 bg-slate-100 text-slate-500 rounded font-mono text-[10px] font-black">#{{ row.jobNumber }}</span>
                  </td>
                  <td class="px-6 py-4 text-right">
                    <div class="flex flex-col items-end">
                       <span class="font-black text-indigo-600 text-sm tabular-nums tracking-tighter">{{ formatCurrency(row.totalExpense) }}</span>
                       <span class="text-[10px] font-black text-slate-300 uppercase tracking-widest mt-0.5 leading-none">KIP</span>
                    </div>
                  </td>
                </tr>
                <tr v-if="reportData.length === 0 && !isLoading">
                   <td colspan="3" class="py-20 text-center opacity-30">
                      <Briefcase class="w-12 h-12 mx-auto mb-3" />
                      <p class="text-[11px] font-black uppercase tracking-widest italic">No project data found</p>
                   </td>
                </tr>
              </tbody>
            </table>
          </div>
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
