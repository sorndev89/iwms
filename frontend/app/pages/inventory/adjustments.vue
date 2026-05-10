<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { Sliders, Plus, Search, Filter, AlertTriangle, Trash2, Eye, Calendar, User, Warehouse, RefreshCcw, MapPin, ChevronUp, ChevronDown } from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { useToastStore } from '~/stores/toast'
import { useAlertStore } from '~/stores/alert'
import AdjustmentModal from '~/components/Inventory/AdjustmentModal.vue'
import { usePermission } from '~/composables/usePermission'

definePageMeta({ 
  layout: 'default',
  permission: 'adjustments.view'
})

const api = useApiStore()
const toast = useToastStore()
const alert = useAlertStore()
const { can } = usePermission()

const isLoading = ref(false)
const adjData = ref<any[]>([])
const warehouses = ref<any[]>([])

// Filter State
const search = ref('')
const warehouseId = ref('')
const dateFrom = ref('')
const dateTo = ref('')
const currentPage = ref(1)
const perPage = ref(10)
const totalItems = ref(0)
const totalPages = ref(1)

// Sorting
const sortBy = ref('id')
const sortDirection = ref('desc')

// Modal state
const showModal = ref(false)
const selectedId = ref<number | null>(null)
const isReadOnly = ref(false)

const fetchData = async () => {
  isLoading.value = true
  try {
    const [adjRes, warRes] = await Promise.all([
      api.get('/inventory/adjustments', {
        search: search.value,
        warehouseId: warehouseId.value,
        dateFrom: dateFrom.value,
        dateTo: dateTo.value,
        page: currentPage.value,
        perPage: perPage.value,
        sortBy: sortBy.value,
        sortDirection: sortDirection.value
      }),
      api.get('/warehouses', { limit: 100 })
    ])
    
    adjData.value = adjRes.data?.data || adjRes.data || []
    totalItems.value = adjRes.data?.total || 0
    totalPages.value = adjRes.data?.lastPage || 1
    
    warehouses.value = warRes.data || warRes
  } catch (err) {
    console.error('Fetch adjustments error:', err)
  } finally {
    isLoading.value = false
  }
}

const toggleSort = (column: string) => {
  if (sortBy.value === column) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortBy.value = column
    sortDirection.value = 'asc'
  }
  fetchData()
}

const handleDelete = (id: number) => {
  alert.show({
    title: 'ຢືນຢັນການລຶບ',
    message: 'ທ່ານແນ່ໃຈບໍທີ່ຈະລຶບ ແລະ ປີ້ນລາຍການປັບປຸງນີ້? ສະຕ໊ອກຈະຖືກດຶງກັບຄືນສູ່ສະພາບເດີມ.',
    type: 'error',
    confirmText: 'ຢືນຢັນລຶບ',
    onConfirm: async () => {
      try {
        await api.remove('/inventory/adjustments', id)
        toast.success('ລຶບລາຍການ ແລະ ປີ້ນສະຕ໊ອກຄືນສຳເລັດ')
        fetchData()
      } catch (err: any) {
        toast.error(err.response?.data?.message || 'ບໍ່ສາມາດລຶບລາຍການໄດ້')
      }
    }
  })
}

const formatDate = (date: string) => {
  if (!date) return '---'
  return new Date(date).toLocaleDateString('lo-LA', {
    dateStyle: 'medium'
  })
}

const openAdd = () => {
  selectedId.value = null
  isReadOnly.value = false
  showModal.value = true
}

const openView = (id: number) => {
  selectedId.value = id
  isReadOnly.value = true
  showModal.value = true
}

// Watchers
let timeout: any = null
watch(search, () => {
  if (timeout) clearTimeout(timeout)
  timeout = setTimeout(() => {
    currentPage.value = 1
    fetchData()
  }, 500)
})

watch([warehouseId, dateFrom, dateTo, currentPage, perPage], () => {
  fetchData()
})

onMounted(fetchData)
</script>

<template>
  <div class="space-y-5">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 px-1">
      <div>
        <h1 class="text-lg font-black text-primary tracking-tight flex items-center gap-2">
          <Sliders class="w-5 h-5 shadow-sm" />
          ປັບປຸງຍອດສະຕັອກ (Inventory Adjustments)
        </h1>
        <p class="text-gray-600 text-xs mt-1.5 font-medium italic">ສ້າງ, ແກ້ໄຂ ແລະ ຕິດຕາມການປັບປຸງຍອດສິນຄ້າໃນສາງ</p>
      </div>
      <div class="flex items-center gap-4">
        <div class="hidden md:flex items-center gap-2 font-sans font-black uppercase tracking-widest text-[11px] text-gray-400">
           <div class="px-3 py-1 bg-white border border-gray-100 rounded-xl shadow-sm">Total: {{ totalItems }} records</div>
        </div>
        <button
          v-if="can('adjustments.create')"
          @click="openAdd"
          class="flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-xl font-black text-xs shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all uppercase tracking-widest"
        >
          <Plus class="w-4 h-4 text-white" />
          ສ້າງໃບປັບປຸງໃໝ່
        </button>
      </div>
    </div>

    <!-- Warnings & Filters Wrap -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 mx-1">
      <!-- Warning Alert -->
      <div class="lg:col-span-4 bg-amber-50/50 border border-amber-200 rounded-2xl p-4 relative overflow-hidden group shadow-sm transition-all hover:shadow-md">
        <div class="relative z-10 space-y-3">
          <div class="p-2 bg-white shadow-sm border border-amber-100 rounded-xl text-amber-600 w-fit">
            <AlertTriangle class="w-4 h-4 flex-shrink-0 animate-pulse" />
          </div>
          <div>
            <h4 class="font-black text-amber-800 uppercase tracking-widest text-[11px] flex items-center gap-2">
               ຄຳແນະນຳ
            </h4>
            <p class="text-[11px] text-amber-700 leading-relaxed font-bold mt-1.5 opacity-80 uppercase tracking-tight italic">
              ທຸກການປັບປຸງຈະຖືກບັນທຶກເຂົ້າໃນປະຫວັດທຸລະກຳ ແລະ ມີຜົນຕໍ່ຍອດສະຕັອກທັນທີ. ກະລຸນາກວດສອບກ່ອນບັນທຶກ.
            </p>
          </div>
        </div>
      </div>

      <!-- Filters -->
      <div class="lg:col-span-8 bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex flex-col justify-center gap-4 transition-all hover:shadow-md">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
           <!-- Search Area -->
           <div class="relative group">
              <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600 pointer-events-none group-focus-within:text-primary transition-colors" />
              <input v-model="search" type="text" placeholder="ຄົ້ນຫາເລກທີໃບປັບປຸງ ຫຼື ໝາຍເຫດ..." class="w-full pl-10 pr-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all uppercase tracking-tighter">
           </div>
           <!-- Warehouse Filter -->
           <div class="w-full">
              <select v-model="warehouseId" class="w-full px-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all appearance-none cursor-pointer">
                 <option value="">ທຸກສາງ (All Warehouses)</option>
                 <option v-for="w in warehouses" :key="w.id" :value="w.id">{{ w.name }}</option>
              </select>
           </div>
           <!-- Date Range -->
           <div class="md:col-span-2 grid grid-cols-2 gap-3">
              <div class="relative group">
                <input v-model="dateFrom" type="date" class="w-full px-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all uppercase tracking-widest text-gray-400 hover:text-gray-900">
              </div>
              <div class="relative group">
                <input v-model="dateTo" type="date" class="w-full px-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all uppercase tracking-widest text-gray-400 hover:text-gray-900">
              </div>
           </div>
        </div>
      </div>
    </div>

    <!-- Data Table -->
    <div class="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden font-sans mx-1 transition-all hover:shadow-md hover:shadow-gray-100/50">
      <div class="overflow-x-auto custom-scrollbar">
        <table class="w-full text-xs text-left">
          <thead>
            <tr class="bg-gray-50/80 border-b border-gray-200">
              <th @click="toggleSort('adjustmentNumber')" class="px-5 py-4 text-xs font-black text-gray-600 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors">
                <div class="flex items-center gap-1">
                  ເລກທີໃບປັບປຸງ / ສາງ
                  <ChevronUp v-if="sortBy === 'adjustmentNumber' && sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                  <ChevronDown v-if="sortBy === 'adjustmentNumber' && sortDirection === 'desc'" class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="px-5 py-4 text-xs font-black text-gray-600 uppercase tracking-widest">ສະຖານະ</th>
              <th class="px-5 py-4 text-xs font-black text-gray-600 uppercase tracking-widest">ຜູ້ກວດສອບ</th>
              <th @click="toggleSort('adjustDate')" class="px-5 py-4 text-center text-xs font-black text-gray-600 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors">
                <div class="flex items-center justify-center gap-1">
                  ວັນທີດຳເນີນການ
                  <ChevronUp v-if="sortBy === 'adjustDate' && sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                  <ChevronDown v-if="sortBy === 'adjustDate' && sortDirection === 'desc'" class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="px-5 py-4 text-center text-xs font-black text-gray-600 uppercase tracking-widest w-24 shadow-inner">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <template v-if="isLoading && adjData.length === 0">
              <UiSkeleton type="table-row" :count="perPage" />
            </template>
            <tr v-else-if="adjData.length === 0 && !isLoading">
              <td colspan="5" class="p-20 text-center">
                <div class="flex flex-col items-center gap-3 opacity-20">
                   <Sliders class="w-12 h-12 text-gray-400" />
                   <p class="font-black text-[11px] uppercase tracking-widest text-gray-500 italic">ບໍ່ພົບຂໍ້ມູນການປັບປຸງທີ່ຈະສະແດງ</p>
                </div>
              </td>
            </tr>
            <tr v-for="row in adjData" :key="row.id" class="group hover:bg-primary/[0.01] transition-colors border-l-4 border-l-transparent hover:border-l-primary">
              <td class="px-5 py-4">
                <div class="flex flex-col gap-1.5">
                  <span class="font-black text-primary tracking-tight text-xs uppercase hover:underline cursor-pointer transition-all leading-none" @click="openView(row.id)">{{ row.adjustmentNumber }}</span>
                  <div class="flex items-center gap-1.5 text-gray-400">
                    <MapPin class="w-3 h-3 opacity-50" />
                    <span class="text-[11px] font-black uppercase tracking-widest leading-none">{{ row.warehouse?.name || 'N/A' }}</span>
                  </div>
                </div>
              </td>
              <td class="px-5 py-4">
                <span :class="['px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-widest border transition-all shadow-sm leading-none', 
                  row.status === 'completed' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-gray-50 text-gray-400 border-gray-100'
                ]">
                  {{ row.status === 'completed' ? 'ສຳເລັດແລ້ວ' : 'ລໍຖ້າການຢືນຢັນ' }}
                </span>
              </td>
              <td class="px-5 py-4">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center text-gray-300 group-hover:bg-primary group-hover:text-white transition-all shadow-sm">
                    <User class="w-4 h-4 shadow-sm" />
                  </div>
                  <div class="flex flex-col">
                    <span class="font-black text-gray-800 text-[11px] tracking-tight leading-none uppercase">{{ row.user?.username || 'System' }}</span>
                    <span class="text-[11px] text-gray-400 font-black uppercase tracking-widest mt-1.5 leading-none opacity-50">Authorized User</span>
                  </div>
                </div>
              </td>
              <td class="px-5 py-4 text-center">
                <div class="flex items-center justify-center gap-2 text-gray-400 font-bold">
                  <Calendar class="w-3.5 h-3.5 opacity-40 shrink-0" />
                  <span class="text-[11px] uppercase tracking-widest leading-none">{{ formatDate(row.adjustDate) }}</span>
                </div>
              </td>
              <td class="px-5 py-4 text-center">
                <div class="flex items-center justify-center gap-1">
                  <button @click="openView(row.id)" class="p-2 bg-gray-50 text-gray-400 hover:text-primary hover:bg-primary/10 rounded-xl transition-all shadow-sm transform active:scale-95" title="ເບິ່ງລາຍລະອຽດ">
                    <Eye class="w-4 h-4" />
                  </button>
                  <button v-if="can('adjustments.delete')" @click="handleDelete(row.id)" class="p-2 bg-gray-50 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all shadow-sm transform active:scale-95" title="ລຶບລາຍການ">
                    <Trash2 class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="totalItems > 0" class="border-t border-gray-50 px-5 py-3 bg-gray-50/20">
        <UiPagination 
          :current-page="currentPage" 
          :total-pages="totalPages" 
          :total-items="totalItems" 
          :items-per-page="perPage" 
          @update:currentPage="currentPage = $event"
          @update:items-per-page="(v: number) => { perPage = v; currentPage = 1; fetchData() }"
        />
      </div>
    </div>

    <!-- Modal -->
    <AdjustmentModal 
      :show="showModal" 
      :id="selectedId" 
      :readonly="isReadOnly"
      @close="showModal = false" 
      @saved="fetchData" 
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
