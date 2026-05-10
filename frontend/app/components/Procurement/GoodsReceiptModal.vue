<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useApiStore } from '../../stores/api'
import { useToastStore } from '../../stores/toast'
import { useAuthStore } from '../../stores/auth'
import BaseModal from '../ui/BaseModal.vue'
import { 
  X, 
  Save, 
  Loader2, 
  Search, 
  FileSearch, 
  Calendar, 
  MapPin, 
  Package, 
  Truck,
  AlertCircle,
  Hash,
  ArrowRight,
  ChevronDown,
  Warehouse,
  RefreshCcw
} from 'lucide-vue-next'

const props = defineProps<{
  show: boolean
  id?: number | null
  readonly?: boolean
}>()

const emit = defineEmits(['close', 'saved'])

const api = useApiStore()
const auth = useAuthStore()
const toast = useToastStore()
const readonly = computed(() => !!props.readonly)
const modalTitle = computed(() => {
  if (props.id) {
    return props.readonly ? 'ລາຍລະອຽດໃບຮັບເຄື່ອງ' : 'ແກ້ໄຂໃບຮັບເຄື່ອງ'
  }
  return 'ຮັບເຄື່ອງເຂົ້າສາງ'
})

// State
const loading = ref(false)
const saving = ref(false)
const pendingPOs = ref<any[]>([])
const locations = ref<any[]>([])
const warehouses = ref<any[]>([])

const getInitialForm = () => ({
  poId: null as number | null,
  warehouseId: null as number | null,
  receiptDate: new Date().toISOString().split('T')[0],
  notes: '',
  items: [] as any[]
})

// Form Data
const form = ref(getInitialForm())

const getTodayDate = (): string => new Date().toISOString().split('T')[0] || ''

const generateLotNumber = (poNumber: string | undefined, index: number): string => {
  const datePart = getTodayDate().replace(/-/g, '')
  const poPart = String(poNumber || 'PO').replace(/[^A-Za-z0-9]/g, '').slice(-8) || 'PO'
  const seq = String(index + 1).padStart(3, '0')
  return `LOT-${poPart}-${datePart}-${seq}`
}

const formatDateForInput = (raw: string | null | undefined): string => {
  if (!raw) return ''
  return String(raw).split('T')[0] || ''
}

const hasInvalidQuantity = computed(() => {
  return form.value.items.some((item: any) => {
    const qty = Number(item.quantity)
    const ordered = Number(item.orderedQty || 0)
    if (qty <= 0) return true
    return ordered > 0 && qty > ordered
  })
})

const isValid = computed(() => {
  return (
    form.value.poId !== null &&
    form.value.warehouseId !== null &&
    form.value.items.length > 0 &&
    !hasInvalidQuantity.value &&
    form.value.items.every(i => i.locationId !== null && Number(i.quantity) > 0)
  )
})

const fetchData = async () => {
  loading.value = true
  form.value = getInitialForm()

  try {
    const [poRes, locRes, whRes] = await Promise.all([
      api.get('/procurement/purchase-orders', { status: 'approved,partial,completed', page: 1, per_page: 200 }),
      api.get('/locations', { page: 1, per_page: 500 }),
      api.get('/warehouses', { page: 1, per_page: 100 })
    ])

    pendingPOs.value = poRes.data || poRes
    locations.value = locRes.data || locRes
    warehouses.value = whRes.data || whRes

    if (props.id) {
      await loadGRN()
    }
  } catch (err) {
    // Handled by store
  } finally {
    loading.value = false
  }
}

const loadGRN = async () => {
  if (!props.id) return
  try {
    const res = await api.get(`/procurement/receipts/${props.id}`)
    const data: any = res.data || res

    form.value = {
      poId: data.poId ?? data.po_id ?? null,
      warehouseId: data.warehouseId ?? data.warehouse_id ?? null,
      receiptDate: formatDateForInput(data.receiptDate ?? data.receipt_date) || new Date().toISOString().split('T')[0],
      notes: data.notes || '',
      items: (data.items || []).map((i: any) => ({
        id: i.id,
        materialId: i.materialId ?? i.material_id,
        material: i.material || null,
        unitId: i.unitId ?? i.unit_id ?? i.material?.unitId ?? 1,
        orderedQty: Number(i.quantity || 0),
        quantity: Number(i.quantity || 0),
        locationId: i.locationId ?? i.location_id ?? null,
        lotNumber: i.lotNumber || i.lot_number || '',
        expiryDate: formatDateForInput(i.expiryDate || i.expiry_date),
        remark: i.remark || ''
      }))
    }
  } catch (err) {
    // Handled by store
  }
}

const onPoSelect = async () => {
  if (!form.value.poId || readonly.value) return
  loading.value = true
  try {
    const res = await api.get(`/procurement/purchase-orders/${form.value.poId}`)
    const po: any = res.data || res
    const poItems = Array.isArray(po?.items) ? po.items : []
    const warehouseId = po.warehouseId ?? po.warehouse_id ?? null
    const defaultLocationId = locations.value.find((l: any) => Number(l.warehouseId) === Number(warehouseId))?.id ?? null

    form.value.receiptDate = getTodayDate()
    form.value.warehouseId = warehouseId
    form.value.items = poItems.map((pi: any, index: number) => ({
      materialId: pi.materialId,
      material: pi.material,
      unitId: pi.material?.unitId || 1,
      orderedQty: Number(pi.quantity || 0),
      quantity: Number(pi.quantity || 0),
      locationId: defaultLocationId,
      lotNumber: generateLotNumber(po.poNumber, index),
      expiryDate: getTodayDate(),
      remark: ''
    }))

    if (form.value.items.length === 0) {
      toast.warning('ໃບສັ່ງຊື້ນີ້ບໍ່ມີລາຍການໃຫ້ຮັບເຂົ້າ')
    }
  } catch (err) {
    toast.error('ບໍ່ສາມາດໂຫຼດລາຍການໃນ PO ໄດ້')
  } finally {
    loading.value = false
  }
}

const filteredLocations = computed(() => {
  if (!form.value.warehouseId) return []
  return locations.value.filter((l: any) => Number(l.warehouseId) === Number(form.value.warehouseId))
})

const submitForm = async () => {
  if (readonly.value) return
  if (!isValid.value) {
    toast.warning('ກະລຸນາກວດສອບຈຳນວນຮັບ ແລະ ສະຖານທີ່ເກັບມ້ຽນ')
    return
  }

  saving.value = true
  try {
    const payload = {
      poId: Number(form.value.poId),
      warehouseId: Number(form.value.warehouseId),
      receiptDate: form.value.receiptDate,
      notes: form.value.notes || null,
      receivedBy: auth.user?.id,
      items: form.value.items.map(i => ({
        materialId: Number(i.materialId),
        quantity: Number(i.quantity),
        unitId: Number(i.unitId),
        locationId: Number(i.locationId),
        lotNumber: i.lotNumber || null,
        expiryDate: i.expiryDate || null,
        remark: i.remark || null
      }))
    }

    if (props.id) {
      await api.update('/procurement/receipts', props.id, payload)
      toast.success('ອັບເດດການຮັບເຄື່ອງສຳເລັດ')
    } else {
      await api.create('/procurement/receipts', payload)
      toast.success('ບັນທຶກການຮັບເຄື່ອງເຂົ້າສາງສຳເລັດ')
    }

    emit('saved')
    emit('close')
  } catch (err: any) {
    toast.error(err.response?.data?.message || 'ເກີດຂໍ້ຜິດພາດ')
  } finally {
    saving.value = false
  }
}

// Batch Set Location
const setBatchLocation = (locId: number) => {
  if (!locId) return
  form.value.items.forEach(i => i.locationId = locId)
}

const handleBatchLocationChange = (event: Event) => {
  const target = event.target as HTMLSelectElement | null
  if (!target) return
  setBatchLocation(Number(target.value))
}

watch(
  () => props.show,
  (visible) => {
    if (visible) {
      fetchData()
    } else {
      form.value = getInitialForm()
    }
  }
)
</script>

<template>
  <BaseModal :show="props.show" :title="modalTitle" size="full" @close="emit('close')">
    <div class="space-y-6 font-sans py-2 custom-scrollbar">
      <!-- Status Notice -->
      <div class="rounded-xl border border-emerald-300 bg-emerald-50/40 p-4 flex items-start gap-4 shadow-sm mx-1">
        <div class="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white shrink-0 shadow-lg shadow-emerald-200">
           <Truck class="w-4 h-4" />
        </div>
        <div>
          <p class="text-[11px] font-black text-emerald-700 uppercase tracking-widest leading-none mb-1">ແບບຟອມຮັບເຄື່ອງມາດຕະຖານ</p>
          <p class="text-[10px] text-emerald-600 font-bold uppercase tracking-widest italic opacity-70 leading-tight">ກະລຸນາເລືອກໃບສັ່ງຊື້ (PO) ແລະ ກຳນົດບ່ອນເກັບມ້ຽນໃຫ້ຄົບທຸກລາຍການ</p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 px-1">
        <!-- LEFT COLUMN: Sidebar (Metadata) -->
        <div class="lg:col-span-4 space-y-4">
          <div class="bg-white p-5 rounded-xl border border-gray-300 shadow-sm space-y-5 relative overflow-hidden group/meta">
            <div class="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-2xl group-hover/meta:scale-150 transition-transform duration-700"></div>
            
            <div class="flex items-center gap-2 mb-6 text-primary relative">
              <FileSearch class="w-5 h-5 shadow-sm" />
              <h3 class="text-xs font-black uppercase tracking-widest leading-none">ຂໍ້ມູນໃບຮັບ</h3>
            </div>

            <!-- Select PO -->
            <div class="space-y-3 relative">
               <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">ເລືອກໃບສັ່ງຊື້ <span class="text-red-500">*</span></label>
               <div class="relative group/po">
                  <FileSearch class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within/po:text-primary transition-colors" />
                  <select
                    v-model="form.poId"
                    @change="onPoSelect"
                    :disabled="!!props.readonly || !!props.id"
                    class="w-full pl-11 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black text-gray-800 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer disabled:bg-gray-100 uppercase tracking-tighter"
                  >
                    <option :value="null" disabled>-- ກະລຸນາເລືອກໃບສັ່ງຊື້ --</option>
                    <option v-for="po in pendingPOs" :key="po.id" :value="po.id">
                      {{ po.poNumber }} ({{ po.supplier?.name || 'Unknown' }})
                    </option>
                  </select>
                  <ChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
               </div>
            </div>

            <!-- Receipt Date -->
            <div class="space-y-3 pt-4 border-t border-gray-50 relative">
               <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">ວັນທີຮັບ <span class="text-red-500">*</span></label>
               <div class="relative group/date">
                   <Calendar class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within/date:text-primary transition-colors" />
                   <input
                     v-model="form.receiptDate"
                     type="date"
                     :disabled="props.readonly"
                     class="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black text-gray-800 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none disabled:opacity-50"
                   >
               </div>
            </div>

            <!-- Warehouse (Display only) -->
            <div class="space-y-3 pt-4 border-t border-gray-50 relative">
               <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 italic opacity-60">ສາງປາຍທາງ</label>
               <div class="flex items-center gap-3 px-4 py-2.5 bg-amber-50 rounded-xl border border-amber-300 transition-all duration-300">
                  <div class="w-8 h-8 bg-amber-600 rounded-lg flex items-center justify-center text-white shadow-md shadow-amber-200">
                    <Warehouse class="w-4 h-4" />
                  </div>
                  <div class="flex flex-col overflow-hidden">
                    <span class="text-[11px] font-black text-amber-700 tracking-tight truncate">{{ warehouses.find(h => h.id === form.warehouseId)?.name || 'N/A' }}</span>
                    <span class="text-[10px] text-amber-600/60 font-black uppercase tracking-widest">{{ warehouses.find(h => h.id === form.warehouseId)?.code || '---' }}</span>
                  </div>
               </div>
            </div>

            <!-- Batch Action -->
            <div v-if="form.items.length > 0 && !props.readonly" class="space-y-3 pt-6 border-t border-dashed border-emerald-200">
              <label class="text-[11px] font-black text-emerald-600 uppercase tracking-[0.21em] ml-1 flex items-center gap-2">
                 <RefreshCcw class="w-3.5 h-3.5 animate-spin-slow" />
                 ຕັ້ງບ່ອນເກັບໄວ
              </label>
              <div class="relative">
                <select
                  @change="handleBatchLocationChange"
                  class="w-full px-4 py-2.5 bg-emerald-50 text-emerald-700 border border-emerald-300 rounded-lg text-[11px] font-black focus:ring-4 focus:ring-emerald-100 transition-all outline-none cursor-pointer appearance-none uppercase tracking-widest"
                >
                  <option value="">-- ເລືອກບ່ອນເກັບໃຫ້ທຸກລາຍການ --</option>
                  <option v-for="loc in filteredLocations" :key="loc.id" :value="loc.id">{{ loc.name }} ({{ loc.code }})</option>
                </select>
                <ChevronDown class="absolute right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 opacity-50 pointer-events-none" />
              </div>
            </div>
          </div>

          <!-- Notes Card -->
          <div class="bg-white p-5 rounded-xl border border-gray-300 shadow-sm space-y-3">
             <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">ໝາຍເຫດ</label>
             <textarea 
               v-model="form.notes"
               :disabled="props.readonly"
               rows="3"
               placeholder="ລາຍລະອຽດເພີ່ມເຕີມ..."
               class="w-full p-4 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium text-gray-700 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none resize-none"
             ></textarea>
          </div>
        </div>

        <!-- RIGHT COLUMN: Items List -->
        <div class="lg:col-span-8 space-y-4">
          <div class="bg-white rounded-xl border border-gray-300 shadow-sm overflow-hidden min-h-[500px] flex flex-col relative transition-all hover:shadow-md">
            <!-- Table Header Area -->
            <div class="p-5 border-b border-gray-100 bg-gray-50/30 flex items-center justify-between">
              <div>
                <h3 class="text-xs font-black text-gray-900 uppercase tracking-widest flex items-center gap-2 leading-none">
                   <Package class="w-5 h-5 text-primary shadow-sm" />
                   ລາຍການວັດສະດຸ
                </h3>
                <p class="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-2 italic opacity-60">ກວດສອບແຕ່ລະລາຍການກັບໃບ PO</p>
              </div>
              <div class="flex items-center gap-3">
                  <span class="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-[10px] font-black text-primary shadow-sm tracking-widest uppercase">
                    {{ form.items.length }} ລາຍການ
                  </span>
              </div>
            </div>

            <div v-if="!form.poId" class="flex-grow flex flex-col items-center justify-center text-gray-300 gap-6 opacity-30 py-40">
                <Truck class="w-24 h-24 stroke-[1.2]" />
                <p class="text-[11px] font-black uppercase tracking-[0.4em]">ເລືອກໃບສັ່ງຊື້ ເພື່ອສະແດງລາຍການ</p>
            </div>

            <div v-else class="flex-grow overflow-x-auto custom-scrollbar">
              <table class="w-full text-xs text-left border-collapse">
                <thead>
                  <tr class="bg-gray-50/80 border-b border-gray-200">
                    <th class="px-6 py-4 text-[11px] font-black text-gray-600 uppercase tracking-widest">ວັດສະດຸ</th>
                    <th class="px-6 py-4 text-[11px] font-black text-gray-600 uppercase tracking-widest text-center">ສັ່ງ (PO)</th>
                    <th class="px-6 py-4 text-[11px] font-black text-gray-600 uppercase tracking-widest text-center">ຮັບແທ້ (ຈຳນວນ)</th>
                    <th class="px-6 py-4 text-[11px] font-black text-gray-600 uppercase tracking-widest">ບ່ອນເກັບ</th>
                    <th class="px-6 py-4 text-[11px] font-black text-gray-600 uppercase tracking-widest w-44">Lot / Expiry</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                  <tr v-for="(item, index) in form.items" :key="index" class="group/row hover:bg-primary/[0.01] transition-all">
                    <td class="px-6 py-5">
                      <div class="flex flex-col gap-1.5">
                         <span class="font-black text-gray-900 uppercase tracking-tight leading-none">{{ item.material?.nameLa }}</span>
                         <div class="flex items-center gap-2">
                            <span class="px-2 py-0.5 bg-gray-50 text-[11px] font-black text-gray-400 rounded-md border border-gray-100 group-hover/row:border-primary/20 group-hover/row:text-primary transition-all">{{ item.material?.barcode || 'N/A' }}</span>
                            <span class="text-[11px] text-gray-400 font-bold uppercase tracking-widest italic leading-none">{{ item.material?.unit?.name || 'UNIT' }}</span>
                         </div>
                      </div>
                    </td>
                    <td class="px-6 py-5 text-center">
                      <div class="inline-flex items-center justify-center min-w-[3rem] h-8 bg-gray-50 rounded-lg border border-gray-200 text-xs font-black text-gray-400 font-mono">
                         {{ item.orderedQty }}
                      </div>
                    </td>
                    <td class="px-6 py-5">
                       <input 
                         v-model.number="item.quantity"
                         type="number"
                         :disabled="props.readonly"
                         class="w-full max-w-[5rem] px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-lg text-center text-xs font-black text-emerald-700 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all outline-none font-mono"
                       >
                    </td>
                    <td class="px-6 py-5">
                       <div class="relative group/loc-mini">
                          <MapPin class="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 group-focus-within/loc-mini:text-primary transition-colors" />
                          <select
                            v-model="item.locationId"
                            :disabled="props.readonly"
                            class="w-full pl-9 pr-8 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-[11px] font-black text-gray-700 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer uppercase tracking-tighter"
                          >
                            <option :value="null" disabled>ເລືອກບ່ອນເກັບ...</option>
                            <option v-for="loc in filteredLocations" :key="loc.id" :value="loc.id">{{ loc.name }} ({{ loc.code }})</option>
                          </select>
                          <ChevronDown class="absolute right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-300 pointer-events-none" />
                       </div>
                    </td>
                    <td class="px-6 py-5">
                       <div class="flex flex-col gap-2">
                          <div class="relative group/lot">
                            <Hash class="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-300 group-focus-within/lot:text-primary transition-colors" />
                            <input
                              v-model="item.lotNumber"
                              placeholder="ເລກລ໋ອດ"
                              :disabled="props.readonly"
                              class="w-full pl-7 pr-3 py-1.5 bg-white border border-gray-100 rounded-lg text-[11px] font-black focus:border-primary focus:ring-0 transition-all uppercase tracking-widest placeholder:text-gray-300 placeholder:italic"
                            >
                          </div>
                          <input
                            v-model="item.expiryDate"
                            type="date"
                            :disabled="props.readonly"
                            class="w-full px-2.5 py-1 bg-gray-50/80 border border-gray-200 rounded-lg text-[11px] font-black text-gray-600 focus:bg-white transition-all outline-none uppercase tracking-widest shadow-sm"
                          >
                       </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Total Bar (Optional) -->
            <div v-if="form.poId" class="p-4 bg-gray-50/50 border-t border-gray-100 flex items-center justify-end font-sans">
               <div class="flex items-center gap-2">
                  <span class="text-[11px] font-black text-gray-400 uppercase tracking-widest">ສ້າງໂດຍ: {{ auth.user?.username || 'System' }}</span>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="px-6 py-3 bg-gray-50/50 flex w-full justify-between items-center border-t border-gray-100 font-sans">
        <div class="flex items-center gap-6">
          <div v-if="!isValid && form.poId" class="flex items-center gap-3 px-4 py-2 bg-amber-50 text-amber-600 rounded-xl border border-amber-100 shadow-sm animate-pulse">
            <AlertCircle class="w-4 h-4" />
            <span class="text-[11px] font-black uppercase tracking-widest">ກະລຸນາເລືອກບ່ອນເກັບມ້ຽນໃຫ້ຄົບທຸກລາຍການ</span>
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
            {{ saving ? 'ກຳລັງບັນທຶກ...' : (id ? 'ຢືນຢັນການແກ້ໄຂ' : 'ຢືນຢັນການຮັບເຄື່ອງ') }}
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

@keyframes spin-slow {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
.animate-spin-slow {
  animation: spin-slow 8s linear infinite;
}

select {
  -webkit-appearance: none;
  appearance: none;
}
</style>
