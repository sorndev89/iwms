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
  Warehouse, 
  MapPin, 
  ArrowUpDown,
  ChevronUp,
  ChevronDown,
  Hash
} from 'lucide-vue-next'
import WarehouseModal from '~/components/MasterData/WarehouseModal.vue'

const { can } = usePermission()

definePageMeta({ 
  layout: 'default',
  permission: 'warehouses.view'
})

const api = useApiStore()
const alert = useAlertStore()
const toast = useToastStore()

interface WarehouseItem {
  id: number | null
  code?: string
  name: string
  location?: string
  isActive?: boolean
  totalLocations?: number
}

// ========== State ==========
const warehouses = ref<WarehouseItem[]>([])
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
const selectedId = ref<number | null>(null)

// ========== Fetch Data ==========
const fetchWarehouses = async (): Promise<void> => {
  loading.value = true
  try {
    const res = await api.get<{ data: WarehouseItem[], meta: { total: number } }>('/warehouses', {
      page: currentPage.value,
      per_page: perPage.value,
      search: debouncedSearch.value,
      sort_by: sortBy.value,
      sort_direction: sortDirection.value
    })
    warehouses.value = res.data || []
    totalItems.value = res.meta?.total || 0
  } catch (err) {
    console.error('Fetch warehouses error:', err)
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
  fetchWarehouses()
}

// ========== Watchers ==========
watch(debouncedSearch, () => {
  currentPage.value = 1
  fetchWarehouses()
})

watch([currentPage, perPage], () => {
  fetchWarehouses()
})

// ========== Modal Operations ==========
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
    const res = await api.remove<any>('/warehouses', id, { params: { checkOnly: 'true' } })
    
    if (res.success && res.message === 'FOUND_REFERENCES') {
      const refs = res.data.references
      const canHard = res.data.canHardDelete
      
      alert.show({
        title: 'ຢືນຢັນການລຶບສາງ',
        message: 'ກະລຸນາເລືອກຮູບແບບການລຶບທີ່ທ່ານຕ້ອງການ:',
        type: 'warning',
        customButtons: [
          {
            text: 'ປິດການໃຊ້ງານ (Soft Delete)',
            class: 'bg-amber-500 text-white hover:bg-amber-600 px-4 py-2 rounded-xl font-bold text-xs transition-all shadow-sm',
            action: async () => {
              await api.patch(`/warehouses/${id}/soft-delete`)
              fetchWarehouses()
              toast.success('ປິດການໃຊ້ງານສາງສຳເລັດ')
            }
          },
          {
            text: 'ລຶບຖາວອນ (Hard Delete)',
            class: `${canHard ? 'bg-rose-500 text-white hover:bg-rose-600 shadow-sm' : 'bg-slate-200 text-slate-400 cursor-not-allowed'} px-4 py-2 rounded-xl font-bold text-xs transition-all`,
            action: async () => {
              if (!canHard) return
              
              const hasAny = refs.stock > 0 || refs.purchaseOrders > 0 || refs.salesOrders > 0 || refs.materialRequisitions > 0
              if (hasAny) {
                setTimeout(() => {
                  alert.show({
                    title: 'ຢືນຢັນລຶບລາຍການທີ່ຕິດພັນ',
                    message: 'ສາງນີ້ມີຂໍ້ມູນສະຕ໋ອກ ຫຼື ເອກະສານຕິດພັນຢູ່. ຖ້າທ່ານລຶບຖາວອນ ຂໍ້ມູນເຫຼົ່ານັ້ນຈະຖືກລຶບອອກນຳ. ທ່ານແນ່ໃຈແທ້ບໍ?',
                    type: 'error',
                    confirmText: 'ຢືນຢັນລຶບທັງໝົດ',
                    onConfirm: async () => {
                      await api.remove('/warehouses', id, { params: { force: 'true' } })
                      fetchWarehouses()
                      toast.success('ລຶບສາງ ແລະ ຂໍ້ມູນທີ່ກ່ຽວຂ້ອງສຳເລັດ')
                    }
                  })
                }, 300)
              } else {
                await api.remove('/warehouses', id, { params: { force: 'true' } })
                fetchWarehouses()
                toast.success('ລຶບສາງຖາວອນສຳເລັດ')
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
                <span class="text-[11px] text-slate-500 font-medium">ໃບສັ່ງຊື້ (PO):</span>
                <span class="text-xs font-bold ${refs.purchaseOrders > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.purchaseOrders}</span>
              </div>
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ໃບສັ່ງຂາຍ (SO):</span>
                <span class="text-xs font-bold ${refs.salesOrders > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.salesOrders}</span>
              </div>
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ໃບເບີກ:</span>
                <span class="text-xs font-bold ${refs.materialRequisitions > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.materialRequisitions}</span>
              </div>
            </div>
          </div>
        `
      })
    } else {
      alert.show({
        title: 'ຢືນຢັນການລຶບ',
        message: 'ທ່ານແນ່ໃຈບໍວ່າຕ້ອງການລຶບສາງນີ້?',
        type: 'warning',
        confirmText: 'ຢືນຢັນລຶບ',
        onConfirm: async () => {
          await api.remove('/warehouses', id)
          fetchWarehouses()
          toast.success('ລຶບສາງສຳເລັດ')
        }
      })
    }
  } catch (err) {
    console.error('Delete warehouse error:', err)
  }
}

onMounted(() => {
  fetchWarehouses()
})
</script>

<template>
  <div class="space-y-5 font-lao pb-10">
    <!-- Page Header (Standardized Raw Style) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-primary/5 rounded-xl border border-primary/10 shadow-sm transition-transform">
          <Warehouse class="w-5 h-5 text-primary shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-primary tracking-tight leading-tight uppercase">ຈັດການສາງ (Warehouse Management)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ບໍລິຫານຈັດການຂໍ້ມູນສາງຫຼັກ ແລະ ສາງຍ່ອຍທັງໝົດໃນລະບົບ</p>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <button
          v-if="can('warehouses.create')"
          @click="openAdd"
          class="btn-primary flex items-center gap-2 text-xs uppercase tracking-widest"
        >
          <Plus class="w-4 h-4" />
          ເພີ່ມສາງໃໝ່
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
            placeholder="ຄົ້ນຫາຊື່ສາງ ຫຼື ລະຫັດສາງ..."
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
                   ລະຫັດສາງ
                   <ArrowUpDown v-if="sortBy !== 'code'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="cursor-pointer hover:text-primary transition-colors" @click="toggleSort('name')">
                <div class="flex items-center gap-2">
                   ຊື່ສາງ
                   <ArrowUpDown v-if="sortBy !== 'name'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="hidden sm:table-cell">ທີ່ຕັ້ງ</th>
              <th class="text-center">ສະຖານະ</th>
              <th class="text-center w-32">ຈັດການ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-50">
            <template v-if="loading && warehouses.length === 0">
              <tr v-for="i in perPage" :key="i" class="animate-pulse">
                <td colspan="6" class="px-5 py-4"><div class="h-10 bg-slate-50 rounded-2xl w-full"></div></td>
              </tr>
            </template>
            <tr v-for="wh in (warehouses as WarehouseItem[])" :key="wh.id ?? 0" class="hover:bg-primary/[0.01] transition-colors group cursor-pointer" @click="openEdit(wh.id!)">
              <td class="px-5 py-4 text-xs font-black text-slate-400 tracking-tighter tabular-nums">{{ wh.id }}</td>
              <td class="px-5 py-4">
                <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-xl shadow-sm leading-none group-hover:bg-white transition-colors">
                   <Hash class="w-3.5 h-3.5 text-primary/40" />
                   <span class="text-[11px] font-black text-primary uppercase tracking-widest">{{ wh.code }}</span>
                </div>
              </td>
              <td class="px-5 py-4">
                 <div class="flex flex-col">
                    <span class="font-black text-slate-900 tracking-tight text-xs uppercase group-hover:text-primary transition-colors leading-none">{{ wh.name }}</span>
                    <span class="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1 opacity-60 italic">ສາງເກັບມ້ຽນວັດສະດຸ</span>
                 </div>
              </td>
              <td class="px-5 py-4 hidden sm:table-cell">
                <div class="flex items-center gap-2 overflow-hidden">
                   <MapPin class="w-3.5 h-3.5 text-slate-300 flex-shrink-0" />
                   <span class="text-xs text-slate-500 font-bold truncate italic opacity-80">{{ wh.location || '---' }}</span>
                </div>
              </td>
              <td class="px-5 py-4 text-center">
                <span :class="wh.isActive ? 'bg-emerald-50 text-emerald-600 border-emerald-100 shadow-sm shadow-emerald-100/30' : 'bg-slate-50 text-slate-400 border-slate-100 opacity-50'" class="px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all">
                   <div class="flex items-center gap-2">
                     <div class="w-1.5 h-1.5 rounded-full" :class="wh.isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'"></div>
                     {{ wh.isActive ? 'ເປີດໃຊ້ງານ' : 'ປິດໃຊ້ງານ' }}
                   </div>
                </span>
              </td>
              <td class="px-5 py-4 text-center border-l border-slate-50/50" @click.stop>
                <div class="flex items-center justify-center gap-2">
                  <button v-if="can('warehouses.edit')" @click="openEdit(wh.id!)" class="p-2.5 bg-slate-50 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-xl transition-all shadow-sm border border-transparent hover:border-primary/20 transform active:scale-95"><Edit3 class="w-4 h-4 shadow-sm" /></button>
                  <button v-if="can('warehouses.delete')" @click="confirmDelete(wh.id!)" class="p-2.5 bg-slate-50 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all shadow-sm border border-transparent hover:border-rose-200 transform active:scale-95"><Trash2 class="w-4 h-4 shadow-sm" /></button>
                </div>
              </td>
            </tr>
            <tr v-if="warehouses.length === 0 && !loading">
              <td colspan="6" class="px-5 py-24 text-center">
                <div class="flex flex-col items-center gap-4 opacity-20 group hover:opacity-100 transition-opacity">
                  <Warehouse class="w-20 h-20 text-slate-300 group-hover:scale-110 transition-transform duration-700" />
                  <p class="text-[11px] font-black uppercase tracking-[0.4em] italic leading-none">ບໍ່ພົບຂໍ້ມູນສາງໃນລະບົບ</p>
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
          @update:items-per-page="(v: number) => { perPage = v; currentPage = 1; fetchWarehouses() }"
        />
      </div>
    </div>

    <!-- Warehouse Modal -->
    <WarehouseModal :show="showModal" :id="selectedId" @close="showModal = false" @saved="fetchWarehouses" />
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
