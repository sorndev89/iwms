<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { useApiStore } from '../../stores/api'
import { useToastStore } from '../../stores/toast'
import { 
  X, 
  Save, 
  Plus, 
  Trash2, 
  Package, 
  Loader2,
  Search,
  QrCode,
  ChevronDown,
  ChevronUp,
  Warehouse,
  History,
  FileText,
  CircleUser,
  ClipboardList,
  Building,
  Briefcase,
  Info
} from 'lucide-vue-next'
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
const materials = ref<any[]>([])
const usersList = ref<any[]>([])
const branchesList = ref<any[]>([])
const accountsList = ref<any[]>([])
const jobsList = ref<any[]>([])

interface MRItem {
  materialId: number | null
  requestedQty: number
  remark: string
  currentStock?: number
}

interface MRForm {
  warehouseId: number | null
  requesterId: number | null
  type: string
  notes: string
  items: MRItem[]
  referenceNumber: string
  referenceDate: string
  debitAccountCode: string
  creditAccountCode: string
  branchId: number | null
  destinationLocation: string
  jobId: number | null
}

const getInitialForm = (): MRForm => ({
  warehouseId: null,
  requesterId: null,
  type: 'withdrawal',
  notes: '',
  items: [],
  referenceNumber: '',
  referenceDate: new Date().toISOString().split('T')[0],
  debitAccountCode: '602.5',
  creditAccountCode: '1312',
  branchId: null,
  destinationLocation: '',
  jobId: null
})

const form = ref<MRForm>(getInitialForm())

// Fetch dependencies
const fetchData = async () => {
  loading.value = true
  try {
    const promises: Promise<any>[] = [
      api.get('/warehouses', { limit: 100 }),
      api.get('/materials', { limit: 1000 }),
      api.get('/users', { limit: 100 }),
      api.get('/branches', { limit: 100 }),
      api.get('/accounts', { per_page: -1 }),
      api.get('/jobs', { limit: 1000 })
    ]
    
    if (props.id) {
      promises.push(api.getById('/issuance/requisitions', props.id))
    }
    
    const results = await Promise.all(promises)
    warehouses.value = results[0].data?.data || results[0].data || []
    materials.value = results[1].data?.data || results[1].data || []
    usersList.value = results[2].data?.data || results[2].data || []
    branchesList.value = results[3].data?.data || results[3].data || []
    accountsList.value = results[4].data?.data || results[4].data || []
    jobsList.value = results[5].data?.data || results[5].data || []
    
    if (props.id) {
      const mrRes = results[results.length - 1]
      if (mrRes) {
      const mr = mrRes.data || mrRes
      form.value = {
        warehouseId: mr.warehouseId,
        requesterId: mr.requesterId,
        type: mr.type || 'withdrawal',
        notes: mr.notes || '',
        referenceNumber: mr.referenceNumber || '',
        referenceDate: mr.referenceDate ? new Date(mr.referenceDate).toISOString().split('T')[0] : '',
        debitAccountCode: mr.debitAccountCode || '6025',
        creditAccountCode: mr.creditAccountCode || '1312',
        branchId: mr.branchId || null,
        destinationLocation: mr.destinationLocation || '',
        jobId: mr.jobId || null,
        items: (mr.items || []).map((i: any) => ({
          materialId: i.materialId,
          requestedQty: Number(i.requestedQty),
          remark: i.remark || '',
          currentStock: 0
        }))
      }
      if (form.value.warehouseId) {
        form.value.items.forEach((_, idx) => fetchItemStock(idx))
      }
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

watch(() => props.show, (newVal) => {
  if (newVal) fetchData()
})

// Item Management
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

const removeItem = (index: number) => {
  form.value.items.splice(index, 1)
}

// Smart Search Logic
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
      quickSearchResults.value = response.data?.data || response.data || response || []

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
  const existingIndex = form.value.items.findIndex(i => i.materialId === material.id)
  
  if (existingIndex > -1) {
    const item = form.value.items[existingIndex]
    if (item) item.requestedQty++
    toast.success(`ເພີ່ມຈຳນວນ: ${material.nameLa}`)
  } else {
    // Remove empty placeholder row if it exists
    const firstItem = form.value.items[0]
    if (form.value.items.length === 1 && firstItem && !firstItem.materialId) {
      form.value.items = []
    }
    
    const newItem = {
      materialId: material.id,
      requestedQty: 1,
      remark: '',
      currentStock: material.currentStock || 0
    }
    form.value.items.push(newItem)
    
    // Refresh stock if not already provided in search
    if (!material.currentStock) {
      fetchItemStock(form.value.items.length - 1)
    }
    
    toast.success(`ເພີ່ມ: ${material.nameLa}`)
  }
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
    const items = response.data?.data || response.data || response
    const match = Array.isArray(items) && items.length > 0 ? items[0] : null
    if (match) {
      selectFromQuickSearch(match)
    } else {
      toast.error('ບໍ່ພົດວັດສະດຸໃນສາງນີ້')
    }
  } catch (err) {
    // Handled by store
  } finally {
    loading.value = false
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

watch(() => form.value.jobId, (newJobId) => {
  if (newJobId) {
    const job = jobsList.value.find(j => j.id === newJobId)
    if (job && job.expenseAccount) {
      form.value.debitAccountCode = job.expenseAccount.code
    }
  }
})

const isValid = computed(() => {
  const baseValid = (
    form.value.warehouseId !== null &&
    form.value.requesterId !== null &&
    form.value.items.length > 0 &&
    form.value.items.every(i => 
      i.materialId !== null && 
      i.requestedQty > 0 && 
      i.requestedQty <= (i.currentStock || 0)
    )
  )

  if (form.value.type === 'transfer' && !form.value.branchId) {
    return false
  }

  return baseValid
})

const submitForm = async () => {
  saving.value = true
  try {
    if (props.id) {
      await api.update('/issuance/requisitions', props.id, form.value)
      toast.success('ແກ້ໄຂໃບສະເໜີເບີກສຳເລັດ')
    } else {
      await api.create('/issuance/requisitions', form.value)
      toast.success('ສ້າງໃບສະເໜີເບີກສຳເລັດ')
    }
    emit('saved')
    emit('close')
  } catch (error: any) {
    toast.error(error.response?.data?.message || 'ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກ')
  } finally {
    saving.value = false
  }
}

const modalTitle = computed(() => {
  if (props.id) return props.readonly ? 'ລາຍລະອຽດໃບສະເໜີເບີກ' : 'ແກ້ໄຂໃບສະເໜີເບີກ'
  return 'ສ້າງໃບສະເໜີເບີກວັດສະດຸ'
})
</script>

<template>
  <BaseModal :show="props.show" :title="modalTitle" size="full" @close="emit('close')">
    <div class="space-y-6 font-sans py-2 custom-scrollbar animate-fade">
      <!-- Info Header -->
      <div class="rounded-xl border border-primary/30 bg-primary/[0.02] p-4 flex items-start gap-4 shadow-sm mx-1">
        <div class="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white shrink-0 shadow-lg shadow-primary/20">
           <ClipboardList class="w-4 h-4" />
        </div>
        <div>
          <p class="text-[11px] font-black text-primary uppercase tracking-widest leading-none mb-1">ແບບຟອມສະເໜີເບີກວັດສະດຸມາດຕະຖານ</p>
          <p class="text-[10px] text-primary/60 font-bold uppercase tracking-widest italic opacity-70 leading-tight">ກະລຸນາເລືອກສີທີ່ຕ້ອງການເບີກ ແລະ ເພີ່ມລາຍການວັດສະດຸໃຫ້ຄົບຖ້ວນ</p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 px-1">
        <!-- LEFT COLUMN: Sidebar (Metadata) -->
        <div class="lg:col-span-4 space-y-4">
          <div class="bg-white p-5 rounded-xl border border-gray-300 shadow-sm space-y-5 relative overflow-hidden group/meta">
            <div class="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-2xl group-hover/meta:scale-150 transition-transform duration-700"></div>
            
            <div class="flex items-center gap-2 mb-6 text-primary border-b border-primary/10 pb-4">
              <ClipboardList class="w-5 h-5 shadow-sm" />
              <h3 class="text-xs font-black uppercase tracking-widest leading-none">ຂໍ້ມູນການເບີກ (General Info)</h3>
            </div>

            <!-- Requester -->
            <div class="space-y-3 relative">
               <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 italic text-primary/80">ຜູ້ສະເໜີເບີກ <span class="text-red-500">*</span></label>
               <div class="relative group/req">
                  <CircleUser class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within/req:text-primary transition-colors" />
                  <select
                    v-model="form.requesterId"
                    :disabled="readonly"
                    class="w-full pl-11 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black text-gray-800 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer disabled:bg-gray-100 uppercase tracking-tighter"
                  >
                    <option :value="null" disabled>-- ເລືອກຜູ້ສະເໜີ --</option>
                    <option v-for="u in usersList" :key="u.id" :value="u.id">{{ u.firstName }} {{ u.lastName }}</option>
                  </select>
                  <ChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
               </div>
            </div>

            <!-- Project/Job Selection -->
            <div class="space-y-3 relative">
               <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 italic text-primary/80">ໂຄງການ / ວຽກ (Project/Job)</label>
               <div class="relative group/job">
                  <Briefcase class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within/job:text-primary transition-colors" />
                  <select
                    v-model="form.jobId"
                    :disabled="readonly"
                    class="w-full pl-11 pr-10 py-2.5 bg-slate-50 border border-gray-200 rounded-lg text-xs font-black text-gray-800 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer disabled:bg-gray-100 uppercase tracking-tighter"
                  >
                    <option :value="null">-- ບໍ່ລະບຸໂຄງການ (Default) --</option>
                    <option v-for="j in jobsList" :key="j.id" :value="j.id">{{ j.jobNumber }} - {{ j.name }}</option>
                  </select>
                  <ChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
               </div>
               <p v-if="form.jobId" class="text-[10px] text-amber-600 font-bold italic px-1 animate-pulse">
                 * ລະບົບຈະໃຊ້ຜັງບັນຊີຕາມທີ່ກຳນົດໃນໂຄງການນີ້
               </p>
            </div>
            
            <!-- Warehouse Source -->
            <div class="space-y-3 relative">
               <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 italic text-primary/80">ເບີກຈາກສາງ <span class="text-red-500">*</span></label>
               <div class="relative group/wh">
                  <Warehouse class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within/wh:text-primary transition-colors" />
                  <select
                    v-model="form.warehouseId"
                    :disabled="readonly || form.items.some(i => i.materialId)"
                    class="w-full pl-11 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black text-gray-800 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer disabled:bg-gray-100 uppercase tracking-tighter"
                  >
                    <option :value="null" disabled>-- ເລືອກສາງ --</option>
                    <option v-for="w in warehouses" :key="w.id" :value="w.id">{{ w.name }}</option>
                  </select>
                  <ChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
               </div>
            </div>

            <div class="border-t border-gray-100 pt-5 space-y-5">
              <div class="flex items-center gap-2 mb-2 text-primary/60">
                <FileText class="w-4 h-4 shadow-sm" />
                <h3 class="text-[10px] font-black uppercase tracking-widest leading-none">ຂໍ້ມູນເອກະສານອ້າງອີງ (Reference)</h3>
              </div>
              
              <div class="grid grid-cols-2 gap-4">
                <div class="space-y-2">
                  <label class="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">ເລກທີເອກະສານ</label>
                  <input 
                    v-model="form.referenceNumber"
                    :disabled="readonly"
                    type="text" 
                    placeholder="Ref No..."
                    class="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold text-gray-800 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                  >
                </div>
                <div class="space-y-2">
                  <label class="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">ວັນທີລົງເອກະສານ</label>
                  <input 
                    v-model="form.referenceDate"
                    :disabled="readonly"
                    type="date"
                    class="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold text-gray-800 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                  >
                </div>
              </div>
            </div>

            <div class="border-t border-gray-100 pt-5 space-y-5">
              <div class="flex items-center gap-2 mb-2 text-primary/60">
                <History class="w-4 h-4 shadow-sm" />
                <h3 class="text-[10px] font-black uppercase tracking-widest leading-none">ປະເພດການເບີກ ແລະ ລາຍລະອຽດ</h3>
              </div>

              <div class="space-y-3">
                <label class="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">ປະເພດການເບີກ <span class="text-red-500">*</span></label>
                <div class="grid grid-cols-2 gap-2">
                  <button 
                    @click="form.type = 'withdrawal'"
                    :disabled="readonly"
                    class="py-2.5 rounded-lg border text-[10px] font-black uppercase tracking-widest transition-all"
                    :class="form.type === 'withdrawal' ? 'bg-primary text-white border-primary shadow-md' : 'bg-white text-gray-400 border-gray-200 hover:bg-gray-50'"
                  >ເບີກນຳໃຊ້</button>
                  <button 
                    @click="form.type = 'transfer'"
                    :disabled="readonly"
                    class="py-2.5 rounded-lg border text-[10px] font-black uppercase tracking-widest transition-all"
                    :class="form.type === 'transfer' ? 'bg-primary text-white border-primary shadow-md' : 'bg-white text-gray-400 border-gray-200 hover:bg-gray-50'"
                  >ເບີກຈັດສົ່ງສາຂາ</button>
                </div>
              </div>

              <div v-if="form.type === 'transfer'" class="space-y-3 animate-fade">
                <label class="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 text-rose-500 italic">ສາຂາ/ຈຸດບໍລິການປາຍທາງ *</label>
                <div class="relative group/br">
                  <Building class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-rose-400 group-focus-within/br:text-rose-500 transition-colors" />
                  <select
                    v-model="form.branchId"
                    :disabled="readonly"
                    class="w-full pl-11 pr-10 py-2.5 bg-rose-50/20 border border-rose-100 rounded-lg text-xs font-black text-gray-800 focus:bg-white focus:ring-4 focus:ring-rose-500/5 transition-all outline-none appearance-none cursor-pointer disabled:bg-gray-100 uppercase tracking-tighter"
                  >
                    <option :value="null" disabled>-- ເລືອກສາຂາປາຍທາງ --</option>
                    <option v-for="b in branchesList" :key="b.id" :value="b.id">{{ b.name }} ({{ b.code || 'NO-CODE' }})</option>
                  </select>
                  <ChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-rose-400 pointer-events-none" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4 border-t border-gray-50 pt-4">
                <div class="space-y-2">
                  <label class="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 italic opacity-60">ບັນຊີໜີ້</label>
                  <div class="relative group">
                    <select 
                      v-model="form.debitAccountCode"
                      :disabled="readonly"
                      class="w-full pl-3 pr-8 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black text-gray-800 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer"
                    >
                      <option value="" disabled>-- ເລືອກບັນຊີ --</option>
                      <option v-for="acc in accountsList" :key="acc.id" :value="acc.code">
                        {{ acc.code }} - {{ acc.nameLa }}
                      </option>
                    </select>
                    <ChevronDown class="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                  </div>
                </div>
                <div class="space-y-2">
                  <label class="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 italic opacity-60">ບັນຊີມີ</label>
                  <div class="relative group">
                    <select 
                      v-model="form.creditAccountCode"
                      :disabled="readonly"
                      class="w-full pl-3 pr-8 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black text-gray-800 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer"
                    >
                      <option value="" disabled>-- ເລືອກບັນຊີ --</option>
                      <option v-for="acc in accountsList" :key="acc.id" :value="acc.code">
                        {{ acc.code }} - {{ acc.nameLa }}
                      </option>
                    </select>
                    <ChevronDown class="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>

            <!-- Notes -->
            <div class="space-y-3 pt-5 border-t border-gray-100 relative">
               <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 italic opacity-60">ໝາຍເຫດເພີ່ມເຕີມ</label>
               <textarea 
                 v-model="form.notes"
                 :disabled="readonly"
                 rows="3"
                 placeholder="..."
                 class="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-700 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none resize-none shadow-inner"
               ></textarea>
            </div>
          </div>

          <!-- Summary Helper -->
          <div class="bg-primary/5 border border-primary/30 p-5 rounded-xl space-y-4">
             <div class="flex items-center gap-2">
                <Info class="w-4 h-4 text-primary" />
                <h4 class="text-[11px] font-black text-primary uppercase tracking-widest leading-none">Smart Requisition</h4>
             </div>
             <p class="text-[10px] text-primary/70 font-bold leading-relaxed italic">
               ໃຊ້ Smart Search ເພື່ອຄົ້ນຫາວັດສະດຸດ້ວຍຊື່ ຫຼື Barcode ໄດ້ຢ່າງວ່ອງໄວ. ລະບົບຈະເພີ່ມລາຍການໃຫ້ອັດຕະໂນມັດ ຖ້າມີການ Scan ທີ່ຖືກຕ້ອງ.
             </p>
          </div>
        </div>

        <!-- RIGHT COLUMN: Items List & Smart Search -->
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
                  <p class="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-2 italic opacity-60">Add items via search or manual row</p>
                </div>
                
                <div v-if="!readonly" class="flex flex-grow max-w-lg gap-2 relative z-50">
                   <div class="relative flex-grow group">
                     <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 group-focus-within:text-primary transition-colors" />
                     <input 
                       v-model="quickSearch" 
                       @input="onScanSearchInput"
                       @keyup.enter="onQuickAdd"
                       :disabled="!form.warehouseId"
                       type="text" 
                       :placeholder="!form.warehouseId ? 'ກະລຸນາເລືອກສາງກ່ອນ...' : 'ຄົ້ນຫາ ຫຼື ສະແກນບາໂຄດເພື່ອເພີ່ມລາຍການ...'" 
                       class="w-full pl-11 pr-10 py-2.5 bg-white border border-gray-300 rounded-lg text-[11px] font-black focus:border-primary/40 focus:ring-4 focus:ring-primary/5 transition-all outline-none shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                     >
                     <div class="absolute right-3.5 top-1/2 -translate-y-1/2 opacity-30 group-focus-within:opacity-100 transition-opacity">
                       <QrCode class="w-4 h-4 text-primary" />
                     </div>
                   </div>

                   <!-- Quick Search Dropdown -->
                   <div v-if="quickSearch && (quickSearchResults.length > 0 || isSearching)" class="absolute left-0 top-full mt-2 w-full bg-white rounded-2xl shadow-2xl border border-gray-100 z-[9999] max-h-[300px] overflow-hidden overflow-y-auto custom-scrollbar animate-fade">
                      <div v-if="isSearching" class="p-5 flex items-center justify-center gap-3 border-b border-gray-50">
                        <Loader2 class="w-4 h-4 text-primary animate-spin" />
                        <span class="text-[11px] font-black text-gray-400 uppercase tracking-widest">ສືບຄົ້ນຂໍ້ມູນ...</span>
                      </div>
                      <template v-if="quickSearchResults.length > 0">
                       <button 
                         v-for="m in quickSearchResults" :key="m.id"
                         @click="selectFromQuickSearch(m)"
                         class="w-full px-5 py-3.5 hover:bg-primary/[0.03] flex items-center justify-between border-b border-gray-50 last:border-0 group/si transition-all"
                       >
                         <div class="text-left font-sans">
                           <p class="text-[11px] font-black text-gray-800 group-hover/si:text-primary transition-colors">{{ m.nameLa }}</p>
                           <div class="flex items-center gap-2 mt-0.5">
                             <p class="text-[11px] font-bold text-gray-400 uppercase tracking-widest leading-none italic">{{ m.barcode || 'NO_BARCODE' }}</p>
                             <div class="w-1 h-1 bg-gray-200 rounded-full"></div>
                             <p class="text-[11px] font-black text-primary/60 uppercase">Stock: {{ Number(m.currentStock || 0).toLocaleString() }}</p>
                           </div>
                         </div>
                         <div class="w-8 h-8 rounded-xl bg-gray-50 group-hover/si:bg-primary group-hover/si:text-white flex items-center justify-center transition-all">
                            <Plus class="w-4 h-4" />
                         </div>
                       </button>
                      </template>
                   </div>
                </div>
              </div>
            </div>

            <!-- Items Table -->
            <div class="flex-grow overflow-x-auto custom-scrollbar">
              <table class="w-full text-xs text-left">
                <thead>
                  <tr class="bg-gray-50/80 border-b border-gray-200">
                    <th class="px-6 py-4 text-[11px] font-black text-gray-600 uppercase tracking-widest">ວັດສະດຸ</th>
                    <th class="px-6 py-4 text-[11px] font-black text-gray-600 uppercase tracking-widest text-center w-24">ສະຕັອກ</th>
                    <th class="px-6 py-4 text-[11px] font-black text-gray-600 uppercase tracking-widest text-center w-32">ຈຳນວນເບີກ</th>
                    <th class="px-6 py-4 text-[11px] font-black text-gray-600 uppercase tracking-widest">ໝາຍເຫດ</th>
                    <th v-if="!readonly" class="px-6 py-4 text-center w-16"></th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-100 italic">
                  <tr v-for="(item, index) in form.items" :key="index" class="group/row hover:bg-primary/[0.01] transition-all not-italic">
                    <td class="px-6 py-5">
                      <div class="flex items-center gap-3">
                        <div class="w-9 h-9 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400 group-hover/row:bg-primary group-hover/row:text-white transition-all shadow-sm">
                           <Package class="w-4 h-4" />
                        </div>
                        <div class="flex flex-col">
                           <span class="font-black text-gray-800 text-xs leading-none">{{ getMaterialName(item.materialId) || 'ຍັງບໍ່ໄດ້ເລືອກວັດສະດຸ' }}</span>
                           <span class="text-[11px] text-gray-400 font-bold uppercase tracking-widest italic mt-1.5 opacity-60">ID: {{ getMaterialBarcode(item.materialId) }}</span>
                        </div>
                      </div>
                    </td>
                    <td class="px-6 py-5 text-center">
                       <div class="px-2 py-1.5 bg-gray-50 border border-gray-100 rounded-xl text-[11px] font-black text-gray-400 font-mono shadow-inner leading-none">
                         {{ Number(item.currentStock || 0).toLocaleString() }}
                       </div>
                    </td>
                    <td class="px-6 py-5">
                      <InputNumber
                        v-model="item.requestedQty"
                        :disabled="readonly"
                        :is-number="true"
                        class="text-center"
                        :options="{ numeral: true, numeralPositiveOnly: true }"
                        :error="item.requestedQty > (item.currentStock || 0) ? 'ເກີນສະຕັອກ' : ''"
                      />
                    </td>
                    <td class="px-6 py-5">
                      <input 
                        :readonly="readonly" 
                        v-model="item.remark" 
                        type="text" 
                        placeholder="..." 
                        class="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-[11px] font-bold text-gray-700 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none shadow-sm"
                      >
                    </td>
                    <td v-if="!readonly" class="px-6 py-5 text-center border-l border-gray-50">
                      <button @click="removeItem(index)" class="p-2.5 text-gray-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all active:scale-95 shadow-sm">
                        <Trash2 class="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                  
                  <!-- Empty State -->
                  <tr v-if="form.items.length === 0" class="not-italic">
                    <td colspan="4" class="p-20 text-center">
                       <div class="flex flex-col items-center gap-4 opacity-20">
                         <div class="w-16 h-16 rounded-full border-4 border-dashed border-gray-300 flex items-center justify-center italic">
                            <FileText class="w-8 h-8" />
                         </div>
                         <p class="text-[11px] font-black uppercase tracking-[0.4em]">ຍັງບໍ່ມີລາຍການວັດສະດຸ</p>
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
      <div class="px-6 py-3 bg-gray-50/50 flex w-full justify-between items-center border-t border-gray-100 font-sans">
        <div class="flex items-center gap-3">
           <div v-if="form.items.length > 0" class="flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-gray-200 shadow-sm">
              <span class="text-[11px] font-black text-gray-400 uppercase tracking-widest">ຈຳນວນທີ່ເລືອກ:</span>
              <span class="text-[11px] font-black text-gray-900">{{ form.items.length }} ລາຍການ</span>
           </div>
        </div>
        <div class="flex items-center gap-4">
          <button @click="emit('close')" class="px-6 py-2.5 text-[11px] font-black text-gray-500 hover:text-gray-900 transition-all uppercase tracking-[0.2em] leading-none">ຍົກເລີກ</button>
          <button 
            v-if="!readonly"
            @click="submitForm" 
            :disabled="saving || !isValid" 
            class="px-8 py-2.5 bg-gray-900 text-white text-[11px] font-black rounded-lg shadow-lg hover:bg-gray-800 transition-all flex items-center gap-3 uppercase tracking-[0.2em] transform active:scale-95 disabled:opacity-50 font-lao"
          >
            <Loader2 v-if="saving" class="w-4 h-4 animate-spin text-white" />
            <Save v-else class="w-4 h-4" />
            {{ saving ? 'ກຳລັງບັນທຶກ...' : (props.id ? 'ຢືນຢັນການແກ້ໄຂ' : 'ຢືນຢັນການສະເໜີເບີກ') }}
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
