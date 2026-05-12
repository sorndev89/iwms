<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useApiStore } from '~/stores/api'
import { usePermission } from '~/composables/usePermission'
import { 
  History, 
  RefreshCcw, 
  Search, 
  MapPin, 
  ArrowUpRight, 
  ArrowDownRight, 
  Package, 
  Clock 
} from 'lucide-vue-next'

const api = useApiStore()

definePageMeta({ 
  layout: 'default',
  permission: 'inventory.transactions'
})
const { can } = usePermission()
const { formatNumber, formatCurrency, formatDateTime } = useFormatter()
const isLoading = ref(false)
const transactionData = ref<any[]>([])

// Filter State
const search = ref('')
const type = ref('')
const dateFrom = ref('')
const dateTo = ref('')
const currentPage = ref(1)
const perPage = ref(10)
const totalItems = ref(0)
const totalPages = ref(1)

const columns = [
  { key: 'referenceNumber', label: 'ເລກທີເອກະສານ/ສາງ' },
  { key: 'transactionType', label: 'ປະເພດ' },
  { key: 'material', label: 'ວັດສະດຸ' },
  { key: 'quantity', label: 'ຈຳນວນ' },
  { key: 'costAtTime', label: 'ຕົ້ນທຶນ' },
  { key: 'user', label: 'ຜູ້ກວດສອບ' },
  { key: 'transactionDatetime', label: 'ວັນທີ/ເວລາ' },
]

const transactionTypes = [
  { value: 'IN', label: 'ນຳເຂົ້າ (IN)' },
  { value: 'OUT', label: 'ນຳອອກ (OUT)' },
  { value: 'ADJ', label: 'ປັບປຸງ (ADJ)' },
  { value: 'REVERSAL_IN', label: 'ປີ້ນລາຍການເຂົ້າ' },
  { value: 'REVERSAL_OUT', label: 'ປີ້ນລາຍການອອກ' },
]

const fetchTransactions = async () => {
  isLoading.value = true
  try {
    const res = await api.get('/inventory/transactions', {
      search: search.value,
      type: type.value,
      dateFrom: dateFrom.value,
      dateTo: dateTo.value,
      page: currentPage.value,
      perPage: perPage.value
    })
    transactionData.value = res.data?.data || res.data || []
    totalItems.value = res.data?.total || 0
    totalPages.value = res.data?.lastPage || 1
  } catch (err) {
    // Handled by store
  } finally {
    isLoading.value = false
  }
}


// Watchers
let timeout: any = null
watch(search, () => {
  if (timeout) clearTimeout(timeout)
  timeout = setTimeout(() => {
    currentPage.value = 1
    fetchTransactions()
  }, 500)
})

watch([type, dateFrom, dateTo, currentPage, perPage], () => {
  fetchTransactions()
})

onMounted(fetchTransactions)
</script>

<template>
  <div class="space-y-5">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 px-1">
      <div>
        <h1 class="text-lg font-black text-primary tracking-tight flex items-center gap-2">
          <History class="w-5 h-5" />
          ປະຫວັດທຸລະກຳ (Stock Transactions)
        </h1>
        <p class="text-gray-600 text-xs mt-1.5 font-medium italic">Comprehensive inventory movement ledger</p>
      </div>
      <button
        @click="fetchTransactions"
        class="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-gray-200 text-gray-600 text-xs font-black rounded-xl hover:bg-gray-50 transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5 uppercase tracking-widest"
      >
        <RefreshCcw class="w-4 h-4" />
        ໂຫຼດຂໍ້ມູນໃໝ່ (Refresh)
      </button>
    </div>

    <!-- Filters Section -->
    <div class="bg-white rounded-xl p-4 shadow-sm border border-gray-300 font-sans mx-1">
      <div class="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-4 w-full">
        <!-- Search Reference -->
        <div class="lg:col-span-2 relative group flex-grow">
          <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none group-focus-within:text-primary transition-colors" />
          <input 
            v-model="search"
            type="text" 
            placeholder="ຄົ້ນຫາເລກທີເອກະສານ ຫຼື ສາງ..." 
            class="w-full pl-10 pr-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all"
          />
        </div>

        <!-- Type Filter -->
        <div class="w-full">
          <select 
            v-model="type"
            class="w-full px-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 appearance-none focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all cursor-pointer"
          >
            <option value="">ທຸກປະເພດ (All Types)</option>
            <option v-for="t in transactionTypes" :key="t.value" :value="t.value">{{ t.label }}</option>
          </select>
        </div>

        <!-- Date Range -->
        <div class="lg:col-span-2 grid grid-cols-2 gap-3">
          <div class="relative group">
            <input v-model="dateFrom" type="date" class="w-full px-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-xs font-bold text-gray-500 hover:text-gray-900 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all uppercase tracking-widest">
          </div>
          <div class="relative group font-sans">
            <input v-model="dateTo" type="date" class="w-full px-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-xs font-bold text-gray-500 hover:text-gray-900 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all uppercase tracking-widest">
          </div>
        </div>
      </div>
    </div>

    <!-- Data Table Section -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-300 overflow-hidden font-sans mx-1 transition-all hover:shadow-md hover:shadow-gray-100/50">
      <div class="overflow-x-auto">
        <table class="w-full text-xs text-left">
          <thead>
            <tr class="bg-gray-50/80 border-b border-gray-200">
              <th class="px-5 py-4 text-xs font-black text-gray-600 uppercase tracking-widest">ເລກທີເອກະສານ / ສາງ</th>
              <th class="px-5 py-4 text-center text-xs font-black text-gray-600 uppercase tracking-widest">ປະເພດ</th>
              <th class="px-5 py-4 text-xs font-black text-gray-600 uppercase tracking-widest">ວັດສະດຸ</th>
              <th class="px-5 py-4 text-right text-xs font-black text-gray-600 uppercase tracking-widest">ຈຳນວນ</th>
              <th v-if="can('dashboard.valuation')" class="px-5 py-4 text-right text-xs font-black text-gray-600 uppercase tracking-widest">ຕົ້ນທຶນ</th>
              <th class="px-5 py-4 text-xs font-black text-gray-600 uppercase tracking-widest">ຜູ້ກວດສອບ / ວັນທີ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-if="transactionData.length === 0 && !isLoading">
              <td colspan="6" class="p-20 text-center">
                <div class="flex flex-col items-center gap-3 opacity-20">
                  <History class="w-12 h-12 text-gray-400" />
                  <p class="font-black text-[11px] uppercase tracking-widest text-gray-500 italic">ບໍ່ພົບຂໍ້ມູນປະຫວັດທຸລະກຳ</p>
                </div>
              </td>
            </tr>
            <tr 
              v-for="row in transactionData" 
              :key="row.id"
              class="hover:bg-primary/[0.01] transition-colors group"
            >
              <td class="px-5 py-4">
                <div class="flex flex-col">
                  <span class="font-bold text-gray-900 tracking-tight text-xs uppercase">{{ row.referenceNumber }}</span>
                  <div class="flex items-center gap-1 mt-1 text-gray-500">
                    <MapPin class="w-3 h-3" />
                    <span class="text-[11px] font-bold uppercase tracking-widest">{{ row.stock?.warehouse?.name || '---' }}</span>
                  </div>
                </div>
              </td>
              <td class="px-5 py-4">
                <div class="flex justify-center">
                  <div :class="['flex items-center gap-1.5 font-bold text-[11px] tracking-widest px-2 py-0.5 rounded-lg border w-fit uppercase transition-all', 
                    row.transactionType.includes('IN') ? 'text-emerald-600 bg-emerald-50/50 border-emerald-100/50' : 
                    row.transactionType.includes('OUT') ? 'text-red-600 bg-red-50/50 border-red-100/50' : 
                    'text-amber-600 bg-amber-50/50 border-amber-100/50'
                  ]">
                    <ArrowUpRight v-if="row.transactionType.includes('IN')" class="w-3 h-3" />
                    <ArrowDownRight v-else-if="row.transactionType.includes('OUT')" class="w-3 h-3" />
                    <RefreshCcw v-else class="w-3 h-3" />
                    {{ row.transactionType }}
                  </div>
                </div>
              </td>
              <td class="px-5 py-4">
                <div class="flex items-center gap-2">
                  <div class="w-8 h-8 bg-gray-50 rounded-lg flex items-center justify-center text-gray-500 border border-gray-200 group-hover:bg-primary group-hover:text-white transition-all">
                     <Package class="w-4 h-4" />
                  </div>
                  <div class="flex flex-col max-w-[200px]">
                    <span class="font-bold text-gray-900 text-xs tracking-tight truncate">{{ row.material?.nameLa }}</span>
                    <span class="text-[11px] text-gray-500 font-mono font-bold tracking-tighter uppercase mt-0.5">{{ row.material?.barcode || '---' }}</span>
                  </div>
                </div>
              </td>
              <td class="px-5 py-4 text-right">
                <span :class="[
                  'text-sm font-black tabular-nums transition-all', 
                  Number(row.quantity) > 0 ? 'text-emerald-600' : 'text-red-600'
                ]">
                  {{ Number(row.quantity) > 0 ? '+' : '' }}{{ formatNumber(row.quantity) }}
                </span>
              </td>
              <td v-if="can('dashboard.valuation')" class="px-5 py-4 text-right">
                <div class="flex flex-col items-end">
                  <span class="text-sm font-black text-gray-900 tabular-nums">{{ formatCurrency(row.costAtTime || 0) }}</span>
                  <span class="text-[11px] text-gray-500 font-bold uppercase tracking-widest mt-0.5">LAK/UNIT</span>
                </div>
              </td>
              <td class="px-5 py-4">
                <div class="flex flex-col">
                   <span class="font-bold text-gray-900 text-xs">{{ row.user?.username || 'SYSTEM_AUTO' }}</span>
                   <div class="flex items-center gap-1 mt-1 text-gray-500">
                     <Clock class="w-3 h-3" />
                     <span class="text-[11px] uppercase font-medium">{{ formatDateTime(row.transactionDatetime) }}</span>
                   </div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination Section -->
      <div v-if="totalItems > 0" class="border-t border-gray-50 px-5 py-3 bg-gray-50/20">
         <UiPagination 
           v-model:current-page="currentPage" 
           :total-pages="totalPages" 
           :total-items="totalItems" 
           :items-per-page="perPage" 
           @update:currentPage="currentPage = $event; fetchTransactions()"
         />
      </div>
    </div>
  </div>
</template>

<style scoped>
.animate-fade {
  animation: fadeIn 0.4s ease-out;
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
