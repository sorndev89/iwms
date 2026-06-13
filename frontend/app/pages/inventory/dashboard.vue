<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { formatCurrency, formatDate } from '~/utils/formatter'
import { useApiStore } from '~/stores/api'
import { 
  Package, 
  AlertTriangle, 
  ArrowRightLeft, 
  TrendingUp,
  Warehouse,
  BarChart3,
  Wallet,
  Clock,
  ArrowUpRight,
  ChevronRight,
  ChevronLeft
} from 'lucide-vue-next'

definePageMeta({
  layout: 'default',
  permission: 'inventory.view'
})

const api = useApiStore()
const loading = ref(true)

interface Summary {
  totalStockValue: number
  totalItems: number
  lowStockCount: number
  warehouseSummary: any[]
  recentTransactions: any[]
}

const summary = ref<Summary>({
  totalStockValue: 0,
  totalItems: 0,
  lowStockCount: 0,
  warehouseSummary: [],
  recentTransactions: []
})
const stockItems = ref<any[]>([])
const stockPage = ref(1)
const stockPerPage = ref(10)
const stockTotal = ref(0)
const stockLastPage = ref(1)

const unwrapData = <T = any>(response: any): T => {
  return response?.success !== undefined && response?.data !== undefined ? response.data : response
}

const fetchData = async () => {
  loading.value = true
  try {
    const [summaryRes, stockRes] = await Promise.all([
      api.get('/inventory/summary'),
      api.get('/inventory/stock', {
        isGrouped: true,
        page: stockPage.value,
        perPage: stockPerPage.value,
        sortBy: 'updatedAt',
        sortDirection: 'desc'
      })
    ])

    const summaryData = unwrapData<Summary>(summaryRes)
    if (summaryData) summary.value = { ...summary.value, ...summaryData }
    stockItems.value = Array.isArray((stockRes as any)?.data) ? (stockRes as any).data : []
    stockTotal.value = Number((stockRes as any)?.meta?.total || 0)
    stockLastPage.value = Number((stockRes as any)?.meta?.lastPage || 1)
  } catch (err) {
    console.error('Fetch dashboard error:', err)
  } finally {
    loading.value = false
  }
}

const changeStockPage = (page: number) => {
  if (page < 1 || page > stockLastPage.value || page === stockPage.value || loading.value) return
  stockPage.value = page
  fetchData()
}

const getStockStatus = (item: any) => {
  const qty = Number(item.currentQuantity || 0)
  const reorder = Number(item.material?.reorderPoint || 0)

  if (qty <= 0) return { label: 'ສິນຄ້າໝົດ', class: 'border-rose-100 bg-rose-50 text-rose-600' }
  if (qty <= reorder) return { label: 'ສະຕ໋ອກຕໍ່າ', class: 'border-amber-100 bg-amber-50 text-amber-600' }
  return { label: 'ປົກກະຕິ', class: 'border-emerald-100 bg-emerald-50 text-emerald-600' }
}

onMounted(fetchData)
</script>

<template>
  <div class="space-y-6 font-lao">
    <!-- Page Header (Raw HTML style like Jobs) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-primary/5 rounded-xl border border-primary/10 shadow-sm transition-transform">
          <BarChart3 class="w-5 h-5 text-primary shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-primary tracking-tight leading-tight uppercase">ພາບລວມສິນຄ້າຄົງຄັງ (Inventory Analytics)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ວິເຄາະ ແລະ ຕິດຕາມສະຖານະສິນຄ້າໃນສາງແບບ Real-time</p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <div class="flex items-center gap-2 text-[10px] font-black text-gray-400 bg-white px-4 py-2 rounded-xl border border-gray-100 shadow-sm italic uppercase tracking-widest leading-none">
           <Clock class="w-3.5 h-3.5" />
           ຂໍ້ມູນອັບເດດຫຼ້າສຸດ: {{ new Date().toLocaleTimeString() }}
        </div>
      </div>
    </div>

    <!-- Quick Stats Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 px-1">
      <!-- Total Stock Value -->
      <div class="card hover-lift group relative overflow-hidden">
        <div class="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-primary/10 transition-colors"></div>
        <div class="flex flex-col gap-4 relative">
          <div class="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
             <Wallet class="w-6 h-6" />
          </div>
          <div>
            <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-2">ມູນຄ່າສິນຄ້າໃນສາງທັງໝົດ</p>
            <h3 class="text-lg font-black text-gray-900 tracking-tighter">{{ formatCurrency(summary.totalStockValue) }}</h3>
          </div>
        </div>
      </div>

      <!-- Total Items -->
      <div class="card hover-lift group relative overflow-hidden">
        <div class="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-emerald-500/10 transition-colors"></div>
        <div class="flex flex-col gap-4 relative">
          <div class="w-12 h-12 bg-emerald-50 text-emerald-500 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
             <Package class="w-6 h-6" />
          </div>
          <div>
            <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-2">ປະເພດວັດສະດຸທັງໝົດ</p>
            <h3 class="text-xl font-black text-gray-900 tracking-tighter">{{ (summary?.totalItems || 0).toLocaleString() }} <span class="text-xs font-black text-gray-400 uppercase ml-1">ລາຍການ</span></h3>
          </div>
        </div>
      </div>

      <!-- Low Stock Alert -->
      <div class="card hover-lift group relative overflow-hidden">
        <div class="absolute top-0 right-0 w-32 h-32 bg-rose-500/5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-rose-500/10 transition-colors"></div>
        <div class="flex flex-col gap-4 relative">
          <div :class="['w-12 h-12 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform', (summary?.lowStockCount || 0) > 0 ? 'bg-rose-50 text-rose-500 animate-pulse' : 'bg-gray-50 text-gray-400']">
             <AlertTriangle class="w-6 h-6" />
          </div>
          <div>
            <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-2">ສິນຄ້າໃກ້ໝົດ (Low Stock)</p>
            <h3 :class="['text-xl font-black tracking-tighter', (summary?.lowStockCount || 0) > 0 ? 'text-rose-600' : 'text-gray-900']">{{ (summary?.lowStockCount || 0).toLocaleString() }} <span class="text-xs font-black text-gray-400 uppercase ml-1">ລາຍການ</span></h3>
          </div>
        </div>
      </div>

      <!-- Inventory Turnover -->
      <div class="card hover-lift group relative overflow-hidden">
        <div class="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-blue-500/10 transition-colors"></div>
        <div class="flex flex-col gap-4 relative">
          <div class="w-12 h-12 bg-blue-50 text-blue-500 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
             <ArrowRightLeft class="w-6 h-6" />
          </div>
          <div>
            <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-2">ການເຄື່ອນໄຫວ 30 ວັນ</p>
            <h3 class="text-xl font-black text-gray-900 tracking-tighter">Healthy <span class="text-xs font-black text-blue-500 uppercase ml-1">+12%</span></h3>
          </div>
        </div>
      </div>
    </div>

    <!-- Main Content Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 px-1">
      
      <!-- Left Column: Warehouse Utilization & Recent -->
      <div class="lg:col-span-8 space-y-8">
        
        <!-- Warehouse Summary Cards -->
        <div class="space-y-4">
           <div class="flex items-center justify-between">
              <h3 class="text-[10px] font-black text-primary uppercase tracking-[0.2em] flex items-center gap-2 leading-none italic px-1">
                 <Warehouse class="w-3.5 h-3.5" />
                 ສະຫຼຸບມູນຄ່າແຍກຕາມສາງ (Warehouse Valuation)
              </h3>
              <NuxtLink to="/master-data/warehouses" class="text-[10px] font-black text-primary uppercase tracking-widest hover:underline flex items-center gap-1 leading-none italic">
                 <span class="flex items-center gap-1">ເບິ່ງທັງໝົດ <ChevronRight class="w-3 h-3" /></span>
              </NuxtLink>
           </div>
           
           <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div v-for="w in summary.warehouseSummary" :key="w.id" class="card p-5 flex items-center justify-between group hover:border-primary/20 transition-all">
                 <div class="flex items-center gap-4">
                    <div class="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-400 group-hover:bg-primary group-hover:text-white transition-all">
                       <Warehouse class="w-5 h-5" />
                    </div>
                    <div>
                       <h4 class="text-xs font-black text-gray-800 uppercase tracking-tighter">{{ w.name }}</h4>
                       <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1 opacity-60 italic">{{ w.itemCount }} ລາຍການ</p>
                    </div>
                 </div>
                 <div class="text-right">
                    <p class="text-xs font-black text-gray-900 tracking-tighter">{{ formatCurrency(w.totalValue) }}</p>
                    <div class="w-16 h-1 bg-gray-100 rounded-full mt-2 overflow-hidden">
                       <div class="h-full bg-primary" :style="{ width: (w.totalValue / (summary?.totalStockValue || 1) * 100) + '%' }"></div>
                    </div>
                 </div>
              </div>
           </div>
        </div>

        <!-- Stock Table -->
        <div class="table-container transition-all hover:shadow-xl">
           <div class="px-8 py-6 border-b border-gray-50 flex items-center justify-between bg-white">
              <h3 class="text-[10px] font-black text-primary uppercase tracking-[0.2em] flex items-center gap-3 leading-none italic">
                 <div class="w-8 h-8 bg-primary/5 rounded-xl flex items-center justify-center">
                    <Package class="w-4 h-4 text-primary" />
                 </div>
                 ລາຍການສະຕ໋ອກຫຼ້າສຸດ (Current Stock)
              </h3>
              <NuxtLink to="/inventory/stock" class="px-5 py-2 bg-gray-50 text-[10px] font-black text-gray-400 rounded-xl uppercase tracking-widest hover:bg-primary hover:text-white transition-all shadow-sm italic">
                 ເບິ່ງທັງໝົດ
              </NuxtLink>
           </div>
           
           <div class="overflow-x-auto">
              <table class="table-modern">
                 <thead>
                    <tr class="italic">
                       <th class="px-8 py-5">ວັດສະດຸ (Material)</th>
                       <th class="px-8 py-5">ໝວດໝູ່ (Category)</th>
                       <th class="px-8 py-5 text-center">ຈຳນວນ (Qty)</th>
                       <th class="px-8 py-5">ສະຖານະ (Status)</th>
                       <th class="px-8 py-5 text-right">ອັບເດດ (Updated)</th>
                    </tr>
                 </thead>
                 <tbody class="divide-y divide-gray-50/50 bg-white">
                    <template v-if="loading">
                       <tr v-for="i in 5" :key="i" class="animate-pulse">
                          <td colspan="5" class="px-8 py-5"><div class="h-8 bg-gray-50 rounded-xl w-full"></div></td>
                       </tr>
                    </template>
                    <tr v-else-if="stockItems.length === 0">
                       <td colspan="5" class="px-8 py-12 text-center">
                          <div class="flex flex-col items-center justify-center gap-3 text-gray-400">
                             <Package class="w-8 h-8 opacity-40" />
                             <p class="text-[11px] font-black uppercase tracking-widest italic">ບໍ່ພົບຂໍ້ມູນສະຕ໋ອກ</p>
                          </div>
                       </td>
                    </tr>
                    <template v-else>
                       <tr v-for="item in stockItems" :key="item.id" class="group">
                          <td class="px-8 py-5">
                             <div class="flex flex-col gap-1">
                                <span class="text-xs font-black text-gray-800 leading-none group-hover:text-primary transition-colors uppercase">{{ item.material?.nameLa || '-' }}</span>
                                <span class="text-[10px] font-bold text-gray-400 font-mono italic opacity-70 leading-none">{{ item.material?.barcode || '-' }}</span>
                             </div>
                          </td>
                          <td class="px-8 py-5">
                             <span class="text-[10px] font-black text-gray-400 uppercase tracking-widest italic">{{ item.material?.category?.name || '-' }}</span>
                          </td>
                          <td class="px-8 py-5 text-center">
                             <span class="text-xs font-black font-mono tracking-tighter text-gray-900">
                                {{ Number(item.currentQuantity || 0).toLocaleString() }}
                                <span class="text-[10px] text-gray-400 ml-1">{{ item.material?.unit?.abbreviation || item.material?.unit?.name || '' }}</span>
                             </span>
                          </td>
                          <td class="px-8 py-5">
                             <span :class="['inline-flex items-center px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border', getStockStatus(item).class]">
                                {{ getStockStatus(item).label }}
                             </span>
                          </td>
                          <td class="px-8 py-5 text-right">
                             <span class="text-[10px] font-black text-gray-400 uppercase tracking-tighter leading-none">{{ formatDate(item.updatedAt) }}</span>
                          </td>
                       </tr>
                    </template>
                 </tbody>
              </table>
           </div>

           <div class="px-8 py-5 border-t border-gray-50 bg-white flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div class="text-[10px] font-black text-gray-400 uppercase tracking-widest italic">
                 ສະແດງ {{ stockItems.length }} ຈາກ {{ stockTotal.toLocaleString() }} ລາຍການ
                 <span class="mx-2 text-gray-200">/</span>
                 ໜ້າ {{ stockPage }} ຈາກ {{ stockLastPage }}
              </div>
              <div class="flex items-center gap-2">
                 <button
                   type="button"
                   :disabled="loading || stockPage <= 1"
                   class="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-100 bg-gray-50 text-[10px] font-black text-gray-500 uppercase tracking-widest transition-all hover:bg-primary hover:text-white disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-gray-50 disabled:hover:text-gray-500"
                   @click="changeStockPage(stockPage - 1)"
                 >
                   <ChevronLeft class="w-3.5 h-3.5" />
                   ກ່ອນໜ້າ
                 </button>
                 <div class="flex items-center gap-1">
                    <button
                      v-for="page in stockLastPage"
                      :key="page"
                      v-show="stockLastPage <= 5 || page === 1 || page === stockLastPage || Math.abs(page - stockPage) <= 1"
                      type="button"
                      :disabled="loading"
                      :class="[
                        'w-9 h-9 rounded-xl text-[10px] font-black transition-all disabled:cursor-not-allowed',
                        page === stockPage ? 'bg-primary text-white shadow-sm' : 'bg-gray-50 text-gray-400 hover:bg-primary/10 hover:text-primary'
                      ]"
                      @click="changeStockPage(page)"
                    >
                      {{ page }}
                    </button>
                 </div>
                 <button
                   type="button"
                   :disabled="loading || stockPage >= stockLastPage"
                   class="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-100 bg-gray-50 text-[10px] font-black text-gray-500 uppercase tracking-widest transition-all hover:bg-primary hover:text-white disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-gray-50 disabled:hover:text-gray-500"
                   @click="changeStockPage(stockPage + 1)"
                 >
                   ຕໍ່ໄປ
                   <ChevronRight class="w-3.5 h-3.5" />
                 </button>
              </div>
           </div>
        </div>
      </div>

      <!-- Right Column: Distribution & Quick Actions -->
      <div class="lg:col-span-4 space-y-8">
        
        <!-- Inventory Distribution -->
        <div class="bg-gray-900 p-8 rounded-2xl text-white shadow-2xl relative overflow-hidden group">
           <div class="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-primary/20 to-transparent opacity-50"></div>
           <div class="relative">
              <h3 class="text-[10px] font-black uppercase tracking-[0.2em] mb-8 leading-none italic opacity-60">Inventory Health Distribution</h3>
              
              <div class="space-y-6">
                 <div class="space-y-2">
                    <div class="flex justify-between text-[11px] font-black uppercase tracking-widest italic mb-1">
                       <span>In Stock</span>
                       <span class="text-emerald-400">82%</span>
                    </div>
                    <div class="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                       <div class="h-full bg-emerald-400" style="width: 82%"></div>
                    </div>
                 </div>
                 <div class="space-y-2">
                    <div class="flex justify-between text-[11px] font-black uppercase tracking-widest italic mb-1">
                       <span>Low Stock</span>
                       <span class="text-amber-400">12%</span>
                    </div>
                    <div class="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                       <div class="h-full bg-amber-400" style="width: 12%"></div>
                    </div>
                 </div>
                 <div class="space-y-2">
                    <div class="flex justify-between text-[11px] font-black uppercase tracking-widest italic mb-1">
                       <span>Out of Stock</span>
                       <span class="text-rose-400">6%</span>
                    </div>
                    <div class="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                       <div class="h-full bg-rose-400" style="width: 6%"></div>
                    </div>
                 </div>
              </div>
              
              <div class="mt-10 pt-8 border-t border-white/5 flex items-center justify-between">
                 <div class="flex flex-col">
                    <span class="text-[10px] font-black text-white/40 uppercase tracking-widest italic leading-none mb-1">Stock Accuracy</span>
                    <span class="text-xl font-black text-white tracking-tighter">99.2%</span>
                 </div>
                 <div class="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center group-hover:bg-primary transition-colors">
                    <TrendingUp class="w-6 h-6 text-emerald-400 group-hover:text-white" />
                 </div>
              </div>
           </div>
        </div>

        <!-- Quick Actions Sidebar -->
        <div class="card p-8 space-y-6">
           <h3 class="text-[10px] font-black text-primary uppercase tracking-[0.2em] leading-none italic px-1">Quick Actions</h3>
           
           <div class="grid grid-cols-1 gap-3">
              <NuxtLink to="/inventory/adjustments" class="flex items-center justify-between p-4 bg-gray-50 rounded-2xl hover:bg-primary hover:text-white transition-all group shadow-sm">
                 <div class="flex items-center gap-3">
                    <ArrowUpRight class="w-4 h-4 text-gray-400 group-hover:text-white/60" />
                    <span class="text-[11px] font-black uppercase tracking-widest">ສ້າງໃບປັບປຸງຍອດ</span>
                 </div>
                 <ChevronRight class="w-4 h-4 opacity-0 group-hover:opacity-100 transition-all" />
              </NuxtLink>
              
              <NuxtLink to="/inventory/transfers" class="flex items-center justify-between p-4 bg-gray-50 rounded-2xl hover:bg-emerald-500 hover:text-white transition-all group shadow-sm">
                 <div class="flex items-center gap-3">
                    <ArrowRightLeft class="w-4 h-4 text-gray-400 group-hover:text-white/60" />
                    <span class="text-[11px] font-black uppercase tracking-widest">ໂອນຍ້າຍສິນຄ້າ</span>
                 </div>
                 <ChevronRight class="w-4 h-4 opacity-0 group-hover:opacity-100 transition-all" />
              </NuxtLink>

              <NuxtLink to="/inventory/cycle-count" class="flex items-center justify-between p-4 bg-gray-50 rounded-2xl hover:bg-amber-500 hover:text-white transition-all group shadow-sm">
                 <div class="flex items-center gap-3">
                    <History class="w-4 h-4 text-gray-400 group-hover:text-white/60" />
                    <span class="text-[11px] font-black uppercase tracking-widest">ກວດນັບສະຕ໋ອກ</span>
                 </div>
                 <ChevronRight class="w-4 h-4 opacity-0 group-hover:opacity-100 transition-all" />
              </NuxtLink>
           </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
</style>
