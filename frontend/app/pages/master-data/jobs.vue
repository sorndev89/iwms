<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue'
import { useApiStore } from '~/stores/api'
import { useDebounce } from '~/composables/useDebounce'
import { useAlertStore } from '~/stores/alert'
import { useToastStore } from '~/stores/toast'
import { 
  Search, 
  Plus, 
  Edit3, 
  Trash2, 
  Briefcase, 
  Filter, 
  ArrowUpDown,
  ChevronUp,
  ChevronDown,
  Calendar,
  FileText,
  Landmark,
  CheckCircle2,
  Clock,
  AlertCircle
} from 'lucide-vue-next'
import JobModal from '~/components/MasterData/JobModal.vue'
import { usePermission } from '~/composables/usePermission'

definePageMeta({ 
  layout: 'default',
  permission: 'jobs.view'
})

const api = useApiStore()
const alert = useAlertStore()
const toast = useToastStore()
const { can } = usePermission()

interface Job {
  id: number
  jobNumber: string
  name: string
  description: string
  status: 'active' | 'completed' | 'cancelled'
  startDate: string
  endDate: string
  expenseAccount?: {
    code: string
    nameLa: string
  }
  createdAt: string
}

// ========== State ==========
const jobs = ref<Job[]>([])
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

// ========== Fetch Data ==========
const fetchJobs = async (): Promise<void> => {
  loading.value = true
  try {
    const res = await api.get<{ data: Job[], meta: { total: number } }>('/jobs', {
      page: currentPage.value,
      perPage: perPage.value,
      search: debouncedSearch.value
    })
    
    if (res) {
      jobs.value = res.data || []
      totalItems.value = res.meta?.total || 0
    }
  } catch (err) {
    console.error('Fetch jobs error:', err)
  } finally {
    loading.value = false
  }
}

// ========== Watchers ==========
watch(debouncedSearch, () => {
  currentPage.value = 1
  fetchJobs()
})

watch([currentPage, perPage], () => {
  fetchJobs()
})

// ========== Operations ==========
const openAdd = () => {
  selectedId.value = null
  showModal.value = true
}

const openEdit = (id: number) => {
  selectedId.value = id
  showModal.value = true
}

const confirmDelete = async (id: number) => {
  try {
    // Check references first
    const res = await api.remove<any>('/jobs', id, { params: { checkOnly: 'true' } })
    
    if (res.success && res.message === 'FOUND_REFERENCES') {
      const refs = res.data.references
      
      alert.show({
        title: 'ຢືນຢັນການລຶບວຽກ/ໂຄງການ',
        message: 'ວຽກນີ້ມີຂໍ້ມູນທີ່ຕິດພັນຢູ່, ທ່ານຕ້ອງການປິດການໃຊ້ງານ ຫຼື ລຶບຖາວອນ?',
        type: 'warning',
        customButtons: [
          {
            text: 'ປິດການໃຊ້ງານ (Soft Delete)',
            class: 'bg-amber-500 text-white px-4 py-2 rounded-xl font-bold text-xs',
            action: async () => {
              await api.patch(`/jobs/${id}/soft-delete`)
              fetchJobs()
              toast.success('ປິດການໃຊ້ງານວຽກສຳເລັດ')
            }
          },
          {
            text: 'ລຶບຖາວອນ (Hard Delete)',
            class: 'bg-rose-500 text-white px-4 py-2 rounded-xl font-bold text-xs',
            action: async () => {
               alert.show({
                  title: 'ຢືນຢັນລຶບຖາວອນ',
                  message: 'ຂໍ້ມູນທຸລະກຳທັງໝົດທີ່ຕິດພັນກັບວຽກນີ້ຈະຖືກກະທົບ. ທ່ານແນ່ໃຈແທ້ບໍ?',
                  type: 'error',
                  onConfirm: async () => {
                     await api.remove('/jobs', id, { params: { force: 'true' } })
                     fetchJobs()
                     toast.success('ລຶບວຽກສຳເລັດ')
                  }
               })
            }
          }
        ],
        html: `
           <div class="mt-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-left">
              <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">ຂໍ້ມູນທີ່ຕິດພັນ:</p>
              <div class="flex gap-4">
                 <div class="bg-white p-2 rounded-xl border border-slate-100 flex-1 text-center">
                    <p class="text-[10px] text-slate-400 font-bold uppercase">ໃບເບີກ (MRF)</p>
                    <p class="text-sm font-black text-primary">${refs.requisitions}</p>
                 </div>
                 <div class="bg-white p-2 rounded-xl border border-slate-100 flex-1 text-center">
                    <p class="text-[10px] text-slate-400 font-bold uppercase">ເອກະສານແນບ</p>
                    <p class="text-sm font-black text-primary">${refs.attachments}</p>
                 </div>
              </div>
           </div>
        `
      })
      return
    }

    alert.show({
      title: 'ຢືນຢັນການລຶບ',
      message: 'ທ່ານແນ່ໃຈແທ້ບໍວ່າຕ້ອງການລຶບວຽກນີ້?',
      type: 'warning',
      confirmText: 'ຢືນຢັນລຶບ',
      onConfirm: async () => {
        await api.remove('/jobs', id)
        fetchJobs()
        toast.success('ລຶບຂໍ້ມູນວຽກສຳເລັດ')
      }
    })
  } catch (err: any) {
    toast.error('ບໍ່ສາມາດລຶບໄດ້')
  }
}

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'active': return { label: 'Active', class: 'bg-emerald-50 text-emerald-600 border-emerald-100', icon: Clock }
    case 'completed': return { label: 'Completed', class: 'bg-blue-50 text-blue-600 border-blue-100', icon: CheckCircle2 }
    case 'cancelled': return { label: 'Cancelled', class: 'bg-slate-50 text-slate-500 border-slate-100', icon: AlertCircle }
    default: return { label: status, class: 'bg-gray-50 text-gray-500 border-gray-100', icon: Clock }
  }
}

onMounted(fetchJobs)
</script>

<template>
  <div class="space-y-6 font-lao pb-10">
    <!-- Page Header (Standardized Raw Style) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-primary/5 rounded-xl border border-primary/10 shadow-sm transition-transform">
          <Briefcase class="w-5 h-5 text-primary shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-primary tracking-tight leading-tight uppercase">ຂໍ້ມູນໂຄງການ / ວຽກ (Projects & Jobs)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ບໍລິຫານຈັດການໂຄງການຕິດຕັ້ງ, ສ້ອມແປງ ແລະ ວຽກບໍລິການຕ່າງໆ</p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <button
          v-if="can('jobs.create')"
          @click="openAdd"
          class="btn-primary flex items-center gap-2 text-xs uppercase tracking-widest"
        >
          <Plus class="w-4 h-4" />
          ເພີ່ມວຽກໃໝ່
        </button>
      </div>
    </div>

    <!-- Search & Filters -->
    <div class="bg-white rounded-xl p-4 shadow-sm border border-gray-300 font-sans mx-1">
       <div class="relative group">
          <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none group-focus-within:text-primary transition-colors" />
          <input 
            v-model="search"
            type="text" 
            placeholder="ຄົ້ນຫາເລກທີວຽກ, ຊື່ໂຄງການ, ລາຍລະອຽດ..."
            class="w-full pl-10 pr-4 py-3 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all"
          />
       </div>
    </div>

    <!-- Data Table -->
    <div class="table-container">
       <div class="overflow-x-auto">
          <table class="table-modern">
             <thead>
                <tr class="bg-slate-50/50 border-b border-gray-100">
                   <th class="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">ເລກທີວຽກ</th>
                   <th class="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">ຊື່ວຽກ/ໂຄງການ</th>
                   <th class="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">ສະຖານະ</th>
                   <th class="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest hidden md:table-cell">ໄລຍະເວລາ</th>
                   <th class="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">ຜູກບັນຊີ</th>
                   <th class="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">ຈັດການ</th>
                </tr>
             </thead>
             <tbody class="divide-y divide-gray-50">
                <template v-if="loading && jobs.length === 0">
                   <tr v-for="i in 5" :key="i" class="animate-pulse">
                      <td colspan="6" class="px-6 py-5"><div class="h-4 bg-slate-100 rounded-full w-full"></div></td>
                   </tr>
                </template>
                <template v-else-if="jobs.length === 0">
                   <tr>
                      <td colspan="6" class="px-6 py-20 text-center">
                         <div class="flex flex-col items-center gap-3 opacity-20">
                            <Briefcase class="w-16 h-16" />
                            <p class="text-xs font-black uppercase tracking-widest">ບໍ່ພົບຂໍ້ມູນວຽກ</p>
                         </div>
                      </td>
                   </tr>
                </template>
                <tr v-for="job in jobs" :key="job.id" class="hover:bg-primary/[0.01] transition-all group">
                   <td class="px-6 py-4">
                      <div class="flex items-center gap-3">
                         <div class="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                            <FileText class="w-4 h-4" />
                         </div>
                         <span class="text-xs font-black text-slate-900 font-mono tracking-tighter">{{ job.jobNumber }}</span>
                      </div>
                   </td>
                   <td class="px-6 py-4">
                      <div class="flex flex-col">
                         <span class="text-xs font-bold text-slate-900 leading-tight">{{ job.name }}</span>
                         <span class="text-[10px] text-slate-400 mt-1 truncate max-w-[200px]">{{ job.description || 'ບໍ່ມີລາຍລະອຽດ' }}</span>
                      </div>
                   </td>
                   <td class="px-6 py-4">
                      <div :class="['inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-widest', getStatusBadge(job.status).class]">
                         <component :is="getStatusBadge(job.status).icon" class="w-3 h-3" />
                         {{ getStatusBadge(job.status).label }}
                      </div>
                   </td>
                   <td class="px-6 py-4 hidden md:table-cell">
                      <div class="flex items-center gap-2 text-slate-500">
                         <Calendar class="w-3.5 h-3.5 opacity-50" />
                         <span class="text-[11px] font-bold">{{ job.startDate ? job.startDate.split('T')[0] : '---' }}</span>
                         <span class="text-slate-300">-</span>
                         <span class="text-[11px] font-bold">{{ job.endDate ? job.endDate.split('T')[0] : '---' }}</span>
                      </div>
                   </td>
                   <td class="px-6 py-4">
                      <div v-if="job.expenseAccount" class="flex items-center gap-2">
                         <div class="p-1.5 bg-amber-50 text-amber-600 rounded-lg border border-amber-100">
                            <Landmark class="w-3 h-3" />
                         </div>
                         <div class="flex flex-col">
                            <span class="text-[10px] font-black text-slate-700 leading-none">{{ job.expenseAccount.code }}</span>
                            <span class="text-[9px] text-slate-400 mt-0.5 font-medium truncate max-w-[120px]">{{ job.expenseAccount.nameLa }}</span>
                         </div>
                      </div>
                      <div v-else class="text-[10px] text-slate-300 italic font-medium">Default Expense</div>
                   </td>
                   <td class="px-6 py-4">
                      <div class="flex items-center justify-center gap-2">
                         <button 
                           v-if="can('jobs.edit')"
                           @click="openEdit(job.id)"
                           class="p-2 text-slate-400 hover:text-primary hover:bg-primary/5 rounded-xl transition-all"
                         >
                            <Edit3 class="w-4 h-4" />
                         </button>
                         <button 
                           v-if="can('jobs.delete')"
                           @click="confirmDelete(job.id)"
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
       <div v-if="totalItems > 0" class="px-6 py-3">
          <UiPagination 
            :current-page="currentPage"
            :total-pages="totalPages"
            :total-items="totalItems"
            :items-per-page="perPage"
            @update:current-page="currentPage = $event"
          />
       </div>
    </div>

    <!-- Job Modal -->
    <JobModal 
      :show="showModal"
      :id="selectedId"
      @close="showModal = false"
      @saved="fetchJobs"
    />
  </div>
</template>

<style scoped>
</style>
