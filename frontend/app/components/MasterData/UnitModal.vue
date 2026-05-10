<script setup lang="ts">
import { ref, watch } from 'vue'
import { Save, Loader2, AlertTriangle } from 'lucide-vue-next'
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
  name: '',
  abbreviation: ''
})

// ========== Logic ==========
const fetchData = async () => {
  if (!props.id) {
    form.value = { id: null, name: '', abbreviation: '' }
    return
  }

  try {
    const res = await api.get(`/units/${props.id}`)
    const data = res.data || res
    form.value = {
      id: data.id,
      name: data.name || '',
      abbreviation: data.abbreviation || ''
    }
  } catch (err) {
    console.error('Fetch unit error:', err)
  }
}

const save = async () => {
  formErrors.value = {}
  saving.value = true
  try {
    if (props.id) {
      await api.update('/units', props.id, form.value)
      toast.success('ແກ້ໄຂຫົວໜ່ວຍສຳເລັດ')
    } else {
      await api.create('/units', form.value)
      toast.success('ເພີ່ມຫົວໜ່ວຍສຳເລັດ')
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
  <BaseModal :show="props.show" :title="props.id ? 'ແກ້ໄຂຂໍ້ມູນຫົວໜ່ວຍ' : 'ເພີ່ມຫົວໜ່ວຍໃໝ່'" size="sm" @close="emit('close')">
    <div class="space-y-6 py-4 px-2 font-sans">
      <div v-if="formErrors.general" class="p-4 bg-red-50 border border-red-300 rounded-xl text-red-600 text-[11px] font-bold flex items-center gap-2 animate-shake">
        <AlertTriangle class="w-4 h-4 flex-shrink-0" />
        {{ formErrors.general }}
      </div>

      <div class="bg-white rounded-xl border border-gray-300 p-5 shadow-sm space-y-5">
        <div>
          <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1">ຊື່ຫົວໜ່ວຍ <span class="text-red-500">*</span></label>
          <input 
            v-model="form.name" 
            type="text" 
            placeholder="ເຊັ່ນ: ກ່ອງ, ທໍ່, ຊິ້ນ..." 
            class="w-full px-4 py-2.5 bg-gray-50 border rounded-lg text-xs font-bold focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none" 
            :class="formErrors.name ? 'border-red-300 ring-4 ring-red-50 animate-shake' : 'border-gray-200'"
          />
          <p v-if="formErrors.name" class="text-[11px] text-red-500 font-bold mt-2 px-1 flex items-center gap-1 italic animate-pulse">
             <AlertTriangle class="w-3 h-3" /> {{ formErrors.name }}
          </p>
        </div>
        <div>
          <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1">ຕົວຫຍໍ້</label>
          <input 
            v-model="form.abbreviation" 
            type="text" 
            placeholder="PCS, BOX, SET..." 
            class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-[11px] font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none uppercase tracking-widest" 
          />
        </div>
      </div>
    </div>
    <template #footer>
      <div class="px-6 py-3 bg-gray-50/50 flex w-full justify-end items-center border-t border-gray-100 font-sans gap-4">
        <button @click="emit('close')" class="px-6 py-2.5 text-[11px] font-black text-gray-500 hover:text-gray-900 transition-all uppercase tracking-[0.2em] leading-none">ຍົກເລີກ</button>
        <button 
          @click="save" 
          :disabled="saving" 
          class="px-8 py-2.5 bg-gray-900 text-white text-[11px] font-black rounded-lg shadow-lg hover:bg-gray-800 transition-all flex items-center gap-3 uppercase tracking-[0.2em] transform active:scale-95 disabled:opacity-50 font-lao"
        >
          <Loader2 v-if="saving" class="w-4 h-4 animate-spin text-white" />
          <Save v-else class="w-4 h-4" />
          {{ saving ? 'ກຳລັງບັນທຶກ...' : (props.id ? 'ຢືນຢັນການແກ້ໄຂ' : 'ເພີ່ມຫົວໜ່ວຍ') }}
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
</style>
