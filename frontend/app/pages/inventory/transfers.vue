<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue'
import { useApiStore } from '~/stores/api'
import { useDebounce } from '~/composables/useDebounce'
import { useAlertStore } from '~/stores/alert'
import { useToastStore } from '~/stores/toast'
import { 
  Search, 
  Plus, 
  Eye, 
  Trash2, 
  ArrowRightLeft, 
  ArrowRight,
  Calendar,
  FileText,
  Warehouse,
  CheckCircle2,
  Clock,
  AlertCircle,
  MoreVertical,
  XCircle
} from 'lucide-vue-next'
import StockTransferModal from '~/components/Inventory/StockTransferModal.vue'
import { usePermission } from '~/composables/usePermission'

definePageMeta({ 
  layout: 'default',
  permission: 'inventory.view'
})

const api = useApiStore()
const alert = useAlertStore()
const toast = useToastStore()
const { can } = usePermission()

interface Transfer {
  id: number
  transferNumber: string
  transferDate: string
  status: 'draft' | 'pending' | 'completed' | 'cancelled'
  notes: string
  fromWarehouse: { name: string }
  toWarehouse: { name: string }
  user: { username: string }
  createdAt: string
}

// ========== State ==========
const transfers = ref<Transfer[]>([])
const loading = ref(false)

// Pagination
const currentPage = ref(1)
const perPage = ref(10)
const totalItems = ref(0)
const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / perPage.value)))

// Search
const search = ref('')
const debouncedSearch = useDebounce(search, 500)

// Modal State
const showModal = ref(false)
const selectedId = ref<number | null>(null)
const isReadonly = ref(false)

// ========== Fetch Data ==========
const fetchTransfers = async (): Promise<void> => {
  loading.value = true
  try {
    const res = await api.get<{ data: Transfer[], total: number }>('/inventory/transfers', {
      page: currentPage.value,
      perPage: perPage.value,
      search: debouncedSearch.value
    })
    
    if (res) {
      transfers.value = res.data || []
      totalItems.value = res.total || 0
    }
  } catch (err) {
    console.error('Fetch transfers error:', err)
  } finally {
    loading.value = false
  }
}

// ========== Watchers ==========
watch(debouncedSearch, () => {
  currentPage.value = 1
  fetchTransfers()
})

watch([currentPage, perPage], () => {
  fetchTransfers()
})

// ========== Operations ==========
const openAdd = () => {
  selectedId.value = null
  isReadonly.value = false
  showModal.value = true
}

const openShow = (id: number) => {
  selectedId.value = id
  isReadonly.value = true
  showModal.value = true
}

const confirmCancel = (id: number) => {
  alert.show({
    title: 'ຢືນຢັນການຍົກເລີກ',
    message: 'ທ່ານແນ່ໃຈແທ້ບໍວ່າຕ້ອງການຍົກເລີກໃບໂອນຍ້າຍນີ້? ລະບົບຈະທຳການຄືນສະຕ໋ອກສູ່ສາງຕົ້ນທາງ.',
    type: 'warning',
    confirmText: 'ຢືນຢັນຍົກເລີກ',
    onConfirm: async () => {
      try {
        await api.remove('/inventory/transfers', id)
        fetchTransfers()
        toast.success('ຍົກເລີກໃບໂອນຍ້າຍສຳເລັດ')
      } catch (err: any) {
        toast.error('ບໍ່ສາມາດຍົກເລີກໄດ້')
      }
    }
  })
}

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'completed': return { label: 'ໂອນສຳເລັດ', class: 'bg-emerald-50 text-emerald-600 border-emerald-100', icon: CheckCircle2 }
    case 'pending': return { label: 'ກຳລັງດຳເນີນການ', class: 'bg-amber-50 text-amber-600 border-amber-100', icon: Clock }
    case 'cancelled': return { label: 'ຍົກເລີກແລ້ວ', class: 'bg-rose-50 text-rose-500 border-rose-100', icon: XCircle }
    default: return { label: status, class: 'bg-slate-50 text-slate-500 border-slate-100', icon: AlertCircle }
  }
}

onMounted(fetchTransfers)
</script>

<template>
  <div class="space-y-6 font-lao">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div>
        <h1 class="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
          <div class="p-1.5 bg-primary rounded-xl text-white shadow-lg shadow-primary/20">
            <ArrowRightLeft class="w-5 h-5" />
          </div>
          ລາຍການໂອນຍ້າຍສາງ (Stock Transfers)
        </h1>
        <p class="text-slate-500 text-xs mt-1.5 font-medium italic opacity-80 uppercase tracking-widest leading-none">ບໍລິຫານຈັດການການເຄື່ອນຍ້າຍວັດສະດຸລະຫວ່າງສາງ</p>
      </div>
      <div class="flex items-center gap-3">
        <button
          v-if="can('inventory.view')"
          @click="openAdd"
          class="inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-white text-xs font-black rounded-xl hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 hover:shadow-xl hover:-translate-y-0.5 uppercase tracking-widest"
        >
          <Plus class="w-4 h-4" />
          ສ້າງໃບໂອນຍ້າຍ
        </button>
      </div>
    </div>

    <!-- Search & Filters -->
    <div class="bg-white rounded-xl p-4 shadow-sm border border-gray-300 mx-1 flex flex-col md:flex-row gap-4">
       <div class="relative flex-grow group">
          <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400 group-focus-within:text-primary transition-colors" />
          <input 
            v-model="search"
            type="text" 
            placeholder="ຄົ້ນຫາເລກທີໃບໂອນ..."
            class="w-full pl-12 pr-4 py-3 bg-slate-50/50 border border-slate-100 rounded-xl text-xs font-bold focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all"
          />
       </div>
    </div>

    <!-- Data Table -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-300 overflow-hidden mx-1">
       <div class="overflow-x-auto">
          <table class="w-full text-left">
             <thead>
                <tr class="bg-slate-50/50 border-b border-gray-100">
                   <th class="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">ເລກທີໃບໂອນ</th>
                   <th class="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">ວັນທີໂອນ</th>
                   <th class="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">ເສັ້ນທາງການໂອນ</th>
                   <th class="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">ສະຖານະ</th>
                   <th class="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest hidden lg:table-cell">ໝາຍເຫດ</th>
                   <th class="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">ຈັດການ</th>
                </tr>
             </thead>
             <tbody class="divide-y divide-gray-50">
                <template v-if="loading && transfers.length === 0">
                   <tr v-for="i in 5" :key="i" class="animate-pulse">
                      <td colspan="6" class="px-6 py-5"><div class="h-4 bg-slate-100 rounded-full w-full"></div></td>
                   </tr>
                </template>
                <template v-else-if="transfers.length === 0">
                   <tr>
                      <td colspan="6" class="px-6 py-20 text-center">
                         <div class="flex flex-col items-center gap-3 opacity-20">
                            <ArrowRightLeft class="w-16 h-16" />
                            <p class="text-xs font-black uppercase tracking-widest">ບໍ່ພົບຂໍ້ມູນການໂອນຍ້າຍ</p>
                         </div>
                      </td>
                   </tr>
                </template>
                <tr v-for="trf in transfers" :key="trf.id" class="hover:bg-primary/[0.01] transition-all group">
                   <td class="px-6 py-4">
                      <div class="flex items-center gap-3">
                         <div class="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                            <FileText class="w-4 h-4" />
                         </div>
                         <span class="text-xs font-black text-slate-900 font-mono">{{ trf.transferNumber }}</span>
                      </div>
                   </td>
                   <td class="px-6 py-4">
                      <div class="flex items-center gap-2 text-slate-500">
                         <Calendar class="w-3.5 h-3.5 opacity-50" />
                         <span class="text-[11px] font-bold">{{ trf.transferDate ? trf.transferDate.split('T')[0] : '---' }}</span>
                      </div>
                   </td>
                   <td class="px-6 py-4">
                      <div class="flex items-center gap-3">
                         <div class="flex flex-col items-end">
                            <span class="text-[10px] font-black text-rose-500 uppercase tracking-tighter">{{ trf.fromWarehouse?.name }}</span>
                         </div>
                         <ArrowRight class="w-3 h-3 text-slate-300" />
                         <div class="flex flex-col items-start">
                            <span class="text-[10px] font-black text-emerald-500 uppercase tracking-tighter">{{ trf.toWarehouse?.name }}</span>
                         </div>
                      </div>
                   </td>
                   <td class="px-6 py-4">
                      <div :class="['inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-widest', getStatusBadge(trf.status).class]">
                         <component :is="getStatusBadge(trf.status).icon" class="w-3 h-3" />
                         {{ getStatusBadge(trf.status).label }}
                      </div>
                   </td>
                   <td class="px-6 py-4 hidden lg:table-cell">
                      <span class="text-[10px] text-slate-400 italic max-w-[200px] truncate block">{{ trf.notes || '---' }}</span>
                   </td>
                   <td class="px-6 py-4">
                      <div class="flex items-center justify-center gap-2">
                         <button 
                           @click="openShow(trf.id)"
                           class="p-2 text-slate-400 hover:text-primary hover:bg-primary/5 rounded-xl transition-all"
                         >
                            <Eye class="w-4 h-4" />
                         </button>
                         <button 
                           v-if="trf.status !== 'cancelled' && can('inventory.view')"
                           @click="confirmCancel(trf.id)"
                           class="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                         >
                            <Trash2 class="w-4 h-4" />
                         </button>
                      </div>
                   </td>
                </tr>
             </tbody>
          </table>
       </div>

       <!-- Pagination -->
       <div v-if="totalItems > 0" class="px-6 py-3 bg-slate-50/50 border-t border-gray-100">
          <UiPagination 
            :current-page="currentPage"
            :total-pages="totalPages"
            :total-items="totalItems"
            :items-per-page="perPage"
            @update:current-page="currentPage = $event"
          />
       </div>
    </div>

    <!-- Stock Transfer Modal -->
    <StockTransferModal 
      :show="showModal"
      :id="selectedId"
      :readonly="isReadonly"
      @close="showModal = false"
      @saved="fetchTransfers"
    />
  </div>
</template>
