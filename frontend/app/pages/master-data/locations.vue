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
  <div class="space-y-5">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 px-1 font-sans">
      <div>
        <h1 class="text-lg font-black text-primary tracking-tight flex items-center gap-2">
          <MapPin class="w-6 h-6" />
          ຈັດການສະຖານທີ່ເກັບມ້ຽນ
        </h1>
        <p class="text-gray-600 text-xs mt-1.5 font-medium italic opacity-70 uppercase tracking-widest leading-none">ຈັດການຈຸດເກັບເຄື່ອງພາຍໃນແຕ່ລະສາງ (Shelf, Row, Level) ເພື່ອຄວາມຊັດເຈນ</p>
      </div>
      <button
        @click="openAdd"
        class="inline-flex items-center gap-1.5 px-5 py-2.5 bg-primary text-white text-xs font-black rounded-xl hover:bg-primary/90 transition-all shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5 uppercase tracking-widest"
      >
        <Plus class="w-4 h-4" />
        ເພີ່ມຈຸດເກັບໃໝ່
      </button>
    </div>

    <!-- Filters & Search Bar -->
    <div class="bg-white rounded-2xl p-4 shadow-sm border border-gray-200 font-sans mx-1">
      <div class="flex flex-col md:flex-row gap-4">
        <!-- Search Area -->
        <div class="relative flex-grow group">
          <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none group-focus-within:text-primary transition-colors" />
          <input
            v-model="search"
            type="text"
            placeholder="ຄົ້ນຫາຊື່ ຫຼື ລະຫັດຈຸດເກັບເຄື່ອງ..."
            class="w-full pl-10 pr-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all uppercase tracking-tighter"
          />
        </div>
        <!-- Warehouse Filter -->
        <div class="w-full md:w-72 relative group">
           <Building class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none group-focus-within:text-primary transition-colors" />
           <select 
             v-model="filterWarehouseId" 
             class="w-full pl-10 pr-10 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-xs font-black text-gray-700 focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all appearance-none cursor-pointer font-sans shadow-sm"
           >
             <option :value="null">ທັງໝົດ</option>
             <option v-for="wh in (warehouses as Warehouse[])" :key="wh.id" :value="wh.id">
               {{ wh.name }} ({{ wh.code || 'NO-CODE' }})
             </option>
           </select>
           <ChevronDown class="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
        </div>
      </div>
    </div>

    <!-- Data Table -->
    <div class="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden font-sans mx-1 transition-all hover:shadow-md hover:shadow-gray-100/50">
      <div class="overflow-x-auto custom-scrollbar">
        <table class="w-full text-xs text-left">
          <thead>
            <tr class="bg-gray-50/80 border-b border-gray-200">
              <th class="px-6 py-4 w-16 text-xs font-black text-gray-600 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors" @click="toggleSort('id')">
                <div class="flex items-center gap-1">
                  ID
                  <ArrowUpDown v-if="sortBy !== 'id'" class="w-3 h-3 opacity-30" />
                  <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                  <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="px-6 py-4 text-xs font-black text-gray-600 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors" @click="toggleSort('warehouse_id')">
                <div class="flex items-center gap-1">
                   ສາງສິນຄ້າ
                   <ArrowUpDown v-if="sortBy !== 'warehouse_id'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="px-6 py-4 text-xs font-black text-gray-600 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors" @click="toggleSort('code')">
                <div class="flex items-center gap-1">
                   ລະຫັດຈຸດເກັບ
                   <ArrowUpDown v-if="sortBy !== 'code'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="px-6 py-4 text-xs font-black text-gray-600 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors" @click="toggleSort('name')">
                <div class="flex items-center gap-1">
                   ຊື່ສະຖານທີ່ເກັບ
                   <ArrowUpDown v-if="sortBy !== 'name'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="px-6 py-4 text-center text-xs font-black text-gray-600 uppercase tracking-widest w-24 shadow-inner">ຈັດການ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <template v-if="loading && locations.length === 0">
              <UiSkeleton type="table-row" :count="perPage" />
            </template>
            <tr v-for="loc in (locations as LocationItem[])" :key="loc.id ?? 0" class="hover:bg-primary/[0.01] transition-colors group">
              <td class="px-6 py-4 font-black text-gray-600 tracking-tighter">{{ loc.id }}</td>
              <td class="px-6 py-4">
                <div class="flex items-center gap-2">
                   <div class="p-2 bg-blue-50 text-blue-500 rounded-xl border border-blue-100 shadow-sm opacity-80">
                     <Building class="w-3.5 h-3.5" />
                   </div>
                   <div class="flex flex-col">
                     <span class="font-black text-primary leading-none uppercase text-[11px]">{{ loc.warehouse?.name || '---' }}</span>
                     <span class="text-[11px] text-gray-400 font-bold tracking-widest uppercase mt-1 italic opacity-60">{{ loc.warehouse?.code || 'NO-CODE' }}</span>
                   </div>
                </div>
              </td>
              <td class="px-6 py-4">
                <span class="px-2.5 py-1 bg-gray-50 text-gray-700 rounded-lg font-mono font-black text-[11px] uppercase tracking-widest border border-gray-200/50 shadow-sm opacity-80">
                   {{ loc.code || '---' }}
                </span>
              </td>
              <td class="px-6 py-4">
                 <div class="flex items-center gap-2">
                    <Box class="w-3 h-3 text-gray-300 opacity-60" />
                    <span class="font-bold text-gray-900 tracking-tight text-xs uppercase">{{ loc.name }}</span>
                 </div>
              </td>
              <td class="px-6 py-4 text-center">
                <div class="flex items-center justify-center gap-1">
                  <button @click="openEdit(loc.id!)" class="p-2 bg-gray-50 text-gray-600 hover:text-primary hover:bg-primary/10 rounded-xl transition-all shadow-sm transform active:scale-95"><Edit3 class="w-4 h-4" /></button>
                  <button @click="confirmDelete(loc.id!)" class="p-2 bg-gray-50 text-gray-600 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all shadow-sm transform active:scale-95"><Trash2 class="w-4 h-4" /></button>
                </div>
              </td>
            </tr>
            <tr v-if="locations.length === 0 && !loading">
              <td colspan="5" class="px-6 py-24 text-center">
                <div class="flex flex-col items-center gap-3 opacity-20 group hover:opacity-100 transition-opacity">
                  <Box class="w-12 h-12 mb-2 group-hover:scale-110 transition-transform duration-700" />
                  <p class="text-[11px] font-black uppercase tracking-widest">ບໍ່ພົບຂໍ້ມູນສະຖານທີ່ເກັບມ້ຽນ</p>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="totalItems > 0" class="border-t border-gray-50 px-6 py-4 bg-gray-50/20">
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

    <!-- Modals -->
    <LocationModal 
      :show="showModal" 
      :id="selectedLocationId" 
      @close="showModal = false" 
      @saved="fetchLocations" 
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
