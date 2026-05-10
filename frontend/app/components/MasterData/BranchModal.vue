<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { useApiStore } from '../../stores/api'
import { useToastStore } from '../../stores/toast'
import { X, Save, Building, Info, Loader2, Phone, MapPin, Hash } from 'lucide-vue-next'
import BaseModal from '../ui/BaseModal.vue'

const props = defineProps<{
  show: boolean
  id?: number | null
}>()

const emit = defineEmits(['close', 'saved'])
const api = useApiStore()
const toast = useToastStore()

interface BranchForm {
  id: number | null
  name: string
  code: string
  address: string
  phone: string
  isActive: boolean
}

const form = ref<BranchForm>({
  id: null,
  name: '',
  code: '',
  address: '',
  phone: '',
  isActive: true
})

const loading = ref(false)
const saving = ref(false)
const errors = ref<Record<string, string>>({})

const fetchBranch = async (id: number) => {
  loading.value = true
  try {
    const res = await api.getById<any>('/branches', id)
    const data = res.data || res
    form.value = {
      id: data.id,
      name: data.name,
      code: data.code || '',
      address: data.address || '',
      phone: data.phone || '',
      isActive: data.isActive ?? true
    }
  } catch (err) {
    console.error('Fetch branch error:', err)
  } finally {
    loading.value = false
  }
}

watch(() => props.show, (newVal) => {
  if (newVal) {
    if (props.id) {
      fetchBranch(props.id)
    } else {
      form.value = {
        id: null,
        name: '',
        code: '',
        address: '',
        phone: '',
        isActive: true
      }
    }
  }
})

const validateForm = () => {
  errors.value = {}
  let valid = true

  if (!form.value.name.trim()) {
    errors.value.name = 'ກະລຸນາປ້ອນຊື່ສາຂາ/ຈຸດບໍລິການ'
    valid = false
  }

  if (form.value.code && !/^[A-Z0-9-]+$/.test(form.value.code)) {
    errors.value.code = 'ລະຫັດສາຂາຄວນເປັນຕົວພິມໃຫຍ່, ຕົວເລກ ຫຼື ເຄື່ອງໝາຍ -'
    valid = false
  }

  return valid
}

const isValid = computed(() => {
  return form.value.name.trim() !== ''
})

const submitForm = async () => {
  if (!validateForm()) return
  
  saving.value = true
  try {
    if (form.value.id) {
      await api.update('/branches', form.value.id, form.value)
      toast.success('ແກ້ໄຂຂໍ້ມູນສາຂາສຳເລັດ')
    } else {
      await api.create('/branches', form.value)
      toast.success('ເພີ່ມສາຂາໃໝ່ສຳເລັດ')
    }
    emit('saved')
    emit('close')
  } catch (err: any) {
    if (err.response?.status === 422) {
      const serverErrors = err.response.data.errors
      if (serverErrors) {
        errors.value = serverErrors
      }
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BaseModal :show="show" :title="id ? 'ແກ້ໄຂຂໍ້ມູນສາຂາ' : 'ເພີ່ມສາຂາ/ຈຸດບໍລິການໃໝ່'" size="lg" @close="emit('close')">
    <div class="p-6 space-y-8 font-lao">
      <!-- Loading State -->
      <div v-if="loading" class="flex flex-col items-center justify-center py-20 gap-4">
        <Loader2 class="w-10 h-10 text-primary animate-spin" />
        <p class="text-xs font-black text-gray-400 uppercase tracking-widest animate-pulse">ກຳລັງໂຫລດຂໍ້ມູນ...</p>
      </div>

      <template v-else>
        <!-- Header Info Card -->
        <div class="bg-primary/5 border border-primary/20 rounded-2xl p-5 flex items-start gap-4 transition-all hover:bg-primary/[0.08]">
          <div class="w-12 h-12 bg-white rounded-xl shadow-sm border border-primary/10 flex items-center justify-center shrink-0">
            <Building class="w-6 h-6 text-primary" />
          </div>
          <div class="space-y-1">
            <h3 class="text-sm font-black text-primary uppercase tracking-tight">ຂໍ້ມູນສາຂາ/ຈຸດບໍລິການ (Branch Details)</h3>
            <p class="text-[10px] text-primary/60 font-bold leading-relaxed italic opacity-80">ກະລຸນາປ້ອນຂໍ້ມູນສາຂາ ຫຼື ຈຸດບໍລິການປາຍທາງ ເພື່ອໃຊ້ໃນການເບີກຈ່າຍ ແລະ ຈັດສົ່ງວັດສະດຸ.</p>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          <!-- Branch Name -->
          <div class="space-y-2.5">
            <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 italic opacity-80">ຊື່ສາຂາ/ຈຸດບໍລິການ <span class="text-red-500">*</span></label>
            <div class="relative group">
              <Building class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-primary transition-colors" />
              <input 
                v-model="form.name"
                type="text" 
                placeholder="ລະບຸຊື່ສາຂາ..."
                class="w-full pl-11 pr-4 py-3 bg-gray-50 border rounded-xl text-xs font-black text-gray-800 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                :class="errors.name ? 'border-red-500 bg-red-50/10' : 'border-gray-200'"
              >
            </div>
            <p v-if="errors.name" class="text-[10px] text-red-500 font-bold mt-1 ml-1 animate-fade italic">{{ errors.name }}</p>
          </div>

          <!-- Branch Code -->
          <div class="space-y-2.5">
            <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 italic opacity-80">ລະຫັດສາຂາ (Code)</label>
            <div class="relative group">
              <Hash class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-primary transition-colors" />
              <input 
                v-model="form.code"
                type="text" 
                placeholder="BR-XXXX"
                class="w-full pl-11 pr-4 py-3 bg-gray-50 border rounded-xl text-xs font-black text-gray-800 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none uppercase"
                :class="errors.code ? 'border-red-500 bg-red-50/10' : 'border-gray-200'"
              >
            </div>
            <p v-if="errors.code" class="text-[10px] text-red-500 font-bold mt-1 ml-1 animate-fade italic">{{ errors.code }}</p>
          </div>

          <!-- Phone Number -->
          <div class="space-y-2.5">
            <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 italic opacity-80">ເບີໂທຕິດຕໍ່</label>
            <div class="relative group">
              <Phone class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-primary transition-colors" />
              <input 
                v-model="form.phone"
                type="text" 
                placeholder="020 XXXX XXXX"
                class="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-black text-gray-800 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none"
              >
            </div>
          </div>

          <!-- Status Toggle -->
          <div class="space-y-2.5">
            <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 italic opacity-80">ສະຖານະການໃຊ້ງານ</label>
            <div class="flex items-center gap-3 p-1.5 bg-gray-50 rounded-xl border border-gray-100 h-[50px] px-4">
               <span class="text-[11px] font-black uppercase tracking-widest" :class="form.isActive ? 'text-emerald-500' : 'text-gray-400'">{{ form.isActive ? 'ເປີດໃຊ້ງານ (Active)' : 'ປິດໃຊ້ງານ (Inactive)' }}</span>
               <button 
                 @click="form.isActive = !form.isActive"
                 class="ml-auto w-10 h-5 rounded-full relative transition-all duration-300 shadow-inner"
                 :class="form.isActive ? 'bg-emerald-500' : 'bg-gray-300'"
               >
                 <div 
                   class="absolute top-1 w-3 h-3 bg-white rounded-full transition-all duration-300 shadow-sm"
                   :class="form.isActive ? 'left-6' : 'left-1'"
                 ></div>
               </button>
            </div>
          </div>

          <!-- Address -->
          <div class="md:col-span-2 space-y-2.5">
            <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 italic opacity-80">ທີ່ຢູ່/ທີ່ຕັ້ງ</label>
            <div class="relative group">
              <MapPin class="absolute left-4 top-4 w-4 h-4 text-gray-400 group-focus-within:text-primary transition-colors" />
              <textarea 
                v-model="form.address"
                rows="3"
                placeholder="ລະບຸທີ່ຢູ່ລະອຽດ..."
                class="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-800 focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none resize-none"
              ></textarea>
            </div>
          </div>
        </div>

        <!-- Warning Card -->
        <div class="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-4">
           <Info class="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
           <p class="text-[10px] text-amber-700 font-bold leading-relaxed italic opacity-80 uppercase tracking-tight">
             ໝາຍເຫດ: ຂໍ້ມູນສາຂາຈະຖືກນຳໄປໃຊ້ໃນການອອກໃບສະເໜີເບີກ ແລະ ໃບຈັດສົ່ງ. ກະລຸນາກວດສອບຊື່ ແລະ ລະຫັດໃຫ້ຖືກຕ້ອງເພື່ອຄວາມສະດວກໃນການເຮັດວຽກຂອງແຕ່ລະພາກສ່ວນ.
           </p>
        </div>
      </template>
    </div>

    <template #footer>
      <div class="flex items-center gap-4 px-6 py-4 bg-gray-50/50 w-full justify-end border-t border-gray-100">
        <button 
          @click="emit('close')" 
          class="px-6 py-2.5 text-[11px] font-black text-gray-500 hover:text-gray-900 transition-all uppercase tracking-widest"
        >ຍົກເລີກ</button>
        <button 
          @click="submitForm"
          :disabled="saving || !isValid"
          class="px-8 py-3 bg-gray-900 text-white text-[11px] font-black rounded-xl shadow-lg hover:bg-gray-800 transition-all flex items-center gap-3 uppercase tracking-[0.2em] transform active:scale-95 disabled:opacity-50"
        >
          <Loader2 v-if="saving" class="w-4 h-4 animate-spin" />
          <Save v-else class="w-4 h-4" />
          {{ saving ? 'ກຳລັງບັນທຶກ...' : (id ? 'ບັນທຶກການແກ້ໄຂ' : 'ຢືນຢັນການເພີ່ມ') }}
        </button>
      </div>
    </template>
  </BaseModal>
</template>
