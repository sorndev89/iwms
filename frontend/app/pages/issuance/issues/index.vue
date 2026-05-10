<script setup lang="ts">
import { ref, watch, onMounted, nextTick } from 'vue'
import { useApiStore } from '../../../stores/api'
import { useToastStore } from '../../../stores/toast'
import { useAlertStore } from '~/stores/alert'
import GoodsIssueNoteModal from '~/components/Issuance/GoodsIssueNoteModal.vue'
import GoodsIssuePrintLayout from '~/components/Issuance/GoodsIssuePrintLayout.vue'
import { 
  Plus, 
  Search, 
  FileOutput, 
  Calendar, 
  User, 
  Eye, 
  Warehouse, 
  CheckCircle2,
  Trash2,
  Edit,
  FileText,
  Printer,
  Download,
  Loader2
} from 'lucide-vue-next'
import { usePermission } from '~/composables/usePermission'

definePageMeta({
  layout: 'default'
})

const api = useApiStore()
const toast = useToastStore()
const alert = useAlertStore()
const { can } = usePermission()

// State
const items = ref<any[]>([])
const loading = ref(false)
const search = ref('')
const currentPage = ref(1)
const perPage = ref(10)
const totalItems = ref(0)

// Modal State
const showModal = ref(false)
const selectedId = ref<number | null>(null)
const isReadonly = ref(false)

// Print & Download logic
const isPrinting = ref(false)
const printData = ref<any>(null)
const downloadingId = ref<number | null>(null)
const ginToDownload = ref<any>(null)
const downloadRef = ref<any>(null)

// Fetch Data
const fetchData = async () => {
  loading.value = true
  try {
    const response = await api.get('/issuance/issues', {
      page: currentPage.value,
      perPage: perPage.value,
      search: search.value
    })
    items.value = response.data?.data || response.data || []
    totalItems.value = response.data?.meta?.total || response.meta?.total || 0
  } catch (error: any) {
    toast.error('ບໍ່ສາມາດໂຫຼດຂໍ້ມູນໃບເບີກຈ່າຍໄດ້')
  } finally {
    loading.value = false
  }
}

const openCreate = () => {
  selectedId.value = null
  isReadonly.value = false
  showModal.value = true
}

const openView = (id: number) => {
  selectedId.value = id
  isReadonly.value = true
  showModal.value = true
}

const openEdit = (id: number) => {
  selectedId.value = id
  isReadonly.value = false
  showModal.value = true
}

const handlePrint = async (id: number) => {
  try {
    const res = await api.getById('/issuance/issues', id)
    printData.value = res.data || res
    isPrinting.value = true
    await nextTick()
    window.print()
    isPrinting.value = false
    printData.value = null
  } catch (err) {
    toast.error('ບໍ່ສາມາດໂຫຼດຂໍ້ມູນສຳລັບພິມໄດ້')
  }
}

const handleDownloadPDF = async (id: number) => {
  if (downloadingId.value) return
  downloadingId.value = id
  toast.info('ກຳລັງສ້າງ PDF...')
  
  try {
    const res = await api.getById('/issuance/issues', id)
    const data = res.data || res
    if (!data) throw new Error('No data found')
    ginToDownload.value = data
    
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 800))
    
    const html2pdfModule = await import('html2pdf.js')
    const html2pdf = html2pdfModule.default || html2pdfModule
    const element = downloadRef.value?.$el || downloadRef.value
    
    if (!element) throw new Error('Element not found')

    const opt = {
      margin: 0,
      filename: `GIN-${data.ginNumber || id}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, logging: false, letterRendering: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    }

    await html2pdf().set(opt).from(element).save()
    toast.success('ດາວໂຫຼດ PDF ສຳເລັດ')
  } catch (err: any) {
    console.error('Download Error:', err)
    toast.error('ບໍ່ສາມາດດາວໂຫຼດ PDF ໄດ້')
  } finally {
    downloadingId.value = null
    ginToDownload.value = null
  }
}

const deleteItem = (id: number) => {
  alert.show({
    title: 'ຢືນຢັນການລຶບໃບເບີກຈ່າຍ',
    message: 'ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບໃບເບີກຈ່າຍນີ້? ລະບົບຈະທຳການຄືນສະຕ໋ອກໃຫ້ອັດຕະໂນມັດ.',
    type: 'danger',
    confirmText: 'ຢືນຢັນລຶບ',
    onConfirm: async () => {
      try {
        await api.remove('/issuance/issues', id)
        toast.success('ລຶບໃບເບີກຈ່າຍ ແລະ ຄືນສະຕ໋ອກສຳເລັດ')
        fetchData()
      } catch (error: any) {
        toast.error('ບໍ່ສາມາດລຶບໄດ້: ' + (error.response?.data?.message || 'Error'))
      }
    }
  })
}

watch([search, perPage], () => {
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

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('lo-LA')
}

const getStatusInfo = (status: string) => {
  switch (status) {
    case 'pending':
      return { label: 'ລໍຖ້າດຳເນີນການ', class: 'bg-amber-50 text-amber-600 border-amber-100' }
    case 'issued':
      return { label: 'ເບີກຈ່າຍແລ້ວ', class: 'bg-emerald-50 text-emerald-600 border-emerald-100' }
    case 'partial':
      return { label: 'ເບີກຈ່າຍບາງສ່ວນ', class: 'bg-blue-50 text-blue-600 border-blue-100' }
    default:
      return { label: status, class: 'bg-gray-50 text-gray-600 border-gray-100' }
  }
}
</script>

<template>
  <div class="space-y-6 px-1 md:px-0 font-lao">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 px-1">
      <div>
        <h1 class="text-xl font-black text-emerald-600 tracking-tight flex items-center gap-3">
          <FileOutput class="w-6 h-6 shadow-sm shadow-emerald-100" />
          ໃບເບີກຈ່າຍວັດສະດຸ (Goods Issue Notes)
        </h1>
        <p class="text-gray-400 text-[11px] mt-1 font-medium italic opacity-80 uppercase tracking-widest leading-none">ຈັດການການເບີກເຄື່ອງອອກຈາກສາງ ແລະ ອັບເດດສະຕັອກ</p>
      </div>
      <button
        v-if="can('issues.create')"
        @click="openCreate"
        class="inline-flex items-center gap-1.5 px-5 py-2.5 bg-emerald-600 text-white text-xs font-black rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 active:scale-95 uppercase tracking-widest shrink-0"
      >
        <Plus class="w-5 h-5" />
        ສ້າງໃບເບີກຈ່າຍໃໝ່
      </button>
    </div>

    <!-- Filters & Search -->
    <div class="bg-white p-5 rounded-[1.5rem] border border-gray-100 shadow-sm flex flex-col md:flex-row items-center gap-4 mx-1 transition-all hover:shadow-md">
      <div class="flex-grow w-full md:max-w-md relative group">
        <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 pointer-events-none group-focus-within:text-emerald-500 transition-colors" />
        <input 
          v-model="search"
          type="text" 
          placeholder="ຄົ້ນຫາເລກທີ GIN, MRF..." 
          class="w-full pl-11 pr-4 py-3 bg-gray-50/50 border border-gray-100 rounded-xl text-xs font-black text-gray-900 placeholder-gray-300 focus:outline-none focus:ring-4 focus:ring-emerald-500/5 transition-all outline-none"
        >
      </div>
    </div>

    <!-- Table Section -->
    <div class="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden mx-1 transition-all hover:shadow-md">
      <div class="overflow-x-auto custom-scrollbar">
        <table class="w-full text-[11px] text-left">
          <thead>
            <tr class="bg-gray-50/50 border-b border-gray-100 text-gray-400 font-black uppercase tracking-[0.2em] text-[11px]">
              <th class="px-6 py-5 leading-none">ເລກທີ GIN / ວັນທີ</th>
              <th class="px-6 py-5 leading-none">ອ້າງອີງ (Ref MRF)</th>
              <th class="px-6 py-5 leading-none">ອອກຈາກສາງ</th>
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
                  <FileOutput class="w-16 h-16 text-gray-400" />
                  <p class="text-[11px] font-black uppercase tracking-widest italic leading-none">ບໍ່ມີຂໍ້ມູນໃບເບີກຈ່າຍທີ່ຈະສະແດງ</p>
                </div>
              </td>
            </tr>
            <tr 
              v-for="item in items" 
              :key="item.id"
              class="group hover:bg-emerald-50/[0.01] transition-colors cursor-pointer"
              @click="openView(item.id)"
            >
              <td class="px-6 py-5">
                <div class="flex flex-col gap-1.5">
                  <span class="text-xs font-black text-emerald-600 tracking-tight leading-none group-hover:underline decoration-emerald-200 underline-offset-4 uppercase">{{ item.ginNumber }}</span>
                  <div class="flex items-center gap-1.5 text-[11px] text-gray-400 font-black uppercase tracking-widest italic leading-none opacity-60">
                    <Calendar class="w-3 h-3 opacity-40 shrink-0" />
                    {{ formatDate(item.issueDate) }}
                  </div>
                </div>
              </td>
              <td class="px-6 py-5">
                 <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-gray-50/50 border border-gray-100 rounded-xl text-[11px] font-black text-gray-400 font-mono tracking-widest shadow-sm leading-none group-hover:bg-white transition-colors">
                   <FileText class="w-3.5 h-3.5 opacity-30 shrink-0" />
                   {{ item.materialRequisition?.mrfNumber || 'MANUAL_ENTRY' }}
                 </div>
              </td>
              <td class="px-6 py-5">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 bg-gray-50 border border-gray-100 rounded-xl flex items-center justify-center text-gray-300 group-hover:bg-emerald-500 group-hover:text-white transition-all shadow-sm">
                    <Warehouse class="w-4.5 h-4.5" />
                  </div>
                  <div class="flex flex-col gap-1">
                     <span class="font-black text-gray-800 text-[11px] tracking-tight leading-none truncate max-w-[120px] uppercase">{{ item.warehouse?.name }}</span>
                     <span class="text-[11px] text-gray-400 font-black uppercase tracking-widest leading-none opacity-50">{{ item.warehouse?.code || '---' }}</span>
                  </div>
                </div>
              </td>
              <td class="px-6 py-5 text-center">
                <div class="flex justify-center">
                  <span 
                    class="px-3.5 py-1.5 rounded-xl border text-[11px] font-black uppercase tracking-widest flex items-center gap-2 shadow-sm transition-all leading-none bg-white font-lao"
                    :class="getStatusInfo(item.status).class"
                  >
                    <div class="w-1.5 h-1.5 rounded-full animate-pulse" :class="item.status === 'issued' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : (item.status === 'pending' ? 'bg-amber-500' : 'bg-blue-500')"></div>
                    {{ getStatusInfo(item.status).label }}
                  </span>
                </div>
              </td>
              <td class="px-6 py-5 text-center border-l border-gray-50/50" @click.stop>
                <div class="flex items-center justify-center gap-1.5 translate-x-1 group-hover:translate-x-0 transition-transform">
                   <button @click="openView(item.id)" class="p-2.5 transition-all text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl shadow-sm bg-white active:scale-95" title="ເບິ່ງລາຍລະອຽດ">
                     <Eye class="w-4.5 h-4.5" />
                   </button>
                   
                   <button @click="handlePrint(item.id)" class="p-2.5 bg-white text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-xl shadow-sm active:scale-95" title="ພິມ"><Printer class="w-4.5 h-4.5" /></button>
                   
                   <button 
                     @click="handleDownloadPDF(item.id)" 
                     class="p-2.5 rounded-xl shadow-sm active:scale-95 transition-all flex items-center justify-center min-w-[40px]"
                     :class="downloadingId === item.id ? 'bg-emerald-50 text-emerald-500' : 'bg-white text-gray-400 hover:text-emerald-500 hover:bg-emerald-50'"
                     title="ດາວໂຫລດ PDF"
                   >
                      <Loader2 v-if="downloadingId === item.id" class="w-4.5 h-4.5 animate-spin" />
                      <Download v-else class="w-4.5 h-4.5" />
                   </button>

                   <button v-if="can('issues.edit')" @click="openEdit(item.id)" class="p-2.5 transition-all text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl shadow-sm bg-white active:scale-95" title="ແກ້ໄຂ">
                     <Edit class="w-4.5 h-4.5" />
                   </button>
                   
                   <button v-if="can('issues.delete')" @click="deleteItem(item.id)" class="p-2.5 transition-all text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl shadow-sm bg-white active:scale-95" title="ລຶບ">
                     <Trash2 class="w-4.5 h-4.5" />
                   </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination Section -->
      <div v-if="totalItems > 0" class="px-8 py-5 border-t border-gray-100 bg-gray-50/30 flex items-center justify-between">
        <p class="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em] italic leading-none">TOTAL {{ totalItems }} GIN RECORDS</p>
        <UiPagination 
          v-model:current-page="currentPage"
          :total-pages="Math.ceil(totalItems / perPage)"
          :total-items="totalItems"
          :items-per-page="perPage"
          @update:current-page="currentPage = $event; fetchData()"
        />
      </div>
    </div>

    <!-- Modal Component -->
    <GoodsIssueNoteModal 
      :show="showModal"
      :id="selectedId"
      :readonly="isReadonly"
      @close="showModal = false"
      @saved="fetchData"
    />

    <!-- Hidden Print Container -->
    <div v-if="isPrinting" class="fixed inset-0 z-[9999] bg-white overflow-auto print-only-area">
      <GoodsIssuePrintLayout :gin="printData" />
    </div>

    <!-- Hidden Downloader Container -->
    <div v-if="ginToDownload" class="fixed top-0 left-0 w-[21cm] opacity-[0.01] pointer-events-none -z-[9999] bg-white">
      <GoodsIssuePrintLayout ref="downloadRef" :gin="ginToDownload" />
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  height: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(16, 185, 129, 0.05);
  border-radius: 10px;
}
</style>
