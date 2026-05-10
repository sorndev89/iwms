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
  Package, 
  Filter, 
  ArrowUpDown,
  ChevronUp,
  ChevronDown,
  Layers,
  Ruler,
  Barcode,
  Copy,
  Upload,
  FileSpreadsheet
} from 'lucide-vue-next'
import MaterialModal from '~/components/MasterData/MaterialModal.vue'
import MaterialImportModal from '~/components/MasterData/MaterialImportModal.vue'
import { usePermission } from '~/composables/usePermission'
import { useFormatter } from '~/composables/useFormatter'
const { formatNumber, formatCurrency } = useFormatter()

definePageMeta({ 
  layout: 'default',
  permission: 'materials.view'
})

const api = useApiStore()
const alert = useAlertStore()
const toast = useToastStore()
const { can } = usePermission()

interface Category {
  id: number
  name: string
}

interface Unit {
  id: number
  name: string
}

interface Material {
  id: number | null
  name_la?: string
  nameLa?: string
  name_en?: string
  nameEn?: string
  barcode?: string
  avg_cost?: number
  avgCost?: number
  expiryDate?: string
  expiry_date?: string
  requires_lot_number?: boolean
  requiresLotNumber?: boolean
  track_expiry_date?: boolean
  trackExpiryDate?: boolean
  costing_method?: string
  costingMethod?: string
  category?: Category
  unit?: Unit
  image?: string
}

// ========== State ==========
const materials = ref<Material[]>([])
const loading = ref(false)
const categories = ref<Category[]>([])

// Pagination & Sorting
const currentPage = ref(1)
const perPage = ref(10)
const totalItems = ref(0)
const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / perPage.value)))

const sortBy = ref('id')
const sortDirection = ref<'asc' | 'desc'>('desc')

// Search & Filter
const search = ref('')
const debouncedSearch = useDebounce(search, 500)
const filterCategoryId = ref<number | null>(null)
const filterWarehouseId = ref<number | null>(null)
const warehouses = ref<any[]>([])

// Modal State
const showModal = ref(false)
const showImportModal = ref(false)
const selectedId = ref<number | null>(null)
const isCopy = ref(false)

// ========== Fetch Data ==========
const fetchMaterials = async (): Promise<void> => {
  loading.value = true
  try {
    const res = await api.get<{ data: Material[], meta: { total: number } }>('/materials', {
      page: currentPage.value,
      per_page: perPage.value,
      search: debouncedSearch.value,
      category_id: filterCategoryId.value,
      warehouse_id: filterWarehouseId.value,
      filter_by_warehouse: !!filterWarehouseId.value,
      sort_by: sortBy.value,
      sort_direction: sortDirection.value
    })
    
    if (res) {
      materials.value = res.data || []
      totalItems.value = res.meta?.total || 0
    }
  } catch (err) {
    console.error('Fetch materials error:', err)
  } finally {
    loading.value = false
  }
}

const fetchDropdowns = async (): Promise<void> => {
  try {
    const [catRes, whRes] = await Promise.all([
      api.get<{ data: Category[] }>('/categories', { per_page: 999 }),
      api.get<{ data: any[] }>('/warehouses', { per_page: 999 })
    ])
    
    if (catRes) categories.value = catRes.data || []
    if (whRes) warehouses.value = whRes.data || []
  } catch (err) {
    console.error('Fetch dropdowns error:', err)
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
  fetchMaterials()
}

// ========== Watchers ==========
watch([debouncedSearch, filterCategoryId, filterWarehouseId], () => {
  currentPage.value = 1
  fetchMaterials()
})

watch([currentPage, perPage], () => {
  fetchMaterials()
})

// ========== Operations ==========
const openAdd = () => {
  selectedId.value = null
  isCopy.value = false
  showModal.value = true
}

const openEdit = (id: number) => {
  selectedId.value = id
  isCopy.value = false
  showModal.value = true
}

const openCopy = (id: number) => {
  selectedId.value = id
  isCopy.value = true
  showModal.value = true
}

const confirmDelete = async (id: number) => {
  try {
    // First call just to check references and get the dialog data
    const res = await api.remove<any>('/materials', id, { params: { checkOnly: 'true' } })
    
    if (res.success && res.message === 'FOUND_REFERENCES') {
      const refs = res.data.references
      const canHard = res.data.canHardDelete
      
      alert.show({
        title: 'ຢືນຢັນການລຶບວັດສະດຸ',
        message: 'ກະລຸນາເລືອກຮູບແບບການລຶບທີ່ທ່ານຕ້ອງການ:',
        type: 'warning',
        customButtons: [
          {
            text: 'ປິດການໃຊ້ງານ (Soft Delete)',
            class: 'bg-amber-500 text-white hover:bg-amber-600 px-4 py-2 rounded-xl font-bold text-xs transition-all shadow-sm',
            action: async () => {
              await api.patch(`/materials/${id}/soft-delete`)
              fetchMaterials()
              toast.success('ປິດການໃຊ້ງານວັດສະດຸສຳເລັດ')
            }
          },
          {
            text: 'ລຶບຖາວອນ (Hard Delete)',
            class: `${canHard ? 'bg-rose-500 text-white hover:bg-rose-600 shadow-sm' : 'bg-slate-200 text-slate-400 cursor-not-allowed'} px-4 py-2 rounded-xl font-bold text-xs transition-all`,
            action: async () => {
              if (!canHard) return
              
              const hasAny = refs.stock > 0 || refs.transactions > 0
              if (hasAny) {
                // Secondary confirmation for linked items
                setTimeout(() => {
                  alert.show({
                    title: 'ຢືນຢັນລຶບລາຍການທີ່ຕິດພັນ',
                    message: 'ວັດສະດຸນີ້ມີຂໍ້ມູນສະຕ໋ອກ ຫຼື ທຸລະກຳຕິດພັນຢູ່. ຖ້າທ່ານລຶບຖາວອນ ຂໍ້ມູນເຫຼົ່ານັ້ນຈະຖືກລຶບອອກນຳ. ທ່ານແນ່ໃຈແທ້ບໍ?',
                    type: 'error',
                    confirmText: 'ຢືນຢັນລຶບທັງໝົດ',
                    onConfirm: async () => {
                      await api.remove('/materials', id, { params: { force: 'true' } })
                      fetchMaterials()
                      toast.success('ລຶບວັດສະດຸ ແລະ ຂໍ້ມູນທີ່ກ່ຽວຂ້ອງສຳເລັດ')
                    }
                  })
                }, 300)
              } else {
                await api.remove('/materials', id, { params: { force: 'true' } })
                fetchMaterials()
                toast.success('ລຶບວັດສະດຸຖາວອນສຳເລັດ')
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
                <span class="text-[11px] text-slate-500 font-medium">ສະຕ໋ອກ:</span>
                <span class="text-xs font-bold ${refs.stock > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.stock}</span>
              </div>
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ທຸລະກຳ:</span>
                <span class="text-xs font-bold ${refs.transactions > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.transactions}</span>
              </div>
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ໃບສັ່ງຊື້:</span>
                <span class="text-xs font-bold ${refs.purchaseOrders > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.purchaseOrders}</span>
              </div>
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ໃບເບີກ:</span>
                <span class="text-xs font-bold ${refs.requisitions > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.requisitions}</span>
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
    
    // No references found -> Ask for simple confirmation before actual delete
    alert.show({
      title: 'ຢືນຢັນການລຶບ',
      message: 'ທ່ານແນ່ໃຈແທ້ບໍວ່າຕ້ອງການລຶບວັດສະດຸນີ້?',
      type: 'warning',
      confirmText: 'ຢືນຢັນລຶບ',
      onConfirm: async () => {
        await api.remove('/materials', id)
        fetchMaterials()
        toast.success('ລຶບວັດສະດຸສຳເລັດ')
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
  fetchMaterials()
  fetchDropdowns()
})
</script>

<template>
  <div class="space-y-5 font-lao">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 px-1">
      <div>
        <h1 class="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
          <div class="p-1.5 bg-primary rounded-xl text-white shadow-lg shadow-primary/20">
            <Package class="w-5 h-5" />
          </div>
          ລາຍການວັດສະດຸ
        </h1>
        <p class="text-slate-500 text-xs mt-1.5 font-medium italic">ຈັດການຂໍ້ມູນວັດສະດຸ, ສິນຄ້າ ແລະ ອັດຕາຕົ້ນທຶນທັງໝົດໃນລະບົບ</p>
      </div>
      <div class="flex items-center gap-2">
        <button
          v-if="can('materials.import')"
          @click="showImportModal = true"
          class="inline-flex items-center gap-1.5 px-4 py-2 bg-white text-slate-700 text-xs font-black rounded-xl border border-slate-200 hover:bg-slate-50 transition-all shadow-sm hover:shadow-md uppercase tracking-widest"
        >
          <Upload class="w-4 h-4 text-emerald-500" />
          ນຳເຂົ້າຂໍ້ມູນ
        </button>
        <button
          v-if="can('materials.create')"
          @click="openAdd"
          class="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-white text-xs font-black rounded-xl hover:bg-primary/90 transition-all shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5 uppercase tracking-widest"
        >
          <Plus class="w-4 h-4" />
          ເພີ່ມວັດສະດຸໃໝ່
        </button>
      </div>
    </div>

    <!-- Filters & Search Bar -->
    <div class="bg-white rounded-xl p-4 shadow-sm border border-gray-300 font-sans mx-1">
      <div class="flex flex-col md:flex-row gap-4">
        <!-- Search -->
        <div class="relative flex-grow group">
          <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none group-focus-within:text-primary transition-colors" />
          <input
            v-model="search"
            type="text"
            placeholder="ຄົ້ນຫາຊື່ວັດສະດຸ, ບາໂຄດ..."
            class="w-full pl-10 pr-4 py-3 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all"
          />
        </div>

        <!-- Category Filter -->
        <div class="w-full md:w-48 relative">
          <select
            v-model="filterCategoryId"
            class="w-full px-4 py-3 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all appearance-none cursor-pointer"
          >
            <option :value="null">ທຸກໝວດໝູ່</option>
            <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
          </select>
          <ChevronDown class="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
        </div>

        <!-- Warehouse Filter -->
        <div class="w-full md:w-48 relative">
          <select
            v-model="filterWarehouseId"
            class="w-full px-4 py-3 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all appearance-none cursor-pointer"
          >
            <option :value="null">ທຸກສາງ</option>
            <option v-for="wh in warehouses" :key="wh.id" :value="wh.id">{{ wh.name }}</option>
          </select>
          <ChevronDown class="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
        </div>
      </div>
    </div>

    <!-- Data Table -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-300 overflow-hidden font-sans mx-1 transition-all hover:shadow-md hover:shadow-slate-100/50">
      <div class="overflow-x-auto">
        <table class="w-full text-xs text-left">
          <thead>
            <tr class="bg-slate-50/80 border-b border-slate-200">
              <th class="px-5 py-4 w-16 text-xs font-black text-slate-500 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors" @click="toggleSort('id')">
                <div class="flex items-center gap-1">
                  ID
                  <ArrowUpDown v-if="sortBy !== 'id'" class="w-3 h-3 opacity-30" />
                  <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                  <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="px-5 py-4 w-16 text-center text-xs font-black text-slate-500 uppercase tracking-widest">ຮູບພາບ</th>
              <th class="px-5 py-4 text-xs font-black text-slate-500 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors" @click="toggleSort('name_la')">
                 <div class="flex items-center gap-1">
                   ຊື່ວັດສະດຸ
                   <ArrowUpDown v-if="sortBy !== 'name_la'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                 </div>
              </th>
              <th class="px-5 py-4 text-xs font-black text-slate-500 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors hidden sm:table-cell" @click="toggleSort('category_name')">
                <div class="flex items-center gap-1">
                   ໝວດໝູ່
                   <ArrowUpDown v-if="sortBy !== 'category_name'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="px-5 py-4 text-xs font-black text-slate-500 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors" @click="toggleSort('unit_name')">
                <div class="flex items-center gap-1">
                   ຫົວໜ່ວຍ
                   <ArrowUpDown v-if="sortBy !== 'unit_name'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th v-if="can('dashboard.valuation')" class="px-5 py-4 text-right text-xs font-black text-slate-500 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors" @click="toggleSort('avg_cost')">
                <div class="flex items-center justify-end gap-1">
                   ຕົ້ນທຶນ
                   <ArrowUpDown v-if="sortBy !== 'avg_cost'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="px-5 py-4 text-center text-xs font-black text-slate-500 uppercase tracking-widest hidden lg:table-cell">ການຕິດຕາມ</th>
              <th class="px-5 py-4 text-center text-xs font-black text-slate-500 uppercase tracking-widest w-32">ຈັດການ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <template v-if="loading && materials.length === 0">
               <tr v-for="i in perPage" :key="i" class="animate-pulse">
                  <td colspan="8" class="px-5 py-4"><div class="h-4 bg-slate-100 rounded-full w-full"></div></td>
               </tr>
            </template>
            <tr v-for="m in materials" :key="m.id ?? 0" class="hover:bg-primary/[0.01] transition-colors group">
              <td class="px-5 py-4 font-black text-slate-400 text-xs tabular-nums">{{ m.id }}</td>
              <td class="px-5 py-4 text-center">
                <div class="flex items-center justify-center">
                  <div v-if="m.image" class="w-10 h-10 rounded-xl overflow-hidden border border-slate-200 shadow-sm">
                    <img :src="m.image" class="w-full h-full object-cover" alt="material" />
                  </div>
                  <div v-else class="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center">
                    <Package class="w-5 h-5 text-slate-300" />
                  </div>
                </div>
              </td>
              <td class="px-5 py-4">
                <div class="flex flex-col max-w-[250px]">
                  <span class="font-bold text-slate-900 tracking-tight text-[13px] truncate">{{ m.name_la || m.nameLa }}</span>
                  <div class="flex items-center gap-2 mt-1">
                    <span v-if="m.expiryDate || m.expiry_date" class="text-[10px] px-1.5 py-0.5 bg-rose-50 text-rose-500 rounded-lg font-black uppercase tracking-tighter border border-rose-100/50">EXP: {{ (m.expiryDate || m.expiry_date || '').split('T')[0] }}</span>
                  </div>
                  <div v-if="m.barcode" class="mt-1.5 flex items-center gap-1 opacity-60">
                    <Barcode class="w-3 h-3 text-slate-600" />
                    <span class="text-[10px] font-mono font-bold text-slate-600 uppercase">{{ m.barcode }}</span>
                  </div>
                </div>
              </td>
              <td class="px-5 py-4 hidden sm:table-cell">
                <div class="inline-flex items-center gap-1.5 px-2 py-1 bg-blue-50/50 rounded-lg border border-blue-100/50">
                   <Layers class="w-3 h-3 text-blue-400" />
                   <span class="text-[10px] font-black text-blue-500 uppercase tracking-tight">{{ m.category?.name || 'Unknown' }}</span>
                </div>
              </td>
              <td class="px-5 py-4">
                <div class="inline-flex items-center gap-1.5 px-2 py-1 bg-slate-50 rounded-lg border border-slate-200">
                   <Ruler class="w-3 h-3 text-slate-500" />
                   <span class="text-[10px] font-bold text-slate-500 uppercase">{{ m.unit?.name || '---' }}</span>
                </div>
              </td>
              <td v-if="can('dashboard.valuation')" class="px-5 py-4 text-right">
                <div class="flex flex-col items-end">
                    <span class="font-black text-primary text-sm leading-none tabular-nums tracking-tighter">{{ formatCurrency(m.avg_cost || m.avgCost || 0) }}</span>
                   <span class="text-[10px] text-slate-400 font-black uppercase mt-1 tracking-widest">ກີບ / {{ m.unit?.name || 'ຫົວໜ່ວຍ' }}</span>
                </div>
              </td>
              <td class="px-5 py-4 text-center hidden lg:table-cell">
                <div class="flex flex-wrap items-center justify-center gap-1">
                   <span v-if="m.requires_lot_number || m.requiresLotNumber" class="px-1.5 py-0.5 bg-emerald-50 text-emerald-500 rounded-lg text-[10px] font-black border border-emerald-100 tracking-tighter uppercase transition-all">LOT</span>
                   <span v-if="m.track_expiry_date || m.trackExpiryDate" class="px-1.5 py-0.5 bg-amber-50 text-amber-500 rounded-lg text-[10px] font-black border border-amber-100 tracking-tighter uppercase transition-all">EXP</span>
                   <span v-if="(m.costing_method || m.costingMethod) === 'weighted_average'" class="px-1.5 py-0.5 bg-slate-50 text-slate-500 rounded-lg text-[10px] font-black border border-slate-200 tracking-tighter uppercase">WAC</span>
                </div>
              </td>
              <td class="px-5 py-4 text-center">
                <div class="flex items-center justify-center gap-1">
                  <button v-if="can('materials.edit')" @click="openCopy(m.id!)" class="p-2 bg-slate-50 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-xl transition-all" title="ກ໊ອບປີ້"><Copy class="w-4 h-4" /></button>
                  <button v-if="can('materials.edit')" @click="openEdit(m.id!)" class="p-2 bg-slate-50 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-xl transition-all" title="ແກ້ໄຂ"><Edit3 class="w-4 h-4" /></button>
                  <button v-if="can('materials.delete')" @click="confirmDelete(m.id!)" class="p-2 bg-slate-50 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all" title="ລຶບ"><Trash2 class="w-4 h-4" /></button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="totalItems > 0" class="border-t border-slate-50 px-5 py-3 bg-slate-50/20">
        <UiPagination
          :current-page="currentPage"
          :total-pages="totalPages"
          :total-items="totalItems"
          :items-per-page="perPage"
          @update:current-page="currentPage = $event"
          @update:items-per-page="(v: number) => { perPage = v; currentPage = 1; fetchMaterials() }"
        />
      </div>
    </div>

    <!-- Material Modal -->
    <MaterialModal 
      :show="showModal" 
      :id="selectedId" 
      :is-copy="isCopy"
      @close="showModal = false" 
      @saved="fetchMaterials" 
    />

    <!-- Import Modal -->
    <MaterialImportModal
      :show="showImportModal"
      @close="showImportModal = false"
      @imported="fetchMaterials"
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
