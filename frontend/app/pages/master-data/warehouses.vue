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
const selectedWarehouseId = ref<number | null>(null)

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
  selectedWarehouseId.value = null
  showModal.value = true
}

const openEdit = (id: number) => {
  selectedWarehouseId.value = id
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
            ${!canHard ? '<p class="mt-3 text-[10px] text-rose-500 font-bold italic leading-tight">* ບໍ່ສາມາດລຶບຖາວອນໄດ້ ເນື່ອງຈາກມີເອກະສານອ້າງອີງທີ່ສຳຄັນ</p>' : ''}
          </div>
        `,
        cancelText: 'ຍົກເລີກ',
        onCancel: () => {}
      })
      return
    }
    
    fetchWarehouses()
    toast.success('ລຶບສາງສຳເລັດ')
  } catch (err: any) {
    alert.error(err.response?.data?.message || 'ບໍ່ສາມາດລຶບໄດ້')
  }
}

onMounted(() => {
  fetchWarehouses()
})
</script>

<template>
  <div class="space-y-5">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 px-1">
      <div>
        <h1 class="text-lg font-black text-primary tracking-tight flex items-center gap-2">
          <Warehouse class="w-6 h-6" />
          ຈັດການສາງ
        </h1>
        <p class="text-gray-600 text-xs mt-1.5 font-medium italic font-sans opacity-70 uppercase tracking-widest leading-none">ບໍລິຫານຈັດການຂໍ້ມູນສາງຫຼັກ ແລະ ສາງຍ່ອຍທັງໝົດໃນລະບົບ</p>
      </div>
      <button
        v-if="can('warehouses.create')"
        @click="openAdd"
        class="inline-flex items-center gap-1.5 px-5 py-2.5 bg-primary text-white text-xs font-black rounded-xl hover:bg-primary/90 transition-all shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5 uppercase tracking-widest"
      >
        <Plus class="w-4 h-4" />
        ເພີ່ມສາງໃໝ່
      </button>
    </div>

    <!-- Filters & Search Bar -->
    <div class="bg-white rounded-2xl p-4 shadow-sm border border-gray-200 font-sans mx-1">
      <div class="flex flex-col md:flex-row gap-4">
        <!-- Search Area -->
        <div class="relative flex-grow group">
          <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none group-focus-within:text-primary transition-colors" />
          <input
            v-model="search"
            type="text"
            placeholder="ຄົ້ນຫາຊື່ສາງ ຫຼື ລະຫັດສາງ..."
            class="w-full pl-10 pr-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all font-sans uppercase tracking-tighter"
          />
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
              <th class="px-6 py-4 text-xs font-black text-gray-600 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors" @click="toggleSort('code')">
                <div class="flex items-center gap-1">
                   ລະຫັດສາງ
                   <ArrowUpDown v-if="sortBy !== 'code'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="px-6 py-4 text-xs font-black text-gray-600 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors" @click="toggleSort('name')">
                <div class="flex items-center gap-1">
                   ຊື່ສາງ
                   <ArrowUpDown v-if="sortBy !== 'name'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="px-6 py-4 text-xs font-black text-gray-600 uppercase tracking-widest hidden sm:table-cell">ທີ່ຕັ້ງ</th>
              <th class="px-6 py-4 text-center text-xs font-black text-gray-600 uppercase tracking-widest w-24">ສະຖານະ</th>
              <th class="px-6 py-4 text-center text-xs font-black text-gray-600 uppercase tracking-widest w-24 shadow-inner">ຈັດການ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <template v-if="loading && warehouses.length === 0">
              <UiSkeleton type="table-row" :count="perPage" />
            </template>
            <tr v-for="wh in (warehouses as WarehouseItem[])" :key="wh.id ?? 0" class="hover:bg-primary/[0.01] transition-colors group">
              <td class="px-6 py-4 font-black text-gray-600 tracking-tighter">{{ wh.id }}</td>
              <td class="px-6 py-4">
                <div class="inline-flex items-center gap-1.5 px-2 py-1 bg-accent/10 border border-accent/20 rounded-lg opacity-80 leading-none">
                   <Hash class="w-3 h-3 text-accent" />
                   <span class="text-[11px] font-black text-primary uppercase tracking-widest">{{ wh.code }}</span>
                </div>
              </td>
              <td class="px-6 py-4">
                 <div class="flex flex-col">
                    <span class="font-bold text-gray-900 tracking-tight text-xs uppercase">{{ wh.name }}</span>
                    <span class="text-[11px] text-gray-400 font-medium italic mt-0.5 opacity-60">ສາງເກັບມ້ຽນວັດສະດຸ</span>
                 </div>
              </td>
              <td class="px-6 py-4 hidden sm:table-cell">
                <div class="flex items-center gap-1.5 overflow-hidden">
                   <MapPin class="w-3 h-3 text-gray-300 flex-shrink-0" />
                   <span class="text-xs text-gray-600 font-medium truncate italic underline underline-offset-4 decoration-gray-100 opacity-80">{{ wh.location || '---' }}</span>
                </div>
              </td>
              <td class="px-6 py-4 text-center">
                <span :class="wh.isActive ? 'bg-emerald-50 text-emerald-600 border-emerald-100 shadow-sm shadow-emerald-100/30' : 'bg-gray-50 text-gray-400 border-gray-100 opacity-50'" class="px-2 py-1 rounded-lg text-[11px] font-black uppercase tracking-widest border transition-all">
                  {{ wh.isActive ? 'ເປີດໃຊ້ງານ' : 'ປິດໃຊ້ງານ' }}
                </span>
              </td>
              <td class="px-6 py-4 text-center">
                <div class="flex items-center justify-center gap-1">
                  <button v-if="can('warehouses.edit')" @click="openEdit(wh.id!)" class="p-2 bg-gray-50 text-gray-600 hover:text-primary hover:bg-primary/10 rounded-xl transition-all shadow-sm transform active:scale-95"><Edit3 class="w-4 h-4" /></button>
                  <button v-if="can('warehouses.delete')" @click="confirmDelete(wh.id!)" class="p-2 bg-gray-50 text-gray-600 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all shadow-sm transform active:scale-95"><Trash2 class="w-4 h-4" /></button>
                </div>
              </td>
            </tr>
            <tr v-if="warehouses.length === 0 && !loading">
               <td colspan="6" class="px-6 py-24 text-center">
                <div class="flex flex-col items-center gap-3 opacity-20 group hover:opacity-100 transition-opacity">
                  <Warehouse class="w-12 h-12 mb-2 group-hover:scale-110 transition-transform duration-700" />
                  <p class="text-[11px] font-black uppercase tracking-widest">ບໍ່ພົບຂໍ້ມູນສາງ</p>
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
          @update:items-per-page="(v: number) => { perPage = v; currentPage = 1; fetchWarehouses() }"
        />
      </div>
    </div>

    <!-- Modals -->
    <WarehouseModal 
      :show="showModal" 
      :id="selectedWarehouseId" 
      @close="showModal = false" 
      @saved="fetchWarehouses" 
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

