<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { Calculator, PieChart, Warehouse, ChevronDown, Download, Search, Box, Tag, Layers, FileSpreadsheet } from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { exportReport } from '~/utils/export'

definePageMeta({ 
  layout: 'default',
  permission: 'reports.inventory'
})

const api = useApiStore()
const isLoading = ref(false)
const warehouseId = ref('')
const search = ref('')
const warehouses = ref<any[]>([])

const totalValue = ref(0)
const categoryData = ref<any[]>([])
const items = ref<any[]>([])

const fetchData = async () => {
  isLoading.value = true
  try {
    const [valRes, warRes] = await Promise.all([
      api.get('/reports/inventory/valuation', {
        warehouseId: warehouseId.value
      }),
      api.get('/warehouses', { limit: 100 })
    ])

    totalValue.value = valRes.data?.totalValue || 0
    categoryData.value = valRes.data?.categoryValuation || []
    items.value = valRes.data?.detailedValuation || []
    warehouses.value = warRes.data?.data || warRes.data || []
  } catch (err) {
    // Error handled by store
  } finally {
    isLoading.value = false
  }
}

const filteredItems = computed(() => {
  if (!search.value) return items.value
  const s = search.value.toLowerCase()
  return items.value.filter(i => 
    i.materialName?.toLowerCase().includes(s) || 
    i.materialCode?.toLowerCase().includes(s) ||
    i.categoryName?.toLowerCase().includes(s)
  )
})

watch(warehouseId, fetchData)
onMounted(fetchData)

const exportExcel = () => {
  exportReport(items.value, 'inventory_valuation_detailed', [
    { key: 'materialBarcode', label: 'ບາໂຄດ (Barcode)' },
    { key: 'materialName', label: 'ຊື່ວັດສະດຸ (Material Name)' },
    { key: 'categoryName', label: 'ໝວດໝູ່ (Category)' },
    { key: 'warehouseName', label: 'ສາງ (Warehouse)' },
    { key: 'currentQuantity', label: 'ຈຳນວນ (Qty)', transform: (v) => Number(v) },
    { key: 'unitCost', label: 'ລາຄາສະເລ່ຍ (Unit Cost)', transform: (v) => Number(v) },
    { key: 'totalValue', label: 'ມູນຄ່າລວມ (Total Value)', transform: (v) => Number(v) }
  ], {
    title: 'ລາຍງານມູນຄ່າສິນຄ້າຄົງຄັງແບບລະອຽດ (Detailed Inventory Valuation)',
    subtitle: warehouseId.value ? `ສາງ: ${warehouses.value.find(w => w.id === warehouseId.value)?.name}` : 'ລວມທຸກສາງ'
  })
}
</script>

<template>
  <div class="space-y-6 font-lao">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div>
        <h1 class="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <div class="p-1.5 bg-emerald-500 rounded-xl text-white shadow-lg shadow-emerald-500/20">
            <Calculator class="w-5 h-5" />
          </div>
          ລາຍງານມູນຄ່າສິນຄ້າຄົງຄັງ
        </h1>
        <p class="text-slate-500 text-xs mt-1.5 font-medium italic">ວິເຄາະມູນຄ່າສິນຄ້າຄົງເຫຼືອທັງໝົດໃນສາງ ອີງຕາມລາຄາສະເລ່ຍ (WAC) ແລະ FIFO</p>
      </div>
    </div>

    <!-- Summary Dashboard -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Total Value Card -->
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-0 overflow-hidden relative group col-span-1 lg:col-span-1 border-t-4 border-t-emerald-500">
        <div class="p-8 relative">
          <div class="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
            <div class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            Grand Total Valuation
          </div>
          <div class="flex items-end gap-3">
            <p class="text-3xl font-black tabular-nums tracking-tight text-emerald-600">{{ Number(totalValue).toLocaleString() }}</p>
            <span class="text-[11px] font-black text-slate-300 mb-1.5 uppercase tracking-widest">KIP</span>
          </div>
        </div>
        <div class="px-8 py-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
           <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest text-xs">Net Inventory Asset</span>
           <Layers class="w-4 h-4 text-emerald-500" />
        </div>
      </div>

      <!-- Category Breakdown Card -->
      <div class="bg-white rounded-2xl border border-slate-200 shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07),0_10px_20px_-2px_rgba(0,0,0,0.04)] col-span-1 lg:col-span-2 p-0 overflow-hidden flex flex-col">
        <div class="p-5 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
           <div class="flex items-center gap-2">
              <PieChart class="w-3.5 h-3.5 text-emerald-500" />
              <h3 class="text-[11px] font-black text-slate-500 uppercase tracking-widest">Category Distribution</h3>
           </div>
        </div>
        <div class="p-5 grid grid-cols-2 md:grid-cols-4 gap-4 flex-1">
           <div v-for="cat in categoryData.slice(0, 4)" :key="cat.categoryName" class="p-3.5 rounded-xl bg-slate-50 border border-slate-100 hover:border-emerald-200 transition-colors group">
              <p class="text-[11px] font-black text-slate-400 uppercase tracking-tight mb-1 truncate">{{ cat.categoryName }}</p>
              <p class="text-xs font-black text-slate-900 tabular-nums">{{ Number(cat.value).toLocaleString() }}</p>
              <div class="mt-2 h-1 bg-slate-200 rounded-full overflow-hidden">
                 <div class="h-full bg-emerald-500 transition-all duration-1000" :style="{ width: `${(cat.value / totalValue) * 100}%` }"></div>
              </div>
           </div>
        </div>
      </div>
    </div>

    <!-- Main Content Section -->
    <div class="table-container">
      <div class="p-4 border-b border-slate-100 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          <!-- Warehouse Filter -->
          <div class="flex items-center gap-2">
             <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                <Warehouse class="w-3 h-3" /> ສາງ:
             </span>
             <select v-model="warehouseId" class="text-[11px] font-bold bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl outline-none focus:border-emerald-500 focus:bg-white transition-all cursor-pointer min-w-[180px]">
                <option value="">ທຸກສາງ (Global View)</option>
                <option v-for="w in warehouses" :key="w.id" :value="w.id">{{ w.name }}</option>
             </select>
          </div>

          <!-- Search -->
          <div class="relative group">
            <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
            <input 
              v-model="search"
              type="text" 
              placeholder="ຄົ້ນຫາ..." 
              class="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-emerald-500 focus:bg-white w-[250px] transition-all uppercase"
            />
          </div>
        </div>
        
        <div class="flex items-center gap-3">
           <span class="px-2.5 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[11px] font-black uppercase tracking-widest border border-emerald-100">
              {{ filteredItems.length }} Items
           </span>
           <button 
             @click="exportExcel" 
             class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-black transition-all active:scale-95 bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm hover:shadow-md text-[11px] group"
           >
             <FileSpreadsheet class="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
             ສົ່ງອອກ EXCEL
           </button>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="table-modern text-xs">
          <thead>
            <tr>
              <th class="w-14 text-center">#</th>
              <th>ຂໍ້ມູນວັດສະດຸ (Material Details)</th>
              <th>ໝວດໝູ່ (Category)</th>
              <th class="text-right">ຈຳນວນຄົງເຫຼືອ</th>
              <th class="text-right">ລາຄາສະເລ່ຍ</th>
              <th class="text-right pr-6">ມູນຄ່າລວມ (Valuation)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(item, idx) in filteredItems" :key="idx" class="hover:bg-emerald-50/30 transition-colors group">
              <td class="text-center text-[11px] font-bold text-slate-400 font-mono">{{ idx + 1 }}</td>
              <td class="py-4">
                <div class="flex items-center gap-3">
                   <div class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-emerald-50 group-hover:text-emerald-500 transition-colors">
                      <Box class="w-4 h-4" />
                   </div>
                   <div>
                      <div class="text-sm font-bold text-slate-900 tracking-tight uppercase leading-tight">{{ item.materialName }}</div>
                      <div class="text-[11px] font-bold text-slate-400 mt-0.5 uppercase tracking-widest flex items-center gap-1.5">
                         <Tag class="w-2.5 h-2.5" /> {{ item.materialBarcode }}
                      </div>
                   </div>
                </div>
              </td>
              <td class="py-4">
                <div class="flex flex-col">
                   <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-black uppercase tracking-widest inline-block w-fit">
                      {{ item.categoryName || 'General' }}
                   </span>
                   <span class="text-[11px] text-slate-400 mt-1 italic">{{ item.warehouseName }}</span>
                </div>
              </td>
              <td class="text-right py-4">
                <span class="text-sm font-black text-slate-900 tabular-nums tracking-tighter">{{ Number(item.currentQuantity).toLocaleString() }}</span>
              </td>
              <td class="text-right py-4 text-slate-500 font-bold tabular-nums text-[11px]">
                {{ Number(item.unitCost).toLocaleString() }}
              </td>
              <td class="text-right pr-6 py-4">
                <div class="flex flex-col items-end">
                   <span class="text-sm font-black text-emerald-600 tabular-nums tracking-tighter">
                      {{ Number(item.totalValue).toLocaleString() }}
                   </span>
                   <span class="text-[11px] font-black text-slate-300 uppercase tracking-widest mt-0.5">KIP</span>
                </div>
              </td>
            </tr>
            <tr v-if="filteredItems.length === 0">
               <td colspan="6" class="py-16 text-center opacity-30">
                  <Calculator class="w-10 h-10 mx-auto mb-2" />
                  <p class="text-[11px] font-black uppercase tracking-widest italic">No valuation data found</p>
               </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="p-4 border-t border-slate-100 bg-slate-50/30 flex items-center justify-between">
         <div class="flex items-center gap-4 text-[11px] font-black text-slate-400 uppercase tracking-widest italic opacity-60">
            <span>Verified Financial Snapshot</span>
            <div class="w-1 h-1 rounded-full bg-slate-300"></div>
            <span>Calculated using WAC/FIFO Method</span>
         </div>
         <div class="text-[11px] font-black text-slate-900">
            Page 1 of 1
         </div>
      </div>
    </div>
  </div>
</template>
