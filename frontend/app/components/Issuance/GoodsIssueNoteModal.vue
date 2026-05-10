<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { useApiStore } from '~/stores/api'
import { useToastStore } from '~/stores/toast'
import BaseModal from '../ui/BaseModal.vue'
import { 
  X, 
  Save, 
  Search, 
  Building, 
  Calendar, 
  Package, 
  AlertCircle,
  FileOutput,
  MapPin,
  ClipboardList,
  Info,
  QrCode,
  Printer,
  ChevronDown,
  Loader2,
  Warehouse,
  History,
  CheckCircle2,
  ArrowRight
} from 'lucide-vue-next'

const props = defineProps<{
  show: boolean
  id?: number | null
  readonly?: boolean
}>()

const emit = defineEmits(['close', 'saved'])

const api = useApiStore()
const toast = useToastStore()

const modalTitle = computed(() => {
  if (props.id) {
    return props.readonly ? 'ລາຍລະອຽດການເບີກຈ່າຍ' : 'ແກ້ໄຂໃບເບີກຈ່າຍ'
  }
  return 'ສ້າງໃບເບີກຈ່າຍວັດສະດຸ'
})

// State
const loading = ref(false)
const saving = ref(false)
const pendingMRs = ref<any[]>([])
const warehouses = ref<any[]>([])
const stockLevels = ref<any[]>([])

interface GINItem {
  materialId: number | null
  material?: any
  requestedQty: number
  issuedQuantity: number
  availableStock: number // Total in warehouse
}

interface GINForm {
  mrId: number | null
  warehouseId: number | null
  issueDate: string
  status: string
  notes: string
  items: GINItem[]
}

const getInitialForm = (): GINForm => ({
  mrId: null,
  warehouseId: null,
  issueDate: (new Date().toISOString().split('T')[0]) as string,
  status: 'issued',
  notes: '',
  items: []
})

const form = ref<GINForm>(getInitialForm())

const ginStatusOptions = [
  { value: 'pending', label: 'ລໍຖ້າດຳເນີນການ', color: 'text-amber-600 bg-amber-50 border-amber-100' },
  { value: 'issued', label: 'ເບີກຈ່າຍແລ້ວ', color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
  { value: 'partial', label: 'ເບີກຈ່າຍບາງສ່ວນ', color: 'text-blue-600 bg-blue-50 border-blue-100' }
]

// Fetch Dependencies
const fetchData = async () => {
  loading.value = true
  try {
    const [mrRes, warRes, stockRes] = await Promise.all([
      api.get('/issuance/requisitions', { status: 'approved,partial', limit: 200 }),
      api.get('/warehouses', { limit: 100 }),
      api.get('/inventory/stock', { limit: 2000 })
    ])

    pendingMRs.value = mrRes.data?.data || mrRes.data || []
    warehouses.value = warRes.data?.data || warRes.data || []
    stockLevels.value = stockRes.data?.data || stockRes.data || []

    if (props.id) {
      await loadGIN()
    }
  } catch (err: any) {
    toast.error('ບໍ່ສາມາດໂຫຼດຂໍ້ມູນໄດ້')
  } finally {
    loading.value = false
  }
}

const loadGIN = async () => {
  if (!props.id) return
  try {
    const res = await api.getById('/issuance/issues', props.id)
    const gin = res.data || res
    
    // Group items by materialId because backend might return multiple rows per material (diff locations)
    const groupedItems: GINItem[] = []
    const rawItems = gin.items || []
    
    rawItems.forEach((ri: any) => {
      const existing = groupedItems.find(g => g.materialId === ri.materialId)
      if (existing) {
        existing.issuedQuantity += Number(ri.issuedQuantity)
      } else {
        groupedItems.push({
          materialId: ri.materialId,
          material: ri.material,
          requestedQty: Number(ri.issuedQuantity),
          issuedQuantity: Number(ri.issuedQuantity),
          availableStock: 0
        })
      }
    })

    form.value = {
      mrId: gin.mrId,
      warehouseId: gin.warehouseId,
      issueDate: (new Date(gin.issueDate).toISOString().split('T')[0]) as string,
      status: gin.status,
      notes: gin.notes || '',
      items: groupedItems
    }
    updateAvailableStock()
  } catch (err) {
    toast.error('ບໍ່ສາມາດໂຫຼດຂໍ້ມູນ GIN ໄດ້')
  }
}

const onMrSelect = async () => {
  if (!form.value.mrId) return
  
  loading.value = true
  try {
    const response = await api.getById('/issuance/requisitions', form.value.mrId)
    const mr = response.data || response
    
    form.value.warehouseId = mr.warehouseId
    form.value.items = mr.items.map((mi: any) => ({
      materialId: mi.materialId,
      material: mi.material,
      requestedQty: Number(mi.requestedQty),
      issuedQuantity: Number(mi.requestedQty),
      availableStock: 0
    }))
    
    updateAvailableStock()
  } catch (err: any) {
    toast.error('ບໍ່ສາມາດໂຫຼດລາຍການ MR ໄດ້')
  } finally {
    loading.value = false
  }
}

const updateAvailableStock = () => {
  form.value.items.forEach(item => {
     // Total in warehouse across all locations
     const totals = stockLevels.value.filter(s => 
       Number(s.materialId) === Number(item.materialId) && 
       Number(s.warehouseId) === Number(form.value.warehouseId)
     )
     item.availableStock = totals.reduce((sum, s) => sum + Number(s.currentQuantity), 0)
  })
}

const isValid = computed(() => {
  return (
    form.value.mrId !== null &&
    form.value.warehouseId !== null &&
    form.value.items.length > 0 &&
    form.value.items.every(i => i.issuedQuantity > 0)
  )
})

const submitForm = async () => {
  if (!isValid.value) {
    toast.warning('ກະລຸນາເລືອກໃບ MR ແລະ ກວດສອບຂໍ້ມູນໃຫ້ຄົບຖ້ວນ')
    return
  }

  // Final Stock check
  const insufficient = form.value.items.find(i => i.issuedQuantity > i.availableStock)
  if (insufficient) {
    toast.error(`ວັດສະດຸ ${insufficient.material?.nameLa} ມີສະຕ໋ອກລວມໃນສາງບໍ່ພຽງພໍ (ຂາດ ${insufficient.issuedQuantity - insufficient.availableStock})`)
    return
  }

  saving.value = true
  try {
    const payload = {
      ...form.value,
      items: form.value.items.map(i => ({
        materialId: i.materialId,
        issuedQuantity: i.issuedQuantity
      }))
    }

    if (props.id) {
      await api.update('/issuance/issues', props.id, payload)
      toast.success('ແກ້ໄຂໃບເບີກຈ່າຍສຳເລັດ')
    } else {
      await api.create('/issuance/issues', payload)
      toast.success('ບັນທຶກການເບີກຈ່າຍສຳເລັດ')
    }
    emit('saved')
    emit('close')
  } catch (err: any) {
    toast.error(err.response?.data?.message || 'ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກ')
  } finally {
    saving.value = false
  }
}

const printMR = () => {
  if (!form.value.mrId) return
  const url = `${api.client.defaults.baseURL}/issuance/requisitions/${form.value.mrId}/print`
  window.open(url, '_blank')
}

watch(() => props.show, (visible) => {
  if (visible) {
    fetchData()
  } else {
    form.value = getInitialForm()
  }
})
</script>

<template>
  <BaseModal :show="props.show" :title="modalTitle" size="full" @close="emit('close')">
    <div class="space-y-6 font-sans py-2 custom-scrollbar animate-fade">
      <!-- Status Notice -->
      <div class="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-5 flex items-start gap-4 shadow-sm mx-1">
        <div class="w-10 h-10 bg-emerald-600 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-emerald-200">
           <FileOutput class="w-5 h-5" />
        </div>
        <div>
          <p class="text-[11px] font-black text-emerald-700 uppercase tracking-[0.2em] leading-none mb-1.5">ແບບຟອມເບີກຈ່າຍວັດສະດຸ</p>
          <p class="text-[11px] text-emerald-600 font-bold uppercase tracking-widest italic opacity-70 italic leading-relaxed">ລະບົບຈະຄິດໄລ່ ແລະ ຕັດ Stock ຈາກບ່ອນເກັບທີ່ມີເຄື່ອງຢູ່ໃຫ້ອັດຕະໂນມັດ ໂດຍອີງຕາມລຳດັບການນຳເຂົ້າ (FIFO)</p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 px-1">
        <!-- LEFT COLUMN: Sidebar -->
        <div class="lg:col-span-4 space-y-6">
          <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-6 relative overflow-hidden group/meta transition-all hover:shadow-md">
            <div class="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full -mr-16 -mt-16 blur-2xl group-hover/meta:scale-150 transition-transform duration-700"></div>
            
            <div class="flex items-center gap-2 mb-6 text-emerald-600 relative">
              <ClipboardList class="w-5 h-5 shadow-sm" />
              <h3 class="text-xs font-black uppercase tracking-[0.2em] leading-none">ຂໍ້ມູນອ້າງອີງ</h3>
            </div>

            <!-- Ref MR -->
            <div class="space-y-3 relative">
               <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 italic leading-none flex items-center justify-between">
                  <span>ໃບສະເໜີເບີກ <span class="text-red-500">*</span></span>
                  <button v-if="form.mrId" @click="printMR" class="text-primary hover:underline flex items-center gap-1 transition-all active:scale-95">
                     <Printer class="w-3 h-3" /> ພິມໃບ MR
                  </button>
               </label>
               <div class="relative group/mr">
                  <ClipboardList class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within/mr:text-emerald-600 transition-colors" />
                  <select
                    v-model="form.mrId"
                    @change="onMrSelect"
                    :disabled="readonly || !!id"
                    class="w-full pl-11 pr-10 py-3.5 bg-gray-50/80 border border-gray-200 rounded-2xl text-xs font-black text-gray-800 focus:bg-white focus:ring-4 focus:ring-emerald-500/5 transition-all outline-none appearance-none cursor-pointer disabled:bg-gray-100 uppercase tracking-tighter"
                  >
                    <option :value="null" disabled>-- ເລືອກໃບ MR --</option>
                    <option v-for="mr in pendingMRs" :key="mr.id" :value="mr.id">{{ mr.mrfNumber }} ({{ mr.requester?.username || 'Unknown' }})</option>
                  </select>
                  <ChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
               </div>
            </div>

            <!-- Issue Date -->
            <div class="space-y-3 pt-4 border-t border-gray-50 relative font-sans">
               <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 italic">ວັນທີເບີກຈ່າຍ</label>
               <div class="relative group/date">
                   <Calendar class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within/date:text-emerald-600 transition-colors" />
                   <input
                     v-model="form.issueDate"
                     type="date"
                     :disabled="readonly"
                     class="w-full pl-11 pr-4 py-3.5 bg-gray-50/80 border border-gray-200 rounded-2xl text-xs font-black text-gray-800 focus:bg-white focus:ring-4 focus:ring-emerald-500/5 transition-all outline-none disabled:opacity-50 font-mono"
                   >
               </div>
            </div>

            <!-- Status -->
            <div class="space-y-3 pt-4 border-t border-gray-50 relative font-sans">
               <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 italic">ສະຖານະໃບເບີກຈ່າຍ</label>
               <div class="relative group/status">
                  <CheckCircle2 class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within/status:text-emerald-600 transition-colors" />
                  <select
                    v-model="form.status"
                    :disabled="readonly"
                    class="w-full pl-11 pr-10 py-3.5 bg-gray-50/80 border border-gray-200 rounded-2xl text-xs font-black text-gray-800 focus:bg-white focus:ring-4 focus:ring-emerald-500/5 transition-all outline-none appearance-none cursor-pointer uppercase tracking-tighter"
                  >
                    <option v-for="opt in ginStatusOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
                  </select>
                  <ChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
               </div>
            </div>

            <!-- Warehouse Source (Derived) -->
            <div v-if="form.warehouseId" class="space-y-3 pt-4 border-t border-gray-50 relative font-sans">
               <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 italic opacity-60">ສາງຕົ້ນທາງ</label>
               <div class="flex items-center gap-3 px-4 py-3 bg-emerald-50/50 rounded-2xl border border-emerald-100/50 group/wh transition-all duration-300">
                  <div class="w-9 h-9 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-emerald-200">
                    <Warehouse class="w-4 h-4" />
                  </div>
                  <div class="flex flex-col overflow-hidden">
                    <span class="text-[11px] font-black text-emerald-700 tracking-tight truncate">{{ warehouses.find(w => w.id === form.warehouseId)?.name || 'Unknown' }}</span>
                    <span class="text-[11px] text-emerald-600/60 font-black uppercase tracking-widest">{{ warehouses.find(w => w.id === form.warehouseId)?.code || '---' }}</span>
                  </div>
               </div>
            </div>

            <!-- Notes -->
            <div class="space-y-3 pt-4 border-t border-gray-50 relative font-sans">
               <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 italic opacity-60">ບັນທຶກເຖິງຜູ້ຮັບ</label>
               <textarea 
                 v-model="form.notes"
                 :disabled="readonly"
                 rows="3"
                 placeholder="..."
                 class="w-full p-4 bg-gray-50/80 border border-gray-200 rounded-2xl text-xs font-medium text-gray-700 focus:bg-white focus:ring-4 focus:ring-emerald-500/5 transition-all outline-none resize-none"
               ></textarea>
            </div>
          </div>

          <!-- Assistant Card -->
          <div class="bg-blue-50/80 border border-blue-100 p-6 rounded-2xl space-y-4 shadow-sm animate-pulse-slow">
             <div class="flex items-center gap-2 text-blue-800">
                <Info class="w-4 h-4" />
                <h4 class="text-[11px] font-black uppercase tracking-widest leading-none">ການຈັດການສະຕັອກອັດຕະໂນມັດ</h4>
             </div>
             <p class="text-[11px] text-blue-700/70 font-bold leading-relaxed italic">
               ລະບົບຈະທຳການຄົ້ນຫາ Shelf ທີ່ມີເຄື່ອງຢູ່ ແລະ ຕັດຍອດໃຫ້ອັດຕະໂນມັດ ໂດຍບໍ່ຈຳເປັນຕ້ອງລະບຸ Location ເອງ.
             </p>
          </div>
        </div>

        <!-- RIGHT COLUMN: Items & Stock Levels -->
        <div class="lg:col-span-8 space-y-6 flex flex-col min-h-[500px]">
          <div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col h-full relative transition-all hover:shadow-md">
            
            <!-- Table Header -->
            <div class="p-6 border-b border-gray-100 bg-gray-50/30 flex items-center justify-between">
              <div>
                <h3 class="text-xs font-black text-gray-900 uppercase tracking-widest flex items-center gap-2 font-sans leading-none">
                   <Package class="w-5 h-5 text-emerald-600 shadow-sm" />
                   ລາຍການວັດສະດຸທີ່ຈະເບີກ
                </h3>
                <p class="text-[10px] text-gray-400 font-bold uppercase tracking-[0.2em] mt-2 italic opacity-60">ກວດສອບລະດັບສະຕັອກໃນສາງປະຈຸບັນ</p>
              </div>
              <div class="flex items-center gap-3">
                  <span class="px-4 py-1.5 bg-white border border-gray-100 rounded-xl text-[11px] font-black text-emerald-600 shadow-sm tracking-[0.2em] uppercase">
                    {{ form.items.length }} ລາຍການ
                  </span>
              </div>
            </div>

            <div v-if="loading" class="flex-grow flex flex-col items-center justify-center py-40 gap-4 opacity-50">
               <Loader2 class="w-10 h-10 text-emerald-600 animate-spin" />
               <p class="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em]">ກຳລັງປະມວນຜົນສະຕັອກ...</p>
            </div>

            <div v-else-if="form.items.length === 0" class="flex-grow flex flex-col items-center justify-center text-gray-300 gap-6 py-40 opacity-30">
                <FileOutput class="w-24 h-24 stroke-[1.2]" />
                <p class="text-[11px] font-black uppercase tracking-[0.4em]">ເລືອກໃບສະເໜີເບີກ (MR) ເພື່ອເລີ່ມຕົ້ນ</p>
            </div>

            <!-- Table UI -->
            <div v-else class="flex-grow overflow-x-auto custom-scrollbar">
              <table class="w-full text-xs text-left">
                <thead>
                  <tr class="bg-gray-50/80 border-b border-gray-200">
                    <th class="px-6 py-4 text-[11px] font-black text-gray-600 uppercase tracking-widest">ວັດສະດຸ</th>
                    <th class="px-6 py-4 text-[11px] font-black text-gray-600 uppercase tracking-widest text-center shadow-inner">ສະເໜີ</th>
                    <th class="px-6 py-4 text-[11px] font-black text-gray-600 uppercase tracking-widest text-center">ເບີກແທ້</th>
                    <th class="px-6 py-4 text-[11px] font-black text-gray-600 uppercase tracking-widest text-center">ສະຕັອກໃນສາງ</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-100 italic font-sans font-bold">
                  <tr v-for="(item, idx) in form.items" :key="idx" class="group/row hover:bg-emerald-50/[0.01] transition-all not-italic">
                    <td class="px-6 py-5">
                      <div class="flex items-center gap-3">
                        <div class="w-9 h-9 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400 group-hover/row:bg-emerald-600 group-hover/row:text-white transition-all shadow-sm">
                           <Package class="w-4 h-4 font-black" />
                        </div>
                        <div class="flex flex-col">
                           <span class="font-black text-gray-800 text-xs tracking-tight group-hover/row:text-emerald-700 transition-colors leading-none mb-1">{{ item.material?.nameLa }}</span>
                           <span class="text-[11px] text-gray-400 font-bold uppercase tracking-widest italic opacity-60 flex items-center gap-1.5 leading-none mt-1">
                              <QrCode class="w-3 h-3" /> {{ item.material?.barcode || 'N/A' }}
                           </span>
                        </div>
                      </div>
                    </td>
                    <td class="px-6 py-5 text-center">
                       <div class="inline-flex items-center justify-center min-w-[3rem] h-8 bg-gray-50 rounded-xl border border-gray-100 text-[11px] font-black text-gray-400 font-mono italic">
                          {{ item.requestedQty }}
                       </div>
                    </td>
                    <td class="px-6 py-5">
                      <div class="flex justify-center">
                        <input 
                          v-model.number="item.issuedQuantity"
                          type="number"
                          :readonly="readonly"
                          class="w-24 px-4 py-2.5 bg-emerald-50/50 border border-emerald-100 rounded-2xl text-center text-xs font-black text-emerald-700 focus:bg-white focus:border-emerald-400 transition-all outline-none font-mono shadow-sm"
                        >
                      </div>
                    </td>
                    <td class="px-6 py-5 text-center">
                      <div 
                        :class="[
                          'px-4 py-2 rounded-xl font-black text-[11px] shadow-sm flex items-center justify-center gap-2 transition-all duration-300',
                          item.availableStock >= (item.issuedQuantity || 0) 
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-100 group-hover/row:bg-emerald-100' 
                            : 'bg-rose-50 text-rose-600 border border-rose-100 animate-shake shadow-rose-100'
                        ]"
                      >
                        <div class="w-1.5 h-1.5 rounded-full" :class="item.availableStock >= (item.issuedQuantity || 0) ? 'bg-emerald-500' : 'bg-rose-500'"></div>
                        {{ Number(item.availableStock).toLocaleString() }}
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Bottom Warning -->
            <div v-if="form.items.length > 0" class="p-4 bg-gray-50/50 border-t border-gray-100 flex items-center justify-end font-sans">
               <div class="flex items-center gap-2">
                  <span class="text-[11px] font-black text-gray-400 uppercase tracking-widest italic opacity-50 italic">ການຄິດໄລ່ສະຕັອກໂດຍອີງຕາມວິທີ FIFO</span>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Footer -->
    <template #footer>
      <div class="px-6 py-3 bg-gray-50/50 flex w-full justify-between items-center border-t border-gray-100 font-sans">
        <div class="flex items-center gap-3">
           <div v-if="form.items.length > 0" class="flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-gray-200 shadow-sm italic transition-all hover:bg-emerald-50">
              <History class="w-4 h-4 text-emerald-600" />
              <span class="text-[11px] font-black text-gray-900 uppercase tracking-widest">ລະບົບເຊື່ອມຕໍ່ບັນຊີຄັງສິນຄ້າ Active</span>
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
            {{ saving ? 'ກຳລັງບັນທຶກ...' : (id ? 'ຢືນຢັນການແກ້ໄຂ' : 'ຢືນຢັນການເບີກຈ່າຍ') }}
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

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-2px); }
  75% { transform: translateX(2px); }
}
.animate-shake {
  animation: shake 0.2s ease-in-out infinite;
}

@keyframes pulse-slow {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.85; }
}
.animate-pulse-slow {
  animation: pulse-slow 3s ease-in-out infinite;
}
</style>
