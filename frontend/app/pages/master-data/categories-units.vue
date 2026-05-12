<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { useApiStore } from '~/stores/api'
import { useDebounce } from '~/composables/useDebounce'
import { useAlertStore } from '~/stores/alert'
import { useToastStore } from '~/stores/toast'
import { 
  Layers, 
  Ruler, 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  Package,
  ArrowUpDown,
  ChevronUp,
  ChevronDown
} from 'lucide-vue-next'
import CategoryModal from '~/components/MasterData/CategoryModal.vue'
import UnitModal from '~/components/MasterData/UnitModal.vue'

definePageMeta({ layout: 'default' })

const api = useApiStore()
const alert = useAlertStore()
const toast = useToastStore()

// ==========================================
// ========== 1. CATEGORIES STATE ==========
// ==========================================
interface Category {
  id: number | null
  name: string
  accountId?: number | null
  account?: any
}

interface Unit {
  id: number | null
  name: string
  abbreviation?: string
}

const catItems = ref<Category[]>([])
const catLoading = ref(false)
const catSearch = ref('')
const debouncedCatSearch = useDebounce(catSearch, 500)
const catPage = ref(1)
const catPerPage = ref(10)
const catTotal = ref(0)
const catTotalPages = computed(() => Math.max(1, Math.ceil(catTotal.value / catPerPage.value)))

const catSortBy = ref('id')
const catSortDirection = ref<'asc' | 'desc'>('asc')

const showCatModal = ref(false)
const selectedCatId = ref<number | null>(null)

const fetchCategories = async (): Promise<void> => {
  catLoading.value = true
  try {
    const res = await api.get<{ data: Category[], meta: { total: number } }>('/categories', {
      page: catPage.value,
      per_page: catPerPage.value,
      search: debouncedCatSearch.value,
      sort_by: catSortBy.value,
      sort_direction: catSortDirection.value
    })
    catItems.value = res.data || []
    catTotal.value = res.meta?.total || 0
  } finally { catLoading.value = false }
}

const toggleCatSort = (column: string) => {
  if (catSortBy.value === column) {
    catSortDirection.value = catSortDirection.value === 'asc' ? 'desc' : 'asc'
  } else {
    catSortBy.value = column
    catSortDirection.value = 'asc'
  }
  fetchCategories()
}

const openCatAdd = () => { 
  selectedCatId.value = null
  showCatModal.value = true 
}

const openCatEdit = (id: number) => { 
  selectedCatId.value = id
  showCatModal.value = true 
}

const confirmDeleteCat = async (id: number) => {
  try {
    const res = await api.remove<any>('/categories', id, { params: { checkOnly: 'true' } })
    
    if (res.success && res.message === 'FOUND_REFERENCES') {
      const refs = res.data.references
      const canHard = res.data.canHardDelete
      
      alert.show({
        title: 'ຢືນຢັນການລຶບໝວດໝູ່',
        message: 'ກະລຸນາເລືອກຮູບແບບການລຶບທີ່ທ່ານຕ້ອງການ:',
        type: 'warning',
        customButtons: [
          {
            text: 'ປິດການໃຊ້ງານ (Soft Delete)',
            class: 'bg-amber-500 text-white hover:bg-amber-600 px-4 py-2 rounded-xl font-bold text-xs transition-all shadow-sm',
            action: async () => {
              await api.patch(`/categories/${id}/soft-delete`)
              fetchCategories()
              toast.success('ປິດການໃຊ້ງານໝວດໝູ່ສຳເລັດ')
            }
          },
          {
            text: 'ລຶບຖາວອນ (Hard Delete)',
            class: `${canHard ? 'bg-rose-500 text-white hover:bg-rose-600 shadow-sm' : 'bg-slate-200 text-slate-400 cursor-not-allowed'} px-4 py-2 rounded-xl font-bold text-xs transition-all`,
            action: async () => {
              if (!canHard) return
              
              const hasAny = refs.materials > 0
              if (hasAny) {
                setTimeout(() => {
                  alert.show({
                    title: 'ຢືນຢັນລຶບລາຍການທີ່ຕິດພັນ',
                    message: 'ໝວດໝູ່ນີ້ມີຂໍ້ມູນວັດສະດຸຕິດພັນຢູ່. ຖ້າທ່ານລຶບຖາວອນ ຂໍ້ມູນເຫຼົ່ານັ້ນຈະຖືກລຶບອອກນຳ. ທ່ານແນ່ໃຈແທ້ບໍ?',
                    type: 'error',
                    confirmText: 'ຢືນຢັນລຶບທັງໝົດ',
                    onConfirm: async () => {
                      await api.remove('/categories', id, { params: { force: 'true' } })
                      fetchCategories()
                      toast.success('ລຶບໝວດໝູ່ ແລະ ຂໍ້ມູນທີ່ກ່ຽວຂ້ອງສຳເລັດ')
                    }
                  })
                }, 300)
              } else {
                await api.remove('/categories', id, { params: { force: 'true' } })
                fetchCategories()
                toast.success('ລຶບໝວດໝູ່ຖາວອນສຳເລັດ')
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
                <span class="text-[11px] text-slate-500 font-medium">ວັດສະດຸ:</span>
                <span class="text-xs font-bold ${refs.materials > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.materials}</span>
              </div>
            </div>
            ${!canHard ? '<p class="mt-3 text-[10px] text-rose-500 font-bold italic leading-tight">* ບໍ່ສາມາດລຶບຖາວອນໄດ້ ເນື່ອງຈາກມີເອກະສານອ້າງອີງທີ່ສຳຄັນ</p>' : ''}
          </div>
        `,
        cancelText: 'ຍົກເລີກ',
        onCancel: () => {}
      })
      return
    }
    
    fetchCategories()
    toast.success('ລຶບໝວດໝູ່ສຳເລັດ')
  } catch (err: any) {
    alert.error(err.response?.data?.message || 'ບໍ່ສາມາດລຶບໄດ້')
  }
}

// ==========================================
// ========== 2. UNITS STATE ================
// ==========================================
const unitItems = ref<Unit[]>([])
const unitLoading = ref(false)
const unitSearch = ref('')
const debouncedUnitSearch = useDebounce(unitSearch, 500)
const unitPage = ref(1)
const unitPerPage = ref(10)
const unitTotal = ref(0)
const unitTotalPages = computed(() => Math.max(1, Math.ceil(unitTotal.value / unitPerPage.value)))

const unitSortBy = ref('id')
const unitSortDirection = ref<'asc' | 'desc'>('asc')

const showUnitModal = ref(false)
const selectedUnitId = ref<number | null>(null)

const fetchUnits = async (): Promise<void> => {
  unitLoading.value = true
  try {
    const res = await api.get<{ data: Unit[], meta: { total: number } }>('/units', {
      page: unitPage.value,
      per_page: unitPerPage.value,
      search: debouncedUnitSearch.value,
      sort_by: unitSortBy.value,
      sort_direction: unitSortDirection.value
    })
    unitItems.value = res.data || []
    unitTotal.value = res.meta?.total || 0
  } finally { unitLoading.value = false }
}

const toggleUnitSort = (column: string) => {
  if (unitSortBy.value === column) {
    unitSortDirection.value = unitSortDirection.value === 'asc' ? 'desc' : 'asc'
  } else {
    unitSortBy.value = column
    unitSortDirection.value = 'asc'
  }
  fetchUnits()
}

const openUnitAdd = () => { 
  selectedUnitId.value = null
  showUnitModal.value = true 
}

const openUnitEdit = (id: number) => { 
  selectedUnitId.value = id
  showUnitModal.value = true 
}

const confirmDeleteUnit = async (id: number) => {
  try {
    const res = await api.remove<any>('/units', id, { params: { checkOnly: 'true' } })
    
    if (res.success && res.message === 'FOUND_REFERENCES') {
      const refs = res.data.references
      const canHard = res.data.canHardDelete
      
      alert.show({
        title: 'ຢືນຢັນການລຶບຫົວໜ່ວຍ',
        message: 'ກະລຸນາເລືອກຮູບແບບການລຶບທີ່ທ່ານຕ້ອງການ:',
        type: 'warning',
        customButtons: [
          {
            text: 'ປິດການໃຊ້ງານ (Soft Delete)',
            class: 'bg-amber-500 text-white hover:bg-amber-600 px-4 py-2 rounded-xl font-bold text-xs transition-all shadow-sm',
            action: async () => {
              await api.patch(`/units/${id}/soft-delete`)
              fetchUnits()
              toast.success('ປິດການໃຊ້ງານຫົວໜ່ວຍສຳເລັດ')
            }
          },
          {
            text: 'ລຶບຖາວອນ (Hard Delete)',
            class: `${canHard ? 'bg-rose-500 text-white hover:bg-rose-600 shadow-sm' : 'bg-slate-200 text-slate-400 cursor-not-allowed'} px-4 py-2 rounded-xl font-bold text-xs transition-all`,
            action: async () => {
              if (!canHard) return
              
              const hasAny = refs.materials > 0 || refs.grnItems > 0
              if (hasAny) {
                setTimeout(() => {
                  alert.show({
                    title: 'ຢືນຢັນລຶບລາຍການທີ່ຕິດພັນ',
                    message: 'ຫົວໜ່ວຍນີ້ມີຂໍ້ມູນວັດສະດຸ ຫຼື ລາຍການຮັບຕິດພັນຢູ່. ຖ້າທ່ານລຶບຖາວອນ ຂໍ້ມູນເຫຼົ່ານັ້ນຈະຖືກລຶບອອກນຳ. ທ່ານແນ່ໃຈແທ້ບໍ?',
                    type: 'error',
                    confirmText: 'ຢືນຢັນລຶບທັງໝົດ',
                    onConfirm: async () => {
                      await api.remove('/units', id, { params: { force: 'true' } })
                      fetchUnits()
                      toast.success('ລຶບຫົວໜ່ວຍ ແລະ ຂໍ້ມູນທີ່ກ່ຽວຂ້ອງສຳເລັດ')
                    }
                  })
                }, 300)
              } else {
                await api.remove('/units', id, { params: { force: 'true' } })
                fetchUnits()
                toast.success('ລຶບຫົວໜ່ວຍຖາວອນສຳເລັດ')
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
            <div class="grid grid-cols-2 gap-2">
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ວັດສະດຸ:</span>
                <span class="text-xs font-bold ${refs.materials > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.materials}</span>
              </div>
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ລາຍການຮັບ:</span>
                <span class="text-xs font-bold ${refs.grnItems > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.grnItems}</span>
              </div>
            </div>
            ${!canHard ? '<p class="mt-3 text-[10px] text-rose-500 font-bold italic leading-tight">* ບໍ່ສາມາດລຶບຖາວອນໄດ້ ເນື່ອງຈາກມີເອກະສານອ້າງອີງທີ່ສຳຄັນ</p>' : ''}
          </div>
        `,
        cancelText: 'ຍົກເລີກ',
        onCancel: () => {}
      })
      return
    }
    
    fetchUnits()
    toast.success('ລຶບຫົວໜ່ວຍສຳເລັດ')
  } catch (err: any) {
    alert.error(err.response?.data?.message || 'ບໍ່ສາມາດລຶບໄດ້')
  }
}

// ========== Watchers & Lifecycle ==========
watch(debouncedCatSearch, () => { catPage.value = 1; fetchCategories() })
watch([catPage, catPerPage], fetchCategories)

watch(debouncedUnitSearch, () => { unitPage.value = 1; fetchUnits() })
watch([unitPage, unitPerPage], fetchUnits)

onMounted(() => { fetchCategories(); fetchUnits() })
</script>

<template>
  <div class="space-y-5 font-lao pb-10">
    <!-- Page Header (Standardized Raw Style) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-primary/5 rounded-xl border border-primary/10 shadow-sm transition-transform">
          <Package class="w-5 h-5 text-primary shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-primary tracking-tight leading-tight uppercase">ຈັດການຂໍ້ມູນພື້ນຖານ (Master Data)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ຈັດການໝວດໝູ່ສິນຄ້າ ແລະ ຫົວໜ່ວຍວັດສະດຸທັງໝົດໃນລະບົບໃຫ້ເປັນລະບຽບ</p>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start px-1 font-sans">
      
      <!-- ================= CAT CARD ================= -->
      <section class="bg-white rounded-xl shadow-sm border border-gray-300 overflow-hidden flex flex-col h-[650px] transition-all hover:shadow-md hover:shadow-gray-100/50">
        <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div class="flex items-center gap-2">
            <div class="w-1.5 h-4 bg-primary rounded-full shadow-sm shadow-primary/30"></div>
            <h2 class="text-[11px] font-black text-slate-700 uppercase tracking-[0.2em]">ໝວດໝູ່ (Categories)</h2>
          </div>
          <button @click="openCatAdd" class="w-9 h-9 flex items-center justify-center bg-primary text-white rounded-xl shadow-lg shadow-primary/20 hover:shadow-xl hover:bg-primary/90 transition-all hover:scale-110 active:scale-90 group">
            <Plus class="w-5 h-5 group-hover:scale-110 transition-transform" />
          </button>
        </div>

        <!-- Search Area -->
        <div class="px-5 py-4 border-b border-slate-50 bg-white">
          <div class="relative group">
            <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none group-focus-within:text-primary transition-colors" />
            <input v-model="catSearch" type="text" placeholder="ຄົ້ນຫາໝວດໝູ່..." class="w-full pl-10 pr-4 py-3 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all" />
          </div>
        </div>

        <!-- Table Area -->
        <div class="flex-1 overflow-y-auto custom-scrollbar">
          <table class="w-full text-xs text-left">
            <thead class="sticky top-0 bg-white border-b border-slate-100 z-10 italic">
              <tr class="bg-slate-50/20">
                <th @click="toggleCatSort('id')" class="px-5 py-4 font-black text-[11px] text-slate-500 uppercase tracking-widest w-20 cursor-pointer hover:text-primary transition-colors">
                   <div class="flex items-center gap-1">
                     ID
                     <ArrowUpDown v-if="catSortBy !== 'id'" class="w-3 h-3 opacity-30" />
                     <ChevronUp v-else-if="catSortDirection === 'asc'" class="w-3 h-3 text-primary" />
                     <ChevronDown v-else class="w-3 h-3 text-primary" />
                   </div>
                </th>
                <th @click="toggleCatSort('name')" class="px-0 py-4 font-black text-[11px] text-slate-500 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors">
                  <div class="flex items-center gap-1">
                    ຊື່ລາຍການ
                    <ArrowUpDown v-if="catSortBy !== 'name'" class="w-3 h-3 opacity-30" />
                    <ChevronUp v-else-if="catSortDirection === 'asc'" class="w-3 h-3 text-primary" />
                    <ChevronDown v-else class="w-3 h-3 text-primary" />
                  </div>
                </th>
                <th class="px-5 py-4 font-black text-[11px] text-slate-500 uppercase tracking-widest text-center w-24">ຈັດການ</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="item in (catItems as Category[])" :key="item.id ?? 0" class="group hover:bg-primary/[0.01] transition-colors cursor-pointer" @click="openCatEdit(item.id!)">
                <td class="px-5 py-4 font-black text-slate-400 text-xs tabular-nums">{{ item.id }}</td>
                <td class="px-0 py-4">
                   <div class="flex flex-col">
                     <span class="font-black text-slate-800 tracking-tight text-xs uppercase group-hover:text-primary transition-colors leading-none mb-1">{{ item.name }}</span>
                     <span v-if="item.account" class="text-[10px] text-slate-400 font-bold italic tracking-tighter opacity-70">ACCOUNT: {{ item.account.nameLa }}</span>
                   </div>
                </td>
                <td class="px-5 py-4 text-center border-l border-slate-50/50" @click.stop>
                  <div class="flex items-center justify-center gap-1">
                    <button @click="openCatEdit(item.id!)" class="p-2 bg-slate-50 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-xl transition-all shadow-sm border border-transparent hover:border-primary/20 transform active:scale-95"><Edit3 class="w-4 h-4 shadow-sm" /></button>
                    <button @click="confirmDeleteCat(item.id!)" class="p-2 bg-slate-50 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all shadow-sm border border-transparent hover:border-rose-200 transform active:scale-95"><Trash2 class="w-4 h-4 shadow-sm" /></button>
                  </div>
                </td>
              </tr>
              <template v-if="catLoading && catItems.length === 0">
                <UiSkeleton type="table-row" :count="10" />
              </template>
              <tr v-if="!catLoading && catItems.length === 0">
                <td colspan="3" class="text-center py-24">
                   <div class="flex flex-col items-center gap-3 opacity-20 group hover:opacity-100 transition-opacity italic">
                      <Layers class="w-12 h-12 mb-2 group-hover:scale-110 transition-transform duration-700" />
                      <p class="text-[11px] font-black uppercase tracking-widest">ບໍ່ພົບຂໍ້ມູນໝວດໝູ່</p>
                   </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="px-5 py-3 border-t border-slate-100 bg-slate-50/20">
          <UiPagination 
            v-model:current-page="catPage" 
            :total-pages="catTotalPages" 
            :total-items="catTotal" 
            :items-per-page="catPerPage" 
            @update:current-page="catPage = $event" 
            @update:items-per-page="(v: number) => { catPerPage = v; catPage = 1; fetchCategories() }"
          />
        </div>
      </section>

      <!-- ================= UNIT CARD ================= -->
      <section class="bg-white rounded-xl shadow-sm border border-gray-300 overflow-hidden flex flex-col h-[650px] transition-all hover:shadow-md hover:shadow-gray-100/50">
        <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div class="flex items-center gap-2">
            <div class="w-1.5 h-4 bg-amber-400 rounded-full shadow-sm shadow-amber-400/30"></div>
            <h2 class="text-[11px] font-black text-slate-700 uppercase tracking-[0.2em]">ຫົວໜ່ວຍ (Units)</h2>
          </div>
          <button @click="openUnitAdd" class="w-9 h-9 flex items-center justify-center bg-primary text-white rounded-xl shadow-lg shadow-primary/20 hover:shadow-xl hover:bg-primary/90 transition-all hover:scale-110 active:scale-90 group">
            <Plus class="w-5 h-5 group-hover:scale-110 transition-transform" />
          </button>
        </div>

        <div class="px-5 py-4 border-b border-slate-50 bg-white">
          <div class="relative group">
            <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none group-focus-within:text-primary transition-colors" />
            <input v-model="unitSearch" type="text" placeholder="ຄົ້ນຫາຫົວໜ່ວຍ..." class="w-full pl-10 pr-4 py-3 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all" />
          </div>
        </div>

        <div class="flex-1 overflow-y-auto custom-scrollbar">
          <table class="w-full text-xs text-left">
            <thead class="sticky top-0 bg-white border-b border-slate-100 z-10 italic">
              <tr class="bg-slate-50/20">
                <th @click="toggleUnitSort('id')" class="px-5 py-4 font-black text-[11px] text-slate-500 uppercase tracking-widest w-20 cursor-pointer hover:text-primary transition-colors">
                  <div class="flex items-center gap-1">
                    ID
                    <ArrowUpDown v-if="unitSortBy !== 'id'" class="w-3 h-3 opacity-30" />
                    <ChevronUp v-else-if="unitSortDirection === 'asc'" class="w-3 h-3 text-primary" />
                    <ChevronDown v-else class="w-3 h-3 text-primary" />
                  </div>
                </th>
                <th @click="toggleUnitSort('name')" class="px-0 py-4 font-black text-[11px] text-slate-500 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors">
                  <div class="flex items-center gap-1">
                    ຊື່ລາຍການ
                    <ArrowUpDown v-if="unitSortBy !== 'name'" class="w-3 h-3 opacity-30" />
                    <ChevronUp v-else-if="unitSortDirection === 'asc'" class="w-3 h-3 text-primary" />
                    <ChevronDown v-else class="w-3 h-3 text-primary" />
                  </div>
                </th>
                <th @click="toggleUnitSort('abbreviation')" class="px-4 py-4 font-black text-[11px] text-slate-500 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors">
                  <div class="flex items-center gap-1">
                    ຕົວຫຍໍ້
                    <ArrowUpDown v-if="unitSortBy !== 'abbreviation'" class="w-3 h-3 opacity-30" />
                    <ChevronUp v-else-if="unitSortDirection === 'asc'" class="w-3 h-3 text-primary" />
                    <ChevronDown v-else class="w-3 h-3 text-primary" />
                  </div>
                </th>
                <th class="px-5 py-4 font-black text-[11px] text-slate-500 uppercase tracking-widest text-center w-24">ຈັດການ</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="item in (unitItems as Unit[])" :key="item.id ?? 0" class="group hover:bg-primary/[0.01] transition-colors cursor-pointer" @click="openUnitEdit(item.id!)">
                <td class="px-5 py-4 font-black text-slate-400 text-xs tabular-nums">{{ item.id }}</td>
                <td class="px-0 py-4 font-black text-slate-800 tracking-tight text-xs uppercase group-hover:text-primary transition-colors leading-none">{{ item.name }}</td>
                <td class="px-4 py-4">
                   <div class="inline-flex items-center px-2 py-1 bg-amber-50 text-amber-600 rounded-lg border border-amber-100/50 text-[10px] font-black uppercase tracking-widest italic leading-none opacity-80">
                      {{ item.abbreviation || '---' }}
                   </div>
                </td>
                <td class="px-5 py-4 text-center border-l border-slate-50/50" @click.stop>
                  <div class="flex items-center justify-center gap-1">
                    <button @click="openUnitEdit(item.id!)" class="p-2 bg-slate-50 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-xl transition-all shadow-sm border border-transparent hover:border-primary/20 transform active:scale-95"><Edit3 class="w-4 h-4 shadow-sm" /></button>
                    <button @click="confirmDeleteUnit(item.id!)" class="p-2 bg-slate-50 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all shadow-sm border border-transparent hover:border-rose-200 transform active:scale-95"><Trash2 class="w-4 h-4 shadow-sm" /></button>
                  </div>
                </td>
              </tr>
              <template v-if="unitLoading && unitItems.length === 0">
                <UiSkeleton type="table-row" :count="10" />
              </template>
              <tr v-if="!unitLoading && unitItems.length === 0">
                <td colspan="4" class="text-center py-24">
                   <div class="flex flex-col items-center gap-3 opacity-20 group hover:opacity-100 transition-opacity italic">
                      <Ruler class="w-12 h-12 mb-2 group-hover:scale-110 transition-transform duration-700" />
                      <p class="text-[11px] font-black uppercase tracking-widest">ບໍ່ພົບຂໍ້ມູນຫົວໜ່ວຍ</p>
                   </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="px-5 py-3 border-t border-slate-100 bg-slate-50/20">
          <UiPagination 
            v-model:current-page="unitPage" 
            :total-pages="unitTotalPages" 
            :total-items="unitTotal" 
            :items-per-page="unitPerPage" 
            @update:current-page="unitPage = $event" 
            @update:items-per-page="(v: number) => { unitPerPage = v; unitPage = 1; fetchUnits() }"
          />
        </div>
      </section>
    </div>

    <!-- Modals -->
    <CategoryModal 
      :show="showCatModal" 
      :id="selectedCatId" 
      @close="showCatModal = false" 
      @saved="fetchCategories" 
    />

    <UnitModal 
      :show="showUnitModal" 
      :id="selectedUnitId" 
      @close="showUnitModal = false" 
      @saved="fetchUnits" 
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

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  75% { transform: translateX(4px); }
}
.animate-shake {
  animation: shake 0.4s ease-in-out;
}
</style>

