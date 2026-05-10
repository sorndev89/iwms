<script setup lang="ts">
import { ref, watch } from 'vue'
import { Save, Loader2, AlertTriangle, Warehouse, Hash, MapPin } from 'lucide-vue-next'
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
const formErrors = ref<Record<string, string>>({})

const form = ref({
  id: null as number | null,
  code: '',
  name: '',
  location: '',
  isActive: true
})

// ========== Logic ==========
const fetchData = async () => {
  if (!props.id) {
    form.value = { id: null, code: '', name: '', location: '', isActive: true }
    return
  }

  try {
    const res = await api.get(`/warehouses/${props.id}`)
    const data = res.data || res
    form.value = {
      id: data.id,
      code: data.code || '',
      name: data.name || '',
      location: data.location || '',
      isActive: data.isActive !== undefined ? !!data.isActive : true
    }
  } catch (err) {
    console.error('Fetch warehouse error:', err)
  }
}

const save = async () => {
  formErrors.value = {}
  saving.value = true
  try {
    if (props.id) {
      await api.update('/warehouses', props.id, form.value)
      toast.success('ແກ້ໄຂສາງສຳເລັດ')
    } else {
      await api.create('/warehouses', form.value)
      toast.success('ເພີ່ມສາງສຳເລັດ')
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
  if (newVal) fetchData()
})
</script>

<template>
  <BaseModal :show="props.show" :title="props.id ? 'ແກ້ໄຂຂໍ້ມູນສາງ' : 'ເພີ່ມສາງໃໝ່'" size="full" @close="emit('close')">
    <div class="py-2 font-sans px-1 custom-scrollbar">
      <div v-if="formErrors.general" class="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-600 text-xs font-bold flex items-center gap-3 animate-shake">
        <AlertTriangle class="w-5 h-5 flex-shrink-0" />
        {{ formErrors.general }}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <!-- LEFT COLUMN: Meta & Status -->
        <div class="lg:col-span-4 space-y-4">
          <div class="bg-white rounded-xl border border-gray-300 p-5 shadow-sm space-y-5 transition-all hover:shadow-md">
            <div class="flex items-center gap-2 mb-6 text-primary">
              <Hash class="w-5 h-5 shadow-sm" />
              <h3 class="text-xs font-black uppercase tracking-widest leading-none">ສະຖານະ ແລະ ລະຫັດສາງ</h3>
            </div>

            <!-- Code Preview Card -->
            <div class="p-5 bg-gray-50 rounded-xl border border-gray-300 flex flex-col items-center justify-center text-center space-y-3 shadow-inner">
               <div class="w-14 h-14 bg-white rounded-xl shadow-sm flex items-center justify-center text-primary group-hover:scale-105 transition-transform duration-500">
                  <Hash class="w-7 h-7" />
               </div>
               <div>
                  <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none opacity-60">Warehouse Code</p>
                  <p class="text-base font-black text-primary mt-2 tracking-widest uppercase font-mono">{{ form.code || 'WH-XXX' }}</p>
               </div>
            </div>

            <!-- Status Toggle -->
            <div class="p-4 bg-white rounded-xl border border-gray-300 shadow-sm transition-all hover:border-primary/20">
              <label class="flex items-center gap-3 cursor-pointer group">
                <div class="relative inline-flex items-center cursor-pointer">
                  <input v-model="form.isActive" type="checkbox" class="sr-only peer" />
                  <div class="w-10 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary shadow-inner"></div>
                </div>
                <div class="flex flex-col">
                  <span class="text-[11px] font-black text-gray-700 uppercase tracking-tight leading-none">ເປີດໃຊ້ງານ (Active)</span>
                  <span class="text-[11px] text-gray-400 font-medium italic leading-none mt-2 opacity-70">ພ້ອມສຳລັບການຈັດເກັບ ແລະ ຈ່າຍວັດສະດຸ</span>
                </div>
              </label>
            </div>
          </div>

          <!-- Helpful Tip -->
          <div class="p-4 bg-blue-50/50 rounded-xl border border-blue-100/50 flex gap-3 italic transition-opacity hover:opacity-100 opacity-80">
             <AlertTriangle class="w-4 h-4 text-blue-400 flex-shrink-0" />
             <p class="text-[10px] text-blue-500 font-medium leading-relaxed">
               ລະຫັດສາງຄວນຈະເປັນເອກະລັກ ແລະ ບໍ່ຊ້ຳກັນໃນລະບົບ ເພື່ອປ້ອງກັນຄວາມສັບສົນໃນການຈັດການສະຕັອກ.
             </p>
          </div>
        </div>

        <!-- RIGHT COLUMN: Details -->
        <div class="lg:col-span-8 space-y-4">
          <div class="bg-white rounded-xl border border-gray-300 p-6 shadow-sm transition-all hover:shadow-md">
            <div class="flex items-center gap-2 mb-8 text-primary">
              <Warehouse class="w-5 h-5 shadow-sm" />
              <h3 class="text-xs font-black uppercase tracking-[0.2em] leading-none">ຂໍ້ມູນລາຍລະອຽດສາງ (Warehouse Details)</h3>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-1 gap-8">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-3 px-1 font-sans italic opacity-70 leading-none">ລະຫັດສາງ (Warehouse Code) <span class="text-red-500">*</span></label>
                  <div class="relative group">
                    <input v-model="form.code" type="text" placeholder="WH001..." class="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none uppercase tracking-widest font-mono shadow-sm" :class="formErrors.code ? 'border-red-300 ring-4 ring-red-50 animate-shake' : ''" />
                    <Hash class="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400 group-focus-within:text-primary transition-colors" />
                  </div>
                  <p v-if="formErrors.code" class="text-[11px] text-red-500 font-bold mt-3 px-2 flex items-center gap-1 animate-pulse italic leading-none">
                    <AlertTriangle class="w-3 h-3" /> {{ formErrors.code }}
                  </p>
                </div>

                <div class="border-l border-gray-100 pl-8 hidden md:flex items-center">
                   <div class="flex flex-col">
                      <p class="text-[11px] text-gray-400 font-black uppercase tracking-widest leading-none opacity-50">ສ້າງຫົວຂໍ້</p>
                      <p class="text-sm font-black text-gray-800 mt-2 uppercase tracking-tight">{{ form.name || 'ຍັງບໍ່ໄດ້ລະບຸຊື່ສາງ' }}</p>
                   </div>
                </div>
              </div>

              <div>
                <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-3 px-1 font-sans italic opacity-70 leading-none">ຊື່ສາງ (Warehouse Name) <span class="text-red-500">*</span></label>
                <div class="relative group">
                  <input v-model="form.name" type="text" placeholder="ຊື່ສາງ..." class="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-xs font-bold focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none shadow-sm" :class="formErrors.name ? 'border-red-300 ring-4 ring-red-50 animate-shake' : ''" />
                  <Warehouse class="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400 group-focus-within:text-primary transition-colors" />
                </div>
                <p v-if="formErrors.name" class="text-[11px] text-red-500 font-bold mt-3 px-2 flex items-center gap-1 animate-pulse italic leading-none">
                  <AlertTriangle class="w-3 h-3" /> {{ formErrors.name }}
                </p>
              </div>

              <div>
                <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-3 px-1 font-sans italic opacity-70 leading-none">ທີ່ຕັ້ງ ແລະ ຂໍ້ມູນເພີ່ມເຕີມ (Location)</label>
                <div class="relative group">
                  <textarea v-model="form.location" rows="4" placeholder="ບ້ານ, ເມືອງ, ແຂວງ ຫຼື ຄຳອະທິບາຍ..." class="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none resize-none shadow-sm"></textarea>
                  <MapPin class="absolute left-4 top-5 w-4.5 h-4.5 text-gray-400 group-focus-within:text-primary transition-colors" />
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
          {{ saving ? 'SAVING...' : (props.id ? 'ຢືນຢັນການແກ້ໄຂ (Update)' : 'ເພີ່ມສາງ (Create)') }}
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
