<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { 
  X, 
  Save, 
  MapPin, 
  Calendar,
  Info,
  Scan,
  Warehouse,
  FileText,
  Loader2,
  ChevronDown,
  Layers3
} from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { useToastStore } from '~/stores/toast'
import BaseModal from '../ui/BaseModal.vue'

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

interface CycleCountForm {
  warehouseId: number | null
  countDate: string
  scope: 'full' | 'by_location' | 'by_material'
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled'
  notes: string
}

const getInitialForm = (): CycleCountForm => ({
  warehouseId: null,
  countDate: new Date().toISOString().split('T')[0] ?? '',
  scope: 'full',
  status: 'pending',
  notes: ''
})

const form = ref<CycleCountForm>(getInitialForm())

const fetchData = async () => {
  loading.value = true
  try {
    const res = await api.get('/warehouses', { limit: 100 })
    warehouses.value = res.data || res
    
    if (props.id) {
      const ccRes = await api.get(`/inventory/cycle-counts/${props.id}`)
      const cc = ccRes.data || ccRes
      form.value = {
        warehouseId: cc.warehouseId,
        countDate: cc.countDate ? (new Date(cc.countDate).toISOString().split('T')[0] ?? '') : '',
        scope: cc.scope || 'full',
        status: cc.status || 'pending',
        notes: cc.notes || ''
      }
    } else {
      form.value = getInitialForm()
    }
  } catch (err) {
    console.error('Fetch warehouses error:', err)
  } finally {
    loading.value = false
  }
}

const submitForm = async () => {
  if (!form.value.warehouseId) {
    toast.warning('ກະລຸນາເລືອກສາງທີ່ຕ້ອງການກວດນັບ')
    return
  }

  saving.value = true
  try {
    if (props.id) {
      await api.update('/inventory/cycle-counts', props.id, form.value)
      toast.success('ອັບເດດແຜນການກວດນັບສຳເລັດ')
    } else {
      await api.create('/inventory/cycle-counts', form.value)
      toast.success('ສ້າງແຜນການກວດນັບໃໝ່ສຳເລັດ')
    }
    emit('saved')
    emit('close')
  } catch (err: any) {
    toast.error(err.response?.data?.message || 'ບໍ່ສາມາດບັນທຶກຂໍ້ມູນໄດ້')
  } finally {
    saving.value = false
  }
}

watch(() => props.show, (newVal) => {
  if (newVal) fetchData()
})
</script>

<template>
  <BaseModal :show="props.show" :title="id ? 'ແກ້ໄຂແຜນກວດນັບ' : 'ສ້າງແຜນກວດນັບໃໝ່'" size="md" @close="emit('close')">
    <div class="space-y-6 font-lao">
      <div v-if="loading" class="flex flex-col items-center justify-center py-12 gap-4">
        <Loader2 class="w-10 h-10 text-indigo-600 animate-spin" />
        <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest">ກຳລັງໂຫລດຂໍ້ມູນສາງ...</p>
      </div>

      <div v-else class="space-y-6">
        <!-- Header Info Decor -->
        <div class="p-4 bg-indigo-50/40 border border-indigo-200 rounded-xl flex items-start gap-4 shadow-sm mx-1">
          <div class="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white shrink-0 shadow-lg shadow-indigo-200">
             <Scan class="w-4 h-4" />
          </div>
          <div>
            <p class="text-[11px] font-black text-indigo-800 uppercase tracking-widest leading-none mb-1">Inventory Cycle Count Plan</p>
            <p class="text-[10px] text-indigo-600 font-bold uppercase tracking-widest italic opacity-70 leading-tight">ສ້າງແຜນເພື່ອເລີ່ມຕົ້ນການກວດນັບວັດສະດຸໃນສາງຕົວຈິງ. ທ່ານສາມາດເລືອກຂອບເຂດການກວດໄດ້.</p>
          </div>
        </div>

        <!-- Form Fields -->
        <div class="space-y-4">
          <!-- Warehouse -->
          <div class="space-y-2">
            <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 leading-none block mb-2 italic">ສາງທີ່ຕ້ອງການກວດ (Target Warehouse)</label>
            <div class="relative group">
              <Warehouse class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 group-focus-within:text-indigo-600 transition-colors pointer-events-none" />
              <select v-model="form.warehouseId" :disabled="!!id" class="w-full pl-11 pr-10 py-2.5 bg-slate-50 border border-gray-300 rounded-lg text-sm font-bold appearance-none focus:ring-4 focus:ring-indigo-500/10 outline-none disabled:opacity-50">
                <option :value="null" disabled>ເລືອກສາງ...</option>
                <option v-for="w in warehouses" :key="w.id" :value="w.id">{{ w.name }}</option>
              </select>
              <ChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 pointer-events-none" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <!-- Date -->
            <div class="space-y-2">
              <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">ວັນທີກວດ (Date)</label>
              <div class="relative group">
                <Calendar class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 group-focus-within:text-indigo-600 transition-colors pointer-events-none" />
                <input v-model="form.countDate" type="date" class="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-gray-300 rounded-lg text-sm font-bold focus:ring-4 focus:ring-indigo-500/10 outline-none">
              </div>
            </div>

            <!-- Scope -->
            <div class="space-y-2">
              <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">ຂອບເຂດ (Scope)</label>
              <div class="relative group">
                <Layers3 class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 group-focus-within:text-indigo-600 transition-colors pointer-events-none" />
                <select v-model="form.scope" class="w-full pl-11 pr-10 py-2.5 bg-slate-50 border border-gray-300 rounded-lg text-sm font-bold appearance-none focus:ring-4 focus:ring-indigo-500/10 outline-none">
                  <option value="full">ທັງໝົດ (Full)</option>
                  <option value="by_location">ຕາມທີ່ຕັ້ງ</option>
                  <option value="by_material">ຕາມວັດສະດຸ</option>
                </select>
                <ChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 pointer-events-none" />
              </div>
            </div>
          </div>

          <!-- Status -->
          <div class="space-y-2">
            <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">ສະຖານະເລີ່ມຕົ້ນ (Task Status)</label>
            <div class="flex gap-2">
               <button 
                 v-for="st in (['pending', 'in_progress'] as const)" 
                 :key="st"
                 @click="form.status = st"
                 type="button"
                 :class="[
                   'flex-1 py-2.5 px-4 rounded-lg text-[11px] font-black uppercase tracking-widest border transition-all',
                   form.status === st ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-500/20' : 'bg-white text-slate-400 border-slate-300 hover:bg-slate-50'
                 ]"
               >
                 {{ st === 'pending' ? 'ລໍຖ້າກວດ' : 'ກຳລັງກວດ' }}
               </button>
            </div>
          </div>

          <!-- Notes -->
          <div class="space-y-2">
            <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">ໝາຍເຫດ/ຄຳອະທິບາຍ (Notes)</label>
            <div class="relative group">
              <FileText class="absolute left-4 top-4 w-4 h-4 text-slate-300 group-focus-within:text-indigo-600 transition-colors pointer-events-none" />
              <textarea v-model="form.notes" rows="3" placeholder="ລະບຸເຫດຜົນ ຫຼື ຂອບເຂດເພີ່ມເຕີມ..." class="w-full pl-11 pr-5 py-4 bg-slate-50 border border-gray-300 rounded-xl text-sm font-bold focus:ring-4 focus:ring-indigo-500/10 outline-none resize-none"></textarea>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="px-6 py-3 bg-gray-50/50 flex w-full justify-end items-center border-t border-gray-100 font-sans gap-4">
        <button @click="emit('close')" class="px-6 py-2.5 text-[11px] font-black text-gray-500 hover:text-gray-900 transition-all uppercase tracking-[0.2em] leading-none">ຍົກເລີກ (Cancel)</button>
        <button 
          @click="submitForm" 
          :disabled="saving" 
          class="px-8 py-2.5 bg-gray-900 text-white text-[11px] font-black rounded-lg shadow-lg hover:bg-gray-800 transition-all flex items-center gap-3 uppercase tracking-[0.2em] transform active:scale-95 disabled:opacity-50 font-lao"
        >
          <Loader2 v-if="saving" class="w-4 h-4 animate-spin text-white" />
          <Save v-else class="w-4 h-4" />
          {{ saving ? 'SAVING...' : (id ? 'ຢືນຢັນການແກ້ໄຂ (Update)' : 'ສ້າງແຜນກວດນັບ (Create)') }}
        </button>
      </div>
    </template>
  </BaseModal>
</template>
