<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { 
  X, 
  Save, 
  Plus, 
  Trash2, 
  Sliders, 
  Warehouse, 
  MapPin, 
  Calendar,
  Info,
  Package,
  ArrowUpCircle,
  ArrowDownCircle,
  Loader2,
  Search,
  AlertTriangle,
  Database,
  ChevronDown,
  ChevronUp,
  History,
  QrCode,
  ShoppingBag
} from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { useToastStore } from '~/stores/toast'
import BaseModal from '../ui/BaseModal.vue'
import InputNumber from '../ui/InputNumber.vue'

const props = defineProps<{
  show: boolean
  id?: number | null
  readonly?: boolean
}>()

const emit = defineEmits(['close', 'saved'])

const api = useApiStore()
const toast = useToastStore()

// State
const loading = ref(false)
const saving = ref(false)
const warehouses = ref<any[]>([])
const locations = ref<any[]>([])
const materials = ref<any[]>([])

interface AdjustmentItem {
  materialId: number | null
  locationId: number | null
  type: 'increase' | 'decrease'
  quantity: number
  reason: string
  currentQty?: number
}

interface AdjustmentForm {
  warehouseId: number | null
  adjustDate: string
  notes: string
  items: AdjustmentItem[]
}

const getInitialForm = (): AdjustmentForm => ({
  warehouseId: null,
  adjustDate: new Date().toISOString().split('T')[0] ?? '',
  notes: '',
  items: []
})

const form = ref<AdjustmentForm>(getInitialForm())

// Fetch Data
const fetchData = async () => {
  loading.value = true
  try {
    const promises: Promise<any>[] = [
      api.get('/warehouses', { limit: 100 }),
      api.get('/materials', { limit: 1000 })
    ]
    
    if (props.id) {
      promises.push(api.get(`/inventory/adjustments/${props.id}`))
    }
    
    const [warRes, matRes, adjRes] = await Promise.all(promises)
    warehouses.value = warRes.data || warRes
    materials.value = matRes.data || matRes
    
    if (props.id && adjRes) {
      const adj = adjRes.data || adjRes
      form.value = {
        warehouseId: adj.warehouseId,
        adjustDate: adj.adjustDate ? (new Date(adj.adjustDate).toISOString().split('T')[0] ?? '') : '',
        notes: adj.notes || '',
        items: (adj.items || []).map((i: any) => ({
          materialId: i.materialId,
          locationId: i.locationId,
          type: Number(i.variance) >= 0 ? 'increase' : 'decrease',
          quantity: Math.abs(Number(i.variance)),
          reason: i.remark || i.reason || '',
          currentQty: Number(i.systemQty || 0)
        }))
      }
      if (adj.warehouseId) fetchLocations(adj.warehouseId)
    } else {
      form.value = getInitialForm()
      // Auto-select first warehouse if creating new
      if (warehouses.value.length > 0) {
        form.value.warehouseId = warehouses.value[0].id
      }
    }
  } catch (err) {
    console.error('Fetch error:', err)
  } finally {
    loading.value = false
  }
}

const fetchLocations = async (warehouseId: number) => {
  try {
    const res = await api.get('/locations', { warehouseId, limit: 1000 })
    locations.value = res.data || res
  } catch (err) {
    console.error('Fetch locations error:', err)
  }
}

const fetchItemStock = async (index: number) => {
  const item = form.value.items[index]
  if (!item || !item.materialId || !item.locationId || !form.value.warehouseId) return

  try {
    const res = await api.get('/inventory/stock', {
      materialId: item.materialId,
      warehouseId: form.value.warehouseId,
      locationId: item.locationId,
      limit: 1
    })
    const stock = res.data?.data?.[0] || res.data?.[0] || res?.[0]
    item.currentQty = stock ? Number(stock.currentQuantity) : 0
  } catch (err) {
    if (item) item.currentQty = 0
  }
}

// Quick Search Logic (PO Style)
const quickSearch = ref('')
const quickSearchResults = ref<any[]>([])
const isSearching = ref(false)
let searchTimeout: any = null

const onScanSearchInput = () => {
  if (!form.value.warehouseId) {
    quickSearchResults.value = []
    quickSearch.value = ''
    toast.warning('ກະລຸນາເລືອກສາງກ່ອນຄົ້ນຫາວັດສະດຸ')
    return
  }

  const text = quickSearch.value.trim()
  if (!text) {
    quickSearchResults.value = []
    return
  }

  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(async () => {
    isSearching.value = true
    try {
      const response = await api.get('/materials', { 
        search: text, 
        warehouseId: form.value.warehouseId,
        filterByWarehouse: true,
        limit: 12 
      })
      quickSearchResults.value = response.data || response || []

      // Exact barcode match auto-add
      if (quickSearchResults.value.length === 1 && quickSearchResults.value[0].barcode === text) {
        selectFromQuickSearch(quickSearchResults.value[0])
      }
    } catch (err) {
      console.error('Smart Search Error:', err)
    } finally {
      isSearching.value = false
    }
  }, 300)
}

const selectFromQuickSearch = (material: any) => {
  addMaterialToForm(material)
  quickSearch.value = ''
  quickSearchResults.value = []
}

const onQuickAdd = async () => {
  if (!form.value.warehouseId) {
    toast.warning('ກະລຸນາເລືອກສາງກ່ອນເພີ່ມລາຍການ')
    return
  }
  const searchText = quickSearch.value.trim()
  if (!searchText) return
  
  if (quickSearchResults.value.length > 0) {
    selectFromQuickSearch(quickSearchResults.value[0])
    return
  }

  loading.value = true
  try {
    const response = await api.get('/materials', { 
      search: searchText, 
      warehouseId: form.value.warehouseId,
      filterByWarehouse: true,
      limit: 1 
    })
    const items = response.data || response
    const match = Array.isArray(items) && items.length > 0 ? items[0] : null
    if (match) selectFromQuickSearch(match)
    else toast.error('ບໍ່ພົບວັດສະດຸທີ່ຄົ້ນຫາ')
  } catch (err) {} finally {
    loading.value = false
  }
}

const addMaterialToForm = (match: any) => {
  // If we already have items and its the first empty one, replace it
  const firstItem = form.value.items[0]
  if (form.value.items.length === 1 && firstItem && !firstItem.materialId) {
    form.value.items = []
  }

  // Auto-select location if only one exists in this warehouse
  const defaultLocationId = locations.value.length === 1 ? locations.value[0].id : null

  form.value.items.push({
    materialId: match.id,
    locationId: defaultLocationId,
    type: 'increase',
    quantity: 1,
    reason: 'Correction',
    currentQty: 0
  })
  
  // If location was auto-selected, fetch stock immediately
  if (defaultLocationId) {
    fetchItemStock(form.value.items.length - 1)
  }

  // Update local materials if needed
  if (!materials.value.find(m => m.id === match.id)) {
    materials.value.push(match)
  }
  
  toast.success(`ເພີ່ມ: ${match.nameLa}`)
}

const getMaterialName = (id: number | null) => {
  if (!id) return ''
  const m = materials.value.find(m => m.id === id)
  return m ? m.nameLa : 'Unknown'
}

const getMaterialBarcode = (id: number | null) => {
  if (!id) return 'N/A'
  const m = materials.value.find(m => m.id === id)
  return m ? m.barcode || 'N/A' : '...'
}

watch(() => form.value.warehouseId, (newId) => {
  if (newId) {
    fetchLocations(newId)
    if (!props.id) form.value.items.forEach(i => i.locationId = null)
  } else {
    locations.value = []
  }
})

watch(() => props.show, (newVal) => {
  if (newVal) fetchData()
})

const addItem = () => {
  form.value.items.push({ materialId: null, locationId: null, type: 'increase', quantity: 1, reason: '', currentQty: 0 })
}

const removeItem = (index: number) => {
  form.value.items.splice(index, 1)
}

const submitForm = async () => {
  if (!form.value.warehouseId || form.value.items.some(i => !i.materialId || !i.locationId)) {
    toast.warning('ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບຖ້ວນ (ສາງ, ວັດສະດຸ ແລະ ບ່ອນເກັບ)')
    return
  }

  saving.value = true
  try {
    const payload = {
      ...form.value,
      items: form.value.items.map(i => ({
        materialId: i.materialId,
        locationId: i.locationId,
        quantity: i.type === 'increase' ? i.quantity : -i.quantity,
        reason: i.reason
      }))
    }

    if (props.id) {
      await api.update('/inventory/adjustments', props.id, payload)
      toast.success('ແກ້ໄຂລາຍການປັບປຸງສຳເລັດ')
    } else {
      await api.create('/inventory/adjustments', payload)
      toast.success('ສ້າງລາຍການປັບປຸງສຳເລັດ')
    }
    emit('saved')
    emit('close')
  } catch (err: any) {
    toast.error(err.response?.data?.message || 'ບໍ່ສາມາດບັນທຶກຂໍ້ມູນໄດ້')
  } finally {
    saving.value = false
  }
}

const modalTitle = computed(() => {
  if (props.id) return props.readonly ? 'ລາຍລະອຽດການປັບປຸງ' : 'ແກ້ໄຂການປັບປຸງ'
  return 'ສ້າງລາຍການປັບປຸງຍອດສະຕັອກ'
})

</script>

<template>
  <BaseModal :show="props.show" :title="modalTitle" size="full" @close="emit('close')">
    <div class="space-y-6 font-sans py-2 custom-scrollbar">
      <!-- Warning Header -->
      <div class="rounded-xl border border-amber-300 bg-amber-50/40 p-4 flex items-start gap-4 shadow-sm mx-1">
        <div class="w-8 h-8 bg-amber-600 rounded-lg flex items-center justify-center text-white shrink-0 shadow-lg shadow-amber-200">
           <Sliders class="w-4 h-4" />
        </div>
        <div>
          <p class="text-[11px] font-black text-amber-800 uppercase tracking-widest leading-none mb-1">ແບບຟອມປັບປຸງສະຕັອກ</p>
          <p class="text-[10px] text-amber-700 font-bold uppercase tracking-widest italic opacity-70 leading-tight">ການປັບປຸງຈະມີຜົນທັນທີຕໍ່ຍອດສະຕັອກ ແລະ ບໍ່ສາມາດລົບລ້າງການເຄື່ອນໄຫວໄດ້</p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 px-1">
        <!-- LEFT COLUMN: Sidebar -->
        <div class="lg:col-span-4 space-y-4">
          <div class="bg-white p-5 rounded-xl border border-gray-300 shadow-sm space-y-5 relative overflow-hidden group/meta">
            <div class="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full -mr-16 -mt-16 blur-2xl group-hover/meta:scale-150 transition-transform duration-700"></div>
            
            <div class="flex items-center gap-2 mb-6 text-amber-600 relative">
              <Sliders class="w-5 h-5 shadow-sm" />
              <h3 class="text-xs font-black uppercase tracking-widest leading-none">ຂໍ້ມູນທົ່ວໄປ</h3>
            </div>

            <!-- Warehouse -->
            <div class="space-y-3 relative">
              <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">ສາງທີ່ດຳເນີນການ <span class="text-red-500">*</span></label>
              <div class="relative group/wh">
                <Warehouse class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within/wh:text-amber-600 transition-colors" />
                <select :disabled="readonly || !!id" v-model="form.warehouseId" class="w-full pl-11 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black text-gray-800 focus:bg-white focus:ring-4 focus:ring-amber-500/5 transition-all outline-none appearance-none cursor-pointer disabled:bg-gray-100 uppercase tracking-tighter">
                  <option :value="null" disabled>-- ເລືອກສາງ --</option>
                  <option v-for="w in warehouses" :key="w.id" :value="w.id">{{ w.name }} ({{ w.code }})</option>
                </select>
                <ChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            <!-- Date -->
            <div class="space-y-3 pt-4 border-t border-gray-50 relative">
              <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">ວັນທີດຳເນີນການ <span class="text-red-500">*</span></label>
              <div class="relative group/date">
                <Calendar class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within/date:text-amber-600 transition-colors" />
                <input :disabled="readonly" v-model="form.adjustDate" type="date" class="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black text-gray-800 focus:bg-white focus:ring-4 focus:ring-amber-500/5 transition-all outline-none disabled:opacity-50 font-mono">
              </div>
            </div>

            <!-- Notes -->
            <div class="space-y-3 pt-4 border-t border-gray-50 relative">
               <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">ໝາຍເຫດລວມ</label>
               <textarea 
                 v-model="form.notes"
                 :disabled="readonly"
                 rows="3"
                 placeholder="..."
                 class="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-700 focus:bg-white focus:ring-4 focus:ring-amber-500/5 transition-all outline-none resize-none"
               ></textarea>
            </div>
          </div>

          <!-- Helper Card -->
          <div class="bg-amber-50/50 border border-amber-300 p-5 rounded-xl space-y-3">
             <div class="flex items-center gap-2">
                <Info class="w-4 h-4 text-amber-600" />
                <h4 class="text-[11px] font-black text-amber-800 uppercase tracking-widest leading-none">Stock Reconciliation</h4>
             </div>
             <p class="text-[10px] text-amber-700/70 font-bold leading-relaxed italic">
               ເລືອກວັດສະດຸ ແລະ ບ່ອນເກັບ ເພື່ອເບິ່ງຍອດໃນລະບົບປະຈຸບັນ ກ່ອນທີ່ຈະປັບປຸງຍອດແທ້.
             </p>
          </div>
        </div>

        <!-- RIGHT COLUMN: Adjustment Lines -->
        <div class="lg:col-span-8 space-y-4">
          <div class="bg-white rounded-xl border border-gray-300 shadow-sm overflow-hidden min-h-[500px] flex flex-col relative transition-all hover:shadow-md">
            <!-- Table Header & Quick Search (PO Style) -->
            <div class="p-5 border-b border-gray-100 bg-white shadow-sm z-[50] font-sans">
              <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                 <div class="flex items-center gap-3">
                  <div class="w-8 h-8 bg-amber-50 rounded-xl flex items-center justify-center">
                    <ShoppingBag class="w-5 h-5 text-amber-600 shadow-sm" />
                  </div>
                  <h3 class="text-xs font-black text-gray-900 uppercase tracking-widest leading-none">ລາຍການທີຕ້ອງການປັບປຸງ</h3>
                </div>
                
                <div v-if="!readonly" class="flex flex-grow max-w-xl gap-2 ml-auto relative">
                   <div class="relative flex-grow group">
                     <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 group-focus-within:text-amber-600 transition-colors" />
                     <input 
                       v-model="quickSearch" 
                       @input="onScanSearchInput"
                       @keyup.enter="onQuickAdd"
                       :disabled="!form.warehouseId"
                       type="text" 
                       :placeholder="!form.warehouseId ? 'ກະລຸນາເລືອກສາງກ່ອນ...' : 'ພິມຊື່ ຫຼື ສະແກນບາໂຄດເພື່ອເພີ່ມລາຍການ...'" 
                       class="w-full pl-12 pr-10 py-2.5 bg-gray-50/30 border border-gray-200 rounded-2xl text-[11px] font-black focus:bg-white focus:border-amber-400/40 focus:ring-4 focus:ring-amber-500/5 transition-all outline-none shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                     >
                     <div class="absolute right-3 top-1/2 -translate-y-1/2 bg-white px-2 py-1 rounded-lg border border-gray-100 shadow-sm">
                       <QrCode class="w-4 h-4 text-gray-300 group-focus-within:text-amber-600" />
                     </div>
                   </div>

                   <!-- Quick Search Suggestions (PO Style) -->
                   <div v-if="quickSearch && (quickSearchResults.length > 0 || isSearching)" class="absolute left-0 top-full mt-2 w-full bg-white rounded-2xl shadow-2xl border border-gray-100 z-[9999] max-h-[400px] overflow-y-auto custom-scrollbar">
                      <div v-if="isSearching" class="p-4 flex items-center justify-center gap-3 border-b border-gray-50 sticky top-0 bg-white/90 backdrop-blur-md">
                        <Loader2 class="w-4 h-4 text-amber-600 animate-spin" />
                        <span class="text-[11px] font-black text-gray-400 uppercase tracking-widest">ກຳລັງຄົ້ນຫາວັດສະດຸ...</span>
                      </div>
                      
                      <template v-if="quickSearchResults.length > 0">
                       <button 
                         v-for="m in quickSearchResults" 
                         :key="m.id"
                         @click="selectFromQuickSearch(m)"
                         class="w-full px-4 py-3 hover:bg-amber-50 flex items-center justify-between border-b border-gray-50 last:border-0 transition-colors group"
                       >
                         <div class="text-left">
                           <div class="flex items-center gap-2">
                             <p class="text-[11px] font-black text-gray-800">{{ m.nameLa }}</p>
                             <span class="px-1.5 py-0.5 bg-gray-100 text-[11px] font-black text-gray-400 rounded uppercase tracking-tighter">{{ m.category?.name || 'ທົ່ວໄປ' }}</span>
                           </div>
                           <div class="flex items-center gap-2 mt-0.5">
                             <p class="text-[11px] font-medium text-gray-400 font-mono">{{ m.barcode || '---' }}</p>
                           </div>
                         </div>
                         <div class="text-right">
                           <p class="text-[11px] font-black text-amber-600 group-hover:scale-110 transition-transform">{{ m.unit?.name || 'UNIT' }}</p>
                         </div>
                       </button>
                      </template>
                      
                      <div v-else-if="!isSearching && quickSearch" class="p-8 text-center bg-gray-50/30">
                        <div class="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-2">
                          <AlertTriangle class="w-5 h-5 text-gray-300" />
                        </div>
                        <p class="text-[11px] font-black text-gray-400 uppercase tracking-widest">ບໍ່ພົບວັດສະດຸທີ່ຕົງກັບຄຳຄົ້ນຫາ</p>
                      </div>
                   </div>
                </div>
              </div>
            </div>

            <div class="flex-grow overflow-x-auto custom-scrollbar">
              <table class="w-full text-xs text-left border-collapse">
                <thead class="sticky top-0 z-10 bg-gray-50/80 backdrop-blur-md">
                  <tr class="uppercase tracking-[0.2em] font-black text-gray-500 border-b border-gray-200">
                    <th class="px-6 py-4 min-w-[280px]">ເລືອກວັດສະດຸ</th>
                    <th class="px-6 py-4 min-w-[180px]">ບ່ອນເກັບ</th>
                    <th class="px-6 py-4 text-center min-w-[100px]">ຍອດເດີມ</th>
                    <th class="px-6 py-4 text-center min-w-[160px]">ປັບປຸງ (+/-)</th>
                    <th class="px-6 py-4 min-w-[250px]">ສາເຫດປັບປຸງ</th>
                    <th v-if="!readonly" class="px-6 py-4 w-16"></th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-50">
                  <tr v-if="loading" v-for="n in 3" :key="n" class="animate-pulse">
                     <td colspan="6" class="px-6 py-8 bg-gray-50/20"></td>
                  </tr>
                  <tr v-for="(item, index) in form.items" :key="index" class="group/row transition-all hover:bg-gray-50/50">
                    <td class="px-6 py-5 min-w-[280px]">
                      <div class="flex items-center gap-3">
                        <div class="w-8 h-8 bg-gray-50 rounded-xl flex items-center justify-center shrink-0">
                          <Package class="w-4 h-4 text-gray-400" />
                        </div>
                        <div>
                          <p class="text-[11px] font-black text-gray-800">{{ getMaterialName(item.materialId) || 'ຍັງບໍ່ໄດ້ເລືອກ' }}</p>
                          <p class="text-[11px] font-medium text-gray-400 italic">Barcode: {{ getMaterialBarcode(item.materialId) }}</p>
                        </div>
                      </div>
                    </td>
                    <td class="px-6 py-5 min-w-[180px]">
                      <div class="relative group/loc">
                        <MapPin class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within/loc:text-amber-600 transition-colors" />
                        <select 
                          :disabled="readonly || !form.warehouseId" 
                          v-model="item.locationId" 
                          @change="fetchItemStock(index)"
                          class="w-full pl-10 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-lg text-[11px] font-black text-gray-800 appearance-none focus:bg-white focus:ring-4 focus:ring-amber-500/5 outline-none disabled:opacity-30 cursor-pointer uppercase tracking-tighter"
                        >
                          <option :value="null">ບ່ອນເກັບ...</option>
                          <option v-for="l in locations" :key="l.id" :value="l.id">{{ l.name }}</option>
                        </select>
                        <ChevronDown class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-300 pointer-events-none" />
                      </div>
                    </td>
                    <td class="px-6 py-5 text-center min-w-[100px]">
                      <div class="inline-flex flex-col items-center gap-1">
                        <div class="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-[11px] font-black text-gray-400 font-mono shadow-inner">
                           {{ Number(item.currentQty || 0).toLocaleString() }}
                        </div>
                        <span class="text-[11px] font-black text-gray-300 uppercase tracking-widest italic opacity-60">System Qty</span>
                      </div>
                    </td>
                    <td class="px-6 py-5 min-w-[160px]">
                      <div class="flex items-center gap-2">
                        <button 
                          v-if="!readonly"
                          @click="item.type = item.type === 'increase' ? 'decrease' : 'increase'"
                          :class="['w-9 h-9 shrink-0 flex items-center justify-center rounded-xl transition-all shadow-sm border', 
                             item.type === 'increase' ? 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100'
                          ]"
                        >
                          <ChevronUp v-if="item.type === 'increase'" class="w-5 h-5" />
                          <ChevronDown v-else class="w-5 h-5" />
                        </button>
                        <InputNumber
                          v-model="item.quantity"
                          :disabled="readonly"
                          :is-number="true"
                          class="text-center"
                          :options="{ numeral: true, numeralPositiveOnly: true }"
                        />
                      </div>
                    </td>
                    <td class="px-6 py-5">
                      <input :disabled="readonly" v-model="item.reason" type="text" placeholder="..." class="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-[11px] font-bold focus:bg-white focus:ring-4 focus:ring-amber-500/5 transition-all outline-none">
                    </td>
                    <td v-if="!readonly" class="px-6 py-5 text-center border-l border-gray-50">
                      <button @click="removeItem(index)" class="p-2.5 text-gray-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all active:scale-95">
                        <Trash2 class="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                  <tr v-if="form.items.length === 0">
                     <td colspan="6" class="py-24 text-center">
                        <div class="flex flex-col items-center gap-4 opacity-30 translate-y-4">
                           <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center border border-gray-200">
                              <ShoppingBag class="w-8 h-8 text-gray-300" />
                           </div>
                           <div class="space-y-1">
                             <p class="font-black text-[11px] uppercase tracking-[0.2em] text-gray-500">ລາຍການວັດສະດຸວ່າງເປົ່າ</p>
                             <p class="text-[11px] font-bold text-gray-400 uppercase tracking-widest italic font-sans">ໃຊ້ແຖບຄົ້ນຫາດ້ານເທິງເພື່ອເພີ່ມວັດສະດຸ</p>
                           </div>
                        </div>
                     </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Total View (Footer of items area) -->
            <div class="px-6 py-4 bg-gray-50/30 border-t border-gray-100 flex items-center justify-between">
                <div class="flex items-center gap-2 text-[11px] font-black text-gray-400 uppercase tracking-[0.2em] italic">
                   <History class="w-4 h-4 opacity-40" />
                   ກວດສອບຄວາມຖືກຕ້ອງກ່ອນບັນທຶກ
                </div>
                <div class="flex items-center gap-2">
                   <span class="text-[11px] font-black text-gray-400 uppercase tracking-widest italic leading-none">ຈຳນວນລາຍການ: {{ form.items.length }}</span>
                </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="px-6 py-3 bg-gray-50/50 flex w-full justify-between items-center border-t border-gray-100 font-sans">
        <div class="flex items-center gap-4">
           <div v-if="!readonly" class="hidden md:flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-gray-100 shadow-sm italic">
              <Database class="w-4 h-4 text-amber-600" />
              <span class="text-[11px] font-black text-gray-900 uppercase tracking-widest">ລະບົບເຊື່ອມຕໍ່ສະຕັອກແບບ Real-time</span>
           </div>
        </div>
        <div class="flex items-center gap-4">
          <button @click="emit('close')" class="px-6 py-2.5 text-[11px] font-black text-gray-500 hover:text-gray-900 transition-all uppercase tracking-[0.2em] leading-none">ຍົກເລີກ</button>
          <button 
            v-if="!readonly"
            @click="submitForm" 
            :disabled="saving" 
            class="px-8 py-2.5 bg-gray-900 text-white text-[11px] font-black rounded-lg shadow-lg hover:bg-gray-800 transition-all flex items-center gap-3 uppercase tracking-[0.2em] transform active:scale-95 disabled:opacity-50 font-lao"
          >
            <Loader2 v-if="saving" class="w-4 h-4 animate-spin text-white" />
            <Save v-else class="w-4 h-4" />
            {{ saving ? 'ກຳລັງບັນທຶກ...' : (props.id ? 'ຢືນຢັນການແກ້ໄຂ' : 'ຢືນຢັນການປັບປຸງ') }}
          </button>
        </div>
      </div>
    </template>
  </BaseModal>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 3px;
  height: 3px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 10px;
}
input[type="number"]::-webkit-inner-spin-button,
input[type="number"]::-webkit-outer-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
select {
  -webkit-appearance: none;
  appearance: none;
}
</style>
