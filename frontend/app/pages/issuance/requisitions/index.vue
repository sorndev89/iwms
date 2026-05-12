<script setup lang="ts">
import { ref, watch, onMounted, computed, nextTick } from 'vue'
import { useApiStore } from '../../../stores/api'
import { useToastStore } from '../../../stores/toast'
import { useAlertStore } from '~/stores/alert'
import MaterialRequisitionModal from '~/components/Issuance/MaterialRequisitionModal.vue'
import MaterialRequisitionPrintLayout from '~/components/Issuance/MaterialRequisitionPrintLayout.vue'
import { 
  Plus, 
  Search, 
  ClipboardList, 
  Calendar, 
  User, 
  Eye, 
  Warehouse, 
  FileText, 
  Clock, 
  CheckCircle2, 
  ArrowRight, 
  XCircle, 
  Trash2, 
  Edit3, 
  ChevronDown, 
  AlertTriangle, 
  Printer, 
  Download, 
  CircleUser,
  Loader2,
  Briefcase
} from 'lucide-vue-next'

definePageMeta({
  layout: 'default',
  permission: 'requisitions.view'
})

const api = useApiStore()
const toast = useToastStore()
const alert = useAlertStore()
const { can } = usePermission()
const { formatDate } = useFormatter()

// State
const items = ref<any[]>([])
const loading = ref(false)
const search = ref('')
const currentPage = ref(1)
const perPage = ref(10)
const totalItems = ref(0)
const totalPages = computed(() => Math.ceil(totalItems.value / perPage.value) || 1)
const statusFilter = ref('')

// Modal state
const showModal = ref(false)
const selectedId = ref<number | null>(null)
const isReadOnly = ref(false)

// Fetch Data
const fetchData = async () => {
  loading.value = true
  try {
    const response = await api.get('/issuance/requisitions', {
      params: {
        page: currentPage.value,
        perPage: perPage.value,
        search: search.value,
        status: statusFilter.value
      }
    })
    items.value = response.data?.data || response.data || []
    totalItems.value = response.data?.meta?.total || response.meta?.total || 0
  } catch (error: any) {
    // Handled by store
  } finally {
    loading.value = false
  }
}

watch([search, perPage, statusFilter], () => {
  currentPage.value = 1
  fetchData()
})

const route = useRoute()

onMounted(() => {
  if (route.query.search) {
    search.value = String(route.query.search)
  }
  fetchData()
})

// Actions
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

const approveItem = (id: number) => {
  alert.show({
    title: 'ຢືນຢັນການອະນຸມັດ',
    message: 'ຢືນຢັນການອະນຸມັດໃບສະເໜີເບີກນີ້? ລະບົບຈະປ່ຽນສະຖານະເພື່ອດຳເນີນການເບີກອອກສາງ.',
    type: 'success',
    confirmText: 'ຢືນຢັນອະນຸມັດ',
    onConfirm: async () => {
      try {
        await api.update('/issuance/requisitions', `${id}/approve`, {})
        toast.success('ອະນຸມັດສຳເລັດ')
        fetchData()
      } catch (err: any) {}
    }
  })
}

const isRejectModalOpen = ref(false)
const rejectId = ref<number | null>(null)
const rejectReason = ref('')

const openRejectModal = (id: number) => {
  rejectId.value = id
  rejectReason.value = ''
  isRejectModalOpen.value = true
}

const handleReject = async () => {
  if (!rejectId.value || !rejectReason.value) return
  try {
    await api.update('/issuance/requisitions', `${rejectId.value}/reject`, { reason: rejectReason.value })
    toast.success('ປະຕິເສດສຳເລັດ')
    isRejectModalOpen.value = false
    fetchData()
  } catch (err: any) {}
}

const deleteItem = (id: number) => {
  alert.show({
    title: 'ຢືນຢັນການລຶບ',
    message: 'ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບໃບສະເໜີເບີກນີ້? ຂໍ້ມູນນີ້ຈະບໍ່ສາມາດກູ້ຄືນໄດ້.',
    type: 'error',
    confirmText: 'ຢືນຢັນລຶບ',
    onConfirm: async () => {
      try {
        await api.remove('/issuance/requisitions', id)
        toast.success('ລຶບສຳເລັດ')
        fetchData()
      } catch (err: any) {}
    }
  })
}

// formatDate is now provided by useFormatter

const getStatusClass = (status: string) => {
  switch (status) {
    case 'pending': return 'bg-amber-50 text-amber-600 border-amber-100'
    case 'approved': return 'bg-blue-50 text-blue-600 border-blue-100'
    case 'issued': return 'bg-emerald-50 text-emerald-600 border-emerald-100'
    case 'completed': return 'bg-emerald-50 text-emerald-600 border-emerald-100'
    case 'rejected': return 'bg-rose-50 text-rose-600 border-rose-100'
    default: return 'bg-gray-50 text-gray-500 border-gray-100'
  }
}

const getStatusLabel = (status: string) => {
  switch (status) {
    case 'pending': return 'ລໍຖ້າອະນຸມັດ'
    case 'approved': return 'ອະນຸມັດແລ້ວ'
    case 'issued': return 'ເບີກຈ່າຍແລ້ວ'
    case 'completed': return 'ເບີກຈ່າຍແລ້ວ'
    case 'rejected': return 'ປະຕິເສດ'
    default: return status
  }
}

// Print Logic
const isPrinting = ref(false)
const printData = ref<any>(null)
const downloadingId = ref<number | null>(null)
const mrToDownload = ref<any>(null)
const downloadRef = ref<any>(null)

const handlePrint = async (id: number) => {
  try {
    const res = await api.getById('/issuance/requisitions', id)
    printData.value = res.data || res
    isPrinting.value = true
    
    // Wait for DOM to update
    setTimeout(() => {
      window.print()
      isPrinting.value = false
      printData.value = null
    }, 500)
  } catch (err) {
    toast.error('ເກີດຂໍ້ຜິດພາດໃນການກຽມຂໍ້ມູນພິມ')
  }
}

const handleDownloadPDF = async (id: number) => {
  if (downloadingId.value) return
  downloadingId.value = id
  toast.info('ກຳລັງສ້າງ PDF...')
  
  try {
    // 1. Fetch full data
    console.log('Fetching MR data for PDF:', id)
    const res = await api.getById('/issuance/requisitions', id)
    const data = res.data || res
    
    if (!data) throw new Error('No data found for MR')
    mrToDownload.value = data
    
    // 2. Wait for DOM update and styles to apply
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 800)) // Increased delay for safety
    
    // 3. Generate PDF
    console.log('Importing html2pdf.js...')
    const html2pdfModule = await import('html2pdf.js')
    const html2pdf = html2pdfModule.default || html2pdfModule
    
    // Use ref directly instead of getElementById
    const element = downloadRef.value?.$el || downloadRef.value
    
    if (!element) {
      console.error('Download element ref not found')
      throw new Error('ບໍ່ພົບຂໍ້ມູນທີ່ຈະພິມ')
    }

    const opt = {
      margin: 0,
      filename: `MRF-${data.mrfNumber || id}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { 
        scale: 2, 
        useCORS: true, 
        logging: false,
        letterRendering: true,
        allowTaint: false
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    }

    console.log('Generating PDF...')
    await html2pdf().set(opt).from(element).save()
    toast.success('ດາວໂຫຼດ PDF ສຳເລັດ')
  } catch (err: any) {
    console.error('Download Error:', err)
    toast.error(err.message || 'ບໍ່ສາມາດດາວໂຫຼດ PDF ໄດ້')
  } finally {
    downloadingId.value = null
    mrToDownload.value = null
  }
}
</script>

<template>
  <div class="space-y-6 px-1 md:px-0 font-lao">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 px-1">
      <div>
        <h1 class="text-xl font-black text-primary tracking-tight flex items-center gap-3">
          <ClipboardList class="w-6 h-6 shadow-sm shadow-primary/10" />
          ໃບສະເໜີເບີກວັດສະດຸ (Material Requisitions)
        </h1>
        <p class="text-gray-400 text-[11px] mt-1 font-medium italic opacity-80 uppercase tracking-widest leading-none">ຕິດຕາມ ແລະ ຈັດການຄຳຮ້ອງຂໍເບີກເຄື່ອງຈາກສາງ</p>
      </div>
      <button
        v-if="can('requisitions.create')"
        @click="openAdd"
        class="inline-flex items-center gap-1.5 px-5 py-2.5 bg-primary text-white text-xs font-black rounded-xl hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 active:scale-95 uppercase tracking-widest shrink-0"
      >
        <Plus class="w-5 h-5" />
        ສ້າງໃບສະເໜີເບີກໃໝ່
      </button>
    </div>

    <!-- Filters & Search -->
    <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row items-center gap-4 mx-1 transition-all hover:shadow-md">
      <div class="flex-grow w-full md:max-w-md relative group">
        <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 pointer-events-none group-focus-within:text-primary transition-colors" />
        <input 
          v-model="search"
          type="text" 
          placeholder="ຄົ້ນຫາເລກທີ MRF, ຜູ້ສະເໜີ..." 
          class="w-full pl-11 pr-4 py-3 bg-gray-50/50 border border-gray-100 rounded-xl text-xs font-black text-gray-900 placeholder-gray-300 focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all outline-none"
        >
      </div>
      <div class="relative w-full md:w-64 group">
        <Clock class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 pointer-events-none group-focus-within:text-primary transition-colors" />
        <select 
          v-model="statusFilter"
          class="w-full pl-11 pr-10 py-3 bg-gray-50/50 border border-gray-100 rounded-xl text-[11px] font-black text-gray-700 appearance-none focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all cursor-pointer outline-none"
        >
          <option value="">ທຸກສະຖານະ (All Statuses)</option>
          <option value="pending">ລໍຖ້າອະນຸມັດ</option>
          <option value="approved">ອະນຸມັດແລ້ວ</option>
          <option value="issued">ເບີກຈ່າຍແລ້ວ</option>
          <option value="rejected">ປະຕິເສດ</option>
        </select>
        <ChevronDown class="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
      </div>
    </div>

    <!-- Table Section -->
    <div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mx-1 transition-all hover:shadow-md">
      <div class="overflow-x-auto custom-scrollbar">
        <table class="w-full text-[11px] text-left">
          <thead>
            <tr class="bg-gray-50/50 border-b border-gray-100 text-gray-400 font-black uppercase tracking-[0.2em] text-[11px]">
              <th class="px-6 py-5 leading-none">ເລກທີ MRF / ວັນທີ</th>
              <th class="px-6 py-5 leading-none">ສາງທີ່ເບີກ</th>
              <th class="px-6 py-5 leading-none">ໂຄງການ / ວຽກ</th>
              <th class="px-6 py-5 leading-none">ຜູ້ສະເໜີເບີກ</th>
              <th class="px-6 py-5 text-center leading-none">ສະຖານະ</th>
              <th class="px-6 py-5 text-center leading-none w-24 shadow-inner">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-50/50">
            <template v-if="loading && items.length === 0">
               <tr v-for="i in 5" :key="i" class="animate-pulse">
                  <td v-for="j in 5" :key="j" class="px-6 py-6"><div class="h-10 bg-gray-50/50 rounded-xl w-full"></div></td>
               </tr>
            </template>
            <tr v-else-if="items.length === 0 && !loading">
              <td colspan="5" class="py-24 text-center">
                <div class="flex flex-col items-center gap-4 opacity-20 translate-y-4">
                  <ClipboardList class="w-16 h-16 text-gray-400" />
                  <p class="text-[11px] font-black uppercase tracking-widest italic leading-none">ບໍ່ມີຂໍ້ມູນໃບສະເໜີເບີກທີ່ຈະສະແດງ</p>
                </div>
              </td>
            </tr>
            <tr 
              v-for="item in items" 
              :key="item.id"
              class="group hover:bg-primary/[0.01] transition-colors cursor-pointer"
              @click="openView(item.id)"
            >
              <td class="px-6 py-5">
                <div class="flex flex-col gap-1.5">
                  <span class="text-xs font-black text-primary tracking-tight leading-none uppercase group-hover:underline underline-offset-4 decoration-primary/30">{{ item.mrfNumber }}</span>
                  <div class="flex items-center gap-1.5 text-[11px] text-gray-400 font-black uppercase tracking-widest italic leading-none opacity-60">
                    <Calendar class="w-3.5 h-3.5 opacity-40 shrink-0" />
                    {{ formatDate(item.createdAt) }}
                  </div>
                </div>
              </td>
              <td class="px-6 py-5">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 bg-gray-50 border border-gray-100 rounded-xl flex items-center justify-center text-gray-300 group-hover:bg-orange-500 group-hover:text-white transition-all shadow-sm">
                    <Warehouse class="w-4.5 h-4.5" />
                  </div>
                  <div class="flex flex-col gap-1">
                     <span class="font-black text-gray-800 text-[11px] tracking-tight leading-none uppercase truncate max-w-[120px]">{{ item.warehouse?.name }}</span>
                     <span class="text-[11px] text-gray-400 font-black uppercase tracking-widest leading-none opacity-50">{{ item.warehouse?.code || '---' }}</span>
                  </div>
                </div>
              </td>
              <td class="px-6 py-5">
                <div v-if="item.job" class="flex items-center gap-3">
                  <div class="w-9 h-9 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-amber-500 group-hover:text-white transition-all shadow-sm">
                    <Briefcase class="w-4 h-4" />
                  </div>
                  <div class="flex flex-col gap-1">
                     <span class="font-black text-slate-800 text-[11px] tracking-tight leading-none uppercase truncate max-w-[150px]">{{ item.job?.name }}</span>
                     <span class="text-[10px] text-slate-400 font-black uppercase tracking-widest leading-none opacity-50">{{ item.job?.jobNumber }}</span>
                  </div>
                </div>
                <div v-else class="text-[10px] text-gray-300 italic font-black uppercase tracking-widest px-2 opacity-30">
                   -- ບໍ່ລະບຸ --
                </div>
              </td>
              <td class="px-6 py-5">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-300 group-hover:bg-primary group-hover:text-white transition-all shadow-sm">
                    <User class="w-4.5 h-4.5" />
                  </div>
                  <div class="flex flex-col gap-1">
                     <span class="font-black text-gray-800 text-[11px] tracking-tight leading-none uppercase">{{ item.requester?.username || item.requester?.firstName }}</span>
                     <span class="text-[11px] text-gray-400 font-black uppercase tracking-widest leading-none opacity-50 italic">Inventory Team</span>
                  </div>
                </div>
              </td>
              <td class="px-6 py-5 text-center">
                <div class="flex justify-center">
                  <span 
                    class="px-3.5 py-1.5 rounded-xl border text-[11px] font-black uppercase tracking-widest flex items-center gap-2 shadow-sm transition-all leading-none bg-white font-lao"
                    :class="getStatusClass(item.status)"
                  >
                    <div v-if="item.status === 'pending'" class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></div>
                    <CheckCircle2 v-else class="w-3.5 h-3.5 opacity-60 shrink-0" />
                    {{ getStatusLabel(item.status) }}
                  </span>
                </div>
              </td>
              <td class="px-6 py-5 text-center border-l border-gray-50/50" @click.stop>
                <div class="flex items-center justify-center gap-1.5 translate-x-1 group-hover:translate-x-0 transition-transform">
                   <button @click="openView(item.id)" class="p-2.5 bg-gray-50 text-gray-400 hover:text-primary hover:bg-primary/10 rounded-xl transition-all shadow-sm active:scale-95" title="ເບິ່ງລາຍລະອຽດ">
                     <Eye class="w-4.5 h-4.5" />
                   </button>
                   
                   <button @click="handlePrint(item.id)" class="p-2.5 bg-gray-50 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-xl shadow-sm active:scale-95" title="ພິມ"><Printer class="w-4.5 h-4.5" /></button>
                   <button 
                     @click="handleDownloadPDF(item.id)" 
                     class="p-2.5 rounded-xl shadow-sm active:scale-95 transition-all flex items-center justify-center min-w-[40px]"
                     :class="downloadingId === item.id ? 'bg-emerald-50 text-emerald-500' : 'bg-gray-50 text-gray-400 hover:text-emerald-500 hover:bg-emerald-50'"
                     title="ດາວໂຫລດ PDF"
                   >
                      <Loader2 v-if="downloadingId === item.id" class="w-4.5 h-4.5 animate-spin" />
                      <Download v-else class="w-4.5 h-4.5" />
                   </button>

                   <template v-if="item.status === 'pending'">
                     <button v-if="can('requisitions.approve')" @click="approveItem(item.id)" class="p-2.5 bg-gray-50 text-gray-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-xl shadow-sm active:scale-95" title="ອະນຸມັດ"><CheckCircle2 class="w-4.5 h-4.5" /></button>
                     <button v-if="can('requisitions.approve')" @click="openRejectModal(item.id)" class="p-2.5 bg-gray-50 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl shadow-sm active:scale-95" title="ປະຕິເສດ"><XCircle class="w-4.5 h-4.5" /></button>
                     <button v-if="can('requisitions.edit')" @click="openEdit(item.id)" class="p-2.5 bg-gray-50 text-gray-400 hover:text-amber-500 hover:bg-amber-50 rounded-xl shadow-sm active:scale-95"><Edit3 class="w-4.5 h-4.5" /></button>
                     <button v-if="can('requisitions.delete')" @click="deleteItem(item.id)" class="p-2.5 bg-gray-50 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl shadow-sm active:scale-95"><Trash2 class="w-4.5 h-4.5" /></button>
                   </template>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination Section -->
      <div v-if="totalItems > 0" class="px-8 py-5 border-t border-gray-100 bg-gray-50/30 flex items-center justify-between">
        <p class="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em] italic leading-none">TOTAL {{ totalItems }} MRF RECORDS</p>
        <UiPagination 
          v-model:current-page="currentPage"
          :total-pages="totalPages"
          :total-items="totalItems"
          :items-per-page="perPage"
          @update:current-page="currentPage = $event; fetchData()"
        />
      </div>
    </div>

    <!-- MR Modal -->
    <MaterialRequisitionModal 
      :show="showModal" 
      :id="selectedId" 
      :readonly="isReadOnly"
      @close="showModal = false" 
      @saved="fetchData" 
    />

    <!-- Rejection Modal -->
    <UiBaseModal :show="isRejectModalOpen" title="ປະຕິເສດໃບສະເໜີເບີກ" size="md" @close="isRejectModalOpen = false">
      <div class="space-y-6 py-2 px-1 font-lao">
        <div class="p-5 bg-rose-50/50 border border-rose-100 rounded-xl flex items-start gap-4 shadow-sm">
          <AlertTriangle class="w-6 h-6 text-rose-500 shrink-0 mt-0.5" />
          <div class="space-y-1">
             <h4 class="text-[11px] font-black text-rose-600 uppercase tracking-widest">ກະລຸນາລະບຸເຫດຜົນ</h4>
             <p class="text-[11px] font-bold text-rose-500/80 leading-relaxed uppercase opacity-80 tracking-tight">ໃບສະເໜີເບີກນີ້ຈະຖືກປະຕິເສດ ແລະ ບໍ່ສາມາດນຳໄປໃຊ້ງານຕໍ່ໄດ້.</p>
          </div>
        </div>
        
        <div class="space-y-3">
           <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest opacity-70 leading-none px-1">ເຫດຜົນໃນການປະຕິເສດ (Reason) *</label>
           <textarea 
            v-model="rejectReason"
            class="w-full p-5 bg-gray-50/50 border border-gray-100 rounded-2xl text-[11px] font-black focus:bg-white focus:ring-4 focus:ring-rose-500/5 h-36 outline-none transition-all shadow-sm placeholder-gray-300"
            placeholder="ລະບຸເຫດຜົນ..."
           ></textarea>
        </div>
      </div>
      
      <template #footer>
        <button @click="isRejectModalOpen = false" class="px-8 py-3 text-[11px] font-black text-gray-400 uppercase tracking-widest hover:text-primary transition-all leading-none">ຍົກເລີກ</button>
        <button 
          @click="handleReject" 
          :disabled="!rejectReason"
          class="px-10 py-3.5 bg-rose-500 text-white rounded-xl text-[11px] font-black uppercase tracking-widest shadow-lg shadow-rose-500/20 active:scale-95 transition-all disabled:opacity-50 disabled:grayscale"
        >
          ຢືນຢັນການປະຕິເສດ
        </button>
      </template>
    </UiBaseModal>

    <!-- Hidden Print Container -->
    <div v-if="isPrinting" class="fixed inset-0 z-[9999] bg-white overflow-auto print-only-area">
      <MaterialRequisitionPrintLayout :mr="printData" />
    </div>

    <!-- Hidden Downloader Container -->
    <div v-if="mrToDownload" class="fixed top-0 left-0 w-[21cm] opacity-[0.01] pointer-events-none -z-[9999] bg-white">
      <MaterialRequisitionPrintLayout ref="downloadRef" :mr="mrToDownload" />
    </div>
  </div>
</template>

<style>
@media print {
  body * {
    visibility: hidden !important;
  }
  .print-only-area, .print-only-area * {
    visibility: visible !important;
  }
  .print-only-area {
    position: absolute !important;
    left: 0 !important;
    top: 0 !important;
    width: 100% !important;
  }
}
</style>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  height: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 10px;
}
</style>
