<script setup lang="ts">
import { ref, watch } from 'vue'
import { Save, Loader2, Landmark, ChevronDown } from 'lucide-vue-next'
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

interface Account {
  id: number
  code: string
  nameLa: string
  nameEn: string
  type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense'
  parentId?: number | null
}

const saving = ref(false)
const form = ref<Partial<Account>>({
  code: '',
  nameLa: '',
  nameEn: '',
  type: 'asset',
  parentId: null
})

const accountTypes = [
  { id: 'asset', label: 'ຊັບສິນ (Asset)' },
  { id: 'liability', label: 'ໜີ້ສິນ (Liability)' },
  { id: 'equity', label: 'ທຶນ (Equity)' },
  { id: 'revenue', label: 'ລາຍຮັບ (Revenue)' },
  { id: 'expense', label: 'ຄ່າໃຊ້ຈ່າຍ (Expense)' }
]

const fetchData = async () => {
  if (!props.id) {
    form.value = { code: '', nameLa: '', nameEn: '', type: 'asset', parentId: null }
    return
  }

  try {
    const res = await api.get(`/accounts/${props.id}`)
    const data = res.data || res
    form.value = { ...data }
  } catch (err) {
    console.error('Fetch account error:', err)
  }
}

const save = async () => {
  if (!form.value.code || !form.value.nameLa) {
    toast.warning('ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບຖ້ວນ')
    return
  }

  saving.value = true
  try {
    if (props.id) {
      await api.update('/accounts', props.id, form.value)
      toast.success('ອັບເດດບັນຊີສຳເລັດ')
    } else {
      await api.create('/accounts', form.value)
      toast.success('ເພີ່ມບັນຊີສຳເລັດ')
    }
    emit('saved')
    emit('close')
  } catch (err: any) {
    toast.error(err.response?.data?.message || 'ເກີດຂໍ້ຜິດພາດ')
  } finally {
    saving.value = false
  }
}

watch(() => props.show, (newVal) => {
  if (newVal) fetchData()
})
</script>

<template>
  <BaseModal :show="props.show" :title="props.id ? 'ແກ້ໄຂຜັງບັນຊີ' : 'ເພີ່ມຜັງບັນຊີໃໝ່'" size="lg" @close="emit('close')">
    <div class="space-y-4 font-sans py-2">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Account Code -->
        <div class="space-y-2">
          <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest font-lao block leading-none ml-1 opacity-70">ລະຫັດບັນຊີ (Account Code) <span class="text-red-500">*</span></label>
          <div class="relative group">
            <input v-model="form.code" type="text" placeholder="e.g. 1311" class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none shadow-sm font-mono tracking-widest text-primary" required />
            <Landmark class="absolute right-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-300 opacity-30" />
          </div>
        </div>

        <!-- Account Type -->
        <div class="space-y-2">
          <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest font-lao block leading-none ml-1 opacity-70">ປະເພດບັນຊີ (Account Type)</label>
          <div class="relative group">
            <select v-model="form.type" class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer shadow-sm">
              <option v-for="t in accountTypes" :key="t.id" :value="t.id">{{ t.label }}</option>
            </select>
            <ChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
        </div>

        <!-- Name Lao -->
        <div class="space-y-2 md:col-span-2">
          <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest font-lao block leading-none ml-1 opacity-70">ຊື່ບັນຊີ (ລາວ) <span class="text-red-500">*</span></label>
          <div class="relative group">
            <input v-model="form.nameLa" type="text" placeholder="e.g. ສາງວັດສະດຸທົ່ວໄປ" class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none shadow-sm font-lao" required />
          </div>
        </div>

        <!-- Name English -->
        <div class="space-y-2 md:col-span-2">
          <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest font-lao block leading-none ml-1 opacity-70">ຊື່ບັນຊີ (English Name)</label>
          <div class="relative group">
            <input v-model="form.nameEn" type="text" placeholder="e.g. General Inventory" class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none shadow-sm uppercase tracking-tighter opacity-80" />
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="px-6 py-3 bg-gray-50/50 flex w-full justify-end items-center gap-4 border-t border-gray-100">
        <button @click="emit('close')" class="px-6 py-2.5 text-[11px] font-black text-gray-500 hover:text-gray-900 transition-all uppercase tracking-[0.2em] leading-none focus:outline-none">ຍົກເລີກ (Cancel)</button>
        <button 
          @click="save" 
          :disabled="saving" 
          class="px-8 py-2.5 bg-gray-900 text-white text-[11px] font-black rounded-lg shadow-lg hover:bg-gray-800 transition-all flex items-center justify-center gap-3 uppercase tracking-[0.2em] transform active:scale-95 disabled:opacity-50 font-lao"
        >
           <Save v-if="!saving" class="w-4 h-4" />
           <Loader2 v-else class="w-4 h-4 animate-spin text-white" />
           {{ saving ? 'SAVING...' : 'ບັນທຶກຂໍ້ມູນ (Save)' }}
        </button>
      </div>
    </template>
  </BaseModal>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 10px;
}
</style>
