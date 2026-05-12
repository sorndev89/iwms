<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue'
import { useApiStore } from '../../stores/api'
import { useDebounce } from '../../composables/useDebounce'
import { useAlertStore } from '../../stores/alert'
import { useToastStore } from '../../stores/toast'
import { 
  Search, 
  Plus, 
  Edit3, 
  Trash2, 
  Building, 
  MapPin, 
  ArrowUpDown,
  ChevronUp,
  ChevronDown,
  Hash,
  Phone,
  LayoutGrid
} from 'lucide-vue-next'
import BranchModal from '../../components/MasterData/BranchModal.vue'

definePageMeta({ layout: 'default' })

const api = useApiStore()
const alert = useAlertStore()
const toast = useToastStore()

interface BranchItem {
  id: number | null
  code?: string
  name: string
  address?: string
  phone?: string
  isActive?: boolean
}

// ========== State ==========
const branches = ref<BranchItem[]>([])
const loading = ref(false)

// Pagination & Sorting
const currentPage = ref(1)
const perPage = ref(10)
const totalItems = ref(0)
const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / perPage.value)))

const sortBy = ref('id')
const sortDirection = ref<'asc' | 'desc'>('asc')

// Search
const search = ref('')
const debouncedSearch = useDebounce(search, 500)

// Modal
const showModal = ref(false)
const selectedBranchId = ref<number | null>(null)

// ========== Fetch Data ==========
const fetchBranches = async (): Promise<void> => {
  loading.value = true
  try {
    const res = await api.get<{ data: BranchItem[], meta: { total: number } }>('/branches', {
      params: {
        page: currentPage.value,
        perPage: perPage.value,
        search: debouncedSearch.value,
        sortBy: sortBy.value,
        sortDirection: sortDirection.value
      }
    })
    branches.value = res.data || []
    totalItems.value = res.meta?.total || 0
  } catch (err) {
    console.error('Fetch branches error:', err)
  } finally {
    loading.value = false
  }
}

// ========== Sorting Logic ==========
const toggleSort = (column: string) => {
  if (sortBy.value === column) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortBy.value = column
    sortDirection.value = 'asc'
  }
  fetchBranches()
}

// ========== Watchers ==========
watch(debouncedSearch, () => {
  currentPage.value = 1
  fetchBranches()
})

watch([currentPage, perPage], () => {
  fetchBranches()
})

// ========== Modal Operations ==========
const openAdd = () => {
  selectedBranchId.value = null
  showModal.value = true
}

const openEdit = (id: number) => {
  selectedBranchId.value = id
  showModal.value = true
}

const confirmDelete = async (id: number) => {
  try {
    // Check for references first (simplified for now, using a checkOnly parameter)
    const res = await api.remove<any>('/branches', id, { params: { checkOnly: 'true' } })
    
    if (res.success && res.message === 'FOUND_REFERENCES') {
      const refs = res.data.references
      const canHard = res.data.canHardDelete
      
      alert.show({
        title: 'ຢືນຢັນການລຶບສາຂາ',
        message: 'ກະລຸນາເລືອກຮູບແບບການລຶບທີ່ທ່ານຕ້ອງການ:',
        type: 'warning',
        customButtons: [
          {
            text: 'ປິດການໃຊ້ງານ (Soft Delete)',
            class: 'bg-amber-500 text-white hover:bg-amber-600 px-4 py-2 rounded-xl font-bold text-xs transition-all shadow-sm',
            action: async () => {
              await api.patch(`/branches/${id}/soft-delete`)
              fetchBranches()
              toast.success('ປິດການໃຊ້ງານສາຂາສຳເລັດ')
            }
          },
          {
            text: 'ລຶບຖາວອນ (Hard Delete)',
            class: `${canHard ? 'bg-rose-500 text-white hover:bg-rose-600 shadow-sm' : 'bg-slate-200 text-slate-400 cursor-not-allowed'} px-4 py-2 rounded-xl font-bold text-xs transition-all`,
            action: async () => {
              if (!canHard) return
              
              const hasAny = refs.requisitions > 0
              if (hasAny) {
                setTimeout(() => {
                  alert.show({
                    title: 'ຢືນຢັນລຶບລາຍການທີ່ຕິດພັນ',
                    message: 'ສາຂານີ້ມີຂໍ້ມູນໃບສະເໜີເບີກຕິດພັນຢູ່. ຖ້າທ່ານລຶບຖາວອນ ຂໍ້ມູນເຫຼົ່ານັ້ນຈະຖືກລຶບອອກນຳ. ທ່ານແນ່ໃຈແທ້ບໍ?',
                    type: 'error',
                    confirmText: 'ຢືນຢັນລຶບທັງໝົດ',
                    onConfirm: async () => {
                      await api.remove('/branches', id, { params: { force: 'true' } })
                      fetchBranches()
                      toast.success('ລຶບສາຂາ ແລະ ຂໍ້ມູນທີ່ກ່ຽວຂ້ອງສຳເລັດ')
                    }
                  })
                }, 300)
              } else {
                await api.remove('/branches', id, { params: { force: 'true' } })
                fetchBranches()
                toast.success('ລຶບສາຂາຖາວອນສຳເລັດ')
              }
            }
          }
        ],
        html: `
          <div class="mt-4 text-left p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner">
            <p class="text-[10px] font-black text-slate-400 uppercase mb-3 tracking-widest flex items-center gap-2">
              <span class="w-2 h-2 bg-amber-400 rounded-full animate-pulse"></span>
              ຂໍ້ມູນທີ່ຕິດພັນໃນລະບົບ
            </p>
            <div class="grid grid-cols-1 gap-2">
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ໃບສະເໜີເບີກ:</span>
                <span class="text-xs font-bold ${refs.requisitions > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.requisitions}</span>
              </div>
            </div>
          </div>
        `,
        cancelText: 'ຍົກເລີກ',
        onCancel: () => {}
      })
      return
    }
    
    // Default confirmation if no references found or directly allowed
    alert.show({
        title: 'ຢືນຢັນການລຶບ',
        message: 'ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບສາຂານີ້? ຂໍ້ມູນນີ້ຈະບໍ່ສາມາດກູ້ຄືນໄດ້.',
        type: 'error',
        confirmText: 'ຢືນຢັນລຶບ',
        onConfirm: async () => {
            await api.remove('/branches', id)
            fetchBranches()
            toast.success('ລຶບສາຂາສຳເລັດ')
        }
    })
  } catch (err: any) {
    alert.error(err.response?.data?.message || 'ບໍ່ສາມາດລຶບໄດ້')
  }
}

const route = useRoute()

onMounted(() => {
  if (route.query.search) {
    search.value = String(route.query.search)
  }
  fetchBranches()
})
</script>

<template>
  <div class="space-y-5 font-lao pb-10">
    <!-- Page Header (Standardized Raw Style) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-primary/5 rounded-xl border border-primary/10 shadow-sm transition-transform">
          <Building class="w-5 h-5 text-primary shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-primary tracking-tight leading-tight uppercase">ຈັດການສາຂາ/ຈຸດບໍລິການ (Branch Management)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ບໍລິຫານຈັດການຂໍ້ມູນສາຂາປາຍທາງ ແລະ ຈຸດບໍລິການຕ່າງໆ</p>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <button
          @click="openAdd"
          class="btn-primary flex items-center gap-2 text-xs uppercase tracking-widest"
        >
          <Plus class="w-4 h-4" />
          ເພີ່ມສາຂາໃໝ່
        </button>
      </div>
    </div>

    <!-- Filters & Search Bar -->
    <div class="bg-white rounded-xl p-4 shadow-sm border border-gray-300 font-sans mx-1">
      <div class="flex flex-col md:flex-row gap-4">
        <div class="relative flex-grow group">
          <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none group-focus-within:text-primary transition-colors" />
          <input
            v-model="search"
            type="text"
            placeholder="ຄົ້ນຫາຊື່ສາຂາ ຫຼື ລະຫັດ..."
            class="w-full pl-10 pr-4 py-3 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all"
          />
        </div>
      </div>
    </div>

    <!-- Data Table -->
    <div class="table-container transition-all hover:shadow-xl hover:shadow-gray-200/50">
      <div class="overflow-x-auto custom-scrollbar">
        <table class="table-modern">
          <thead>
            <tr class="italic">
              <th class="cursor-pointer hover:text-primary transition-colors" @click="toggleSort('id')">
                <div class="flex items-center gap-2">
                  ID
                  <ArrowUpDown v-if="sortBy !== 'id'" class="w-3 h-3 opacity-30" />
                  <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                  <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="cursor-pointer hover:text-primary transition-colors" @click="toggleSort('code')">
                <div class="flex items-center gap-2">
                   ລະຫັດສາຂາ
                   <ArrowUpDown v-if="sortBy !== 'code'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="cursor-pointer hover:text-primary transition-colors" @click="toggleSort('name')">
                <div class="flex items-center gap-2">
                   ຊື່ສາຂາ/ຈຸດບໍລິການ
                   <ArrowUpDown v-if="sortBy !== 'name'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="hidden md:table-cell">ເບີໂທຕິດຕໍ່</th>
              <th class="hidden sm:table-cell">ທີ່ຕັ້ງ</th>
              <th class="text-center">ສະຖານະ</th>
              <th class="text-center w-32">ຈັດການ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-50">
            <template v-if="loading && branches.length === 0">
               <tr v-for="i in perPage" :key="i" class="animate-pulse">
                  <td colspan="7" class="px-5 py-4"><div class="h-10 bg-slate-50 rounded-xl w-full"></div></td>
               </tr>
            </template>
            <tr v-for="br in branches" :key="br.id ?? 0" class="hover:bg-primary/[0.01] transition-colors group cursor-pointer" @click="openEdit(br.id!)">
              <td class="px-5 py-4 text-xs font-black text-slate-400 tracking-tighter tabular-nums">{{ br.id }}</td>
              <td class="px-5 py-4">
                <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-xl shadow-sm leading-none group-hover:bg-white transition-colors">
                   <Hash class="w-3.5 h-3.5 text-primary/40" />
                   <span class="text-[11px] font-black text-primary uppercase tracking-widest">{{ br.code || '---' }}</span>
                </div>
              </td>
              <td class="px-5 py-4">
                 <div class="flex flex-col gap-1">
                    <span class="font-black text-slate-900 text-xs uppercase tracking-tight group-hover:text-primary transition-colors leading-none">{{ br.name }}</span>
                    <div class="flex items-center gap-1 text-[10px] text-slate-400 font-black uppercase tracking-widest italic opacity-50">
                       <LayoutGrid class="w-3 h-3" />
                       Service Point
                    </div>
                 </div>
              </td>
              <td class="px-5 py-4 hidden md:table-cell">
                <div v-if="br.phone" class="flex items-center gap-2 text-xs font-black text-slate-500 font-mono tracking-tighter leading-none">
                   <Phone class="w-3.5 h-3.5 text-slate-300" />
                   {{ br.phone }}
                </div>
                <span v-else class="text-slate-300">---</span>
              </td>
              <td class="px-5 py-4 hidden sm:table-cell max-w-xs">
                <div class="flex items-start gap-2">
                   <MapPin class="w-3.5 h-3.5 text-slate-200 shrink-0 mt-0.5" />
                   <span class="text-[11px] text-slate-500 font-bold leading-tight line-clamp-2 italic opacity-80 leading-relaxed">{{ br.address || '---' }}</span>
                </div>
              </td>
              <td class="px-5 py-4 text-center">
                <span :class="br.isActive ? 'bg-emerald-50 text-emerald-600 border-emerald-100 shadow-sm shadow-emerald-100/30' : 'bg-slate-50 text-slate-400 border-slate-100 opacity-50'" class="px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all">
                   <div class="flex items-center gap-2">
                     <div class="w-1.5 h-1.5 rounded-full" :class="br.isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'"></div>
                     {{ br.isActive ? 'ເປີດໃຊ້ງານ' : 'ປິດໃຊ້ງານ' }}
                   </div>
                </span>
              </td>
              <td class="px-5 py-4 text-center border-l border-slate-50/50" @click.stop>
                <div class="flex items-center justify-center gap-2">
                  <button @click="openEdit(br.id!)" class="p-2.5 bg-slate-50 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-xl transition-all shadow-sm border border-transparent hover:border-primary/20 transform active:scale-95"><Edit3 class="w-4 h-4 shadow-sm" /></button>
                  <button @click="confirmDelete(br.id!)" class="p-2.5 bg-slate-50 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all shadow-sm border border-transparent hover:border-rose-200 transform active:scale-95"><Trash2 class="w-4 h-4 shadow-sm" /></button>
                </div>
              </td>
            </tr>
            <tr v-if="branches.length === 0 && !loading">
              <td colspan="7" class="px-5 py-24 text-center">
                <div class="flex flex-col items-center gap-4 opacity-20 group hover:opacity-100 transition-opacity">
                  <Building class="w-20 h-20 text-slate-300 group-hover:scale-110 transition-transform duration-700" />
                  <p class="text-[11px] font-black uppercase tracking-[0.4em] italic leading-none">ບໍ່ມີຂໍ້ມູນສາຂາທີ່ຈະສະແດງ</p>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="totalItems > 0" class="border-t border-slate-100 px-5 py-3 bg-slate-50/20">
        <UiPagination
          v-model:current-page="currentPage"
          :total-pages="totalPages"
          :total-items="totalItems"
          :items-per-page="perPage"
          @update:current-page="currentPage = $event"
          @update:items-per-page="(v: number) => { perPage = v; currentPage = 1; fetchBranches() }"
        />
      </div>
    </div>

    <!-- Branch Modal -->
    <BranchModal :show="showModal" :id="selectedBranchId" @close="showModal = false" @saved="fetchBranches" />
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  height: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(var(--primary-rgb), 0.1);
  border-radius: 10px;
}
</style>
