<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { Save, Loader2, AlertTriangle, Box, Building, Hash, ChevronDown } from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { useToastStore } from '~/stores/toast'
import BaseModal from '../ui/BaseModal.vue'

const props = defineProps<{
  show: boolean
  id?: number | null
}>()

const emit = defineEmits(['close', 'saved'])

const api = useApiStore()
const toast = useToastStore()

// ========== State ==========
const saving = ref(false)
const warehouses = ref<any[]>([])
const formErrors = ref<Record<string, string>>({})

const form = ref({
  id: null as number | null,
  warehouse_id: null as number | null,
  name: '',
  code: ''
})

// ========== Logic ==========
const fetchWarehouses = async () => {
  try {
    const res = await api.get('/warehouses', { per_page: 100 })
    warehouses.value = res.data || []
  } catch (err) {
    console.error('Fetch warehouses error:', err)
  }
}

const fetchData = async () => {
  if (!props.id) {
    form.value = { id: null, warehouse_id: null, name: '', code: '' }
    return
  }

  try {
    const res = await api.get(`/locations/${props.id}`)
    const data = res.data || res
    form.value = {
      id: data.id,
      warehouse_id: data.warehouseId || data.warehouse_id || null,
      name: data.name || '',
      code: data.code || ''
    }
  } catch (err) {
    console.error('Fetch location error:', err)
  }
}

const save = async () => {
  formErrors.value = {}
  saving.value = true
  try {
    if (props.id) {
      await api.update('/locations', props.id, form.value)
      toast.success('ແກ້ໄຂສະຖານທີ່ສຳເລັດ')
    } else {
      await api.create('/locations', form.value)
      toast.success('ເພີ່ມສະຖານທີ່ສຳເລັດ')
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

watch(() => props.show, (newVal) => {
  if (newVal) {
    fetchWarehouses()
    fetchData()
  }
})

onMounted(() => {
  if (props.show) fetchWarehouses()
})
</script>

<template>
  <BaseModal :show="props.show" :title="props.id ? 'ແກ້ໄຂຂໍ້ມູນສະຖານທີ່ເກັບ' : 'ເພີ່ມສະຖານທີ່ເກັບໃໝ່'" size="full" @close="emit('close')">
    <div class="py-2 font-sans px-1 custom-scrollbar">
      <div v-if="formErrors.general" class="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-600 text-xs font-bold flex items-center gap-3 animate-shake">
        <AlertTriangle class="w-5 h-5 flex-shrink-0" />
        {{ formErrors.general }}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <!-- LEFT COLUMN: Category & Meta -->
        <div class="lg:col-span-4 space-y-4">
          <div class="bg-white rounded-xl border border-gray-300 p-5 shadow-sm space-y-5 transition-all hover:shadow-md">
            <div class="flex items-center gap-2 mb-6 text-primary">
              <Building class="w-5 h-5 shadow-sm" />
              <h3 class="text-xs font-black uppercase tracking-widest leading-none">ຂໍ້ມູນສາງສິນຄ້າ (Warehouse Selection)</h3>
            </div>

            <!-- Selection Card -->
            <div class="p-5 bg-gray-50 rounded-xl border border-gray-300 flex flex-col items-center justify-center text-center space-y-4 shadow-inner">
               <div class="w-14 h-14 bg-white rounded-xl shadow-sm flex items-center justify-center text-primary group-hover:scale-105 transition-transform duration-500">
                  <Building class="w-7 h-7" />
               </div>
               <div class="w-full">
                  <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-3 italic opacity-70 leading-none">ເລືອກສາງ (Warehouse) <span class="text-red-500">*</span></label>
                  <div class="relative group">
                    <select 
                      v-model="form.warehouse_id" 
                      class="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-xs font-black text-gray-700 focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all appearance-none cursor-pointer shadow-sm"
                      :class="formErrors.warehouse_id ? 'border-red-300 ring-4 ring-red-50 animate-shake' : ''"
                    >
                      <option :value="null" disabled>-- ກະລຸນາເລືອກສາງ --</option>
                      <option v-for="wh in warehouses" :key="wh.id" :value="wh.id">
                        {{ wh.name }} ({{ wh.code || 'NO-CODE' }})
                      </option>
                    </select>
                    <ChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none group-focus-within:text-primary" />
                  </div>
                  <p v-if="formErrors.warehouse_id" class="text-[11px] text-red-500 font-bold mt-3 px-2 flex items-center gap-1 animate-pulse italic leading-none">
                    <AlertTriangle class="w-3 h-3" /> {{ formErrors.warehouse_id }}
                  </p>
               </div>
            </div>
          </div>

          <!-- Hint Card -->
          <div class="p-4 bg-orange-50/50 rounded-xl border border-orange-300/30 flex gap-3 italic transition-opacity hover:opacity-100 opacity-80">
             <AlertTriangle class="w-4 h-4 text-orange-400 flex-shrink-0" />
             <p class="text-[10px] text-orange-600 font-medium leading-relaxed">
               ລະຫັດຈຸດເກັບ (Code) ຄວນຕັ້ງໃຫ້ຊັດເຈນ ເພື່ອງ່າຍຕໍ່ການຊອກຫາ ເຊັ່ນ: SH-01-A (Shelf 01, Level A).
             </p>
          </div>
        </div>

        <!-- RIGHT COLUMN: Details -->
        <div class="lg:col-span-8 space-y-4">
          <div class="bg-white rounded-xl border border-gray-300 p-6 shadow-sm transition-all hover:shadow-md">
            <div class="flex items-center gap-2 mb-8 text-primary">
              <Box class="w-5 h-5 shadow-sm" />
              <h3 class="text-xs font-black uppercase tracking-[0.2em] leading-none">ລາຍລະອຽດສະຖານທີ່ (Location Details)</h3>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div class="md:col-span-2">
                <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-3 px-1 font-sans italic opacity-70 leading-none">ຊື່ສະຖານທີ່ເກັບເຄື່ອງ (Location Name) <span class="text-red-500">*</span></label>
                <div class="relative group">
                  <input v-model="form.name" type="text" placeholder="ເຊັ່ນ: Shelf A, Row 05..." class="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-xs font-bold focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none shadow-sm" :class="formErrors.name ? 'border-red-300 ring-4 ring-red-50 animate-shake' : ''" />
                  <Box class="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400 group-focus-within:text-primary transition-colors" />
                </div>
                <p v-if="formErrors.name" class="text-[11px] text-red-500 font-bold mt-3 px-2 flex items-center gap-1 animate-pulse italic leading-none">
                  <AlertTriangle class="w-3 h-3" /> {{ formErrors.name }}
                </p>
              </div>

              <div class="md:col-span-1">
                <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-3 px-1 font-sans italic opacity-70 leading-none">ລະຫັດຈຸດເກັບ (Short Code)</label>
                <div class="relative group">
                  <input v-model="form.code" type="text" placeholder="SH-01-A..." class="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none uppercase tracking-widest font-mono shadow-sm" />
                  <Hash class="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400 group-focus-within:text-primary transition-colors" />
                </div>
              </div>

              <div class="md:col-span-1 border-l border-gray-100 pl-8 hidden md:flex flex-col justify-center text-center space-y-2">
                 <p class="text-[11px] text-gray-400 font-black uppercase tracking-[0.2em] leading-none opacity-50">Preview Label</p>
                 <div class="h-12 flex items-center justify-center px-6 bg-primary/5 border border-primary/10 rounded-xl text-primary font-black text-[11px] tracking-widest uppercase shadow-sm">
                    {{ form.code || 'CODE' }} - {{ form.name || 'NAME' }}
                 </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <template #footer>
      <div class="px-6 py-3 bg-gray-50/50 flex w-full justify-end items-center border-t border-gray-100 font-sans gap-4">
        <button @click="emit('close')" class="px-6 py-2.5 text-[11px] font-black text-gray-500 hover:text-gray-900 transition-all uppercase tracking-[0.2em] leading-none">ຍົກເລີກ (Cancel)</button>
        <button 
          @click="save" 
          :disabled="saving" 
          class="px-8 py-2.5 bg-gray-900 text-white text-[11px] font-black rounded-lg shadow-lg hover:bg-gray-800 transition-all flex items-center gap-3 uppercase tracking-[0.2em] transform active:scale-95 disabled:opacity-50 font-lao"
        >
          <Loader2 v-if="saving" class="w-4 h-4 animate-spin text-white" />
          <Save v-else class="w-4 h-4" />
          {{ saving ? 'SAVING...' : (props.id ? 'ຢືນຢັນການແກ້ໄຂ (Update)' : 'ເພີ່ມສະຖານທີ່ (Create)') }}
        </button>
      </div>
    </template>
  </BaseModal>
</template>

<style scoped>
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  75% { transform: translateX(4px); }
}
.animate-shake {
  animation: shake 0.4s ease-in-out;
}
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 10px;
}
</style>
