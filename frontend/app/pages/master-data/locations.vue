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
  MapPin, 
  Building, 
  ArrowUpDown, 
  ChevronUp, 
  ChevronDown,
  Box
} from 'lucide-vue-next'
import LocationModal from '~/components/MasterData/LocationModal.vue'

definePageMeta({ layout: 'default' })

const api = useApiStore()
const alert = useAlertStore()
const toast = useToastStore()

interface Warehouse {
  id: number
  code?: string
  name: string
  location?: string
  is_active?: boolean
}

interface LocationItem {
  id: number | null
  warehouse_id: number | null
  warehouseId?: number | null
  warehouse?: any
  name: string
  code?: string
}

// ========== State ==========
const locations = ref<LocationItem[]>([])
const warehouses = ref<Warehouse[]>([])
const loading = ref(false)

// Pagination & Sorting
const currentPage = ref(1)
const perPage = ref(10)
const totalItems = ref(0)
const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / perPage.value)))

const sortBy = ref('id')
const sortDirection = ref<'asc' | 'desc'>('asc')

// Search & Filter
const search = ref('')
const debouncedSearch = useDebounce(search, 500)
const filterWarehouseId = ref<number | null>(null)

// Modal
const showModal = ref(false)
const selectedLocationId = ref<number | null>(null)

// ========== Fetch Data ==========
const fetchLocations = async (): Promise<void> => {
  loading.value = true
  try {
    const res = await api.get<{ data: LocationItem[], meta: { total: number } }>('/locations', {
      page: currentPage.value,
      per_page: perPage.value,
      search: debouncedSearch.value,
      warehouse_id: filterWarehouseId.value,
      sort_by: sortBy.value,
      sort_direction: sortDirection.value
    })
    locations.value = res.data || []
    totalItems.value = res.meta?.total || 0
  } catch (err) {
    console.error('Fetch locations error:', err)
  } finally {
    loading.value = false
  }
}

const fetchWarehouses = async (): Promise<void> => {
  try {
    const res = await api.get<{ data: Warehouse[] }>('/warehouses', { per_page: 100 })
    warehouses.value = res.data || []
  } catch (err) {
    console.error('Fetch warehouses error:', err)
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
  fetchLocations()
}

// ========== Watchers ==========
watch([debouncedSearch, filterWarehouseId], () => {
  currentPage.value = 1
  fetchLocations()
})

watch([currentPage, perPage], () => {
  fetchLocations()
})

// ========== Modal Operations ==========
const openAdd = () => {
  selectedLocationId.value = null
  showModal.value = true
}

const openEdit = (id: number) => {
  selectedLocationId.value = id
  showModal.value = true
}

const confirmDelete = async (id: number) => {
  try {
    const res = await api.remove<any>('/locations', id, { params: { checkOnly: 'true' } })
    
    if (res.success && res.message === 'FOUND_REFERENCES') {
      const refs = res.data.references
      const canHard = res.data.canHardDelete
      
      alert.show({
        title: 'ຢືນຢັນການລຶບສະຖານທີ່',
        message: 'ກະລຸນາເລືອກຮູບແບບການລຶບທີ່ທ່ານຕ້ອງການ:',
        type: 'warning',
        customButtons: [
          {
            text: 'ປິດການໃຊ້ງານ (Soft Delete)',
            class: 'bg-amber-500 text-white hover:bg-amber-600 px-4 py-2 rounded-xl font-bold text-xs transition-all shadow-sm',
            action: async () => {
              await api.patch(`/locations/${id}/soft-delete`)
              fetchLocations()
              toast.success('ປິດການໃຊ້ງານສະຖານທີ່ສຳເລັດ')
            }
          },
          {
            text: 'ລຶບຖາວອນ (Hard Delete)',
            class: `${canHard ? 'bg-rose-500 text-white hover:bg-rose-600 shadow-sm' : 'bg-slate-200 text-slate-400 cursor-not-allowed'} px-4 py-2 rounded-xl font-bold text-xs transition-all`,
            action: async () => {
              if (!canHard) return
              
              const hasAny = refs.stock > 0 || refs.adjustments > 0 || refs.receipts > 0 || refs.issues > 0 || refs.cycleCounts > 0
              if (hasAny) {
                setTimeout(() => {
                  alert.show({
                    title: 'ຢືນຢັນລຶບລາຍການທີ່ຕິດພັນ',
                    message: 'ສະຖານທີ່ນີ້ມີຂໍ້ມູນສະຕ໋ອກ ຫຼື ທຸລະກຳຕິດພັນຢູ່. ຖ້າທ່ານລຶບຖາວອນ ຂໍ້ມູນເຫຼົ່ານັ້ນຈະຖືກລຶບອອກນຳ. ທ່ານແນ່ໃຈແທ້ບໍ?',
                    type: 'error',
                    confirmText: 'ຢືນຢັນລຶບທັງໝົດ',
                    onConfirm: async () => {
                      await api.remove('/locations', id, { params: { force: 'true' } })
                      fetchLocations()
                      toast.success('ລຶບສະຖານທີ່ ແລະ ຂໍ້ມູນທີ່ກ່ຽວຂ້ອງສຳເລັດ')
                    }
                  })
                }, 300)
              } else {
                await api.remove('/locations', id, { params: { force: 'true' } })
                fetchLocations()
                toast.success('ລຶບສະຖານທີ່ຖາວອນສຳເລັດ')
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
                <span class="text-xs font-bold ${refs.stock > 0 ? 'text-amber-600' : 'text-slate-400'}">${refs.stock}</span>
              </div>
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ປັບປຸງຍອດ:</span>
                <span class="text-xs font-bold ${refs.adjustments > 0 ? 'text-amber-600' : 'text-slate-400'}">${refs.adjustments}</span>
              </div>
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ລາຍການຮັບ:</span>
                <span class="text-xs font-bold ${refs.receipts > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.receipts}</span>
              </div>
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ລາຍການເບີກ:</span>
                <span class="text-xs font-bold ${refs.issues > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.issues}</span>
              </div>
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3 col-span-2">
                <span class="text-[11px] text-slate-500 font-medium">ກວດນັບ:</span>
                <span class="text-xs font-bold ${refs.cycleCounts > 0 ? 'text-amber-600' : 'text-slate-400'}">${refs.cycleCounts}</span>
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
    
    fetchLocations()
    toast.success('ລຶບສະຖານທີ່ສຳເລັດ')
  } catch (err: any) {
    alert.error(err.response?.data?.message || 'ບໍ່ສາມາດລຶບໄດ້')
  }
}

onMounted(() => {
  fetchLocations()
  fetchWarehouses()
})
</script>

<template>
  <div class="space-y-5 font-lao pb-10">
    <!-- Page Header (Standardized Raw Style) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-primary/5 rounded-xl border border-primary/10 shadow-sm transition-transform">
          <MapPin class="w-5 h-5 text-primary shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-primary tracking-tight leading-tight uppercase">ຈັດການສະຖານທີ່ເກັບມ້ຽນ (Location Management)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ຈັດການຈຸດເກັບເຄື່ອງພາຍໃນແຕ່ລະສາງ (Shelf, Row, Level) ເພື່ອຄວາມຊັດເຈນ</p>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <button
          @click="openAdd"
          class="btn-primary flex items-center gap-2 text-xs uppercase tracking-widest"
        >
          <Plus class="w-4 h-4" />
          ເພີ່ມຈຸດເກັບໃໝ່
        </button>
      </div>
    </div>

    <!-- Filters & Search Bar -->
    <div class="bg-white rounded-xl p-4 shadow-sm border border-gray-300 font-sans mx-1">
      <div class="flex flex-col md:flex-row gap-4">
        <!-- Search Area -->
        <div class="relative flex-grow group">
          <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none group-focus-within:text-primary transition-colors" />
          <input
            v-model="search"
            type="text"
            placeholder="ຄົ້ນຫາຊື່ ຫຼື ລະຫັດຈຸດເກັບເຄື່ອງ..."
            class="w-full pl-10 pr-4 py-3 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all"
          />
        </div>
        <!-- Warehouse Filter -->
        <div class="w-full md:w-72 relative group">
           <Building class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none group-focus-within:text-primary transition-colors" />
           <select 
             v-model="filterWarehouseId" 
             class="w-full pl-12 pr-10 py-3 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-black text-gray-700 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all appearance-none cursor-pointer shadow-sm"
           >
             <option :value="null">ສາງທັງໝົດ (All Warehouses)</option>
             <option v-for="wh in (warehouses as Warehouse[])" :key="wh.id" :value="wh.id">
               {{ wh.name }} ({{ wh.code || 'NO-CODE' }})
             </option>
           </select>
           <ChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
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
              <th class="cursor-pointer hover:text-primary transition-colors" @click="toggleSort('warehouse_id')">
                <div class="flex items-center gap-2">
                   ສາງສິນຄ້າ
                   <ArrowUpDown v-if="sortBy !== 'warehouse_id'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="cursor-pointer hover:text-primary transition-colors" @click="toggleSort('code')">
                <div class="flex items-center gap-2">
                   ລະຫັດຈຸດເກັບ
                   <ArrowUpDown v-if="sortBy !== 'code'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="cursor-pointer hover:text-primary transition-colors" @click="toggleSort('name')">
                <div class="flex items-center gap-2">
                   ຊື່ສະຖານທີ່ເກັບ
                   <ArrowUpDown v-if="sortBy !== 'name'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="text-center w-32">ຈັດການ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-50">
            <template v-if="loading && locations.length === 0">
              <tr v-for="i in perPage" :key="i" class="animate-pulse">
                <td colspan="5" class="px-5 py-4"><div class="h-10 bg-slate-50 rounded-2xl w-full"></div></td>
              </tr>
            </template>
            <tr v-for="loc in (locations as LocationItem[])" :key="loc.id ?? 0" class="hover:bg-primary/[0.01] transition-colors group cursor-pointer" @click="openEdit(loc.id!)">
              <td class="px-5 py-4 text-xs font-black text-slate-400 tracking-tighter tabular-nums">{{ loc.id }}</td>
              <td class="px-5 py-4">
                <div class="flex items-center gap-3">
                   <div class="w-10 h-10 bg-slate-50 text-slate-300 rounded-xl flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all shadow-sm">
                     <Building class="w-4.5 h-4.5 shadow-sm" />
                   </div>
                   <div class="flex flex-col">
                     <span class="font-black text-slate-900 leading-none uppercase text-xs group-hover:text-primary transition-colors">{{ loc.warehouse?.name || '---' }}</span>
                     <span class="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1 opacity-60 leading-none italic">{{ loc.warehouse?.code || 'NO-CODE' }}</span>
                   </div>
                </div>
              </td>
              <td class="px-5 py-4">
                <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-xl shadow-sm leading-none group-hover:bg-white transition-colors">
                   <Box class="w-3.5 h-3.5 text-primary/40" />
                   <span class="text-[11px] font-black text-primary uppercase tracking-widest">{{ loc.code || '---' }}</span>
                </div>
              </td>
              <td class="px-5 py-4">
                 <div class="flex items-center gap-2">
                    <span class="font-black text-slate-900 tracking-tight text-xs uppercase group-hover:text-primary transition-colors">{{ loc.name }}</span>
                 </div>
              </td>
              <td class="px-5 py-4 text-center border-l border-slate-50/50" @click.stop>
                <div class="flex items-center justify-center gap-2">
                  <button @click="openEdit(loc.id!)" class="p-2.5 bg-slate-50 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-xl transition-all shadow-sm border border-transparent hover:border-primary/20 transform active:scale-95"><Edit3 class="w-4 h-4 shadow-sm" /></button>
                  <button @click="confirmDelete(loc.id!)" class="p-2.5 bg-slate-50 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all shadow-sm border border-transparent hover:border-rose-200 transform active:scale-95"><Trash2 class="w-4 h-4 shadow-sm" /></button>
                </div>
              </td>
            </tr>
            <tr v-if="locations.length === 0 && !loading">
              <td colspan="5" class="px-5 py-24 text-center">
                <div class="flex flex-col items-center gap-4 opacity-20 group hover:opacity-100 transition-opacity">
                  <MapPin class="w-20 h-20 text-slate-300 group-hover:scale-110 transition-transform duration-700" />
                  <p class="text-[11px] font-black uppercase tracking-[0.4em] italic leading-none">ບໍ່ພົບຂໍ້ມູນສະຖານທີ່ເກັບມ້ຽນ</p>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="totalItems > 0" class="border-t border-slate-100 px-5 py-3 bg-slate-50/20">
        <UiPagination
          :current-page="currentPage"
          :total-pages="totalPages"
          :total-items="totalItems"
          :items-per-page="perPage"
          @update:current-page="currentPage = $event"
          @update:items-per-page="(v: number) => { perPage = v; currentPage = 1; fetchLocations() }"
        />
      </div>
    </div>

    <!-- Location Modal -->
    <LocationModal :show="showModal" :id="selectedLocationId" @close="showModal = false" @saved="fetchLocations" />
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
