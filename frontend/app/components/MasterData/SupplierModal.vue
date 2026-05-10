<script setup lang="ts">
import { ref, watch } from 'vue'
import { 
  Truck, 
  Contact, 
  Phone, 
  Mail, 
  MapPin, 
  Save, 
  Loader2, 
  AlertTriangle,
  Hash
} from 'lucide-vue-next'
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

// ========== Types ==========
interface Supplier {
  id: number | null
  name: string
  contactPerson?: string
  phone?: string
  email?: string
  address?: string
  isInternal?: boolean
}

// ========== State ==========
const loading = ref(false)
const saving = ref(false)
const formErrors = ref<Record<string, string>>({})

const getInitialForm = (): Supplier => ({
  id: null,
  name: '',
  contactPerson: '',
  phone: '',
  email: '',
  address: '',
  isInternal: false
})

const form = ref<Supplier>(getInitialForm())

// ========== Logic ==========
const fetchData = async () => {
  if (!props.id) {
    form.value = getInitialForm()
    return
  }

  loading.value = true
  try {
    const res = await api.get(`/suppliers/${props.id}`)
    const s = res.data || res
    form.value = {
      id: s.id,
      name: s.name || '',
      contactPerson: s.contactPerson || '',
      phone: s.phone || '',
      email: s.email || '',
      address: s.address || '',
      isInternal: !!s.isInternal
    }
  } catch (err) {
    console.error('Fetch supplier error:', err)
  } finally {
    loading.value = false
  }
}

const saveSupplier = async () => {
  formErrors.value = {}
  saving.value = true
  try {
    if (props.id) {
      await api.update('/suppliers', props.id, form.value)
      toast.success('ແກ້ໄຂຜູ້ສະໜອງສຳເລັດ')
    } else {
      await api.create('/suppliers', form.value)
      toast.success('ເພີ່ມຜູ້ສະໜອງສຳເລັດ')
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
  <BaseModal :show="props.show" :title="props.id ? 'ແກ້ໄຂຂໍ້ມູນຜູ້ສະໜອງ' : 'ເພີ່ມຜູ້ສະໜອງໃໝ່'" size="xl" @close="emit('close')">
    <div class="py-2 font-lao px-1 custom-scrollbar animate-fade">
      <!-- General Error -->
      <div v-if="formErrors.general" class="mb-6 p-4 bg-rose-50 border border-rose-300 rounded-xl text-rose-600 text-xs font-black flex items-center gap-3 animate-shake shadow-sm shadow-rose-100 italic">
        <AlertTriangle class="w-5 h-5 flex-shrink-0" />
        {{ formErrors.general }}
      </div>

      <div class="grid grid-cols-1 md:grid-cols-12 gap-8">
        <!-- TOP: Basic Info & Type -->
        <div class="md:col-span-12 space-y-4">
          <div class="bg-white p-5 rounded-xl border border-gray-300 shadow-sm space-y-5 relative overflow-hidden group/info transition-all hover:shadow-md">
            <div class="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-2xl group-hover/info:scale-150 transition-transform duration-700"></div>
            
            <div class="flex items-center gap-2 mb-6 text-primary relative">
              <Truck class="w-5 h-5 shadow-sm" />
              <h3 class="text-xs font-black uppercase tracking-widest leading-none">ຂໍ້ມູນພື້ນຖານ</h3>
            </div>

            <!-- Name -->
            <div class="space-y-2 relative">
              <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                <Truck class="w-3.5 h-3.5" /> ຊື່ຜູ້ສະໜອງ / ບໍລິສັດ <span class="text-rose-500 italic">*</span>
              </label>
              <input 
                v-model="form.name" 
                type="text" 
                placeholder="ຊື່ບໍລິສັດຜູ້ສະໜອງ..." 
                class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black text-gray-800 focus:bg-white focus:border-primary/40 focus:ring-4 focus:ring-primary/5 transition-all outline-none shadow-sm" 
                :class="{ 'border-rose-300 ring-rose-50 bg-white': formErrors.name }"
              />
              <span v-if="formErrors.name" class="text-[11px] text-rose-500 font-bold ml-2 animate-pulse italic">{{ formErrors.name }}</span>
            </div>

            <!-- Contact Person -->
            <div class="space-y-2 relative">
              <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                <Contact class="w-3.5 h-3.5" /> ຊື່ຜູ້ຕິດຕໍ່
              </label>
              <input v-model="form.contactPerson" type="text" placeholder="..." class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black text-gray-800 focus:bg-white focus:border-primary/40 transition-all outline-none">
            </div>

            <!-- Internal Option -->
            <div class="p-4 bg-orange-50/50 rounded-xl border border-orange-300/30 mt-4 transition-all hover:bg-orange-50">
              <label class="flex items-center gap-3 cursor-pointer group/opt">
                <input v-model="form.isInternal" type="checkbox" class="w-5 h-5 rounded-lg text-primary focus:ring-primary/20 border-gray-300 transition-all cursor-pointer" />
                <div class="flex flex-col">
                  <span class="text-[11px] font-black text-gray-700 uppercase tracking-tight group-hover/opt:text-primary transition-colors">ຂໍ້ມູນຜູ້ສະໜອງພາຍໃນ</span>
                  <span class="text-[10px] text-gray-400 font-bold italic opacity-60 mt-0.5">ສໍາລັບການຈັດຊື້ ຫຼື ເບີກເຄື່ອງພາຍໃນອົງກອນ</span>
                </div>
              </label>
            </div>
          </div>
        </div>

        <!-- BOTTOM: Contact Info -->
        <div class="md:col-span-12 space-y-4">
          <div class="bg-white p-5 rounded-xl border border-gray-300 shadow-sm space-y-5 relative overflow-hidden group/contact transition-all hover:shadow-md">
            <div class="flex items-center gap-2 mb-6 text-primary relative">
              <Mail class="w-5 h-5 shadow-sm" />
              <h3 class="text-xs font-black uppercase tracking-widest leading-none">ຂໍ້ມູນການຕິດຕໍ່</h3>
            </div>

            <!-- Phone & Email Grid -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div class="space-y-2 overflow-hidden">
                <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                   <Phone class="w-3.5 h-3.5 text-primary opacity-50" /> ເບີໂທລະສັບ
                </label>
                <input v-model="form.phone" type="text" placeholder="+856 20..." class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black text-gray-800 transition-all outline-none font-mono focus:bg-white focus:border-primary/40 leading-none shadow-sm">
              </div>

              <div class="space-y-2">
                <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                   <Mail class="w-3.5 h-3.5 text-primary opacity-50 font-sans" /> ອີເມວທາງການ
                </label>
                <input v-model="form.email" type="email" placeholder="..." class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold text-gray-800 transition-all focus:bg-white focus:border-primary/40 outline-none lowercase italic shadow-sm">
              </div>
            </div>

            <!-- Address -->
            <div class="space-y-2 relative">
              <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                <MapPin class="w-3.5 h-3.5 text-rose-400 opacity-50 shadow-sm" /> ທີ່ຢູ່
              </label>
              <textarea v-model="form.address" rows="3" placeholder="ບ້ານ, ເມືອງ, ແຂວງ..." class="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl text-[11px] font-medium text-gray-600 focus:bg-white focus:border-primary/40 transition-all outline-none resize-none shadow-inner leading-relaxed"></textarea>
            </div>
          </div>
        </div>
      </div>
    </div>
    <template #footer>
      <div class="px-6 py-3 bg-gray-50/50 flex w-full justify-between items-center border-t border-gray-100 font-sans gap-4">
         <div class="flex items-center gap-3">
            <div class="px-3 py-1.5 bg-white rounded-lg border border-gray-200 flex items-center gap-2 shadow-sm">
               <Hash class="w-3.5 h-3.5 text-gray-300" />
               <span class="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none">SUP-{{ form.id || 'ລາຍການໃໝ່' }}</span>
            </div>
         </div>
         <div class="flex items-center gap-4">
           <button @click="emit('close')" class="px-6 py-2.5 text-[11px] font-black text-gray-500 hover:text-gray-900 transition-all uppercase tracking-[0.2em] leading-none">ຍົກເລີກ</button>
           <button 
             @click="saveSupplier" 
             :disabled="saving" 
             class="px-8 py-2.5 bg-gray-900 text-white text-[11px] font-black rounded-lg shadow-lg hover:bg-gray-800 transition-all flex items-center gap-3 uppercase tracking-[0.2em] transform active:scale-95 disabled:opacity-50 font-lao"
           >
             <Loader2 v-if="saving" class="w-4 h-4 animate-spin text-white" />
             <Save v-else class="w-4 h-4" />
             {{ saving ? 'ກຳລັງບັນທຶກ...' : (props.id ? 'ຢືນຢັນການແກ້ໄຂ' : 'ເພີ່ມຜູ້ສະໜອງ') }}
           </button>
         </div>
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
.animate-fade {
  animation: fadeIn 0.4s ease-out;
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
