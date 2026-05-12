<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { Search, Package, Warehouse, ChevronUp, ChevronDown, Eye, History } from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import StockDetailModal from '~/components/Inventory/StockDetailModal.vue'
import { usePermission } from '~/composables/usePermission'
const { formatNumber, formatCurrency } = useFormatter()

definePageMeta({ 
  layout: 'default',
  permission: 'inventory.view'
})

const api = useApiStore()
const { can } = usePermission()
const isLoading = ref(false)
const stockData = ref<any[]>([])
const warehouses = ref<any[]>([])
const categories = ref<any[]>([])

// Filters & Pagination State
const search = ref('')
const warehouseId = ref('')
const categoryId = ref('')
const isGrouped = ref(true) // Default to Grouped
const currentPage = ref(1)
const perPage = ref(10)
const totalItems = ref(0)
const totalPages = ref(1)
const sortBy = ref('id')
const sortDirection = ref('desc')

// Modal State
const showDetailModal = ref(false)
const selectedStock = ref<any>(null)

const openDetail = (item: any) => {
  selectedStock.value = item
  showDetailModal.value = true
}

const fetchData = async () => {
  isLoading.value = true
  try {
    const [stockRes, warRes, catRes] = await Promise.all([
      api.get('/inventory/stock', {
        search: search.value,
        warehouseId: warehouseId.value,
        categoryId: categoryId.value,
        isGrouped: isGrouped.value,
        page: currentPage.value,
        perPage: perPage.value,
        sortBy: sortBy.value,
        sortDirection: sortDirection.value
      }),
      api.get('/warehouses', { limit: 100 }),
      api.get('/categories', { limit: 100 })
    ])

    stockData.value = stockRes.data || []
    totalItems.value = stockRes.meta?.total || 0
    totalPages.value = stockRes.meta?.lastPage || 1
    
    warehouses.value = warRes.data || warRes
    categories.value = catRes.data || catRes
  } catch (err) {
    // Handled by store global toast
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

const toggleMode = () => {
  isGrouped.value = !isGrouped.value
  currentPage.value = 1
  fetchData()
}

// Low stock logic based on reorder point
const getStatusClass = (item: any) => {
  const qty = Number(item.currentQuantity)
  const reorder = Number(item.material?.reorderPoint || 0)
  
  if (qty <= 0) return 'bg-rose-50 text-rose-600 border-rose-100 shadow-rose-100/50'
  if (qty <= reorder) return 'bg-amber-50 text-amber-600 border-amber-100 shadow-amber-100/50'
  if (qty <= reorder * 1.5) return 'bg-blue-50 text-blue-600 border-blue-100 shadow-blue-100/50'
  return 'bg-emerald-50 text-emerald-600 border-emerald-100 shadow-emerald-100/50'
}

const getStatusLabel = (item: any) => {
  const qty = Number(item.currentQuantity)
  const reorder = Number(item.material?.reorderPoint || 0)
  
  if (qty <= 0) return 'ສິນຄ້າໝົດ'
  if (qty <= reorder) return 'ສະຕ໋ອກຕໍ່າ'
  if (qty <= reorder * 1.5) return 'ໃກ້ຈະໝົດ'
  return 'ປົກກະຕິ'
}

// Debounce search
let searchTimeout: any = null
watch(search, () => {
  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    currentPage.value = 1
    fetchData()
  }, 500)
})

watch([warehouseId, categoryId, currentPage, perPage], () => {
  fetchData()
})

onMounted(fetchData)
</script>

<template>
  <div class="space-y-6 font-lao">
    <!-- Page Header (Raw HTML style like Jobs) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-primary/5 rounded-xl border border-primary/10 shadow-sm transition-transform">
          <Package class="w-5 h-5 text-primary shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-primary tracking-tight leading-tight uppercase">ລາຍການສິນຄ້າຄົງຄັງ (Inventory Stock)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ຕິດຕາມຍອດຄົງເຫຼືອຂອງວັດສະດຸທັງໝົດໃນສາງແບບ Real-time</p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <div class="flex items-center gap-4 font-sans font-black uppercase tracking-widest text-[10px] text-gray-400">
           <div class="flex items-center bg-gray-100 p-1 rounded-2xl border border-gray-100 shadow-sm">
              <button 
                @click="isGrouped = true; currentPage = 1; fetchData()"
                :class="[isGrouped ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400 hover:text-gray-600']"
                class="px-5 py-2 rounded-xl transition-all flex items-center gap-2"
              >
                <Package class="w-4 h-4" />
                ລວມລາຍການ
              </button>
              <button 
                @click="isGrouped = false; currentPage = 1; fetchData()"
                :class="[!isGrouped ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400 hover:text-gray-600']"
                class="px-5 py-2 rounded-xl transition-all flex items-center gap-2"
              >
                <History class="w-4 h-4" />
                ແຍກຕາມລ໋ອດ
              </button>
           </div>
           <div class="px-4 py-2 bg-white border border-gray-100 rounded-xl shadow-sm italic leading-none">Total: {{ formatNumber(totalItems) }} {{ isGrouped ? 'Items' : 'Records' }}</div>
        </div>
      </div>
    </div>

    <!-- Filters & Search Bar -->
    <div class="bg-white rounded-xl p-5 shadow-sm border border-gray-300 font-sans mx-1 transition-all hover:shadow-md">
      <div class="flex flex-col md:flex-row gap-4">
        <!-- Search Area -->
        <div class="relative flex-grow group">
          <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 pointer-events-none group-focus-within:text-primary transition-colors" />
          <input
            v-model="search"
            type="text"
            placeholder="ຄົ້ນຫາດ້ວຍ ຊື່ວັດສະດຸ, SKU ຫຼື Barcode..."
            class="w-full pl-11 pr-4 py-3.5 bg-gray-50/50 border border-gray-100 rounded-xl text-[11px] font-black text-gray-900 placeholder-gray-300 focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all uppercase tracking-tighter"
          />
        </div>

        <!-- Warehouse Filter -->
        <div class="w-full md:w-72 relative group">
          <Warehouse class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 pointer-events-none group-focus-within:text-primary transition-colors z-10" />
          <select 
            v-model="warehouseId" 
            class="w-full pl-11 pr-10 py-3.5 bg-gray-50/50 border border-gray-100 rounded-xl text-[11px] font-black text-gray-900 focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all appearance-none cursor-pointer outline-none font-lao"
          >
            <option value="">ທຸກສາງ (All Warehouses)</option>
            <option v-for="w in warehouses" :key="w.id" :value="w.id">{{ w.name }}</option>
          </select>
          <ChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 pointer-events-none" />
        </div>

        <!-- Category Filter -->
        <div class="w-full md:w-72 relative group">
          <Package class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 pointer-events-none group-focus-within:text-primary transition-colors z-10" />
          <select 
            v-model="categoryId" 
            class="w-full pl-11 pr-10 py-3.5 bg-gray-50/50 border border-gray-100 rounded-xl text-[11px] font-black text-gray-900 focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all appearance-none cursor-pointer outline-none font-lao"
          >
            <option value="">ທຸກໝວດໝູ່ (All Categories)</option>
            <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
          <ChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 pointer-events-none" />
        </div>
      </div>
    </div>

    <!-- Data Table -->
    <div class="table-container animate-fade">
      <div class="overflow-x-auto custom-scrollbar">
        <table class="table-modern">
          <thead>
            <tr>
              <th @click="toggleSort('id')" class="cursor-pointer hover:text-primary transition-colors">
                <div class="flex items-center gap-1">
                  SKU / BARCODE
                  <ChevronUp v-if="sortBy === 'id' && sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                  <ChevronDown v-if="sortBy === 'id' && sortDirection === 'desc'" class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="text-center w-20">PHOTO</th>
              <th @click="toggleSort('materialName')" class="cursor-pointer hover:text-primary transition-colors">
                <div class="flex items-center gap-1">
                  ລາຍການວັດສະດຸ
                  <ChevronUp v-if="sortBy === 'materialName' && sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                  <ChevronDown v-if="sortBy === 'materialName' && sortDirection === 'desc'" class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th @click="toggleSort('warehouseName')" class="cursor-pointer hover:text-primary transition-colors hidden sm:table-cell">
                <div class="flex items-center gap-1">
                  ສາງ / ບ່ອນເກັບ
                  <ChevronUp v-if="sortBy === 'warehouseName' && sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                  <ChevronDown v-if="sortBy === 'warehouseName' && sortDirection === 'desc'" class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th @click="toggleSort('currentQuantity')" class="cursor-pointer hover:text-primary transition-colors text-right">
                <div class="flex items-center justify-end gap-1">
                   ຈຳນວນຄົງເຫຼືອ
                  <ChevronUp v-if="sortBy === 'currentQuantity' && sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                  <ChevronDown v-if="sortBy === 'currentQuantity' && sortDirection === 'desc'" class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="text-center w-32">ສະຖານະ</th>
              <th class="text-center w-24 shadow-inner">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <template v-if="isLoading && stockData.length === 0">
              <UiSkeleton type="table-row" :count="perPage" />
            </template>
            <tr v-else-if="stockData.length === 0 && !isLoading">
              <td colspan="7" class="py-32 text-center">
                <div class="flex flex-col items-center gap-4 opacity-20">
                   <div class="w-20 h-20 rounded-full border-4 border-dashed border-gray-200 flex items-center justify-center">
                      <Package class="w-10 h-10 text-gray-400" />
                   </div>
                   <p class="font-black text-[11px] uppercase tracking-[0.3em] text-gray-500 italic">ບໍ່ພົບຂໍ້ມູນສະຕ໋ອກ</p>
                </div>
              </td>
            </tr>
            <tr v-for="item in stockData" :key="item.id" class="group hover:bg-primary/[0.01] transition-colors border-l-4 border-l-transparent hover:border-l-primary">
              <td class="px-5 py-4">
                <span class="inline-flex items-center gap-1 font-mono font-bold text-xs uppercase tracking-tighter text-gray-600 opacity-80 leading-none">
                  {{ item.material?.barcode || 'NO-SKU' }}
                </span>
              </td>
              <td class="px-6 py-5 text-center">
                <div class="flex items-center justify-center">
                  <div v-if="item.material?.image" class="w-11 h-11 rounded-[0.9rem] overflow-hidden border border-gray-100 shadow-sm opacity-90 transition-all hover:opacity-100 hover:scale-110 group-hover:shadow-md">
                    <img :src="item.material.image" class="w-full h-full object-cover" alt="material" />
                  </div>
                  <div v-else class="w-11 h-11 rounded-[0.9rem] bg-gray-50 border border-gray-100 flex items-center justify-center opacity-40">
                    <Package class="w-5 h-5 text-gray-400" />
                  </div>
                </div>
              </td>
              <td class="px-5 py-4 whitespace-nowrap">
                <div class="flex flex-col">
                  <span class="font-bold text-gray-900 tracking-tight text-xs uppercase leading-none">{{ item.material?.nameLa }}</span>
                  <div class="flex items-center gap-2 mt-2">
                     <span class="text-[11px] text-gray-400 font-bold italic uppercase tracking-widest opacity-60">{{ item.material?.category?.name || 'ທົ່ວໄປ' }}</span>
                     <span v-if="!isGrouped && item.lotNumber" class="text-[11px] px-1.5 py-0.5 bg-emerald-50 text-emerald-500 rounded-lg font-black uppercase tracking-tighter border border-emerald-100/30">LOT: {{ item.lotNumber }}</span>
                  </div>
                </div>
              </td>
              <td class="px-5 py-4 hidden sm:table-cell whitespace-nowrap">
                <div class="flex flex-col">
                  <div class="flex items-center gap-1.5 text-gray-600 opacity-80 leading-none">
                    <Warehouse class="w-3 h-3 text-primary/40" />
                    <span class="font-bold text-xs uppercase tracking-tight">
                      {{ (isGrouped && !warehouseId) ? 'ພາບລວມທຸກສາງ' : (item.warehouse?.name || 'N/A') }}
                    </span>
                  </div>
                  <div v-if="!isGrouped && item.location" class="flex items-center gap-1 mt-1.5 italic">
                    <span class="text-[11px] font-black px-1.5 py-0.5 bg-gray-50 border border-gray-100 rounded text-gray-400 uppercase tracking-widest">{{ item.location?.name }}</span>
                  </div>
                </div>
              </td>
              <td class="px-5 py-4 text-right whitespace-nowrap">
                <div class="flex flex-col items-end">
                  <span class="font-black text-primary text-sm leading-none tabular-nums tracking-tighter">{{ formatNumber(item.currentQuantity) }}</span>
                  <span class="text-[11px] text-gray-400 font-black uppercase mt-1 tracking-widest opacity-50">{{ item.material?.unit?.name || 'UNIT' }}</span>
                </div>
              </td>
              <td class="px-6 py-5 text-center whitespace-nowrap">
                <span 
                  :class="[getStatusClass(item), 'px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all shadow-sm inline-flex items-center gap-2 font-lao']"
                >
                  <div class="w-1.5 h-1.5 rounded-full" :class="Number(item.currentQuantity) <= 0 ? 'bg-rose-500 animate-pulse' : (Number(item.currentQuantity) <= Number(item.material?.reorderPoint || 0) ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500')"></div>
                  {{ getStatusLabel(item) }}
                </span>
              </td>
              <td class="px-6 py-5 text-center border-l border-gray-50">
                <div class="flex items-center justify-center gap-1.5">
                  <button 
                    @click="openDetail(item)"
                    class="p-2.5 bg-gray-50 text-gray-400 hover:text-primary hover:bg-primary/10 rounded-xl transition-all shadow-sm transform active:scale-95" title="ເບິ່ງລາຍລະອຽດ"
                  >
                    <Eye class="w-4.5 h-4.5" />
                  </button>
                  <NuxtLink 
                    :to="`/inventory/transactions?search=${item.material?.barcode || ''}`"
                    class="p-2.5 bg-gray-50 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-xl transition-all inline-flex shadow-sm transform active:scale-95" title="ປະຫວັດການເຄື່ອນໄຫວ"
                  >
                    <History class="w-4.5 h-4.5" />
                  </NuxtLink>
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

    <!-- Modals -->
    <StockDetailModal 
      :show="showDetailModal" 
      :stock="selectedStock" 
      @close="showDetailModal = false" 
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
