<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useApiStore } from '../../../stores/api'
import { useToastStore } from '../../../stores/toast'
import { useAlertStore } from '../../../stores/alert'
import PurchaseOrderModal from '~/components/Procurement/PurchaseOrderModal.vue'
import { 
  Plus, 
  Search, 
  Filter, 
  FileText, 
  Clock, 
  CheckCircle2, 
  XCircle,
  ArrowUpDown,
  Calendar,
  Truck,
  Eye,
  ChevronUp,
  ChevronDown,
  Edit,
  Trash,
  ShoppingBag,
  Building,
  UserCircle,
  Printer,
  Download,
  Loader2
} from 'lucide-vue-next'
import PurchaseOrderPrintLayout from '~/components/Procurement/PurchaseOrderPrintLayout.vue'
import { usePermission } from '~/composables/usePermission'
const { formatNumber, formatCurrency, formatDate } = useFormatter()

definePageMeta({
  layout: 'default',
  permission: 'purchase_orders.view'
})

const api = useApiStore()
const toast = useToastStore()
const alert = useAlertStore()
const router = useRouter()
const { can } = usePermission()

// ========== State ==========
const items = ref<any[]>([])
const loading = ref(false)
const search = ref('')
const statusFilter = ref('')
const currentPage = ref(1)
const perPage = ref(10)
const totalItems = ref(0)
const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / perPage.value)))

// Sorting
const sortBy = ref('id')
const sortDirection = ref<'asc' | 'desc'>('desc')

// Modal state
const showModal = ref(false)
const selectedId = ref<number | null>(null)
const isReadOnly = ref(false)

// Status Options
const statusOptions = [
  { label: 'ທັງໝົດ', value: '' },
  { label: 'ລໍຖ້າການອະນຸມັດ', value: 'pending' },
  { label: 'ອະນຸມັດແລ້ວ', value: 'approved' },
  { label: 'ຮັບເຄື່ອງແລ້ວບາງສ່ວນ', value: 'partial' },
  { label: 'ສຳເລັດແລ້ວ', value: 'completed' },
  { label: 'ຍົກເລີກແລ້ວ', value: 'cancelled' }
]

const getStatusColor = (status: string) => {
  switch (status) {
    case 'pending': return 'bg-amber-50 text-amber-500 border-amber-100'
    case 'approved': return 'bg-blue-50 text-blue-500 border-blue-100'
    case 'partial': return 'bg-indigo-50 text-indigo-500 border-indigo-100'
    case 'completed': return 'bg-emerald-50 text-emerald-500 border-emerald-100'
    case 'cancelled': return 'bg-rose-50 text-rose-500 border-rose-100'
    default: return 'bg-gray-50 text-gray-400 border-gray-100'
  }
}

const getStatusText = (status: string) => {
  const option = statusOptions.find(o => o.value === status)
  return option ? option.label : status
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'pending': return Clock
    case 'approved': return CheckCircle2
    case 'partial': return Truck
    case 'completed': return CheckCircle2
    case 'cancelled': return XCircle
    default: return FileText
  }
}

// ========== Fetch Data ==========
const fetchData = async () => {
  loading.value = true
  try {
    const response = await api.get('/procurement/purchase-orders', {
      page: currentPage.value,
      perPage: perPage.value,
      search: search.value,
      status: statusFilter.value,
      sort_by: sortBy.value,
      sort_direction: sortDirection.value
    })
    items.value = response.data
    totalItems.value = response.meta?.total || 0
  } catch (err: any) {
    // Handled by store
  } finally {
    loading.value = false
  }
}

// Sorting logic
const toggleSort = (column: string) => {
  if (sortBy.value === column) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortBy.value = column
    sortDirection.value = 'asc'
  }
  fetchData()
}

watch([search, statusFilter, perPage], () => {
  currentPage.value = 1
  fetchData()
})

watch(currentPage, () => {
  fetchData()
})

const route = useRoute()

onMounted(() => {
  if (route.query.search) {
    search.value = String(route.query.search)
  }
  fetchData()
})

// ========== Formatting ==========

// formatDate is now provided by useFormatter

// ========== Actions ==========
const openAdd = () => {
  selectedId.value = null
  isReadOnly.value = false
  showModal.value = true
}

const openEdit = (id: number) => {
  selectedId.value = id
  isReadOnly.value = false
  showModal.value = true
}

const openView = (id: number) => {
  selectedId.value = id
  isReadOnly.value = true
  showModal.value = true
}

const deleteItem = (id: number) => {
  alert.show({
    title: 'ຢືນຢັນການລຶບ',
    message: 'ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບໃບສັ່ງຊື້ທັງໝົດນີ້? ຂໍ້ມູນນີ້ຈະບໍ່ສາມາດກູ້ຄືນໄດ້.',
    type: 'warning',
    confirmText: 'ຢືນຢັນລຶບ',
    onConfirm: async () => {
      try {
        await api.remove('/procurement/purchase-orders', id)
        toast.success('ລຶບໃບສັ່ງຊື້ສຳເລັດ')
        fetchData()
      } catch (err) {}
    },
    onCancel: () => {}
  })
}

const approveOrder = (id: number) => {
  alert.show({
    title: 'ຢືນຢັນການອະນຸມັດ',
    message: 'ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການອະນຸມັດໃບສັ່ງຊື້ນີ້? ເມື່ອອະນຸມັດແລ້ວຈະມີການປັບປຸງສະຖານະ ແລະ ບັນຊີ.',
    type: 'success',
    confirmText: 'ຢືນຢັນອະນຸມັດ',
    onConfirm: async () => {
      try {
        await api.update('/procurement/purchase-orders', `${id}/approve`, {})
        toast.success('ອະນຸມັດໃບສັ່ງຊື້ສຳເລັດ')
        fetchData()
      } catch (err) {}
    },
    onCancel: () => {}
  })
}

const cancelOrder = (id: number) => {
  alert.show({
    title: 'ຢືນຢັນການຍົກເລີກ',
    message: 'ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການຍົກເລີກໃບສັ່ງຊື້ນີ້? ໃບສັ່ງຊື້ທີ່ຍົກເລີກແລ້ວຈະບໍ່ສາມາດດຳເນີນການຕໍ່ໄດ້.',
    type: 'error',
    confirmText: 'ຢືນຢັນຍົກເລີກ',
    onConfirm: async () => {
      try {
        await api.update('/procurement/purchase-orders', `${id}/cancel`, {})
        toast.success('ຍົກເລີກໃບສັ່ງຊື້ສຳເລັດ')
        fetchData()
      } catch (err) {}
    },
    onCancel: () => {}
  })
}

const printOrder = (id: number) => {
  window.open(`/procurement/purchase-orders/print/${id}`, '_blank')
}

const downloadingId = ref<number | null>(null)
const poToDownload = ref<any>(null)
const downloadRef = ref<any>(null)

const downloadPDF = async (id: number) => {
  downloadingId.value = id
  try {
    // 1. Fetch full data
    const res = await api.get(`/procurement/purchase-orders/${id}`)
    poToDownload.value = res.data
    
    // 2. Wait for DOM update
    await nextTick()
    
    // 3. Generate PDF
    const html2pdf = (await import('html2pdf.js')).default
    const element = downloadRef.value?.$el || downloadRef.value
    
    if (!element) throw new Error('Element not found')

    const opt = {
      margin: 0,
      filename: `PO-${id}-${new Date().getTime()}.pdf`,
      image: { type: 'jpeg', quality: 0.98 } as const,
      html2canvas: { scale: 2, useCORS: true, logging: false },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } as const
    }

    await html2pdf().set(opt).from(element).save()
    toast.success('ດາວໂຫຼດ PDF ສຳເລັດ')
  } catch (err) {
    console.error('Download Error:', err)
    toast.error('ບໍ່ສາມາດດາວໂຫຼດ PDF ໄດ້')
  } finally {
    downloadingId.value = null
    poToDownload.value = null
  }
}

const isRejectModalOpen = ref(false)
const rejectOrderId = ref<number | null>(null)
const rejectReason = ref('')

const openRejectModal = (id: number) => {
  rejectOrderId.value = id
  rejectReason.value = ''
  isRejectModalOpen.value = true
}

const handleReject = async () => {
  if (!rejectOrderId.value) return
  try {
    await api.update('/procurement/purchase-orders', `${rejectOrderId.value}/reject`, { reason: rejectReason.value })
    toast.success('ປະຕິເສດໃບສັ່ງຊື້ສຳເລັດ')
    isRejectModalOpen.value = false
    fetchData()
  } catch (err: any) {
    // Handled by store
  }
}

async function handleAfterAction() {
  fetchData()
}
</script>

<template>
  <div class="space-y-6 font-lao">
    <!-- Page Header (Raw HTML style like Jobs) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-primary/5 rounded-xl border border-primary/10 shadow-sm transition-transform">
          <FileSpreadsheet class="w-5 h-5 text-primary shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-primary tracking-tight leading-tight uppercase">ໃບສັ່ງຊື້ວັດສະດຸ (Purchase Orders)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ຈັດການ ແລະ ຕິດຕາມຂະບວນການສັ່ງຊື້ວັດສະດຸທັງໝົດໃນລະບົບ</p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <button
          v-if="can('purchase-orders.create')"
          @click="openAdd"
          class="flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-xl font-black text-xs shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all uppercase tracking-widest"
        >
          <Plus class="w-4 h-4" />
          ສ້າງໃບສັ່ງຊື້ໃໝ່
        </button>
      </div>
    </div>

    <!-- Filters & Search Bar -->
    <div class="card p-4 mx-1">
      <div class="flex flex-col md:flex-row gap-4">
        <!-- Search -->
        <div class="relative flex-grow group">
          <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 pointer-events-none group-focus-within:text-primary transition-colors" />
          <input
            v-model="search"
            type="text"
            placeholder="ຄົ້ນຫາເລກທີ PO, ຜູ້ສະໜອງ..."
            class="w-full pl-10 pr-4 py-2.5 bg-gray-50/50 border border-gray-100 rounded-xl text-xs font-bold text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all"
          />
        </div>

        <!-- Status Filter -->
        <div class="w-full md:w-64 relative group">
          <Filter class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 pointer-events-none group-focus-within:text-primary transition-colors" />
          <select
            v-model="statusFilter"
            class="w-full pl-10 pr-10 py-2.5 bg-gray-50/50 border border-gray-100 rounded-xl text-xs font-bold text-gray-700 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all appearance-none cursor-pointer"
          >
            <option v-for="opt in statusOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
          </select>
          <ChevronDown class="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 pointer-events-none" />
        </div>
      </div>
    </div>

    <!-- Data Table -->
    <div class="table-container transition-all hover:shadow-md hover:shadow-gray-100/50">
      <div class="overflow-x-auto">
        <table class="table-modern">
          <thead>
            <tr class="italic">
              <th @click="toggleSort('poNumber')" class="cursor-pointer hover:text-primary transition-colors">
                <div class="flex items-center gap-1">
                  ເລກທີ PO / ວັນທີ
                  <ArrowUpDown v-if="sortBy !== 'poNumber'" class="w-3 h-3 opacity-30" />
                  <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                  <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th>ຜູ້ສະໜອງ</th>
              <th>ສາງປາຍທາງ</th>
              <th v-if="can('dashboard.valuation')" class="text-right cursor-pointer hover:text-primary transition-colors" @click="toggleSort('totalAmount')">
                <div class="flex items-center justify-end gap-1">
                  ມູນຄ່າລວມ
                  <ArrowUpDown v-if="sortBy !== 'totalAmount'" class="w-3 h-3 opacity-30" />
                  <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                  <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="text-center">ສະຖານະ</th>
              <th class="text-center w-24">ຈັດການ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-50">
            <template v-if="loading && items.length === 0">
               <tr v-for="n in 5" :key="n" class="animate-pulse">
                <td colspan="6" class="p-5 h-16 bg-gray-50/30"></td>
              </tr>
            </template>
            <tr v-else-if="items.length === 0">
              <td colspan="6" class="p-10 text-center">
                <div class="flex flex-col items-center gap-3">
                  <FileText class="w-12 h-12 text-gray-200" />
                  <p class="text-xs text-gray-400 font-bold uppercase tracking-widest">ບໍ່ພົບຂໍ້ມູນໃບສັ່ງຊື້</p>
                </div>
              </td>
            </tr>
            <tr v-for="item in items" :key="item.id" class="hover:bg-gray-50/50 transition-colors group cursor-pointer" @click="openView(item.id)">
              <td class="px-5 py-4">
                 <div class="flex flex-col">
                  <span class="font-black text-primary text-xs tracking-tight group-hover:underline cursor-pointer">{{ item.poNumber }}</span>
                  <div class="flex items-center gap-1.5 mt-1 text-[11px] text-gray-400 font-bold uppercase tracking-wider">
                    <Calendar class="w-3 h-3" />
                    {{ formatDate(item.orderDate) }}
                  </div>
                </div>
              </td>
              <td class="px-5 py-4">
                <div class="flex items-center gap-3">
                  <div class="w-8 h-8 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all">
                    <UserCircle class="w-4 h-4" />
                  </div>
                  <div class="flex flex-col">
                    <span class="font-bold text-gray-700 text-xs">{{ item.supplier?.name }}</span>
                    <span class="text-[11px] text-gray-400 font-medium">{{ item.supplier?.phone || 'ບໍ່ມີເບີໂທ' }}</span>
                  </div>
                </div>
              </td>
              <td class="px-5 py-4">
                <div class="inline-flex items-center gap-2 px-2 py-1 bg-gray-50 rounded-lg border border-gray-100">
                  <Building class="w-3 h-3 text-gray-400" />
                  <span class="text-[11px] font-bold text-gray-600 uppercase">{{ item.warehouse?.name }}</span>
                </div>
              </td>
              <td v-if="can('dashboard.valuation')" class="px-5 py-4 text-right">
                 <div class="flex flex-col items-end">
                    <span class="font-black text-gray-800 text-sm leading-none tabular-nums">{{ formatNumber(item.totalAmount || 0) }}</span>
                 </div>
              </td>
              <td class="px-5 py-4 text-center">
                 <div class="flex justify-center">
                  <span 
                    :class="[
                      'px-2 py-1 rounded-lg border text-[11px] font-black uppercase tracking-widest flex items-center gap-1.5 transition-all bg-white',
                      getStatusColor(item.status)
                    ]"
                  >
                    <component :is="getStatusIcon(item.status)" class="w-3 h-3" />
                    {{ getStatusText(item.status) }}
                  </span>
                </div>
              </td>
              <td class="px-5 py-4 text-center border-l border-gray-50/50" @click.stop>
                <div class="flex items-center justify-center gap-1">
                   <button @click="openView(item.id)" class="p-2 bg-white text-gray-400 hover:text-primary hover:bg-primary/10 rounded-xl transition-all border border-gray-100" title="ເບິ່ງ"><Eye class="w-4 h-4" /></button>
                   <button @click="downloadPDF(item.id)" :disabled="downloadingId === item.id" class="p-2 bg-white text-gray-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-xl transition-all disabled:opacity-50 border border-gray-100" title="ດາວໂຫຼດ PDF">
                     <Loader2 v-if="downloadingId === item.id" class="w-4 h-4 animate-spin" />
                     <Download v-else class="w-4 h-4" />
                   </button>
                   <button @click="printOrder(item.id)" class="p-2 bg-white text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-xl transition-all border border-gray-100" title="ພິມ"><Printer class="w-4 h-4" /></button>
                   
                    <template v-if="item.status === 'pending' && can('procurement.approve')">
                      <button @click="approveOrder(item.id)" class="p-2 bg-emerald-50 text-emerald-500 hover:bg-emerald-500 hover:text-white rounded-xl transition-all border border-emerald-100" title="ອະນຸມັດ"><CheckCircle2 class="w-4 h-4" /></button>
                      <button @click="openRejectModal(item.id)" class="p-2 bg-rose-50 text-rose-500 hover:bg-rose-500 hover:text-white rounded-xl transition-all border border-rose-100" title="ປະຕິເສດ"><XCircle class="w-4 h-4" /></button>
                    </template>

                    <template v-if="item.status === 'approved' && can('procurement.edit')">
                      <button @click="cancelOrder(item.id)" class="p-2 bg-gray-50 text-gray-400 hover:text-stone-600 rounded-xl transition-all border border-gray-100" title="ຍົກເລີກ"><XCircle class="w-4 h-4" /></button>
                    </template>

                    <button v-if="(item.status === 'pending' || item.status === 'cancelled' || item.status === 'rejected') && can('procurement.edit')" @click="openEdit(item.id)" class="p-2 bg-white text-gray-400 hover:text-amber-500 hover:bg-amber-50 rounded-xl transition-all border border-gray-100" title="ແກ້ໄຂ"><Edit class="w-4 h-4" /></button>
                    <button v-if="(item.status === 'pending' || item.status === 'cancelled' || item.status === 'rejected') && can('procurement.delete')" @click="deleteItem(item.id)" class="p-2 bg-white text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all border border-gray-100" title="ລຶບ"><Trash class="w-4 h-4" /></button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="totalItems > 0" class="border-t border-gray-50 px-5 py-3 bg-gray-50/20">
        <UiPagination
          v-model:current-page="currentPage"
          :total-pages="totalPages"
          :total-items="totalItems"
          :items-per-page="perPage"
          @update:current-page="currentPage = $event"
          @update:items-per-page="(v: number) => { perPage = v; currentPage = 1; }"
        />
      </div>
    </div>

    <!-- PO Modal -->
    <PurchaseOrderModal 
      v-if="showModal"
      :show="showModal" 
      :id="selectedId" 
      :readonly="isReadOnly"
      @close="showModal = false" 
      @saved="fetchData" 
    />

    <!-- Rejection Modal -->
    <UiBaseModal :show="isRejectModalOpen" title="ປະຕິເສດໃບສັ່ງຊື້" size="md" @close="isRejectModalOpen = false">
      <div class="space-y-4">
        <div class="p-4 bg-rose-50 rounded-xl text-rose-600 flex items-start gap-3 border border-rose-100 font-lao">
          <XCircle class="w-5 h-5 shrink-0" />
          <div class="text-xs font-bold leading-relaxed">
            ທ່ານກຳລັງຈະປະຕິເສດໃບສັ່ງຊື້ນີ້. ໃບສັ່ງຊື້ທີ່ຖືກປະຕິເສດຈະສາມາດນຳກັບມາແກ້ໄຂໄດ້ໃໝ່.
          </div>
        </div>
        <div class="space-y-2 font-lao">
          <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">ເຫດຜົນການປະຕິເສດ</label>
          <textarea 
            v-model="rejectReason"
            placeholder="ລະບຸເຫດຜົນທີ່ນີ້..."
            class="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-4 focus:ring-primary/10 font-bold text-xs h-32 outline-none transition-all"
          ></textarea>
        </div>
        <div class="flex justify-end gap-3 pt-4 border-t border-gray-50 font-lao">
          <button @click="isRejectModalOpen = false" class="px-6 py-2.5 font-black text-gray-400 text-[11px] uppercase tracking-widest">ຍົກເລີກ</button>
          <button @click="handleReject" class="px-8 py-2.5 bg-rose-500 text-white rounded-xl font-black text-[11px] uppercase tracking-widest shadow-lg shadow-rose-500/20 active:scale-95 transition-all">ຢືນຢັນການປະຕິເສດ</button>
        </div>
      </div>
    </UiBaseModal>

    <!-- Hidden Downloader Component -->
    <div v-if="poToDownload" class="fixed -left-[9999px] top-0 w-[21cm] opacity-0 pointer-events-none">
       <PurchaseOrderPrintLayout ref="downloadRef" :po="poToDownload" />
    </div>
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

