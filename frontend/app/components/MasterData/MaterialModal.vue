<script setup lang="ts">
import { ref, watch } from 'vue'
import { 
  Package, 
  X, 
  Save, 
  Plus, 
  Trash2, 
  AlertTriangle, 
  Loader2, 
  Barcode, 
  Layers, 
  History, 
  Settings2 
} from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { useToastStore } from '~/stores/toast'
import BaseModal from '../ui/BaseModal.vue'

const props = defineProps<{
  show: boolean
  id?: number | null
  isCopy?: boolean
}>()

const emit = defineEmits(['close', 'saved'])

const api = useApiStore()
const toast = useToastStore()

// ========== Types ==========
interface Warehouse {
  id: number
  name: string
}

interface Location {
  id: number
  name: string
  warehouseId: number
}

interface Material {
  id: number | null
  nameLa: string
  nameEn: string
  barcode: string
  categoryId: number | null
  unitId: number | null
  avgCost: number
  reorderPoint: number
  requiresLotNumber: boolean
  costingMethod: CostingMethod
  trackExpiryDate: boolean
  image: string
  expiryDate: string
  initialStock?: number
  warehouseId?: number | null
  locationId?: number | null
}

// ========== State ==========
const loading = ref(false)
const saving = ref(false)
const categories = ref<Category[]>([])
const units = ref<Unit[]>([])
const warehouses = ref<Warehouse[]>([])
const locations = ref<Location[]>([])
const filteredLocations = ref<Location[]>([])
const formErrors = ref<Record<string, string>>({})
const fileInput = ref<HTMLInputElement | null>(null)

const getInitialForm = (): Material => ({
  id: null,
  nameLa: '',
  nameEn: '',
  barcode: '',
  categoryId: null,
  unitId: null,
  avgCost: 0,
  reorderPoint: 0,
  requiresLotNumber: false,
  costingMethod: 'weighted_average',
  trackExpiryDate: false,
  image: "",
  expiryDate: "",
  initialStock: 0,
  warehouseId: null,
  locationId: null,
})

const form = ref<Material>(getInitialForm())

// ========== Logic ==========
const fetchData = async () => {
  loading.value = true
  try {
    const [catRes, unitRes, whRes, locRes] = await Promise.all([
      api.get('/categories', { per_page: 999 }),
      api.get('/units', { per_page: 999 }),
      api.get('/warehouses', { per_page: 999 }),
      api.get('/locations', { per_page: 999 })
    ])
    
    categories.value = Array.isArray(catRes) ? catRes : (catRes?.data || [])
    units.value = Array.isArray(unitRes) ? unitRes : (unitRes?.data || [])
    warehouses.value = Array.isArray(whRes) ? whRes : (whRes?.data || [])
    locations.value = Array.isArray(locRes) ? locRes : (locRes?.data || [])

    if (props.id) {
      const res = await api.get(`/materials/${props.id}`)
      const m = res.data || res
      form.value = {
        id: props.isCopy ? null : (m.id || null),
        nameLa: m.nameLa || m.name_la || '',
        nameEn: m.nameEn || m.name_en || '',
        barcode: props.isCopy ? '' : (m.barcode || ''),
        categoryId: m.categoryId || m.category_id || (m.category?.id) || null,
        unitId: m.unitId || m.unit_id || (m.unit?.id) || null,
        avgCost: Number(m.avgCost || m.avg_cost || 0),
        reorderPoint: m.reorderPoint || m.reorder_point || 0,
        requiresLotNumber: !!(m.requiresLotNumber ?? m.requires_lot_number),
        costingMethod: (m.costingMethod || m.costing_method || 'weighted_average') as CostingMethod,
        trackExpiryDate: !!(m.trackExpiryDate ?? m.track_expiry_date),
        image: m.image || '',
        expiryDate: (m.expiryDate || m.expiry_date) ? (m.expiryDate || m.expiry_date).split('T')[0] : '',
        initialStock: 0,
        warehouseId: null,
        locationId: null,
      }
    } else {
      form.value = getInitialForm()
    }
  } catch (err) {
    console.error('Fetch data error:', err)
  } finally {
    loading.value = false
  }
}

const saveMaterial = async () => {
  formErrors.value = {}
  saving.value = true
  
  // Transform to snake_case for backend
  if (form.value.initialStock && form.value.initialStock > 0) {
    if (!form.value.warehouseId) {
      formErrors.value.warehouseId = 'ກະລຸນາເລືອກສາງ'
    }
    if (!form.value.locationId) {
      formErrors.value.locationId = 'ກະລຸນາເລືອກຈຸດຈັດເກັບ'
    }
  }

  if (Object.keys(formErrors.value).length > 0) {
    saving.value = false
    return
  }

  const payload = {
    id: form.value.id,
    name_la: form.value.nameLa,
    name_en: form.value.nameEn,
    barcode: form.value.barcode,
    category_id: form.value.categoryId,
    unit_id: form.value.unitId,
    avg_cost: form.value.avgCost,
    reorder_point: form.value.reorderPoint,
    requires_lot_number: form.value.requiresLotNumber,
    costing_method: form.value.costingMethod,
    track_expiry_date: form.value.trackExpiryDate,
    image: form.value.image,
    expiry_date: form.value.expiryDate,
    initial_stock: form.value.initialStock,
    warehouse_id: form.value.warehouseId,
    location_id: form.value.locationId
  }

  try {
    if (props.id && !props.isCopy) {
      await api.update('/materials', props.id, payload)
      toast.success('ແກ້ໄຂວັດສະດຸສຳເລັດ')
    } else {
      await api.create('/materials', payload)
      toast.success('ເພີ່ມວັດສະດຸສຳເລັດ')
    }
    emit('saved')
    emit('close')
  } catch (err: any) {
    if (err.response?.status === 422) {
      formErrors.value = err.response.data.errors || {}
    } else {
      toast.error(err.response?.data?.message || 'ບໍ່ສາມາດບັນທຶກຂໍ້ມູນໄດ້')
    }
  } finally {
    saving.value = false
  }
}

const handleFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    if (file.size > 2 * 1024 * 1024) {
      toast.error('ຮູບພາບໃຫຍ່ເກີນໄປ (ສູງສຸດ 2MB)')
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      form.value.image = e.target?.result as string
    }
    reader.readAsDataURL(file)
  }
}

const handleFileDrop = (event: DragEvent) => {
  event.preventDefault()
  const file = event.dataTransfer?.files?.[0]
  if (file) {
    if (file.size > 2 * 1024 * 1024) {
      toast.error('ຮູບພາບໃຫຍ່ເກີນໄປ (ສູງສຸດ 2MB)')
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      form.value.image = e.target?.result as string
    }
    reader.readAsDataURL(file)
  }
}

const removeImage = () => {
  form.value.image = ''
}

watch(() => form.value.warehouseId, (newVal) => {
  if (newVal) {
    filteredLocations.value = locations.value.filter(l => Number(l.warehouseId) === Number(newVal))
    // Reset location if not in filtered list
    if (form.value.locationId && !filteredLocations.value.find(l => l.id === form.value.locationId)) {
      form.value.locationId = null
    }
    // Auto select if only one
    if (filteredLocations.value.length === 1) {
      form.value.locationId = filteredLocations.value[0].id
    }
  } else {
    filteredLocations.value = []
    form.value.locationId = null
  }
})

watch(() => props.show, (newVal) => {
  if (newVal) fetchData()
})
</script>

<template>
  <BaseModal :show="props.show" :title="props.isCopy ? 'ກ໊ອບປີ້ວັດສະດຸ' : (props.id ? 'ແກ້ໄຂວັດສະດຸ' : 'ເພີ່ມວັດສະດຸໃໝ່')" size="full" @close="emit('close')">
    <div class="py-2 font-sans px-1 custom-scrollbar">
      <!-- General Error -->
      <div v-if="formErrors.general" class="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-xs font-bold flex items-center gap-3 animate-shake">
        <AlertTriangle class="w-5 h-5 flex-shrink-0" />
        {{ formErrors.general }}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <!-- LEFT COLUMN: Image & Toggles -->
        <div class="lg:col-span-4 space-y-4">
          <div class="bg-white rounded-xl border border-gray-300 p-5 shadow-sm">
            <div class="flex items-center gap-2 mb-6 text-primary">
              <Plus class="w-5 h-5 shadow-sm" />
              <h3 class="text-xs font-black uppercase tracking-widest leading-none">ຮູບພາບວັດສະດຸ</h3>
            </div>
            
            <div 
              @dragover.prevent 
              @drop.prevent="handleFileDrop"
              @click="fileInput?.click()"
              class="relative aspect-square border-2 border-dashed border-gray-200 rounded-xl transition-all cursor-pointer hover:border-primary/40 hover:bg-primary/[0.01] group overflow-hidden flex flex-col items-center justify-center p-4"
              :class="{ 'border-primary/20 bg-primary/[0.01]': form.image }"
            >
              <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="handleFileSelect" />

              <div v-if="!form.image" class="text-center space-y-3">
                <div class="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto group-hover:scale-110 transition-transform duration-500">
                  <Plus class="w-10 h-10 text-gray-300 group-hover:text-primary" />
                </div>
                <div>
                  <p class="text-[11px] font-black text-gray-900 uppercase tracking-tight">ກົດ ຫຼື ລາກຮູບໃສ່</p>
                  <p class="text-[11px] text-gray-400 font-medium mt-1">PNG, JPG (Max 2MB)</p>
                </div>
              </div>

              <template v-else>
                <img :src="form.image" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 backdrop-blur-[2px]">
                   <div class="p-3 bg-white/20 rounded-full backdrop-blur-md">
                      <Plus class="w-6 h-6 text-white" />
                   </div>
                   <p class="text-white text-[11px] font-black uppercase tracking-widest">ປ່ຽນຮູບພາບ</p>
                </div>
              </template>
            </div>
            
            <button 
              v-if="form.image"
              @click.stop="removeImage"
              class="w-full mt-4 py-2 border border-red-100 text-red-500 hover:bg-red-50 rounded-lg text-[11px] font-black transition-all flex items-center justify-center gap-2 uppercase tracking-widest"
            >
              <Trash2 class="w-3.5 h-3.5" />
              ລຶບຮູບອອກ
            </button>
          </div>

          <div class="bg-gray-50/50 rounded-xl border border-gray-300 p-5 space-y-4">
            <div class="flex items-center gap-2 mb-6 text-amber-500">
              <Settings2 class="w-5 h-5 shadow-sm" />
              <h3 class="text-xs font-black uppercase tracking-widest leading-none">ການຕິດຕາມ</h3>
            </div>

            <div class="space-y-3">
              <div class="flex items-center justify-between p-3 bg-white rounded-xl border border-gray-200 hover:shadow-sm transition-all group">
                <div class="flex items-center gap-3">
                  <div class="p-2 bg-emerald-50 text-emerald-500 rounded-lg group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                    <History class="w-4 h-4" />
                  </div>
                  <div class="flex flex-col">
                    <span class="text-[11px] font-black text-gray-900 uppercase">ເລກລ໋ອດ</span>
                    <span class="text-[10px] text-gray-500 font-medium italic mt-0.5">ບັງຄັບລະບົບ Lot</span>
                  </div>
                </div>
                <label class="relative inline-flex items-center cursor-pointer">
                  <input v-model="form.requiresLotNumber" type="checkbox" class="sr-only peer" />
                  <div class="w-10 h-5.5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4.5 after:w-4.5 after:transition-all peer-checked:bg-primary"></div>
                </label>
              </div>

              <div class="flex items-center justify-between p-3 bg-white rounded-xl border border-gray-200 hover:shadow-sm transition-all group">
                <div class="flex items-center gap-3">
                  <div class="p-2 bg-amber-50 text-amber-500 rounded-lg group-hover:bg-amber-500 group-hover:text-white transition-colors">
                    <Settings2 class="w-4 h-4" />
                  </div>
                  <div class="flex flex-col">
                    <span class="text-[11px] font-black text-gray-900 uppercase">ວັນໝົດອາຍຸ</span>
                    <span class="text-[10px] text-gray-500 font-medium italic mt-0.5">ຕິດຕາມວັນໝົດອາຍຸ</span>
                  </div>
                </div>
                <label class="relative inline-flex items-center cursor-pointer">
                  <input v-model="form.trackExpiryDate" type="checkbox" class="sr-only peer" />
                  <div class="w-10 h-5.5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4.5 after:w-4.5 after:transition-all peer-checked:bg-primary"></div>
                </label>
              </div>
            </div>
          </div>
        </div>

        <!-- RIGHT COLUMN: Main Form -->
        <div class="lg:col-span-8 space-y-4">
          <div class="bg-white rounded-xl border border-gray-300 p-5 shadow-sm">
            <div class="flex items-center gap-2 mb-8 text-primary">
              <Package class="w-5 h-5 shadow-sm" />
              <h3 class="text-xs font-black uppercase tracking-widest leading-none">ຂໍ້ມູນພື້ນຖານ</h3>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div class="md:col-span-2">
                <label class="flex items-center gap-1.5 text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1">
                  ຊື່ວັດສະດຸ (ພາສາລາວ) <span class="text-red-500 text-lg leading-none">*</span>
                </label>
                <input 
                  v-model="form.nameLa" 
                  type="text" 
                  placeholder="ເຊັ່ນ: ທໍ່ PVC 50mm, ປູນຊີມັງ SCG..." 
                  class="w-full px-4 py-2.5 bg-gray-50 border rounded-lg text-xs font-bold focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none" 
                  :class="formErrors.nameLa || formErrors.name_la ? 'border-red-300 ring-red-50' : 'border-gray-200'" 
                />
                <p v-if="formErrors.nameLa || formErrors.name_la" class="text-[11px] text-red-500 font-bold mt-1.5 px-2 flex items-center gap-1 animate-pulse">
                  <AlertTriangle class="w-3 h-3" /> {{ formErrors.nameLa || formErrors.name_la }}
                </p>
              </div>

              <div>
                <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1 font-sans">ຊື່ພາສາອັງກິດ</label>
                <input v-model="form.nameEn" type="text" placeholder="ຊື່ວັດສະດຸພາສາອັງກິດ..." class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none font-sans" />
              </div>

              <div>
                <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1">ບາໂຄດ (Barcode)</label>
                <div class="relative group">
                  <input v-model="form.barcode" type="text" placeholder="ສະແກນ ຫຼື ພິມບາໂຄດ..." class="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none font-mono tracking-widest uppercase" />
                  <Barcode class="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400 group-focus-within:text-primary transition-colors" />
                </div>
              </div>

              <div>
                <label class="flex items-center gap-1.5 text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1">
                  ໝວດໝູ່ <span class="text-red-500">*</span>
                </label>
                <select v-model="form.categoryId" class="w-full px-4 py-2.5 bg-gray-50 border rounded-lg text-xs font-bold focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer" :class="formErrors.categoryId || formErrors.category_id ? 'border-red-300 ring-red-50' : 'border-gray-200'">
                  <option :value="null" disabled>-- ເລືອກໝວດໝູ່ --</option>
                  <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
                </select>
              </div>

              <div>
                <label class="flex items-center gap-1.5 text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1">
                  ຫົວໜ່ວຍ <span class="text-red-500">*</span>
                </label>
                <select v-model="form.unitId" class="w-full px-4 py-2.5 bg-gray-50 border rounded-lg text-xs font-bold focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer" :class="formErrors.unitId || formErrors.unit_id ? 'border-red-300 ring-red-50' : 'border-gray-200'">
                  <option :value="null" disabled>-- ເລືອກຫົວໜ່ວຍ --</option>
                  <option v-for="u in units" :key="u.id" :value="u.id">{{ u.name }}</option>
                </select>
              </div>
            </div>
          </div>

          <div class="bg-white rounded-xl border border-gray-300 p-5 shadow-sm">
            <div class="flex items-center gap-2 mb-6 text-accent">
              <Layers class="w-4 h-4" />
              <h3 class="text-[11px] font-black uppercase tracking-widest">ຕົ້ນທຶນ ແລະ ຄັງສິນຄ້າ</h3>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1">ຕົ້ນທຶນສະເລ່ຍ (Avg Cost)</label>
                <div class="relative group">
                  <input v-model.number="form.avgCost" type="number" step="0.01" class="w-full pl-5 pr-14 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none tabular-nums" />
                  <span class="absolute right-4 top-1/2 -translate-y-1/2 text-[11px] font-black text-gray-400 pointer-events-none uppercase tracking-widest group-focus-within:text-primary transition-colors">KIP</span>
                </div>
              </div>

              <div>
                <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1 font-sans text-amber-600">ຈຸດສັ່ງຊື້ຄືນ (Reorder Point)</label>
                <div class="relative group">
                   <input v-model.number="form.reorderPoint" type="number" class="w-full pl-11 pr-4 py-2.5 bg-amber-50/20 border border-amber-100 rounded-lg text-xs font-black text-amber-700 focus:bg-white focus:ring-4 focus:ring-amber-400/5 transition-all outline-none tabular-nums" />
                   <AlertTriangle class="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-amber-400 group-focus-within:text-amber-500 transition-colors" />
                </div>
              </div>

              <div>
                <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1">ວັນໝົດອາຍຸ (ລະບຸເອງ)</label>
                <input v-model="form.expiryDate" type="date" class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none" />
              </div>

              <div>
                <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1 font-sans">ວິທີຄຳນວນຕົ້ນທຶນ</label>
                <select v-model="form.costingMethod" class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-[11px] font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none uppercase tracking-widest appearance-none cursor-pointer">
                  <option value="weighted_average">Weighted Average (WAC)</option>
                  <option value="fifo">FIFO (First-In, First-Out)</option>
                  <option value="standard_costing">Standard Costing</option>
                </select>

                <!-- Recommendation Guide -->
                <div class="mt-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5 shadow-sm">
                  <div class="flex items-center gap-2 text-slate-600 mb-1">
                    <div class="p-1 bg-white rounded-md border border-slate-200 shadow-sm">
                       <Settings2 class="w-3 h-3 text-primary" />
                    </div>
                    <span class="text-[10px] font-black uppercase tracking-widest">ຄຳແນະນຳວິທີການຄຳນວນ</span>
                  </div>
                  <div class="space-y-2">
                    <div class="flex items-start gap-2">
                       <div class="w-1 h-1 rounded-full bg-primary mt-1.5 flex-shrink-0"></div>
                       <p class="text-[10px] text-slate-500 font-medium leading-relaxed">
                         <span class="font-black text-slate-900 uppercase">WAC (Weighted Average):</span> ຄິດໄລ່ຕົ້ນທຶນສະເລ່ຍຂອງທຸກ Lot (ເໝາະສຳລັບສິນຄ້າທົ່ວໄປ).
                       </p>
                    </div>
                    <div class="flex items-start gap-2">
                       <div class="w-1 h-1 rounded-full bg-primary mt-1.5 flex-shrink-0"></div>
                       <p class="text-[10px] text-slate-500 font-medium leading-relaxed">
                         <span class="font-black text-slate-900 uppercase">FIFO (First-In First-Out):</span> ສິນຄ້າເກົ່າອອກກ່ອນ (ເໝາະສຳລັບສິນຄ້າທີ່ມີວັນໝົດອາຍຸ).
                       </p>
                    </div>
                    <div class="flex items-start gap-2">
                       <div class="w-1 h-1 rounded-full bg-primary mt-1.5 flex-shrink-0"></div>
                       <p class="text-[10px] text-slate-500 font-medium leading-relaxed">
                         <span class="font-black text-slate-900 uppercase">Standard:</span> ໃຊ້ລາຄາຄົງທີ່ຕາມທີ່ກຳນົດ (ເໝາະສຳລັບການຜະລິດ ແລະ ວາງແຜນງົບປະມານ).
                       </p>
                    </div>
                  </div>

                  <!-- Picking Strategy Notice -->
                  <div class="mt-2 pt-2 border-t border-slate-200/60">
                    <p class="text-[9px] text-amber-600 font-bold italic flex items-center gap-1.5">
                      <AlertTriangle class="w-3 h-3" />
                      ໝາຍເຫດ: ລະບົບຈະນຳໃຊ້ວິທີ FIFO ໃນການຕັດສະຕ໋ອກຕົວຈິງໂດຍອັດຕະໂນມັດ ເພື່ອຫຼຸດຜ່ອນສິນຄ້າຄ້າງສາງດົນ.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            
          <div v-if="!props.id || props.isCopy" class="bg-white rounded-xl border border-emerald-100 p-5 shadow-sm">
            <div class="flex items-center gap-2 mb-6 text-emerald-600">
              <Plus class="w-4 h-4" />
              <h3 class="text-[11px] font-black uppercase tracking-widest">ຍອດຍົກມາ (Initial Balance)</h3>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1 text-emerald-600 italic">ຈຳນວນເລີ່ມຕົ້ນ</label>
                <input v-model.number="form.initialStock" type="number" class="w-full px-4 py-2.5 bg-emerald-50/20 border border-emerald-100 rounded-lg text-xs font-black text-emerald-700 focus:bg-white focus:ring-4 focus:ring-emerald-400/5 transition-all outline-none tabular-nums" />
              </div>

              <div>
                <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1">ສາງ</label>
                <select v-model="form.warehouseId" class="w-full px-4 py-2.5 bg-gray-50 border rounded-lg text-xs font-bold focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer" :class="formErrors.warehouseId ? 'border-red-300 ring-red-50' : 'border-gray-200'">
                  <option :value="null">-- ເລືອກສາງ --</option>
                  <option v-for="wh in warehouses" :key="wh.id" :value="wh.id">{{ wh.name }}</option>
                </select>
                <p v-if="formErrors.warehouseId" class="text-[10px] text-red-500 font-bold mt-1 px-1">{{ formErrors.warehouseId }}</p>
              </div>

              <div>
                <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1">ຈຸດຈັດເກັບ</label>
                <select v-model="form.locationId" :disabled="!form.warehouseId" class="w-full px-4 py-2.5 bg-gray-50 border rounded-lg text-xs font-bold focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer disabled:opacity-50" :class="formErrors.locationId ? 'border-red-300 ring-red-50' : 'border-gray-200'">
                  <option :value="null">-- ເລືອກຈຸດຈັດເກັບ --</option>
                  <option v-for="loc in filteredLocations" :key="loc.id" :value="loc.id">{{ loc.name }}</option>
                </select>
                <p v-if="formErrors.locationId" class="text-[10px] text-red-500 font-bold mt-1 px-1">{{ formErrors.locationId }}</p>
              </div>
            </div>
          </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="px-6 py-3 bg-gray-50/50 flex w-full justify-end items-center border-t border-gray-100 font-sans gap-4">
        <button @click="emit('close')" class="px-6 py-2.5 text-[11px] font-black text-gray-500 hover:text-gray-900 transition-all uppercase tracking-[0.2em] leading-none">ຍົກເລີກ</button>
        <button 
          @click="saveMaterial" 
          :disabled="saving" 
          class="px-8 py-2.5 bg-gray-900 text-white text-[11px] font-black rounded-lg shadow-lg hover:bg-gray-800 transition-all flex items-center gap-3 uppercase tracking-[0.2em] transform active:scale-95 disabled:opacity-50 font-lao"
        >
          <Loader2 v-if="saving" class="w-4 h-4 animate-spin text-white" />
          <Save v-else class="w-4 h-4" />
          {{ saving ? 'ກຳລັງບັນທຶກ...' : (props.id && !props.isCopy ? 'ຢືນຢັນການແກ້ໄຂ' : 'ເພີ່ມວັດສະດຸ') }}
        </button>
      </div>
    </template>
  </BaseModal>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 3px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 10px;
}
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  75% { transform: translateX(4px); }
}
.animate-shake {
  animation: shake 0.4s ease-in-out;
}
</style>
