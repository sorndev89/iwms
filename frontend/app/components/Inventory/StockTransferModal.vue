<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { 
  X, 
  Save, 
  Plus, 
  Trash2, 
  ArrowRightLeft, 
  Warehouse, 
  MapPin, 
  Calendar,
  Info,
  Package,
  Loader2,
  Search,
  AlertTriangle,
  Database,
  ChevronDown,
  History,
  QrCode,
  ArrowRight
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
const fromLocations = ref<any[]>([])
const toLocations = ref<any[]>([])
const materials = ref<any[]>([])

interface TransferItem {
  materialId: number | null
  fromLocationId: number | null
  toLocationId: number | null
  quantity: number
  currentQty?: number
}

interface TransferForm {
  fromWarehouseId: number | null
  toWarehouseId: number | null
  transferDate: string
  notes: string
  items: TransferItem[]
}

const getInitialForm = (): TransferForm => ({
  fromWarehouseId: null,
  toWarehouseId: null,
  transferDate: new Date().toISOString().split('T')[0] ?? '',
  notes: '',
  items: []
})

const form = ref<TransferForm>(getInitialForm())

// Fetch Data
const fetchData = async () => {
  loading.value = true
  try {
    const promises: Promise<any>[] = [
      api.get('/warehouses', { limit: 100 }),
      api.get('/materials', { limit: 1000 })
    ]
    
    if (props.id) {
      promises.push(api.get(`/inventory/transfers/${props.id}`))
    }
    
    const [warRes, matRes, trfRes] = await Promise.all(promises)
    warehouses.value = warRes.data || warRes
    materials.value = matRes.data || matRes
    
    if (props.id && trfRes) {
      const trf = trfRes.data || trfRes
      form.value = {
        fromWarehouseId: trf.fromWarehouseId,
        toWarehouseId: trf.toWarehouseId,
        transferDate: trf.transferDate ? (new Date(trf.transferDate).toISOString().split('T')[0] ?? '') : '',
        notes: trf.notes || '',
        items: (trf.items || []).map((i: any) => ({
          materialId: i.materialId,
          fromLocationId: i.fromLocationId,
          toLocationId: i.toLocationId,
          quantity: Number(i.quantity),
          currentQty: 0 // In view mode we might not need current stock but we could fetch it
        }))
      }
      if (trf.fromWarehouseId) fetchFromLocations(trf.fromWarehouseId)
      if (trf.toWarehouseId) fetchToLocations(trf.toWarehouseId)
    } else {
      form.value = getInitialForm()
      if (warehouses.value.length >= 2) {
        form.value.fromWarehouseId = warehouses.value[0].id
        form.value.toWarehouseId = warehouses.value[1].id
      }
    }
  } catch (err) {
    console.error('Fetch error:', err)
  } finally {
    loading.value = false
  }
}

const fetchFromLocations = async (warehouseId: number) => {
  try {
    const res = await api.get('/locations', { warehouseId, limit: 1000 })
    fromLocations.value = res.data || res
  } catch (err) {
    console.error('Fetch from locations error:', err)
  }
}

const fetchToLocations = async (warehouseId: number) => {
  try {
    const res = await api.get('/locations', { warehouseId, limit: 1000 })
    toLocations.value = res.data || res
  } catch (err) {
    console.error('Fetch to locations error:', err)
  }
}

const fetchItemStock = async (index: number) => {
  const item = form.value.items[index]
  if (!item || !item.materialId || !item.fromLocationId || !form.value.fromWarehouseId) return

  try {
    const res = await api.get('/inventory/stock', {
      materialId: item.materialId,
      warehouseId: form.value.fromWarehouseId,
      locationId: item.fromLocationId,
      limit: 1
    })
    const stock = res.data?.data?.[0] || res.data?.[0] || res?.[0]
    item.currentQty = stock ? Number(stock.currentQuantity) : 0
  } catch (err) {
    if (item) item.currentQty = 0
  }
}

// Quick Search Logic
const quickSearch = ref('')
const quickSearchResults = ref<any[]>([])
const isSearching = ref(false)
let searchTimeout: any = null

const onScanSearchInput = () => {
  if (!form.value.fromWarehouseId) {
    quickSearchResults.value = []
    quickSearch.value = ''
    toast.warning('ກະລຸນາເລືອກສາງຕົ້ນທາງກ່ອນຄົ້ນຫາວັດສະດຸ')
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
        warehouseId: form.value.fromWarehouseId,
        filterByWarehouse: true,
        limit: 12 
      })
      quickSearchResults.value = response.data || response || []
      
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

const addMaterialToForm = (match: any) => {
  const firstItem = form.value.items[0]
  if (form.value.items.length === 1 && firstItem && !firstItem.materialId) {
    form.value.items = []
  }

  const defaultFromLocationId = fromLocations.value.length === 1 ? fromLocations.value[0].id : null
  const defaultToLocationId = toLocations.value.length === 1 ? toLocations.value[0].id : null

  form.value.items.push({
    materialId: match.id,
    fromLocationId: defaultFromLocationId,
    toLocationId: defaultToLocationId,
    quantity: 1,
    currentQty: 0
  })
  
  if (defaultFromLocationId) {
    fetchItemStock(form.value.items.length - 1)
  }

  if (!materials.value.find(m => m.id === match.id)) {
    materials.value.push(match)
  }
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

watch(() => form.value.fromWarehouseId, (newId) => {
  if (newId) {
    fetchFromLocations(newId)
    if (!props.id) form.value.items.forEach(i => { i.fromLocationId = null; i.currentQty = 0 })
  } else {
    fromLocations.value = []
  }
})

watch(() => form.value.toWarehouseId, (newId) => {
  if (newId) {
    fetchToLocations(newId)
    if (!props.id) form.value.items.forEach(i => i.toLocationId = null)
  } else {
    toLocations.value = []
  }
})

watch(() => props.show, (newVal) => {
  if (newVal) fetchData()
})

const removeItem = (index: number) => {
  form.value.items.splice(index, 1)
}

const submitForm = async () => {
  if (!form.value.fromWarehouseId || !form.value.toWarehouseId || form.value.items.length === 0) {
    toast.warning('ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບຖ້ວນ')
    return
  }

  if (form.value.fromWarehouseId === form.value.toWarehouseId) {
    toast.error('ບໍ່ສາມາດໂອນຍ້າຍລະຫວ່າງສາງດຽວກັນໄດ້')
    return
  }

  if (form.value.items.some(i => !i.materialId || !i.fromLocationId || !i.toLocationId)) {
    toast.warning('ກະລຸນາເລືອກບ່ອນເກັບຕົ້ນທາງ ແລະ ປາຍທາງໃຫ້ຄົບຖ້ວນ')
    return
  }

  saving.value = true
  try {
    if (props.id) {
       // Typically transfers are not editable if completed, but we added delete/revert in backend
       // For now Phase 1 we focus on Create
    } else {
      await api.create('/inventory/transfers', form.value)
      toast.success('ໂອນຍ້າຍສິນຄ້າສຳເລັດ')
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
  if (props.id) return props.readonly ? 'ລາຍລະອຽດການໂອນຍ້າຍ' : 'ແກ້ໄຂການໂອນຍ້າຍ'
  return 'ສ້າງໃບໂອນຍ້າຍສິນຄ້າລະຫວ່າງສາງ'
})
</script>

<template>
  <BaseModal :show="props.show" :title="modalTitle" size="full" @close="emit('close')">
    <div class="space-y-6 font-lao py-2 custom-scrollbar">
      <!-- Header Info -->
      <div class="rounded-xl border border-primary/20 bg-primary/5 p-4 flex items-start gap-4 shadow-sm mx-1">
        <div class="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white shrink-0 shadow-lg shadow-primary/20">
           <ArrowRightLeft class="w-4 h-4" />
        </div>
        <div>
          <p class="text-[11px] font-black text-primary uppercase tracking-widest leading-none mb-1">ແບບຟອມໂອນຍ້າຍລະຫວ່າງສາງ</p>
          <p class="text-[10px] text-slate-500 font-bold uppercase tracking-widest italic opacity-70 leading-tight">ການໂອນຍ້າຍຈະຫຼຸດສະຕ໋ອກສາງຕົ້ນທາງ ແລະ ເພີ່ມສາງປາຍທາງທັນທີ</p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 px-1">
        <!-- LEFT COLUMN: Config -->
        <div class="lg:col-span-4 space-y-4">
          <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-6 relative overflow-hidden group/meta">
            <div class="flex items-center gap-2 mb-2 text-primary relative">
              <Warehouse class="w-5 h-5 shadow-sm" />
              <h3 class="text-xs font-black uppercase tracking-widest leading-none">ກຳນົດສາງ</h3>
            </div>

            <!-- From Warehouse -->
            <div class="space-y-3 relative">
              <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">ສາງຕົ້ນທາງ (Source) <span class="text-red-500">*</span></label>
              <div class="relative group/wh">
                <div class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-rose-500">
                  <ArrowRight class="w-4 h-4 rotate-180" />
                </div>
                <select :disabled="readonly || !!id" v-model="form.fromWarehouseId" class="w-full pl-11 pr-10 py-3 bg-slate-50 border border-slate-100 rounded-xl text-xs font-black text-slate-800 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer disabled:bg-gray-50 uppercase tracking-tighter">
                  <option :value="null" disabled>-- ເລືອກສາງຕົ້ນທາງ --</option>
                  <option v-for="w in warehouses" :key="w.id" :value="w.id">{{ w.name }}</option>
                </select>
                <ChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>
            </div>

            <!-- To Warehouse -->
            <div class="space-y-3 relative">
              <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">ສາງປາຍທາງ (Destination) <span class="text-red-500">*</span></label>
              <div class="relative group/wh">
                <div class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-500">
                  <ArrowRight class="w-4 h-4" />
                </div>
                <select :disabled="readonly || !!id" v-model="form.toWarehouseId" class="w-full pl-11 pr-10 py-3 bg-slate-50 border border-slate-100 rounded-xl text-xs font-black text-slate-800 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer disabled:bg-gray-50 uppercase tracking-tighter">
                  <option :value="null" disabled>-- ເລືອກສາງປາຍທາງ --</option>
                  <option v-for="w in warehouses" :key="w.id" :value="w.id">{{ w.name }}</option>
                </select>
                <ChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>
            </div>

            <!-- Date -->
            <div class="space-y-3 pt-4 border-t border-slate-50 relative">
              <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">ວັນທີໂອນຍ້າຍ <span class="text-red-500">*</span></label>
              <div class="relative group/date">
                <Calendar class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within/date:text-primary transition-colors" />
                <input :disabled="readonly" v-model="form.transferDate" type="date" class="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-xs font-black text-slate-800 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none disabled:opacity-50 font-mono">
              </div>
            </div>

            <!-- Notes -->
            <div class="space-y-3 pt-4 border-t border-slate-50 relative">
               <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">ໝາຍເຫດ</label>
               <textarea 
                 v-model="form.notes"
                 :disabled="readonly"
                 rows="3"
                 placeholder="ລະບຸລາຍລະອຽດ ຫຼື ເຫດຜົນການໂອນ..."
                 class="w-full p-4 bg-slate-50 border border-slate-100 rounded-xl text-xs font-medium text-slate-700 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none resize-none"
               ></textarea>
            </div>
          </div>
        </div>

        <!-- RIGHT COLUMN: Items -->
        <div class="lg:col-span-8 space-y-4">
          <div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden min-h-[500px] flex flex-col relative transition-all hover:shadow-md">
            <!-- Quick Search Header -->
            <div class="p-5 border-b border-gray-50 bg-white shadow-sm z-[50]">
              <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                 <div class="flex items-center gap-3">
                  <div class="w-8 h-8 bg-primary/10 rounded-xl flex items-center justify-center">
                    <Package class="w-5 h-5 text-primary shadow-sm" />
                  </div>
                  <h3 class="text-xs font-black text-slate-900 uppercase tracking-widest leading-none">ລາຍການວັດສະດຸທີ່ໂອນ</h3>
                </div>
                
                <div v-if="!readonly" class="flex flex-grow max-w-xl gap-2 ml-auto relative">
                   <div class="relative flex-grow group">
                     <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 group-focus-within:text-primary transition-colors" />
                     <input 
                       v-model="quickSearch" 
                       @input="onScanSearchInput"
                       :disabled="!form.fromWarehouseId"
                       type="text" 
                       :placeholder="!form.fromWarehouseId ? 'ເລືອກສາງຕົ້ນທາງກ່ອນ...' : 'ຄົ້ນຫາວັດສະດຸ ຫຼື ສະແກນບາໂຄດ...'" 
                       class="w-full pl-12 pr-10 py-3 bg-slate-50/50 border border-slate-100 rounded-2xl text-[11px] font-black focus:bg-white focus:border-primary/40 focus:ring-4 focus:ring-primary/5 transition-all outline-none shadow-sm disabled:opacity-50"
                     >
                     <div class="absolute right-3 top-1/2 -translate-y-1/2 bg-white px-2 py-1 rounded-lg border border-slate-100 shadow-sm">
                       <QrCode class="w-4 h-4 text-slate-300" />
                     </div>
                   </div>

                   <!-- Quick Search Suggestions -->
                   <div v-if="quickSearch && (quickSearchResults.length > 0 || isSearching)" class="absolute left-0 top-full mt-2 w-full bg-white rounded-2xl shadow-2xl border border-gray-100 z-[9999] max-h-[400px] overflow-y-auto custom-scrollbar">
                      <div v-if="isSearching" class="p-4 flex items-center justify-center gap-3">
                        <Loader2 class="w-4 h-4 text-primary animate-spin" />
                        <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest">ກຳລັງຄົ້ນຫາ...</span>
                      </div>
                      
                      <template v-if="quickSearchResults.length > 0">
                       <button 
                         v-for="m in quickSearchResults" 
                         :key="m.id"
                         @click="selectFromQuickSearch(m)"
                         class="w-full px-4 py-3 hover:bg-slate-50 flex items-center justify-between border-b border-gray-50 last:border-0 transition-colors group text-left"
                       >
                         <div>
                            <p class="text-[11px] font-black text-slate-800">{{ m.nameLa }}</p>
                            <p class="text-[10px] font-medium text-slate-400 font-mono mt-0.5">{{ m.barcode || '---' }}</p>
                         </div>
                         <div class="text-right">
                            <span class="px-2 py-1 bg-primary/5 text-primary text-[10px] font-black rounded-lg uppercase tracking-tighter">{{ m.unit?.name || 'Unit' }}</span>
                         </div>
                       </button>
                      </template>
                   </div>
                </div>
              </div>
            </div>

            <!-- Items Table -->
            <div class="flex-grow overflow-x-auto custom-scrollbar">
              <table class="w-full text-xs text-left border-collapse">
                <thead class="sticky top-0 z-10 bg-slate-50/80 backdrop-blur-md">
                  <tr class="uppercase tracking-[0.2em] font-black text-slate-400 border-b border-gray-100">
                    <th class="px-6 py-4">ວັດສະດຸ</th>
                    <th class="px-6 py-4">ຈາກຈຸດເກັບ</th>
                    <th class="px-6 py-4 text-center">ຍອດຄົງເຫຼືອ</th>
                    <th class="px-6 py-4">ໄປຫາຈຸດເກັບ</th>
                    <th class="px-6 py-4 text-center">ຈຳນວນໂອນ</th>
                    <th v-if="!readonly" class="px-6 py-4 w-16"></th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-50">
                  <tr v-for="(item, index) in form.items" :key="index" class="group/row transition-all hover:bg-primary/[0.01]">
                    <td class="px-6 py-5 min-w-[200px]">
                      <div>
                        <p class="text-[11px] font-black text-slate-900 leading-tight">{{ getMaterialName(item.materialId) }}</p>
                        <p class="text-[10px] text-slate-400 mt-1 font-mono tracking-tighter">{{ getMaterialBarcode(item.materialId) }}</p>
                      </div>
                    </td>
                    <td class="px-6 py-5 min-w-[150px]">
                      <select 
                        :disabled="readonly" 
                        v-model="item.fromLocationId" 
                        @change="fetchItemStock(index)"
                        class="w-full px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-[10px] font-black text-slate-700 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer uppercase"
                      >
                        <option :value="null">-- ຕົ້ນທາງ --</option>
                        <option v-for="l in fromLocations" :key="l.id" :value="l.id">{{ l.name }}</option>
                      </select>
                    </td>
                    <td class="px-6 py-5 text-center">
                       <span class="text-[11px] font-black text-slate-400 font-mono">{{ Number(item.currentQty || 0).toLocaleString() }}</span>
                    </td>
                    <td class="px-6 py-5 min-w-[150px]">
                       <select 
                        :disabled="readonly" 
                        v-model="item.toLocationId" 
                        class="w-full px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-[10px] font-black text-slate-700 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer uppercase"
                      >
                        <option :value="null">-- ປາຍທາງ --</option>
                        <option v-for="l in toLocations" :key="l.id" :value="l.id">{{ l.name }}</option>
                      </select>
                    </td>
                    <td class="px-6 py-5 w-32">
                       <InputNumber
                          v-model="item.quantity"
                          :disabled="readonly"
                          :is-number="true"
                          class="text-center"
                          :options="{ numeral: true, numeralPositiveOnly: true }"
                        />
                    </td>
                    <td v-if="!readonly" class="px-6 py-5 text-center">
                      <button @click="removeItem(index)" class="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all">
                        <Trash2 class="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                  <tr v-if="form.items.length === 0">
                     <td colspan="6" class="py-32 text-center">
                        <div class="flex flex-col items-center gap-4 opacity-20">
                           <ArrowRightLeft class="w-12 h-12" />
                           <p class="text-xs font-black uppercase tracking-widest">ຍັງບໍ່ມີລາຍການໂອນຍ້າຍ</p>
                        </div>
                     </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Footer Meta -->
            <div class="px-6 py-4 bg-slate-50/50 border-t border-gray-100 flex items-center justify-between">
                <div class="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest italic leading-none">
                   <History class="w-4 h-4 opacity-40" />
                   ກວດສອບຍອດຕົ້ນທາງ ແລະ ປາຍທາງໃຫ້ຖືກຕ້ອງ
                </div>
                <div class="text-[10px] font-black text-slate-400 uppercase tracking-widest">ລວມ: {{ form.items.length }} ລາຍການ</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="px-6 py-4 bg-slate-50/50 flex w-full justify-between items-center border-t border-gray-100 font-lao">
        <div class="flex items-center gap-4">
           <div v-if="!readonly" class="hidden md:flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-slate-100 shadow-sm italic">
              <Database class="w-4 h-4 text-primary" />
              <span class="text-[10px] font-black text-slate-900 uppercase tracking-widest">Inventory Ledger Sync Active</span>
           </div>
        </div>
        <div class="flex items-center gap-4">
          <button @click="emit('close')" class="px-6 py-2.5 text-xs font-black text-slate-500 hover:text-slate-900 transition-all uppercase tracking-widest">ຍົກເລີກ</button>
          <button 
            v-if="!readonly"
            @click="submitForm" 
            :disabled="saving" 
            class="px-8 py-3 bg-primary text-white text-xs font-black rounded-xl shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all flex items-center gap-3 uppercase tracking-widest transform active:scale-95 disabled:opacity-50"
          >
            <Loader2 v-if="saving" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            {{ saving ? 'ກຳລັງບັນທຶກ...' : 'ຢືນຢັນການໂອນຍ້າຍ' }}
          </button>
        </div>
      </div>
    </template>
  </BaseModal>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #e2e8f0;
  border-radius: 10px;
}
select {
  -webkit-appearance: none;
  appearance: none;
}
</style>
