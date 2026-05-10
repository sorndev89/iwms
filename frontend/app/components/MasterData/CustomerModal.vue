<script setup lang="ts">
import { ref, watch } from 'vue'
import { 
  User, 
  Contact, 
  CreditCard, 
  Phone, 
  Mail, 
  MapPin, 
  Save, 
  Loader2, 
  AlertTriangle 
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
interface Customer {
  id: number | null
  name: string
  contactPerson?: string
  phone?: string
  email?: string
  address?: string
  taxId?: string
}

// ========== State ==========
const loading = ref(false)
const saving = ref(false)
const formErrors = ref<Record<string, string>>({})

const getInitialForm = (): Customer => ({
  id: null,
  name: '',
  contactPerson: '',
  phone: '',
  email: '',
  address: '',
  taxId: ''
})

const form = ref<Customer>(getInitialForm())

// ========== Logic ==========
const fetchData = async () => {
  if (!props.id) {
    form.value = getInitialForm()
    return
  }

  loading.value = true
  try {
    const res = await api.get(`/customers/${props.id}`)
    const c = res.data || res
    form.value = {
      id: c.id,
      name: c.name || '',
      contactPerson: c.contactPerson || '',
      phone: c.phone || '',
      email: c.email || '',
      address: c.address || '',
      taxId: c.taxId || ''
    }
  } catch (err) {
    console.error('Fetch customer error:', err)
  } finally {
    loading.value = false
  }
}

const saveCustomer = async () => {
  formErrors.value = {}
  saving.value = true
  try {
    if (props.id) {
      await api.update('/customers', props.id, form.value)
      toast.success('ແກ້ໄຂລູກຄ້າສຳເລັດ')
    } else {
      await api.create('/customers', form.value)
      toast.success('ເພີ່ມລູກຄ້າສຳເລັດ')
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
  <BaseModal :show="props.show" :title="props.id ? 'ແກ້ໄຂຂໍ້ມູນລູກຄ້າ' : 'ເພີ່ມລູກຄ້າໃໝ່'" size="xl" @close="emit('close')">
    <div class="py-2 font-lao px-1 custom-scrollbar space-y-6">
      <!-- General Error -->
      <div v-if="formErrors.general" class="p-5 bg-rose-50 border border-rose-100 rounded-xl text-rose-600 text-xs font-black flex items-center gap-3 animate-shake shadow-sm shadow-rose-100 italic">
        <AlertTriangle class="w-5 h-5 flex-shrink-0" />
        {{ formErrors.general }}
      </div>

      <div class="grid grid-cols-1 md:grid-cols-12 gap-8">
        <!-- TOP: Basic Info -->
        <div class="md:col-span-12 space-y-4">
          <div class="bg-white p-6 rounded-xl border border-gray-300 shadow-sm space-y-6 relative overflow-hidden group/info transition-all hover:shadow-md">
            <div class="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-2xl group-hover/info:scale-150 transition-transform duration-700"></div>
            
            <div class="flex items-center gap-2 mb-2 text-primary relative">
              <User class="w-5 h-5 shadow-sm" />
              <h3 class="text-[11px] font-black uppercase tracking-widest leading-none">ຂໍ້ມູນພື້ນຖານ</h3>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-5 relative">
              <!-- Name -->
              <div class="md:col-span-2 space-y-2">
                <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                  <User class="w-3.5 h-3.5 text-primary opacity-50" /> ຊື່ລູກຄ້າ / ບໍລິສັດ <span class="text-rose-500">*</span>
                </label>
                <input 
                  v-model="form.name" 
                  type="text" 
                  placeholder="ຊື່ລູກຄ້າ ຫຼື ບໍລິສັດ..." 
                  class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                  :class="{ 'border-red-300 ring-4 ring-red-50': formErrors.name }"
                >
                <span v-if="formErrors.name" class="text-[11px] text-red-500 font-bold ml-2 animate-pulse italic">{{ formErrors.name }}</span>
              </div>

              <!-- Contact Person -->
              <div class="space-y-2">
                <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                  <Contact class="w-3.5 h-3.5 text-primary opacity-50" /> ຜູ້ຕິດຕໍ່
                </label>
                <input v-model="form.contactPerson" type="text" placeholder="ລະບຸຜູ້ຕິດຕໍ່..." class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none">
              </div>

              <!-- Tax ID -->
              <div class="space-y-2">
                 <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                    <CreditCard class="w-3.5 h-3.5 text-primary opacity-50" /> ເລກປະຈຳຕົວຜູ້ເສຍພາສີ
                 </label>
                 <input v-model="form.taxId" type="text" placeholder="TAX-ID..." class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none font-mono tracking-widest uppercase shadow-inner">
              </div>
            </div>
          </div>
        </div>

        <!-- BOTTOM: Contact & Address -->
        <div class="md:col-span-12 space-y-4">
          <div class="bg-white p-6 rounded-xl border border-gray-300 shadow-sm space-y-6 relative overflow-hidden group/contact transition-all hover:shadow-md">
            <div class="absolute bottom-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mb-16 blur-2xl group-hover/contact:scale-150 transition-transform duration-700"></div>

            <div class="flex items-center gap-2 mb-2 text-primary relative">
              <Mail class="w-5 h-5 shadow-sm" />
              <h3 class="text-[11px] font-black uppercase tracking-widest leading-none">ຂໍ້ມູນການຕິດຕໍ່</h3>
            </div>

            <!-- Phone & Email Grid -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-5 relative">
              <div class="space-y-2">
                <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                  <Phone class="w-3.5 h-3.5 text-primary opacity-50" /> ເບີໂທລະສັບ
                </label>
                <input v-model="form.phone" type="text" placeholder="020 xxxxxxxx" class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none font-sans shadow-sm">
              </div>

              <div class="space-y-2">
                <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                  <Mail class="w-3.5 h-3.5 text-primary opacity-50" /> ອີເມວ
                </label>
                <input v-model="form.email" type="email" placeholder="example@mail.com" class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none font-sans lowercase">
              </div>
            </div>

            <!-- Address -->
            <div class="space-y-2 relative">
              <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                <MapPin class="w-3.5 h-3.5 text-rose-400 opacity-50 shadow-sm" /> ທີ່ຢູ່ລະອຽດ
              </label>
              <textarea v-model="form.address" rows="3" placeholder="ລະບຸທີ່ຢູ່ລະອຽດ..." class="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none resize-none shadow-inner leading-relaxed"></textarea>
            </div>
          </div>
        </div>
      </div>
    </div>
    <template #footer>
      <div class="px-6 py-3 bg-gray-50/50 flex w-full justify-end items-center gap-4 border-t border-gray-100 font-lao">
        <button @click="emit('close')" class="px-6 py-2.5 text-[11px] font-black text-gray-500 hover:text-gray-900 transition-all uppercase tracking-[0.2em] leading-none focus:outline-none">ຍົກເລີກ</button>
        <button 
          @click="saveCustomer" 
          :disabled="saving" 
          class="px-8 py-2.5 bg-gray-900 text-white text-[11px] font-black rounded-lg shadow-lg hover:bg-gray-800 transition-all flex items-center justify-center gap-3 uppercase tracking-[0.2em] transform active:scale-95 disabled:opacity-50 font-lao"
        >
          <Loader2 v-if="saving" class="w-4 h-4 animate-spin text-white" />
          <Save v-else class="w-4 h-4" />
          {{ saving ? 'ກຳລັງບັນທຶກ...' : (props.id ? 'ຢືນຢັນການແກ້ໄຂ' : 'ເພີ່ມລູກຄ້າ') }}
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
.animate-fade {
  animation: fadeIn 0.4s ease-out;
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
