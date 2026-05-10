<script setup lang="ts">
import { ref, watch, computed, onMounted } from 'vue'
import { useApiStore } from '../../stores/api'
import { useToastStore } from '../../stores/toast'
import BaseModal from '../ui/BaseModal.vue'
import PurchaseOrderPrintLayout from './PurchaseOrderPrintLayout.vue'
import { 
  X, 
  Save, 
  Plus, 
  Trash2, 
  Package, 
  Calculator,
  UserCircle,
  Building,
  Calendar,
  Info,
  ChevronDown,
  CreditCard,
  Loader2,
  Search,
  QrCode,
  ShoppingBag,
  AlertTriangle,
  Printer,
  Download
} from 'lucide-vue-next'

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
const suppliers = ref<any[]>([])
const warehouses = ref<any[]>([])
const materials = ref<any[]>([])
const accounts = ref<any[]>([])

interface PurchaseOrderItem {
  materialId: number | null
  quantity: number
  unitPrice: number
  subTotal: number
  currentStock?: number
}

interface PurchaseOrderForm {
  supplierId: number | null
  warehouseId: number | null
  orderDate: string
  status: string
  notes: string
  debitAccountId: number | null
  creditAccountId: number | null
  items: PurchaseOrderItem[]
}

const getInitialForm = (): PurchaseOrderForm => ({
  supplierId: null,
  warehouseId: null,
  orderDate: new Date().toISOString().split('T')[0] ?? '',
  status: 'pending',
  notes: '',
  debitAccountId: null,
  creditAccountId: null,
  items: [{ materialId: null, quantity: 1, unitPrice: 0, subTotal: 0, currentStock: 0 }]
})

const form = ref<PurchaseOrderForm>(getInitialForm())

// Lifecycle
const fetchData = async () => {
  loading.value = true
  try {
    const promises: Promise<any>[] = [
      api.get('/suppliers', { limit: 100 }),
      api.get('/warehouses', { limit: 100 }),
      api.get('/materials', { limit: 500 }),
      api.get('/accounts', { limit: 500 })
    ]
    
    if (props.id) {
      promises.push(api.get(`/procurement/purchase-orders/${props.id}`))
    }
    
    const responses = await Promise.all(promises)
    const [supRes, warRes, matRes, accRes] = responses
    const poRes = props.id ? responses[4] : null
    
    suppliers.value = supRes.data || supRes
    warehouses.value = warRes.data || warRes
    materials.value = matRes.data || matRes
    accounts.value = accRes.data || accRes
    
    if (props.id && poRes) {
      const po = poRes.data || poRes
      
      form.value = {
        supplierId: po.supplierId,
        warehouseId: po.warehouseId,
        orderDate: po.orderDate ? (new Date(po.orderDate).toISOString().split('T')[0] ?? '') : '',
        status: po.status,
        notes: po.notes || '',
        debitAccountId: po.debitAccountId,
        creditAccountId: po.creditAccountId,
        items: (po.items || []).map((i: any) => ({
          materialId: i.materialId,
          quantity: i.quantity,
          unitPrice: Number(i.unitPrice),
          subTotal: Number(i.subTotal),
          currentStock: 0
        }))
      }
      // Fetch stock for all items
      if (form.value.warehouseId) {
        form.value.items.forEach((_, idx) => fetchItemStock(idx))
      }
    } else {
      form.value = getInitialForm()
      // Auto-select first warehouse if creating new
      if (warehouses.value.length > 0) {
        form.value.warehouseId = warehouses.value[0].id
      }
    }
  } catch (err: any) {
    emit('close')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  if (props.show) fetchData()
})

watch(() => props.show, (newVal) => {
  if (newVal) fetchData()
}, { immediate: true })

// Item Management
const addItem = () => {
  form.value.items.push({ materialId: null, quantity: 1, unitPrice: 0, subTotal: 0, currentStock: 0 })
}

const fetchItemStock = async (index: number) => {
  const item = form.value.items[index]
  if (!item || !item.materialId || !form.value.warehouseId) return

  try {
    const res = await api.get('/inventory/stock', {
      materialId: item.materialId,
      warehouseId: form.value.warehouseId,
      limit: 10
    })
    const stocks = res.data?.data || res.data || res || []
    item.currentStock = Array.isArray(stocks) ? stocks.reduce((sum: number, s: any) => sum + Number(s.currentQuantity || 0), 0) : 0
  } catch (err) {
    if (item) item.currentStock = 0
  }
}

// Delete Confirm for Items
const showItemDeleteConfirm = ref(false)
const itemDeletingIndex = ref<number | null>(null)

const removeItem = (index: number) => {
  itemDeletingIndex.value = index
  showItemDeleteConfirm.value = true
}

const confirmRemoveItem = () => {
  if (itemDeletingIndex.value !== null) {
    form.value.items.splice(itemDeletingIndex.value, 1)
    toast.success('ລຶບລາຍການອອກແລ້ວ')
    itemDeletingIndex.value = null
    showItemDeleteConfirm.value = false
  }
}

const calculateSubtotal = (index: number) => {
  const item = form.value.items[index]
  if (!item) return
  item.subTotal = item.quantity * item.unitPrice
}

const totalAmount = computed(() => {
  return form.value.items.reduce((sum, item) => sum + (item.subTotal || 0), 0)
})

const debitAccounts = computed(() => accounts.value.filter((a: any) => {
  const code = String(a.code)
  return code.startsWith('1311') || code.startsWith('1312') || code.startsWith('501')
}))

const creditAccounts = computed(() => accounts.value.filter((a: any) => {
  const code = String(a.code)
  return code === '401' || code === '24183' || code === '2317'
}))

// Validation
const isValid = computed(() => {
  return (
    form.value.supplierId !== null &&
    form.value.warehouseId !== null &&
    form.value.items.length > 0 &&
    form.value.items.every(i => i.materialId !== null && i.quantity > 0)
  )
})

// Submission
const submitForm = async () => {
  if (!form.value.supplierId || !form.value.warehouseId || form.value.items.some(i => !i.materialId)) {
    toast.warning('ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບຖ້ວນ')
    return
  }

  saving.value = true
  try {
    const payload = {
      ...form.value,
      totalAmount: totalAmount.value
    }
    
    if (props.id) {
      await api.update('/procurement/purchase-orders', props.id, payload)
      toast.success('ແກ້ໄຂໃບສັ່ງຊື້ສຳເລັດ')
    } else {
      await api.create('/procurement/purchase-orders', payload)
      toast.success('ສ້າງໃບສັ່ງຊື້ສຳເລັດ')
    }
    emit('saved')
    emit('close')
  } catch (error: any) {
    toast.error(error.response?.data?.message || 'ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກ')
  } finally {
    saving.value = false
  }
}

const printOrder = () => {
  if (!props.id) return
  window.open(`/procurement/purchase-orders/print/${props.id}`, '_blank')
}

const downloading = ref(false)
const printRef = ref<any>(null)

const downloadPDF = async () => {
  if (!props.id) return
  downloading.value = true
  
  try {
    // Dynamic import to avoid SSR issues
    const html2pdf = (await import('html2pdf.js')).default
    
    // Fetch full PO data if not already fully loaded (though modal usually has it)
    const element = printRef.value?.$el || printRef.value
    
    if (!element) {
      toast.error('ບໍ່ສາມາດສ້າງເອກະສານໄດ້')
      return
    }

    const opt = {
      margin: 0,
      filename: `PO-${props.id}-${new Date().getTime()}.pdf`,
      image: { type: 'jpeg', quality: 0.98 } as const,
      html2canvas: { scale: 2, useCORS: true, logging: false },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } as const
    }

    await html2pdf().set(opt).from(element).save()
    toast.success('ດາວໂຫຼດ PDF ສຳເລັດ')
  } catch (err) {
    console.error('PDF Download Error:', err)
    toast.error('ເກີດຂໍ້ຜິດພາດໃນການດາວໂຫຼດ PDF')
  } finally {
    downloading.value = false
  }
}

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
    
    if (match) {
      selectFromQuickSearch(match)
    } else {
      toast.error('ບໍ່ພົບວັດສະດຸທີ່ຄົ້ນຫາ')
    }
  } catch (err: any) {
  } finally {
    loading.value = false
  }
}

const addMaterialToForm = (match: any) => {
  const existingIndex = form.value.items.findIndex(i => i.materialId === match.id)
  
  if (existingIndex > -1) {
    const existingItem = form.value.items[existingIndex]
    if (existingItem) {
      existingItem.quantity++
      calculateSubtotal(existingIndex)
      toast.success(`ເພີ່ມຈຳນວນ: ${match.nameLa}`)
    }
  } else {
    const firstItem = form.value.items[0]
    if (form.value.items.length === 1 && firstItem && !firstItem.materialId) {
      form.value.items = []
    }
    
    if (!materials.value.find(m => m.id === match.id)) {
      materials.value.push(match)
    }
    
    form.value.items.push({
      materialId: match.id,
      quantity: 1,
      unitPrice: Number(match.avgCost || 0),
      subTotal: Number(match.avgCost || 0),
      currentStock: 0
    })
    fetchItemStock(form.value.items.length - 1)
    toast.success(`ເພີ່ມ: ${match.nameLa}`)
  }
}

const getMaterialName = (id: number | null) => {
  if (!id) return ''
  const m = materials.value.find(m => m.id === id)
  return m ? m.nameLa : 'ກຳລັງໂຫຼດ...'
}

const getMaterialBarcode = (id: number | null) => {
  if (!id) return 'N/A'
  const m = materials.value.find(m => m.id === id)
  return m ? m.barcode || 'N/A' : '...'
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('lo-LA').format(amount)
}
</script>

<template>
  <BaseModal :show="props.show" :title="props.readonly ? 'ລາຍລະອຽດໃບສັ່ງຊື້' : (props.id ? 'ແກ້ໄຂໃບສັ່ງຊື້' : 'ສ້າງໃບສັ່ງຊື້ໃໝ່')" size="full" @close="emit('close')">
    <div class="space-y-6 font-sans py-2">
      <!-- Info Header -->
      <div v-if="!loading" class="rounded-xl border border-primary/30 bg-primary/[0.02] p-4 flex items-start gap-4 shadow-sm mx-1">
        <div class="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white shrink-0 shadow-lg shadow-primary/20">
           <ShoppingBag class="w-4 h-4" />
        </div>
        <div>
          <p class="text-[11px] font-black text-primary uppercase tracking-widest leading-none mb-1">ແບບຟອມມາດຕະຖານໃບສັ່ງຊື້</p>
          <p class="text-[10px] text-primary/60 font-bold uppercase tracking-widest italic opacity-70 leading-tight">ກະລຸນາກວດສອບຂໍ້ມູນໃຫ້ຄົບຖ້ວນ ກ່ອນທຳການບັນທຶກໃບສັ່ງຊື້</p>
        </div>
      </div>

      <div v-if="loading" class="flex flex-col items-center justify-center py-20 gap-4">
        <Loader2 class="w-12 h-12 text-primary animate-spin" />
        <p class="text-[11px] font-black text-gray-400 uppercase tracking-widest">ກຳລັງໂຫຼດຂໍ້ມູນ...</p>
      </div>

      <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start px-1 pointer-events-auto">
        <!-- Left Column: Order Meta -->
        <div class="lg:col-span-4 space-y-6">
          <div class="bg-white p-5 rounded-xl border border-gray-300 shadow-sm space-y-6 relative overflow-hidden group/meta transition-all hover:shadow-md">
            <div class="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-2xl group-hover/meta:scale-150 transition-transform duration-700"></div>
            
            <div class="flex items-center gap-2 mb-2 relative">
              <div class="w-1 h-3 bg-primary rounded-full"></div>
              <h3 class="text-[11px] font-black text-gray-500 uppercase tracking-widest">ຂໍ້ມູນອ້າງອີງ</h3>
            </div>

            <div class="space-y-2">
              <label class="text-[11px] font-black text-gray-500 uppercase tracking-[0.1em] ml-1">ຜູ້ສະໜອງ</label>
              <div class="relative">
                <UserCircle class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <select :disabled="props.readonly" v-model="form.supplierId" class="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold appearance-none disabled:opacity-70 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none shadow-sm">
                  <option :value="null" disabled>ເລືອກຜູ້ສະໜອງ...</option>
                  <option v-for="s in suppliers" :key="s.id" :value="s.id">{{ s.name }}</option>
                </select>
              </div>
            </div>

            <div class="space-y-2">
              <label class="text-[11px] font-black text-gray-500 uppercase tracking-[0.1em] ml-1">ສາງປາຍທາງ</label>
              <div class="relative">
                <Building class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <select :disabled="props.readonly" v-model="form.warehouseId" class="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold appearance-none disabled:opacity-70 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none shadow-sm">
                  <option :value="null" disabled>ເລືອກສາງ...</option>
                  <option v-for="w in warehouses" :key="w.id" :value="w.id">{{ w.name }}</option>
                </select>
              </div>
            </div>

            <div class="space-y-2">
              <label class="text-[11px] font-black text-gray-500 uppercase tracking-[0.1em] ml-1">ວັນທີສັ່ງຊື້</label>
              <div class="relative">
                <Calendar class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input :disabled="props.readonly" v-model="form.orderDate" type="date" class="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold disabled:opacity-70 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none shadow-sm">
              </div>
            </div>

            <div v-if="props.id || props.readonly" class="space-y-2">
              <label class="text-[11px] font-black text-gray-500 uppercase tracking-[0.1em] ml-1">ສະຖານະ</label>
              <div class="relative">
                <Info class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <select :disabled="props.readonly" v-model="form.status" class="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold appearance-none disabled:opacity-70 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none shadow-sm">
                  <option value="pending">ລໍຖ້າການອະນຸມັດ</option>
                  <option value="approved">ອະນຸມັດແລ້ວ</option>
                  <option value="partial">ຮັບເຄື່ອງແລ້ວບາງສ່ວນ</option>
                  <option value="completed">ສຳເລັດແລ້ວ</option>
                  <option value="cancelled">ຍົກເລີກແລ້ວ</option>
                </select>
              </div>
            </div>

            <!-- Accounting Info -->
            <div class="space-y-4 pt-4 border-t border-gray-100 bg-gray-50/50 p-5 rounded-xl transition-all hover:bg-gray-50">
              <div class="flex items-center gap-2 mb-2">
                <CreditCard class="w-5 h-5 text-primary shadow-sm" />
                <h3 class="text-[11px] font-black text-gray-500 uppercase tracking-widest">ລົງບັນຊີ</h3>
              </div>
              <div class="space-y-2">
                <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 italic opacity-60">ບັນຊີໜີ້</label>
                <select :disabled="props.readonly" v-model="form.debitAccountId" class="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-[11px] font-black disabled:bg-gray-100 focus:ring-4 focus:ring-primary/5 transition-all outline-none">
                  <option :value="null">-- ເລືອກບັນຊີໜີ້ --</option>
                  <option v-for="acc in debitAccounts" :key="acc.id" :value="acc.id">{{ acc.code }} - {{ acc.nameLa }}</option>
                </select>
              </div>
              <div class="space-y-2 pt-2">
                <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 italic opacity-60">ບັນຊີມີ</label>
                <select :disabled="props.readonly" v-model="form.creditAccountId" class="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-[11px] font-black disabled:bg-gray-100 focus:ring-4 focus:ring-primary/5 transition-all outline-none">
                  <option :value="null">-- ເລືອກບັນຊີມີ --</option>
                  <option v-for="acc in creditAccounts" :key="acc.id" :value="acc.id">{{ acc.code }} - {{ acc.nameLa }}</option>
                </select>
              </div>
            </div>

            <!-- Notes -->
            <div class="space-y-3 pt-4 border-t border-gray-50 relative font-sans">
               <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 italic opacity-60">ໝາຍເຫດ</label>
               <textarea 
                 v-model="form.notes"
                 :disabled="props.readonly"
                 rows="3"
                 placeholder="..."
                 class="w-full p-4 bg-gray-50/80 border border-gray-200 rounded-xl text-xs font-medium text-gray-700 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none resize-none"
               ></textarea>
            </div>
          </div>
        </div>

        <!-- Right Column: Items Table -->
        <div class="lg:col-span-8 space-y-4 flex flex-col min-h-[500px]">
          <div class="bg-white rounded-xl border border-gray-300 shadow-sm overflow-hidden flex flex-col h-full relative transition-all hover:shadow-md">
            
            <!-- Table Header & Smart Search -->
            <div class="p-5 border-b border-gray-100 bg-gray-50/30">
              <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 class="text-xs font-black text-gray-900 uppercase tracking-widest flex items-center gap-2 leading-none">
                     <Package class="w-5 h-5 text-primary shadow-sm" />
                     ລາຍການວັດສະດຸ
                  </h3>
                  <p class="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-2 italic opacity-60">ເພີ່ມລາຍການຜ່ານການຄົ້ນຫາ</p>
                </div>
                
                <div v-if="!props.readonly" class="flex flex-grow max-w-lg gap-2 relative z-50">
                   <div class="relative flex-grow group">
                     <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 group-focus-within:text-primary transition-colors" />
                     <input 
                       v-model="quickSearch" 
                       @input="onScanSearchInput"
                       @keyup.enter="onQuickAdd"
                       :disabled="!form.warehouseId"
                       type="text" 
                       :placeholder="!form.warehouseId ? 'ກະລຸນາເລືອກສາງກ່ອນ...' : 'ຄົ້ນຫາ ຫຼື Scan Barcode...'" 
                       class="w-full pl-11 pr-10 py-2.5 bg-white border border-gray-300 rounded-lg text-[11px] font-black focus:border-primary/40 focus:ring-4 focus:ring-primary/5 transition-all outline-none shadow-sm disabled:opacity-50"
                     >
                     <div class="absolute right-3.5 top-1/2 -translate-y-1/2 opacity-30 group-focus-within:opacity-100 transition-opacity">
                       <QrCode class="w-4 h-4 text-primary" />
                     </div>
                   </div>

                   <!-- Global Search Suggestions -->
                   <div v-if="quickSearch && (quickSearchResults.length > 0 || isSearching)" class="absolute left-0 top-full mt-2 w-full bg-white rounded-xl shadow-2xl border border-gray-300 z-[9999] max-h-[400px] overflow-y-auto custom-scrollbar">
                      <div v-if="isSearching" class="p-4 flex items-center justify-center gap-3 border-b border-gray-50 sticky top-0 bg-white/90 backdrop-blur-md">
                        <Loader2 class="w-4 h-4 text-primary animate-spin" />
                        <span class="text-[11px] font-black text-gray-400 uppercase tracking-widest">ກຳລັງຄົ້ນຫາວັດສະດຸ...</span>
                      </div>
                      
                      <template v-if="quickSearchResults.length > 0">
                       <button 
                         v-for="m in quickSearchResults" 
                         :key="m.id"
                         @click="selectFromQuickSearch(m)"
                         class="w-full px-4 py-3 hover:bg-primary/5 flex items-center justify-between border-b border-gray-50 last:border-0 transition-colors group"
                       >
                         <div class="text-left">
                           <div class="flex items-center gap-2">
                             <p class="text-[11px] font-black text-gray-800">{{ m.nameLa }}</p>
                             <span class="px-1.5 py-0.5 bg-gray-100 text-[11px] font-black text-gray-400 rounded uppercase tracking-tighter">{{ m.category?.name || 'ທົ່ວໄປ' }}</span>
                           </div>
                           <div class="flex items-center gap-2 mt-0.5">
                             <p class="text-[11px] font-medium text-gray-400 font-mono">{{ m.barcode || '---' }}</p>
                             <div class="w-1 h-1 bg-gray-200 rounded-full"></div>
                             <p class="text-[11px] font-bold text-primary/60 italic">{{ m.unit?.name || 'ຫົວໜ່ວຍ' }}</p>
                           </div>
                         </div>
                         <div class="text-right">
                           <p class="text-[11px] font-black text-primary group-hover:scale-110 transition-transform">{{ formatCurrency(Number(m.avgCost || 0)) }}</p>
                           <p class="text-[11px] font-black text-gray-300 uppercase">ກີບ</p>
                         </div>
                       </button>
                      </template>
                   </div>
                </div>
              </div>
            </div>

            <div class="flex-grow overflow-x-auto bg-white font-sans">
              <table class="w-full text-left">
                <thead class="sticky top-0 z-10 bg-gray-50/80 backdrop-blur-md">
                  <tr class="text-[11px] text-gray-400 font-black uppercase border-b border-gray-100">
                    <th class="p-4 pl-6">ເລືອກວັດສະດຸ</th>
                    <th class="p-4 text-center w-24">ສະຕັອກ</th>
                    <th class="p-4 text-center w-24">ຈຳນວນ</th>
                    <th class="p-4 text-right w-40">ລາຄາ</th>
                    <th class="p-4 text-right w-40">ລວມ</th>
                    <th v-if="!props.readonly" class="p-4 text-center w-16"></th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-50">
                  <tr v-for="(item, index) in form.items" :key="index" class="group transition-colors hover:bg-gray-50/50">
                    <td class="p-4 min-w-[300px]">
                      <div class="flex items-center gap-3">
                        <div class="w-8 h-8 bg-gray-50 rounded-xl flex items-center justify-center shrink-0">
                          <Package class="w-4 h-4 text-gray-400" />
                        </div>
                        <div>
                          <p class="text-[11px] font-black text-gray-800">{{ getMaterialName(item.materialId) || 'ຍັງບໍ່ໄດ້ເລືອກວັດສະດຸ' }}</p>
                          <p class="text-[11px] font-medium text-gray-400 italic">ບາໂຄດ: {{ getMaterialBarcode(item.materialId) }}</p>
                        </div>
                      </div>
                    </td>
                    <td class="p-3 text-center">
                      <div class="px-2 py-1.5 bg-gray-50 border border-gray-100 rounded-xl text-[11px] font-black text-gray-400 font-mono shadow-inner">
                        {{ Number(item.currentStock || 0).toLocaleString() }}
                      </div>
                    </td>
                    <td class="p-3">
                      <input :disabled="props.readonly" v-model.number="item.quantity" @input="calculateSubtotal(index)" type="number" class="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-[11px] font-black text-center focus:bg-white focus:border-primary/20 focus:ring-4 focus:ring-primary/5 transition-all tabular-nums disabled:opacity-80 shadow-sm">
                    </td>
                    <td class="p-3">
                      <div class="relative">
                        <input :disabled="props.readonly" v-model.number="item.unitPrice" @input="calculateSubtotal(index)" type="number" class="w-full pl-3 pr-8 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-[11px] font-black text-right focus:bg-white focus:border-primary/20 focus:ring-4 focus:ring-primary/5 transition-all tabular-nums disabled:opacity-80 shadow-sm">
                        <span class="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-black text-gray-400 pointer-events-none uppercase">ກີບ</span>
                      </div>
                    </td>
                    <td class="p-3 text-right pr-6">
                      <div class="flex flex-col items-end">
                        <span class="text-[11px] font-black text-gray-800 transition-colors group-hover:text-primary tabular-nums">{{ Number(item.subTotal).toLocaleString() }}</span>
                        <span class="text-[11px] text-gray-300 font-bold uppercase tracking-widest mt-0.5">ກີບ</span>
                      </div>
                    </td>
                    <td v-if="!props.readonly" class="p-3 text-center pr-6">
                      <button @click="removeItem(index)" class="p-2 text-gray-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all">
                        <Trash2 class="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                  <tr v-if="form.items.length === 0">
                    <td colspan="6" class="py-20 text-center">
                      <div class="flex flex-col items-center gap-3">
                        <div class="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center">
                          <ShoppingBag class="w-8 h-8 text-gray-200" />
                        </div>
                        <p class="text-[11px] font-black text-gray-300 uppercase tracking-widest">ບໍ່ມີລາຍການ</p>
                        <button v-if="!props.readonly" @click="addItem" class="text-xs font-black text-primary hover:underline">ເພີ່ມລາຍການທຳອິດ</button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Footer -->
    <template #footer>
      <div class="px-6 py-3 bg-gray-50/50 flex w-full justify-between items-center border-t border-gray-100 font-sans pointer-events-auto">
        <div class="flex flex-col">
           <span class="text-[10px] text-gray-400 font-black uppercase tracking-[0.2em] leading-none mb-1">ຢືນຢັນຍອດລວມທັງໝົດ</span>
           <div class="flex items-baseline gap-2">
             <span class="text-2xl font-black text-gray-900 tabular-nums">{{ Number(totalAmount).toLocaleString() }}</span>
             <span class="text-[10px] text-gray-400 font-black uppercase">ກີບ</span>
           </div>
        </div>
        
        <div class="flex items-center gap-4">
          <button v-if="props.readonly" @click="downloadPDF" :disabled="downloading" class="px-6 py-2.5 bg-emerald-50 text-emerald-600 text-[11px] font-black rounded-lg hover:bg-emerald-100 transition-all flex items-center gap-2 uppercase tracking-[0.2em] disabled:opacity-50">
            <Loader2 v-if="downloading" class="w-4 h-4 animate-spin" />
            <Download v-else class="w-4 h-4" />
            ດາວໂຫຼດ PDF
          </button>
          <button v-if="props.readonly" @click="printOrder" class="px-6 py-2.5 bg-blue-50 text-blue-600 text-[11px] font-black rounded-lg hover:bg-blue-100 transition-all flex items-center gap-2 uppercase tracking-[0.2em]">
            <Printer class="w-4 h-4" />
            ພິມເອກະສານ
          </button>
          <button @click="emit('close')" class="px-6 py-2.5 text-[11px] font-black text-gray-500 hover:text-gray-900 transition-all uppercase tracking-[0.2em] leading-none">ຍົກເລີກ</button>
          <button 
            v-if="!props.readonly"
            @click="submitForm" 
            :disabled="saving || !isValid" 
            class="px-8 py-2.5 bg-gray-900 text-white text-[11px] font-black rounded-lg shadow-lg hover:bg-gray-800 transition-all flex items-center gap-3 uppercase tracking-[0.2em] transform active:scale-95 disabled:opacity-50 font-lao"
          >
            <Loader2 v-if="saving" class="w-4 h-4 animate-spin text-white" />
            <Save v-else class="w-4 h-4" />
            {{ saving ? 'ກຳລັງບັນທຶກ...' : (props.id ? 'ຢືນຢັນການແກ້ໄຂ' : 'ຢືນຢັນການສັ່ງຊື້') }}
          </button>
        </div>
      </div>
    </template>
  </BaseModal>

  <!-- Hidden Print Layout for PDF generation -->
  <div class="hidden-print-container">
    <PurchaseOrderPrintLayout ref="printRef" v-if="form.supplierId" :po="{ ...form, poNumber: props.id ? String(props.id).padStart(5, '0') : 'NEW', supplier: suppliers.find(s => s.id === form.supplierId), debitAccount: accounts.find(a => a.id === form.debitAccountId), creditAccount: accounts.find(a => a.id === form.creditAccountId) }" />
  </div>

  <!-- Delete Confirmation Teleport -->
  <Teleport to="body">
    <div v-if="showItemDeleteConfirm" class="fixed inset-0 z-[10000] overflow-y-auto bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl shadow-2xl border border-gray-100 w-full max-w-sm overflow-hidden font-sans animate-in fade-in zoom-in duration-300">
        <div class="flex flex-col items-center gap-4 py-8 text-center">
          <div class="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center">
            <AlertTriangle class="w-10 h-10 text-red-500 animate-pulse" />
          </div>
          <div class="space-y-2 px-8">
            <h4 class="text-base font-black text-gray-800 uppercase tracking-tight">ທ່ານແນ່ໃຈບໍ?</h4>
            <p class="text-xs text-gray-400 font-medium leading-relaxed">ທ່ານຕ້ອງການລຶບລາຍການວັດສະດຸນີ້ອອກຈາກໃບສັ່ງຊື້ແທ້ບໍ່? ຂໍ້ມູນນີ້ຈະບໍ່ສາມາດກູ້ຄືນໄດ້.</p>
          </div>
        </div>
        
        <div class="p-4 bg-gray-50/50 flex gap-3">
          <button @click="showItemDeleteConfirm = false" class="flex-1 py-3.5 text-xs font-black text-gray-400 uppercase tracking-widest hover:text-gray-600 transition-colors bg-white rounded-2xl border border-gray-100 shadow-sm">
            ຍົກເລີກ
          </button>
          <button @click="confirmRemoveItem" class="flex-1 py-3.5 bg-red-500 text-white text-xs font-black rounded-2xl shadow-lg shadow-red-200 hover:bg-red-600 transition-all uppercase tracking-widest transform active:scale-95">
            ຢືນຢັນລຶບ
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.1);
  border-radius: 10px;
}

.hidden-print-container {
  position: fixed;
  left: -9999px;
  top: 0;
  width: 21cm;
  height: auto;
  opacity: 0.01;
  visibility: visible;
  pointer-events: none;
  z-index: -1000;
}
</style>
