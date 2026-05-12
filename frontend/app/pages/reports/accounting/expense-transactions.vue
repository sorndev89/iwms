<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { Landmark, Search, Download, ChevronLeft, ChevronRight, FileText, Calendar, FileSpreadsheet, RefreshCw, ChevronDown, Layers, Wallet } from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { formatDate } from '~/utils/formatter'
import { exportReport } from '~/utils/export'
const { formatNumber, formatCurrency } = useFormatter()

definePageMeta({ 
  layout: 'default',
  permission: 'reports.accounting'
})

const api = useApiStore()
const isLoading = ref(false)
const reportData = ref<any[]>([])

// Filters
const search = ref('')
const startDate = ref(formatDate(new Date(new Date().setDate(1)), 'YYYY-MM-DD'))
const endDate = ref(formatDate(new Date(), 'YYYY-MM-DD'))

const fetchData = async () => {
  isLoading.value = true
  try {
    const res = await api.get('/reports/accounting/expense-transactions', {
      search: search.value,
      startDate: startDate.value,
      endDate: endDate.value
    })
    reportData.value = res.data || []
  } catch (err) {
  } finally {
    isLoading.value = false
  }
}

const metrics = computed(() => {
  const debit = reportData.value.reduce((s, r) => s + Number(r.debit || 0), 0)
  const credit = reportData.value.reduce((s, r) => s + Number(r.credit || 0), 0)
  return { debit, credit }
})

let searchTimeout: any = null
watch(search, () => {
  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(fetchData, 500)
})

watch([startDate, endDate], fetchData)

const exportExcel = () => {
  exportReport(reportData.value, 'expense_transactions_report', [
    { key: 'date', label: 'ວັນທີ (Date)', transform: (v) => formatDate(v) },
    { key: 'accountName', label: 'ຜັງບັນຊີ (Account)' },
    { key: 'description', label: 'ຄຳອະທິບາຍ (Description)' },
    { key: 'debit', label: 'DEBIT', transform: (v) => Number(v) },
    { key: 'credit', label: 'CREDIT', transform: (v) => Number(v) }
  ], {
    title: 'ລາຍງານລາຍການບັນຊີລາຍຈ່າຍ (Expense Transactions Report)',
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
        <div class="p-2.5 bg-emerald-50 rounded-xl border border-emerald-100 shadow-sm transition-transform">
          <Landmark class="w-5 h-5 text-emerald-600 shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-emerald-600 tracking-tight leading-tight uppercase">ລາຍງານລາຍການບັນຊີລາຍຈ່າຍ (Expense Transactions)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ລາຍລະອຽດການບັນທຶກບັນຊີລາຍຈ່າຍທີ່ເກີດຈາກການເບີກວັດສະດຸ ແລະ ຕົ້ນທຶນ</p>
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
        <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Debit Summary</p>
        <p class="text-2xl font-black text-emerald-600 tabular-nums">{{ formatCurrency(metrics.debit) }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <Layers class="w-3.5 h-3.5 text-emerald-400" />
          <span class="text-[11px] font-bold text-slate-400 uppercase">Total Inflow</span>
        </div>
      </div>

      <div class="card p-5">
        <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Credit Summary</p>
        <p class="text-2xl font-black text-rose-600 tabular-nums">{{ formatCurrency(metrics.credit) }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <Wallet class="w-3.5 h-3.5 text-rose-400" />
          <span class="text-[11px] font-bold text-slate-400 uppercase">Total Outflow</span>
        </div>
      </div>

      <div class="card p-0 overflow-hidden relative border-t-4 border-t-indigo-500 shadow-lg shadow-indigo-900/5">
        <div class="p-5 relative">
          <p class="text-[11px] font-black text-indigo-400 uppercase tracking-widest mb-2">Total Journal Entries</p>
          <div class="flex items-end gap-2">
            <p class="text-2xl font-black text-slate-900 tabular-nums tracking-tighter">{{ reportData.length }}</p>
            <span class="text-[11px] font-black text-slate-300 mb-1 uppercase tracking-widest leading-none">Records</span>
          </div>
        </div>
        <div class="px-5 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
           <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest">System Audit Log</span>
           <FileText class="w-3.5 h-3.5 text-indigo-500" />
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
              placeholder="ຄົ້ນຫາຜັງບັນຊີ..." 
              class="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-indigo-500 focus:bg-white w-[250px] transition-all uppercase"
            />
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
              {{ reportData.length }} ລາຍການບັນຊີ
           </span>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="table-modern text-xs">
          <thead>
            <tr>
              <th>ວັນທີ (Date)</th>
              <th>ຜັງບັນຊີ (Account)</th>
              <th>ຄຳອະທິບາຍ (Description)</th>
              <th class="text-right">DEBIT</th>
              <th class="text-right pr-6">CREDIT</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in reportData" :key="row.id" class="hover:bg-indigo-50/30 transition-colors group">
              <td class="py-4">
                <span class="font-bold text-slate-500 tabular-nums">{{ formatDate(row.date) }}</span>
              </td>
              <td class="py-4">
                <div class="flex flex-col">
                   <span class="font-black text-slate-900 uppercase tracking-tighter text-[11px] leading-tight">{{ row.accountName }}</span>
                   <span class="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-widest opacity-60">GL ENTRY #{{ row.id }}</span>
                </div>
              </td>
              <td class="py-4">
                <span class="text-[11px] font-medium text-slate-500 italic max-w-md truncate block">{{ row.description || '-' }}</span>
              </td>
              <td class="py-4 text-right">
                <span class="font-black text-emerald-600 tabular-nums text-[13px] tracking-tighter">
                  {{ row.debit > 0 ? formatCurrency(row.debit) : '-' }}
                </span>
              </td>
              <td class="py-4 text-right pr-6">
                <span class="font-black text-rose-600 tabular-nums text-[13px] tracking-tighter">
                  {{ row.credit > 0 ? formatCurrency(row.credit) : '-' }}
                </span>
              </td>
            </tr>
            <tr v-if="reportData.length === 0 && !isLoading">
               <td colspan="5" class="py-20 text-center opacity-30">
                  <Landmark class="w-12 h-12 mx-auto mb-3" />
                  <p class="text-[11px] font-black uppercase tracking-widest italic">No journal transactions found</p>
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
