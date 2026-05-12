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
const { formatNumber, formatCurrency } = useFormatter()
const isLoading = ref(false)
const warehouseId = ref('')
const search = ref('')
const warehouses = ref<any[]>([])

const totalValue = ref(0)
const categoryData = ref<any[]>([])
const items = ref<any[]>([])

// Pagination state
const currentPage = ref(1)
const perPage = ref(20)
const totalItems = ref(0)
const totalPages = ref(1)

const fetchData = async () => {
  isLoading.value = true
  try {
    const [valRes, warRes] = await Promise.all([
      api.get('/reports/inventory/valuation', {
        warehouseId: warehouseId.value,
        search: search.value,
        page: currentPage.value,
        perPage: perPage.value
      }),
      api.get('/warehouses', { limit: 100 })
    ])

    const valData = valRes.data || {}
    totalValue.value = valData.totalValue || 0
    categoryData.value = valData.categoryValuation || []
    
    // Detailed Valuation is now paginated
    const detailed = valData.detailedValuation || {}
    items.value = detailed.data || []
    totalItems.value = detailed.meta?.total || 0
    totalPages.value = detailed.meta?.lastPage || 1

    warehouses.value = warRes.data?.data || warRes.data || []
  } catch (err) {
    // Error handled by store
  } finally {
    isLoading.value = false
  }
}

// Search with debounce
let searchTimeout: any = null
watch(search, () => {
  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    currentPage.value = 1
    fetchData()
  }, 500)
})

watch([warehouseId, currentPage, perPage], fetchData)
onMounted(fetchData)

const exportExcel = async () => {
  isLoading.value = true
  try {
    // Fetch all items without pagination for export
    const res = await api.get('/reports/inventory/valuation', {
      warehouseId: warehouseId.value,
      perPage: 10000 // Large limit for export
    })
    
    const allItems = res.data?.detailedValuation?.data || []
    const summaryData = res.data?.categoryValuation || []
    const grandTotal = res.data?.totalValue || 0

    // Prepare Sheets
    const sheets: any[] = []

    // 1. Summary Sheet
    sheets.push({
      name: 'Summary',
      data: summaryData,
      columns: [
        { key: 'categoryName', label: 'ໝວດໝູ່ (Category)' },
        { key: 'totalQuantity', label: 'ຈຳນວນທັງໝົດ (Total Qty)', transform: (v: any) => Number(v) },
        { key: 'value', label: 'ມູນຄ່າລວມ (Total Value)', transform: (v: any) => Number(v) }
      ],
      options: {
        title: 'ບົດສະຫຼຸບມູນຄ່າສິນຄ້າຄົງຄັງ (Inventory Valuation Summary)',
        subtitle: `ຍອດລວມທັງໝົດ: ${formatCurrency(grandTotal)} KIP`,
        footer: ['ລວມທັງໝົດ (Grand Total)', '', grandTotal]
      }
    })

    // 2. All Items Sheet (Sorted by Category)
    const sortedAllItems = [...allItems].sort((a, b) => (a.categoryName || '').localeCompare(b.categoryName || ''))
    sheets.push({
      name: 'All Items',
      data: sortedAllItems,
      columns: [
        { key: 'materialName', label: 'ຊື່ວັດສະດຸ (Material Name)' },
        { key: 'categoryName', label: 'ໝວດໝູ່ (Category)' },
        { key: 'materialBarcode', label: 'ບາໂຄດ (Barcode)' },
        { key: 'warehouseName', label: 'ສາງ (Warehouse)' },
        { key: 'currentQuantity', label: 'ຈຳນວນ (Qty)', transform: (v: any) => Number(v) },
        { key: 'unitCost', label: 'ລາຄາສະເລ່ຍ (Unit Cost)', transform: (v: any) => Number(v) },
        { key: 'totalValue', label: 'ມູນຄ່າລວມ (Total Value)', transform: (v: any) => Number(v) }
      ],
      options: {
        title: 'ລາຍການວັດສະດຸທັງໝົດ (All Inventory Items)',
        subtitle: `ຈັດລຽງຕາມໝວດໝູ່ | ສາງ: ${warehouseId.value ? warehouses.value.find(w => w.id === warehouseId.value)?.name : 'ລວມທຸກສາງ'}`,
        footer: ['ລວມທັງໝົດ (Grand Total)', '', '', '', '', '', grandTotal]
      }
    })

    // 3. Group items by category (Individual sheets)
    const categories: string[] = Array.from(new Set(allItems.map((i: any) => (i.categoryName || 'General') as string)))
    
    categories.forEach((catName: string) => {
      const catItems = allItems.filter((i: any) => (i.categoryName || 'General') === catName)
      const catTotal = catItems.reduce((acc: number, item: any) => acc + Number(item.totalValue || 0), 0)

      sheets.push({
        name: catName.substring(0, 30), // Excel sheet name limit
        data: catItems,
        columns: [
          { key: 'materialBarcode', label: 'ບາໂຄດ (Barcode)' },
          { key: 'materialName', label: 'ຊື່ວັດສະດຸ (Material Name)' },
          { key: 'warehouseName', label: 'ສາງ (Warehouse)' },
          { key: 'currentQuantity', label: 'ຈຳນວນ (Qty)', transform: (v: any) => Number(v) },
          { key: 'unitCost', label: 'ລາຄາສະເລ່ຍ (Unit Cost)', transform: (v: any) => Number(v) },
          { key: 'totalValue', label: 'ມູນຄ່າລວມ (Total Value)', transform: (v: any) => Number(v) }
        ],
        options: {
          title: `ລາຍລະອຽດໝວດໝູ່: ${catName}`,
          subtitle: `ສາງ: ${warehouseId.value ? warehouses.value.find(w => w.id === warehouseId.value)?.name : 'ລວມທຸກສາງ'}`,
          footer: ['ລວມໝວດໝູ່ (Category Total)', '', '', '', '', catTotal]
        }
      })
    })

    exportMultiSheetReport(sheets, 'inventory_valuation_complete')
  } catch (err) {
    // Error handled by store
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="space-y-6 font-lao">
    <!-- Page Header (Raw HTML style like Jobs) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-emerald-50 rounded-xl border border-emerald-100 shadow-sm transition-transform">
          <Calculator class="w-5 h-5 text-emerald-600 shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-emerald-600 tracking-tight leading-tight uppercase">ລາຍງານມູນຄ່າສິນຄ້າຄົງຄັງ (Inventory Valuation)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ວິເຄາະມູນຄ່າສິນຄ້າຄົງເຫຼືອທັງໝົດໃນສາງ ອີງຕາມລາຄາສະເລ່ຍ (WAC) ແລະ FIFO</p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <button 
          @click="exportExcel" 
          :disabled="isLoading"
          class="flex items-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-xl font-black text-xs shadow-lg shadow-emerald-600/20 hover:scale-105 active:scale-95 transition-all uppercase tracking-widest disabled:opacity-50"
        >
          <FileSpreadsheet class="w-4 h-4" />
          {{ isLoading ? 'ກຳລັງປະມວນຜົນ...' : 'ສົ່ງອອກ EXCEL' }}
        </button>
      </div>
    </div>

    <!-- Summary Dashboard -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Total Value Card -->
      <div class="card p-0 overflow-hidden relative group col-span-1 lg:col-span-1 border-t-4 border-t-emerald-500">
        <div class="p-8 relative">
          <div class="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
            <div class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            Grand Total Valuation
          </div>
          <div class="flex items-end gap-3">
            <p class="text-3xl font-black tabular-nums tracking-tight text-emerald-600">{{ formatCurrency(totalValue) }}</p>
            <span class="text-[11px] font-black text-slate-300 mb-1.5 uppercase tracking-widest">KIP</span>
          </div>
        </div>
        <div class="px-8 py-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
           <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest text-xs">Net Inventory Asset</span>
           <Layers class="w-4 h-4 text-emerald-500" />
        </div>
      </div>

      <!-- Category Breakdown Card -->
      <div class="card col-span-1 lg:col-span-2 p-0 overflow-hidden flex flex-col">
        <div class="p-5 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
           <div class="flex items-center gap-2">
              <PieChart class="w-3.5 h-3.5 text-emerald-500" />
              <h3 class="text-[11px] font-black text-slate-500 uppercase tracking-widest">Category Distribution</h3>
           </div>
           <span class="text-[10px] font-bold text-slate-400 italic">Scroll horizontally to view more</span>
        </div>
        <div class="p-5 flex items-center gap-4 overflow-x-auto custom-scrollbar-h pb-6">
           <div v-for="cat in categoryData" :key="cat.categoryName" class="min-w-[180px] p-4 rounded-xl bg-slate-50 border border-slate-100 hover:border-emerald-200 transition-all group hover:bg-white hover:shadow-md active:scale-95 cursor-pointer">
              <p class="text-[10px] font-black text-slate-400 uppercase tracking-tight mb-1 truncate">{{ cat.categoryName }}</p>
              <p class="text-xs font-black text-slate-900 tabular-nums">{{ formatCurrency(cat.value) }}</p>
              <div class="mt-3 h-1 bg-slate-200 rounded-full overflow-hidden">
                 <div class="h-full bg-emerald-500 transition-all duration-1000" :style="{ width: `${Math.min(100, (cat.value / totalValue) * 100)}%` }"></div>
              </div>
           </div>
           <div v-if="categoryData.length === 0" class="w-full text-center py-4 text-slate-300 italic text-[11px]">
             No category data available
           </div>
        </div>
      </div>
    </div>

    <!-- Main Content Section -->
    <div class="table-container transition-all hover:shadow-md hover:shadow-gray-100/50">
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
              {{ formatNumber(totalItems) }} ລາຍການ
           </span>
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
            <tr v-for="(item, idx) in items" :key="idx" class="hover:bg-emerald-50/30 transition-colors group">
              <td class="text-center text-[11px] font-bold text-slate-400 font-mono">{{ (currentPage - 1) * perPage + idx + 1 }}</td>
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
                <span class="text-sm font-black text-slate-900 tabular-nums tracking-tighter">{{ formatNumber(item.currentQuantity) }}</span>
              </td>
              <td class="text-right py-4 text-slate-500 font-bold tabular-nums text-[11px]">
                {{ formatCurrency(item.unitCost) }}
              </td>
              <td class="text-right pr-6 py-4">
                <div class="flex flex-col items-end">
                   <span class="text-sm font-black text-emerald-600 tabular-nums tracking-tighter">
                      {{ formatCurrency(item.totalValue) }}
                   </span>
                   <span class="text-[11px] font-black text-slate-300 uppercase tracking-widest mt-0.5">KIP</span>
                </div>
              </td>
            </tr>
            <tr v-if="items.length === 0">
               <td colspan="6" class="py-16 text-center opacity-30">
                  <Calculator class="w-10 h-10 mx-auto mb-2" />
                  <p class="text-[11px] font-black uppercase tracking-widest italic">No valuation data found</p>
               </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="totalItems > 0" class="p-4 border-t border-slate-100 bg-slate-50/30">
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
  </div>
</template>
