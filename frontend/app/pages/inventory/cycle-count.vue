<script setup lang="ts">
import { 
  Scan, 
  Plus, 
  Search, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  AlertTriangle,
  FileText,
  Eye,
  Check,
  RefreshCcw,
  Warehouse,
  Filter,
  Trash2,
  XCircle,
  Loader2,
  ChevronUp,
  ChevronDown
} from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { useToastStore } from '~/stores/toast'
import { useAlertStore } from '~/stores/alert'
import CycleCountModal from '~/components/Inventory/CycleCountModal.vue'
import { usePermission } from '~/composables/usePermission'

definePageMeta({ 
  layout: 'default',
  permission: 'cycle_counts.view'
})

const api = useApiStore()
const toast = useToastStore()
const alert = useAlertStore()
const { can } = usePermission()
const { formatDate } = useFormatter()

const loading = ref(false)
const counts = ref<any[]>([])
const warehouses = ref<any[]>([])

// Filter State
const search = ref('')
const warehouseId = ref('')
const status = ref('')
const currentPage = ref(1)
const perPage = ref(10)
const totalItems = ref(0)
const totalPages = ref(1)

// Sorting
const sortBy = ref('id')
const sortDirection = ref('desc')

// Modal State
const showModal = ref(false)

const fetchData = async () => {
  loading.value = true
  try {
    const [ccRes, warRes] = await Promise.all([
      api.get('/inventory/cycle-counts', {
        warehouseId: warehouseId.value,
        status: status.value,
        search: search.value,
        page: currentPage.value,
        perPage: perPage.value,
        sortBy: sortBy.value,
        sortDirection: sortDirection.value
      }),
      api.get('/warehouses', { limit: 100 })
    ])
    counts.value = ccRes.data?.data || ccRes.data || []
    totalItems.value = ccRes.data?.total || 0
    totalPages.value = ccRes.data?.lastPage || 1
    warehouses.value = warRes.data || warRes
  } catch (err) {
    // Handled by store
  } finally {
    loading.value = false
  }
}

const toggleSort = (column: string) => {
  if (sortBy.value === column) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortBy.value = column
    sortDirection.value = 'asc'
  }
  fetchData()
}

const finalizeCount = (id: number) => {
  alert.show({
    title: 'ຢືນຢັນການປິດການກວດນັບ',
    message: 'ຢືນຢັນການປິດການກວດນັບ? ລະບົບຈະທຳການປັບປຸງຍອດສິນຄ້າໃນສາງຕາມຜົນການກວດນັບຕົວຈິງ.',
    type: 'warning',
    confirmText: 'ຢືນຢັນການປິດ',
    onConfirm: async () => {
      try {
        await api.update('/inventory/cycle-counts', `${id}/finalize`, {})
        toast.success('ປິດການກວດນັບ ແລະ ປັບປຸງສາງສຳເລັດ')
        fetchData()
      } catch (err: any) {}
    }
  })
}

const getStatusClass = (st: string) => {
  switch(st) {
    case 'completed': return 'bg-emerald-50 text-emerald-600 border-emerald-100/50'
    case 'pending': return 'bg-amber-50 text-amber-600 border-amber-100/50'
    case 'in_progress': return 'bg-blue-50 text-blue-600 border-blue-100/50'
    case 'cancelled': return 'bg-red-50 text-red-600 border-red-100/50'
    default: return 'bg-gray-50 text-gray-500 border-gray-200'
  }
}

const getStatusLabel = (st: string) => {
  switch(st) {
    case 'completed': return 'ສຳເລັດແລ້ວ'
    case 'pending': return 'ລໍຖ້າກວດ'
    case 'in_progress': return 'ກຳລັງກວດ'
    case 'cancelled': return 'ຍົກເລີກແລ້ວ'
    default: return st
  }
}

// Watchers
let timeout: any = null
watch(search, () => {
  if (timeout) clearTimeout(timeout)
  timeout = setTimeout(() => {
    currentPage.value = 1
    fetchData()
  }, 500)
})

watch([warehouseId, status, currentPage, perPage], () => {
  fetchData()
})

onMounted(fetchData)
</script>

<template>
  <div class="space-y-5">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 px-1">
      <div>
        <h1 class="text-lg font-black text-primary tracking-tight flex items-center gap-3">
          <Scan class="w-5 h-5 shadow-sm" />
          ການກວດນັບສິນຄ້າ (Cycle Count)
        </h1>
        <p class="text-gray-600 text-xs mt-1.5 font-medium italic">ສ້າງແຜນ ແລະ ດຳເນີນການກວດນັບສິນຄ້າຕົວຈິງໃນສາງ</p>
      </div>
      <div class="flex items-center gap-4">
        <div class="hidden md:flex items-center gap-2 font-sans font-black uppercase tracking-widest text-[11px] text-gray-400">
           <div class="px-3 py-1 bg-white border border-gray-100 rounded-xl shadow-sm">Plans: {{ totalItems }}</div>
        </div>
        <button 
          v-if="can('cycle_counts.create')"
          @click="openAdd" 
          class="flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-xl font-black text-xs shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all uppercase tracking-widest"
        >
          <Plus class="w-4 h-4 text-white" />
          ສ້າງແຜນກວດນັບໃໝ່
        </button>
      </div>
    </div>

    <!-- Filters & Search Bar -->
    <div class="bg-white rounded-2xl p-4 shadow-sm border border-gray-200 font-sans mx-1">
      <div class="flex flex-col md:flex-row gap-4">
        <!-- Search Area -->
        <div class="relative flex-grow group">
          <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600 pointer-events-none group-focus-within:text-primary transition-colors" />
          <input
            v-model="search"
            type="text"
            placeholder="ຄົ້ນຫາລະຫັດແຜນ ຫຼື ໝາຍເຫດ..."
            class="w-full pl-10 pr-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all uppercase tracking-tighter"
          />
        </div>

        <!-- Warehouse Filter -->
        <div class="w-full md:w-64">
          <select 
            v-model="warehouseId" 
            class="w-full px-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all appearance-none cursor-pointer"
          >
            <option value="">ທຸກສາງ (All Warehouses)</option>
            <option v-for="w in warehouses" :key="w.id" :value="w.id">{{ w.name }}</option>
          </select>
        </div>

        <!-- Status Filter -->
        <div class="w-full md:w-64">
          <select 
            v-model="status" 
            class="w-full px-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all appearance-none cursor-pointer"
          >
            <option value="">ທຸກສະຖານະ (All Status)</option>
            <option value="pending">ລໍຖ້າກວດ (Pending)</option>
            <option value="in_progress">ກຳລັງກວດ (In Progress)</option>
            <option value="completed">ສຳເລັດແລ້ວ (Completed)</option>
            <option value="cancelled">ຍົກເລີກແລ້ວ (Cancelled)</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Data Table -->
    <div class="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden font-sans mx-1 transition-all hover:shadow-md hover:shadow-gray-100/50">
      <div class="overflow-x-auto custom-scrollbar">
        <table class="w-full text-xs text-left">
          <thead>
            <tr class="bg-gray-50/80 border-b border-gray-200">
              <th @click="toggleSort('countCode')" class="px-5 py-4 w-32 text-xs font-black text-gray-600 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors">
                <div class="flex items-center gap-1">
                  ລະຫັດແຜນ
                  <ChevronUp v-if="sortBy === 'countCode' && sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                  <ChevronDown v-if="sortBy === 'countCode' && sortDirection === 'desc'" class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="px-5 py-4 text-xs font-black text-gray-600 uppercase tracking-widest">ສາງທີ່ກວດ / ຂອບເຂດ</th>
              <th @click="toggleSort('countDate')" class="px-5 py-4 text-center text-xs font-black text-gray-600 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors">
                <div class="flex items-center justify-center gap-1">
                  ວັນທີກວດນັບ
                  <ChevronUp v-if="sortBy === 'countDate' && sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                  <ChevronDown v-if="sortBy === 'countDate' && sortDirection === 'desc'" class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="px-5 py-4 text-center text-xs font-black text-gray-600 uppercase tracking-widest w-24">ສະຖານະ</th>
              <th class="px-5 py-4 text-center text-xs font-black text-gray-600 uppercase tracking-widest w-24 shadow-inner">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <template v-if="loading && counts.length === 0">
              <UiSkeleton type="table-row" :count="perPage" />
            </template>
            <tr v-else-if="counts.length === 0 && !loading">
              <td colspan="5" class="p-20 text-center">
                <div class="flex flex-col items-center gap-3 opacity-20">
                   <Scan class="w-12 h-12 text-gray-400" />
                   <p class="font-black text-[11px] uppercase tracking-widest text-gray-500 italic">ບໍ່ພົບຂໍ້ມູນແຜນກວດນັບທີຕ້ອງການຄົ້ນຫາ</p>
                </div>
              </td>
            </tr>
            <tr v-for="count in counts" :key="count.id" class="group hover:bg-primary/[0.01] transition-colors border-l-4 border-l-transparent hover:border-l-primary">
              <td class="px-5 py-4">
                <NuxtLink :to="`/inventory/cycle-count/${count.id}`" class="font-black text-primary tracking-tight text-xs uppercase hover:underline cursor-pointer transition-all leading-none">
                  #{{ count.countCode }}
                </NuxtLink>
              </td>
              <td class="px-5 py-4">
                <div class="flex flex-col gap-1.5">
                  <div class="flex items-center gap-1.5 text-gray-800">
                    <Warehouse class="w-3.5 h-3.5 text-gray-300" />
                    <span class="font-black text-[11px] uppercase tracking-tight leading-none">{{ count.warehouse?.name }}</span>
                  </div>
                  <div class="flex items-center gap-1">
                    <span class="text-[11px] font-black uppercase tracking-widest bg-gray-50 text-gray-400 px-2 py-0.5 rounded-lg border border-gray-100 leading-none">SCOPE: {{ count.scope || 'ALL_STOCK' }}</span>
                  </div>
                </div>
              </td>
              <td class="px-5 py-4 text-center">
                <div class="flex items-center justify-center gap-2 text-gray-400 font-bold">
                  <Calendar class="w-3.5 h-3.5 opacity-40 shrink-0" />
                  <span class="text-[11px] uppercase tracking-widest leading-none">{{ formatDate(count.countDate) }}</span>
                </div>
              </td>
              <td class="px-5 py-4 text-center">
                <span :class="[getStatusClass(count.status), 'px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-widest border transition-all shadow-sm leading-none']">
                  {{ getStatusLabel(count.status) }}
                </span>
              </td>
              <td class="px-5 py-4 text-center">
                <div class="flex items-center justify-center gap-1">
                  <NuxtLink 
                    :to="`/inventory/cycle-count/${count.id}`"
                    class="p-2 bg-gray-50 text-gray-400 hover:text-primary hover:bg-primary/10 rounded-xl transition-all inline-flex shadow-sm transform active:scale-95" title="ເບິ່ງລາຍການນັບ"
                  >
                    <Eye class="w-4 h-4" />
                  </NuxtLink>
                  <button 
                    v-if="count.status !== 'completed' && count.status !== 'cancelled' && can('cycle_counts.finalize')"
                    @click="finalizeCount(count.id)"
                    class="p-2 bg-gray-50 text-gray-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-xl transition-all shadow-sm transform active:scale-95" title="ປິດການກວດ"
                  >
                    <CheckCircle2 class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="totalItems > 0" class="border-t border-gray-50 px-5 py-3 bg-gray-50/20">
        <UiPagination 
          :current-page="currentPage" 
          :total-pages="totalPages" 
          :total-items="totalItems" 
          :items-per-page="perPage" 
          @update:currentPage="currentPage = $event"
          @update:items-per-page="(v: number) => { perPage = v; currentPage = 1; fetchData() }"
        />
      </div>
    </div>

    <!-- Cycle Count Modal -->
    <CycleCountModal 
      :show="showModal" 
      @close="showModal = false" 
      @saved="fetchData" 
    />
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 3px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 10px;
}
</style>
